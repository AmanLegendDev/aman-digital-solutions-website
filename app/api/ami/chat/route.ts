import { NextResponse } from "next/server";

import { AMI_SYSTEM_PROMPT } from "@/lib/ami/prompts";
import { buildKnowledgeInstruction } from "@/lib/ami/knowledge";
import { normalizeAMIResponse } from "@/lib/ami/response";
import { allServicesRequest, emptyAMIData, retrieveAMIData } from "@/lib/ami/retrieve";
import { secureAMIResponse } from "@/lib/ami/security";
import { buildDirectResponse, type DirectContext } from "@/lib/ami/direct";
import { findNamedProject, getAMICatalog, getCatalogData } from "@/lib/ami/catalog";
import { buildAMIContextInstruction, sanitizeAMIContext } from "@/lib/ami/context";
import { analyzeMessage } from "@/lib/ami/understanding";
import {
  buildTurnState,
  enforceProjectBlocks,
  lastTopicFor,
  slugFromHref,
  stripModelOnlyFields,
  type TurnState,
} from "@/lib/ami/session";
import { buildFailureResponse, type FailureKind } from "@/lib/ami/fallback";
import { callAIProvider, extractJson, getProviderConfig } from "@/lib/ami/provider";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

import type {
  AMIChatRequest,
  AMIConversationContext,
  AMIIntent,
  AMIMessage,
  AMIProjectBlock,
  AMIResponse,
  AMIServiceBlock,
} from "@/lib/ami/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MESSAGE_LENGTH = 2000;
/* Matches the browser, which sends the last 12 messages. */
const MAX_HISTORY = 10;
const MAX_HISTORY_MESSAGE_LENGTH = 500;
const MAX_REQUEST_BYTES = 64 * 1024;
const REQUEST_TIMEOUT = 20_000;
const MAX_OUTPUT_TOKENS = 1000;
const MAX_KNOWLEDGE_CHARS = 9_000;
const MAX_CONTEXT_CHARS = 1_800;
const RATE_LIMIT_PER_MINUTE = 20;

/* Intents where a named project should win over generic detection. */
const PROJECT_OVERRIDABLE = new Set<AMIIntent>([
  "SERVICE_DETAILS", "SERVICE_DISCOVERY", "PROJECT_DISCOVERY",
  "PROJECT_DETAILS", "GENERAL", "UNKNOWN", "ABOUT",
]);

/* ---------- helpers ---------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

function errorResponse(error: string, status: number) {
  return jsonResponse({ success: false, error }, status);
}

function trimHistory(value: unknown): AMIMessage[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (item): item is Record<string, unknown> =>
        isRecord(item) &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.trim().length > 0,
    )
    .slice(-MAX_HISTORY)
    .map((item, index) => ({
      id: typeof item.id === "string" && item.id.trim() ? item.id.trim().slice(0, 100) : `ami-history-${index}`,
      role: item.role as "user" | "assistant",
      content: (item.content as string).trim().slice(0, MAX_HISTORY_MESSAGE_LENGTH),
    }));
}

function readContext(value: unknown): AMIConversationContext {
  try {
    return sanitizeAMIContext(isRecord(value) ? value : {});
  } catch {
    return {};
  }
}

/* What the server learned this turn, added to every reply. */
function withServerContext(
  res: AMIResponse,
  intent: AMIIntent,
  turn: TurnState,
  language: string,
): AMIResponse {
  const blocks = res.blocks;
  const patch: Record<string, unknown> = {
    ...stripModelOnlyFields(res.contextPatch),
    ...turn.patch,
    // Deterministic memory wins over anything the model guessed.
    leadProfile: {
      ...((stripModelOnlyFields(res.contextPatch)?.leadProfile as Record<string, unknown>) ?? {}),
      ...(turn.patch.leadProfile as Record<string, unknown>),
    },
    language,
    lastIntent: intent,
  };

  const topic = lastTopicFor(intent, blocks);

  if (topic) patch.lastTopic = topic;

  const services = blocks.filter((b): b is AMIServiceBlock => b.type === "service" && Boolean(b.slug));

  if (services.length === 1 && services[0].slug) {
    patch.selectedServiceSlug = services[0].slug;
    patch.serviceSlug = services[0].slug;
    patch.service = services[0].title;
  }

  const projects = blocks.filter((b): b is AMIProjectBlock => b.type === "project" && Boolean(b.slug));

  if (projects.length === 1 && projects[0].slug) {
    patch.selectedProjectSlug = projects[0].slug;
    patch.projectSlug = projects[0].slug;
  }

  const blogs = blocks.filter((b) => b.type === "blog");
  const blogSlug = blogs.length === 1 ? slugFromHref((blogs[0] as { href?: string }).href, "/blog/") : undefined;

  if (blogSlug) patch.selectedBlogSlug = blogSlug;

  if (res.needsInput && res.nextQuestion) patch.lastQuestion = res.nextQuestion;
  else if (!res.needsInput) patch.lastQuestion = "";

  return { ...res, contextPatch: patch as AMIResponse["contextPatch"] };
}

