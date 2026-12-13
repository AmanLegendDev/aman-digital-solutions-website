import { normalizeAMIResponse } from "./response";
import { secureAMIResponse } from "./security";
import { summarizeKnownDetails } from "./lead";
import type { ProviderFailure } from "./provider";
import type {
  AMIAction,
  AMIConversationContext,
  AMIIntent,
  AMIResponse,
} from "./types";

/*
 * Fallback replies
 * ----------------
 * Used when the AI provider or the database cannot answer. They never show
 * internal errors, keep the visitor's context, and always offer a working
 * next step. Wording depends on language and on what went wrong, so the
 * same robotic sentence is not repeated.
 */

export type FailureKind =
  | ProviderFailure
  | "retrieval"
  | "rate_limit"
  | "client";

type Language = "en" | "hi" | "hinglish";

const ACTIONS: Record<string, AMIAction[]> = {
  default: [
    { type: "VIEW_SERVICE", label: "View Services", href: "/services" },
    { type: "VIEW_PRICING", label: "View Pricing", href: "/pricing" },
    { type: "START_PROJECT", label: "Start a Project", href: "/start-a-project" },
  ],
  PRICING: [
    { type: "VIEW_PRICING", label: "View Pricing", href: "/pricing" },
    { type: "CONTACT", label: "Ask Aman", href: "/contact" },
    { type: "START_PROJECT", label: "Start a Project", href: "/start-a-project" },
  ],
  PROJECT: [
    { type: "VIEW_PROJECT", label: "See Projects", href: "/projects" },
    { type: "START_PROJECT", label: "Start a Project", href: "/start-a-project" },
  ],
  BLOG: [
    { type: "CONTACT", label: "Contact Us", href: "/contact" },
    { type: "START_PROJECT", label: "Start a Project", href: "/start-a-project" },
  ],
};

function actionsFor(intent: AMIIntent): AMIAction[] {
  if (intent === "PRICING" || intent === "OFFER") return ACTIONS.PRICING;
  if (intent === "PROJECT_DISCOVERY" || intent === "PROJECT_DETAILS" || intent === "GALLERY") {
    return ACTIONS.PROJECT;
  }
  if (intent === "BLOG") return ACTIONS.BLOG;

  return ACTIONS.default;
}

function pick(language: Language, en: string[], hn: string[], seed: number): string {
  const list = language === "en" ? en : hn;

  return list[Math.abs(seed) % list.length];
}

export function buildFailureMessage(
  kind: FailureKind,
  language: Language,
  context: AMIConversationContext = {},
  seed = 0,
): string {
  const known = summarizeKnownDetails(context.leadProfile ?? {});
  const hasContext = known.length > 0;

  const kept = hasContext
    ? language === "en"
      ? " I've kept the details you shared, so you won't need to repeat them."
      : " Aapne jo details batayi hain wo meri memory mein hain, dobara nahi batani padengi."
    : "";

  switch (kind) {
    case "rate_limit":
      return pick(
        language,
        ["You're sending messages quite fast. Give me a few seconds and ask again."],
        ["Aap kaafi tez messages bhej rahe ho. Thodi der ruk kar dobara poochiye."],
        seed,
      );

    case "retrieval":
      return pick(
        language,
        [
          `I couldn't check our latest information just now, so I won't guess.${kept} Try again in a moment, or use the links below.`,
          `Our records aren't loading for me right now.${kept} You can still browse the pages below.`,
        ],
        [
          `Abhi latest information check nahi ho paayi, isliye main andaza nahi lagaunga.${kept} Thodi der baad try karo, ya neeche ke links dekho.`,
          `Abhi records load nahi ho rahe.${kept} Neeche ke pages tab tak dekh sakte ho.`,
        ],
        seed,
      );

    case "timeout":
      return pick(
        language,
        [
          `That took longer than expected.${kept} Please try once more, or use the links below.`,
        ],
        [
          `Isme expected se zyada time lag gaya.${kept} Ek baar phir try karo, ya neeche ke links use karo.`,
        ],
        seed,
      );

    case "rate_limited":
      return pick(
        language,
        [`I'm getting a lot of questions right now.${kept} Please try again in a few seconds.`],
        [`Abhi bahut saare sawal aa rahe hain.${kept} Kuch seconds baad phir poochiye.`],
        seed,
      );

    case "not_configured":
      return pick(
        language,
        ["I can't chat in full right now, but you can explore our services, check pricing or start a project directly."],
        ["Abhi main poori tarah chat nahi kar pa raha, par services, pricing ya project enquiry seedha use kar sakte ho."],
        seed,
      );

    case "client":
      return pick(
        language,
        [`The connection dropped before I could answer.${kept} Tap retry, or use the links below.`],
        [`Connection beech mein toot gaya.${kept} Retry dabao, ya neeche ke links use karo.`],
        seed,
      );

    default:
      return pick(
        language,
        [
          `I couldn't put an answer together just now.${kept} Please try again, or use the options below.`,
          `Something got in the way of my answer.${kept} Try rephrasing, or pick an option below.`,
        ],
        [
          `Abhi jawab taiyaar nahi ho paaya.${kept} Dobara try karo, ya neeche ke options use karo.`,
          `Jawab dene mein dikkat aayi.${kept} Thoda alag tareeke se poochiye, ya neeche se option chuniye.`,
        ],
        seed,
      );
  }
}

export function buildFailureResponse(
  kind: FailureKind,
  options: {
    language?: Language;
    context?: AMIConversationContext;
    intent?: AMIIntent;
    seed?: number;
    contextPatch?: AMIResponse["contextPatch"];
  } = {},
): AMIResponse {
  const language = options.language ?? "en";
  const intent = options.intent ?? "GENERAL";

  return secureAMIResponse(
    normalizeAMIResponse({
      message: buildFailureMessage(kind, language, options.context, options.seed ?? 0),
      intent: intent === "UNKNOWN" ? "GENERAL" : intent,
      blocks: [],
      actions: actionsFor(intent),
      // Keep what the visitor already told us, plus anything extracted
      // from this message, so nothing is lost on a temporary error.
      contextPatch: options.contextPatch ?? {},
      needsInput: false,
      nextQuestion: null,
    }),
  );
}
