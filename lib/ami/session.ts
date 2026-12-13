import { mergeAMIContext } from "./context";
import {
  calculateQualificationScore,
  deriveConversationStage,
  extractLeadSignals,
  nextDiscoveryQuestion,
  summarizeKnownDetails,
  type DiscoveryQuestion,
} from "./lead";
import { extractMemory } from "./memory";
import type {
  AMIConversationContext,
  AMIConversationStage,
  AMIIntent,
  AMILeadProfile,
  AMIResponse,
  AMIResponseBlock,
} from "./types";

/*
 * Per-turn conversation state
 * ---------------------------
 * Combines the context the browser sent with what the visitor just said,
 * and derives the lead profile, stage and next useful question. Pure and
 * deterministic, so it is covered by unit tests.
 */

const MIRRORED_FIELDS = [
  "name", "companyName", "email", "phone", "location", "service", "serviceSlug",
  "projectType", "industry", "businessType", "projectDescription", "timeline",
  "budget", "currentWebsite", "preferredContactMethod", "preferredStyle",
] as const;

/** The context stores key details both at top level and in leadProfile. */
export function profileFromContext(context: AMIConversationContext): AMILeadProfile {
  const profile: Record<string, unknown> = {};

  for (const field of MIRRORED_FIELDS) {
    const value = context[field] ?? context.leadProfile?.[field];

    if (typeof value === "string" && value.trim()) profile[field] = value;
  }

  const features = context.requiredFeatures ?? context.leadProfile?.requiredFeatures;
  const pages = context.requiredPages ?? context.leadProfile?.requiredPages;

  if (features?.length) profile.requiredFeatures = features;
  if (pages?.length) profile.requiredPages = pages;

  const slug = context.selectedServiceSlug ?? context.serviceSlug;

  if (slug && !profile.serviceSlug) profile.serviceSlug = slug;

  if (context.privacyConsent === true || context.leadProfile?.privacyConsent === true) {
    profile.privacyConsent = true;
  }

  return profile as AMILeadProfile;
}

export type TurnState = {
  /** Context including what the visitor said in this message. */
  context: AMIConversationContext;
  profile: AMILeadProfile;
  stage: AMIConversationStage;
  score: number;
  nextQuestion: DiscoveryQuestion | null;
  known: string[];
  /** Everything learned this turn, ready to return as contextPatch. */
  patch: AMIConversationContext;
};

export function buildTurnState(
  current: AMIConversationContext,
  message: string,
  intent: AMIIntent,
): TurnState {
  const memory = extractMemory(message, {
    ...current,
    requiredFeatures: current.requiredFeatures ?? current.leadProfile?.requiredFeatures,
    requiredPages: current.requiredPages ?? current.leadProfile?.requiredPages,
  });

  const signals = extractLeadSignals(message);

  // Contact details are stored only if the visitor typed them. Consent is
  // never inferred from them.
  const leadPatch: Partial<AMILeadProfile> = { ...memory.lead, ...signals };

  if (signals.currentWebsite && memory.lead.currentWebsite) {
    leadPatch.currentWebsite = signals.currentWebsite;
  }

  const contextPatch: Partial<AMIConversationContext> = {
    ...memory.context,
    ...(signals.email ? { email: signals.email } : {}),
    ...(signals.phone ? { phone: signals.phone } : {}),
    ...(signals.currentWebsite ? { currentWebsite: signals.currentWebsite } : {}),
    ...(Object.keys(leadPatch).length > 0 ? { leadProfile: leadPatch } : {}),
  };

  const merged = mergeAMIContext(current, contextPatch);
  const profile = profileFromContext(merged);

  const stage = deriveConversationStage(profile, {
    intent,
    message,
    previous: current.conversationStage,
  });

  const score = calculateQualificationScore(profile, stage);
  const language = (merged.language ?? "en") as "en" | "hi" | "hinglish";

  const patch: AMIConversationContext = {
    ...contextPatch,
    conversationStage: stage,
    lastIntent: intent,
    leadProfile: { ...leadPatch, qualificationScore: score },
    qualificationScore: score,
  };

  return {
    context: mergeAMIContext(merged, { conversationStage: stage }),
    profile,
    stage,
    score,
    nextQuestion: nextDiscoveryQuestion(profile, stage, language),
    known: summarizeKnownDetails(profile),
    patch,
  };
}

/* ---------- what the conversation is about now ---------- */

export function lastTopicFor(
  intent: AMIIntent,
  blocks: AMIResponseBlock[],
): string | undefined {
  const count = (type: string) => blocks.filter((b) => b.type === type).length;

  switch (intent) {
    case "PROJECT_DETAILS":
      return "project";
    case "PROJECT_DISCOVERY":
      return count("project") === 1 ? "project" : "projects";
    case "BLOG":
      return count("blog") === 1 ? "blog" : "blogs";
    case "SERVICE_DETAILS":
    case "SERVICE_DISCOVERY":
      return "service";
    case "PRICING":
      return "pricing";
    case "OFFER":
      return "offer";
    case "FAQ":
      return "faq";
    case "REVIEWS":
      return "reviews";
    case "START_PROJECT":
      return "start";
    default:
      return undefined;
  }
}

/**
 * Removes anything the model must never decide: privacy consent, and
 * lead-profile consent. Consent comes only from the visitor's own words.
 */
export function stripModelOnlyFields(
  patch: AMIResponse["contextPatch"],
): AMIResponse["contextPatch"] {
  if (!patch) return {};

  const { privacyConsent: _consent, leadProfile, ...rest } = patch;
  void _consent;

  if (!leadProfile) return rest;

  const { privacyConsent: _leadConsent, ...leadRest } = leadProfile;
  void _leadConsent;

  return { ...rest, leadProfile: leadRest };
}

/**
 * The model may only show project cards for projects that were actually
 * retrieved. Classification always comes from our records, never from the
 * model's text.
 */
export function enforceProjectBlocks(
  blocks: AMIResponseBlock[],
  retrieved: Array<Record<string, unknown>>,
): AMIResponseBlock[] {
  const bySlug = new Map<string, Record<string, unknown>>();

  for (const record of retrieved) {
    if (typeof record.slug === "string" && record.slug) bySlug.set(record.slug, record);
  }

  const result: AMIResponseBlock[] = [];

  for (const block of blocks) {
    if (block.type !== "project") {
      result.push(block);
      continue;
    }

    const record = block.slug ? bySlug.get(block.slug) : undefined;

    if (!record) continue; // not a retrieved project: drop it

    result.push({
      ...block,
      classification: record.classification as never,
      classificationLabel:
        typeof record.classificationLabel === "string"
          ? record.classificationLabel
          : undefined,
    });
  }

  return result;
}

export function slugFromHref(href: unknown, prefix: string): string | undefined {
  if (typeof href !== "string" || !href.startsWith(prefix)) return undefined;

  const slug = href.slice(prefix.length).split(/[/?#]/)[0];

  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug) ? slug : undefined;
}