function send(res: AMIResponse, intent: AMIIntent, turn: TurnState, language: string) {
  return jsonResponse({
    success: true,
    response: secureAMIResponse(normalizeAMIResponse(withServerContext(res, intent, turn, language))),
  });
}

function failure(
  kind: FailureKind,
  turn: TurnState,
  language: "en" | "hi" | "hinglish",
  intent: AMIIntent,
  seed: number,
) {
  return jsonResponse({
    success: true,
    response: buildFailureResponse(kind, {
      language,
      context: turn.context,
      intent,
      seed,
      // The visitor's message is not lost: what we learned from it is kept.
      contextPatch: { ...turn.patch, lastIntent: intent } as AMIResponse["contextPatch"],
    }),
  });
}

function providerMessages(
  message: string,
  intent: AMIIntent,
  knowledgeInstruction: string,
  contextInstruction: string,
  guidance: string,
  conversation: AMIMessage[],
) {
  return [
    { role: "system" as const, content: AMI_SYSTEM_PROMPT },
    { role: "system" as const, content: knowledgeInstruction },
    {
      role: "system" as const,
      content: [
        "VISITOR CONTEXT AND CONVERSATION MEMORY:",
        contextInstruction,
        "",
        guidance,
        "",
        `DETECTED INTENT: ${intent}`,
        "Follow the required JSON response schema.",
      ].join("\n"),
    },
    ...conversation.map((item) => ({ role: item.role, content: item.content })),
    { role: "user" as const, content: message },
  ];
}

/* =========================================================
   POST
========================================================= */

export async function POST(request: Request) {
  try {
    /* 1. Size and shape */
    const declared = Number(request.headers.get("content-length"));

    if (Number.isFinite(declared) && declared > MAX_REQUEST_BYTES) {
      return errorResponse("Request is too large.", 413);
    }

    const rawBody = await request.text();

    if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
      return errorResponse("Request is too large.", 413);
    }

    let body: unknown;

    try {
      body = JSON.parse(rawBody);
    } catch {
      return errorResponse("Invalid JSON request.", 400);
    }

    if (!isRecord(body)) return errorResponse("Invalid request body.", 400);

    const requestData = body as unknown as AMIChatRequest;

    if (typeof requestData.message !== "string" || !requestData.message.trim()) {
      return errorResponse("Message is required.", 400);
    }

    /* 2. Rate limit (per server instance; see lib/security/rate-limit.ts) */
    const limit = checkRateLimit(`ami:${getClientIp(request.headers)}`, RATE_LIMIT_PER_MINUTE, 60_000);

    const message = requestData.message.trim().slice(0, MAX_MESSAGE_LENGTH);
    const conversation = trimHistory(requestData.conversation);
    const context = readContext(requestData.context);

    /* 3. Understand the message in context */
    const analysis = analyzeMessage(message, context);
    let intent = analysis.intent;

    const turn = buildTurnState(context, message, intent);

    // Keep the selected blog topic across "show me more" follow-ups.
    if (analysis.blogTopic) {
      turn.context.blogTopic = analysis.blogTopic;
      turn.patch.blogTopic = analysis.blogTopic;
    }

    const language = (turn.context.language ?? "en") as "en" | "hi" | "hinglish";
    const seed = message.length;

    if (limit.limited) return failure("rate_limit", turn, language, "GENERAL", seed);

    const preferredSlug =
      turn.context.selectedServiceSlug ||
      turn.context.serviceSlug ||
      turn.profile.serviceSlug ||
      undefined;

    const directContext: DirectContext = {
      profile: turn.profile,
      stage: turn.stage,
      language,
      hasProjectContext: Boolean(turn.profile.projectType || turn.profile.businessType),
      projectOffset: context.projectOffset,
    };

    /* Greetings and policy answers need no database. */
    if (intent === "GREETING" || intent === "POLICY") {
      const quick = buildDirectResponse(intent, emptyAMIData(), preferredSlug, message, directContext);

      if (quick) return send(quick, intent, turn, language);
    }

    /* Two readings are genuinely possible: ask instead of guessing. */
    if (analysis.ambiguous) {
      return send(
        {
          message:
            language === "en"
              ? "Quick check so I answer the right thing: do you mean the project we just looked at, or our service pricing?"
              : "Ek baar confirm kar lu: aap abhi dekhe hue project ke baare mein pooch rahe ho, ya hamari service ki pricing ke baare mein?",
          intent: "GENERAL",
          blocks: [],
          actions: [
            { type: "ASK", label: "Service pricing", prompt: "Show me service pricing" },
            { type: "ASK", label: "About that project", prompt: "Tell me more about that project" },
          ],
          contextPatch: {},
          needsInput: true,
          nextQuestion: "Project or service pricing?",
        },
        "GENERAL",
        turn,
        language,
      );
    }

    /* 4. Which project / blog is the visitor talking about? */
    const catalog = await getCatalogData();
    const named = findNamedProject(message, catalog.projects);

    let focusProjectSlug: string | undefined;

    if (named && PROJECT_OVERRIDABLE.has(intent)) {
      intent = "PROJECT_DETAILS";
      focusProjectSlug = named.slug;
    } else if (intent === "PROJECT_DETAILS" && (analysis.refersToProject || /\b(this|it|that)\b/i.test(message))) {
      focusProjectSlug = context.selectedProjectSlug || context.projectSlug;
    }

    const focusBlogSlug =
      intent === "BLOG" && analysis.refersToBlog ? context.selectedBlogSlug : undefined;

    /* 5. Retrieve trusted information (read-only) */
    const contextQuery = [
      turn.profile.projectType, turn.profile.businessType, turn.profile.industry,
      ...(turn.profile.requiredFeatures ?? []),
    ].filter(Boolean).join(" ");

    let knowledge: Awaited<ReturnType<typeof retrieveAMIData>>;

    try {
      knowledge = await retrieveAMIData({
        message: analysis.correctedMessage,
        intent,
        preferredServiceSlug: preferredSlug,
        focusProjectSlug,
        portfolio: analysis.portfolio
          ? { ...analysis.portfolio, offset: context.projectOffset ?? 0 }
          : undefined,
        contextQuery,
        focusBlogSlug,
        blogTopic: analysis.blogTopic,
        wantsLatestBlog: analysis.wantsLatestBlog,
      });
    } catch {
      return failure("retrieval", turn, language, intent, seed);
    }

    if (knowledge.retrievalError) return failure("retrieval", turn, language, intent, seed);

    console.info("[AMI] Retrieved:", {
      intent,
      stage: turn.stage,
      services: knowledge.services.length,
      projects: knowledge.projects.length,
      blogs: knowledge.blogs.length,
    });

    /* 6. Full service list straight from the database */
    if (allServicesRequest(message)) {
      const serviceBlocks = knowledge.services
        .filter((s) => typeof s.title === "string" && s.title.trim().length > 0)
        .map((s) => ({
          type: "service" as const,
          serviceId: typeof s.id === "string" ? s.id : undefined,
          slug: typeof s.slug === "string" ? s.slug : undefined,
          title: s.title as string,
          description:
            typeof s.shortDescription === "string" && s.shortDescription.trim()
              ? s.shortDescription
              : typeof s.description === "string" ? s.description : undefined,
          startingPrice:
            typeof s.startingPrice === "number" && Number.isFinite(s.startingPrice) && s.startingPrice >= 0
              ? s.startingPrice : undefined,
          priceLabel: typeof s.priceLabel === "string" && s.priceLabel.trim() ? s.priceLabel : undefined,
          href: typeof s.href === "string" && s.href.startsWith("/services/") ? s.href : "/services",
        }));

      return send(
        {
          message:
            serviceBlocks.length > 0
              ? language === "en"
                ? `Here are all ${serviceBlocks.length} services offered by Aman Digital Solutions.`
                : `Ye hain Aman Digital Solutions ki saari ${serviceBlocks.length} services.`
              : "I couldn't find any published services right now. Please visit our services page.",
          intent: "SERVICE_DISCOVERY",
          blocks: serviceBlocks,
          actions: [
            { type: "VIEW_SERVICE", label: "View All Services", href: "/services" },
            { type: "START_PROJECT", label: "Start a Project", href: "/start-a-project" },
          ],
          contextPatch: {},
          needsInput: false,
          nextQuestion: null,
        },
        "SERVICE_DISCOVERY",
        turn,
        language,
      );
    }

    /* 7. Direct answers from the database (no AI needed) */
    directContext.projectOffset = context.projectOffset;

    const direct = buildDirectResponse(intent, knowledge, preferredSlug, message, directContext);

    if (direct) return send(direct, intent, turn, language);

    /* 8. AI for everything else */
    const provider = getProviderConfig();

    if (!provider) {
      console.error("[AMI] AI provider configuration is missing or invalid.");
      return failure("not_configured", turn, language, intent, seed);
    }

    const catalogText = await getAMICatalog();

    const knowledgeInstruction = `${buildKnowledgeInstruction(knowledge, MAX_KNOWLEDGE_CHARS)}\n\n${catalogText}`;
    const contextInstruction = buildAMIContextInstruction(turn.context).slice(0, MAX_CONTEXT_CHARS);

    const guidance = [
      turn.known.length > 0
        ? `ALREADY KNOWN (do not ask again):\n- ${turn.known.join("\n- ")}`
        : "ALREADY KNOWN: nothing yet.",
      `CONVERSATION STAGE: ${turn.stage}`,
      turn.nextQuestion
        ? `NEXT USEFUL QUESTION (ask at most this one, only if it helps; skip if the visitor only wants information): ${turn.nextQuestion.question}`
        : "NEXT USEFUL QUESTION: none. Do not ask a question unless needed.",
      `VISITOR LANGUAGE: ${language}`,
      analysis.secondaryIntents.length > 0
        ? `ALSO ASKED ABOUT: ${analysis.secondaryIntents.join(", ")}. Answer these too.`
        : "",
      analysis.isFollowUp ? "This message follows up on the previous topic." : "",
    ].filter(Boolean).join("\n");

    const payload = {
      messages: providerMessages(message, intent, knowledgeInstruction, contextInstruction, guidance, conversation),
      temperature: 0.3,
      max_tokens: MAX_OUTPUT_TOKENS,
      response_format: { type: "json_object" },
    };

    const outcome = await callAIProvider({
      provider,
      payload,
      clientSignal: request.signal,
      timeoutMs: REQUEST_TIMEOUT,
    });

    if (!outcome.ok) {
      if (outcome.reason === "cancelled") return errorResponse("Request was cancelled.", 499);

      // Try a database-only answer before giving up.
      const fallback = buildDirectResponse(intent, knowledge, preferredSlug, message, {
        ...directContext,
        ignoreContext: true,
      });

      if (fallback) return send(fallback, intent, turn, language);

      return failure(outcome.reason, turn, language, intent, seed);
    }

    /* 9. Validate everything the model produced */
    const parsed = extractJson(outcome.content);

    // Plain-text answers are kept: the text is valid, only the format wasn't.
    const candidate = parsed ?? {
      message: outcome.content.trim().slice(0, 1800),
      intent: "GENERAL",
      blocks: [],
      actions: [],
      contextPatch: {},
      needsInput: false,
      nextQuestion: null,
    };

    const normalized = normalizeAMIResponse(candidate);

    const checked: AMIResponse = {
      ...normalized,
      blocks: enforceProjectBlocks(normalized.blocks, [
        ...knowledge.projects,
      ]),
    };

    return send(checked, intent, turn, language);
  } catch (error) {
    console.error("[AMI] Chat route failed:", error instanceof Error ? error.message : "Unknown server error");

    return jsonResponse({
      success: true,
      response: buildFailureResponse("bad_response", {}),
    });
  }
}
