import { detectAllAMIIntents, detectAMIIntent } from "./intent";
import type { AMIConversationContext, AMIIntent } from "./types";

/*
 * Message understanding
 * ---------------------
 * Turns (message + conversation context) into a structured analysis that the
 * route, retrieval and direct-answer layers share. Deterministic: the same
 * input always gives the same output, so it can be tested.
 */

export type PortfolioMode = "ALL" | "TOP" | "MORE" | "FILTER" | "DEFAULT";

export type PortfolioRequest = {
  mode: PortfolioMode;
  /** Free-text topic such as "ecommerce" or "restaurant". */
  filter?: string;
  /** Classification filter, e.g. only real client work. */
  classification?: "CLIENT_PROJECT" | "INTERNAL_DEMO" | "CONCEPT";
};

export type LastTopic =
  | "projects"
  | "project"
  | "service"
  | "pricing"
  | "blogs"
  | "blog"
  | "offer"
  | "faq"
  | "reviews"
  | "start";

export type MessageAnalysis = {
  intent: AMIIntent;
  secondaryIntents: AMIIntent[];
  correctedMessage: string;
  isFollowUp: boolean;
  /** The visitor refers to the project / service / blog discussed earlier. */
  refersToProject: boolean;
  refersToService: boolean;
  refersToBlog: boolean;
  portfolio?: PortfolioRequest;
  blogTopic?: string;
  wantsLatestBlog: boolean;
  /** Two readings are genuinely possible; ask rather than guess. */
  ambiguous: boolean;
};

/* ---------- spelling ---------- */

const VOCABULARY = [
  "projects", "project", "portfolio", "website", "websites", "services", "service",
  "pricing", "price", "contact", "offers", "offer", "discount", "restaurant",
  "ecommerce", "blogs", "article", "articles", "features", "technology",
  "budget", "timeline", "payment", "gallery", "reviews", "testimonials",
  "package", "packages", "maintenance", "hosting", "marketing",
];

const PROTECTED = new Set([
  "process", "content", "contest", "contacts", "prices", "priced", "offered",
  "serves", "server", "servers", "reviewed", "projected", "pricey", "marketing",
  "features", "feature", "budgets", "payments", "package", "packages", "hosting",
]);

const TYPO_MAP: Record<string, string> = {
  prise: "price", pricng: "pricing", prcing: "pricing", prize: "price",
  porject: "project", porjects: "projects", projcts: "projects", projet: "project",
  servises: "services", servics: "services", sevices: "services", sevice: "service",
  webiste: "website", websit: "website", wesite: "website", wbsite: "website", websitee: "website",
  cantact: "contact", contct: "contact", ofer: "offer", ofers: "offers",
  portfollio: "portfolio", potfolio: "portfolio", ecomerce: "ecommerce", ecommerse: "ecommerce",
  resturant: "restaurant", restaurent: "restaurant", restarant: "restaurant",
  bloge: "blog", blgs: "blogs", artical: "article", articals: "articles",
};

function editDistanceAtMost(a: string, b: string, limit: number): boolean {
  if (Math.abs(a.length - b.length) > limit) return false;

  const previous = Array.from({ length: b.length + 1 }, (_, i) => i);

  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let rowMin = i;

    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const value = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + cost);

      row.push(value);
      rowMin = Math.min(rowMin, value);
    }

    if (rowMin > limit) return false;

    previous.splice(0, previous.length, ...row);
  }

  return previous[b.length] <= limit;
}

export function correctSpelling(message: string): string {
  return message.replace(/[A-Za-z]{4,}/g, (word) => {
    const lower = word.toLowerCase();

    if (TYPO_MAP[lower]) return TYPO_MAP[lower];
    if (VOCABULARY.includes(lower) || PROTECTED.has(lower)) return word;

    const limit = lower.length >= 8 ? 2 : 1;

    // Same first letter keeps unrelated words from being "corrected".
    const match = VOCABULARY.find(
      (candidate) =>
        candidate[0] === lower[0] &&
        lower.length >= 5 &&
        editDistanceAtMost(lower, candidate, limit),
    );

    return match ?? word;
  });
}

/* ---------- reference words ---------- */

const REFERENCE =
  /\b(this|that|it|its|this one|that one|wahi|wahin|isme|usme|iska|iski|iske|uska|uski|uske|ye|yeh|woh|wo|isse|usse|is project|us project|is service|us service|is article|is blog)\b/i;

const PROJECT_ATTRIBUTE =
  /\b(technolog|tech stack|built with|live link|live site|live url|features?|client|kaise bana|kis technology|case study|details?|own project|real client|concept|demo|screenshots?)\b/i;

const AFFIRMATION =
  /^(yes|yeah|yep|yup|sure|ok|okay|haan|han|ha|haa|ji|ji haan|bilkul|theek hai|thik hai|yes please|please|go ahead|zaroor)\b[\s.!]*$/i;

const MORE_REQUEST =
  /\b(show (?:me )?more|more (?:projects|blogs|examples|work)|what else|aur dikhao|aur kya|kuch aur|aur projects|aur blogs|next one|anything else|else have you built|dusre projects|baaki projects)\b/i;

/* ---------- portfolio parsing ---------- */

const TOPIC_FILTERS: Array<[RegExp, string]> = [
  [/\b(e-?commerce|online store|online shop|shopping)\b/i, "ecommerce"],
  [/\b(restaurant|cafe|food|menu|ordering|kot)\b/i, "restaurant"],
  [/\b(travel|tour|trek|trip|musafir)\b/i, "travel"],
  [/\b(gift|birthday)\b/i, "gift"],
  [/\b(mechanic|automotive|car|battery|garage)\b/i, "automotive"],
  [/\b(bakery|cake)\b/i, "bakery"],
  [/\b(pest)\b/i, "pest control"],
  [/\b(australia|australian|melbourne|sydney)\b/i, "australia"],
  [/\b(shimla|himachal)\b/i, "shimla"],
];

function parsePortfolioRequest(
  message: string,
  context: AMIConversationContext,
): PortfolioRequest {
  const text = message.toLowerCase();

  let classification: PortfolioRequest["classification"];

  if (/\b(concept|concepts)\b/.test(text)) classification = "CONCEPT";
  else if (/\b(internal demo|demos?|own project|self.?initiated)\b/.test(text)) classification = "INTERNAL_DEMO";
  else if (/\b(client (?:projects?|work)|real clients?|actual clients?)\b/.test(text)) classification = "CLIENT_PROJECT";

  const filter = TOPIC_FILTERS.find(([pattern]) => pattern.test(text))?.[1];

  if (
    MORE_REQUEST.test(text) &&
    (context.lastTopic === "projects" || context.lastTopic === "project" || /project|work/.test(text))
  ) {
    return {
      mode: "MORE",
      filter: filter ?? context.projectFilter,
      classification,
    };
  }

  if (
    /\b(all|every|saare|sare|saari|sabhi|poora|pura|puri|poori|complete|full|entire)\b/.test(text) &&
    /\b(projects?|portfolio|work|websites?)\b/.test(text)
  ) {
    return { mode: "ALL", filter, classification };
  }

  if (/\bportfolio\b/.test(text) && /\b(bhejo|send|share|de do|dedo)\b/.test(text)) {
    return { mode: "ALL", filter, classification };
  }

  if (
    /\b(best|top|favou?rite|strongest|most impressive|most popular|sabse (?:accha|achha|badiya|best)|ek project|one project|single project|recent|latest)\b/.test(text) &&
    /\b(projects?|work|website)\b/.test(text)
  ) {
    return { mode: "TOP", filter, classification };
  }

  if (filter || classification) {
    return { mode: "FILTER", filter, classification };
  }

  return { mode: "DEFAULT" };
}

/* ---------- blog topics ---------- */

const BLOG_TOPICS: Array<[RegExp, string]> = [
  [/\blocal seo\b/i, "local seo"],
  [/\bseo|search engine|google ranking|rank\b/i, "seo"],
  [/\b(website development|web development|build (?:a )?website|website banane)\b/i, "website development"],
  [/\b(digital marketing|social media|ads|marketing)\b/i, "digital marketing"],
  [/\b(business growth|grow (?:my )?business|growth|leads|customers)\b/i, "business growth"],
  [/\b(e-?commerce|online store|selling online)\b/i, "ecommerce"],
  [/\b(security|secure|hacking|ssl)\b/i, "website security"],
  [/\b(shimla|himachal)\b/i, "shimla"],
  [/\b(speed|performance|core web vitals|slow)\b/i, "website speed"],
  [/\b(design|ui|ux)\b/i, "design"],
  [/\b(hosting|domain)\b/i, "hosting"],
];

export function extractBlogTopic(message: string): string | undefined {
  return BLOG_TOPICS.find(([pattern]) => pattern.test(message))?.[1];
}

/* ---------- main analysis ---------- */

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function analyzeMessage(
  rawMessage: string,
  context: AMIConversationContext = {},
): MessageAnalysis {
  const correctedMessage = correctSpelling(rawMessage);
  const words = wordCount(correctedMessage);

  let intent = detectAMIIntent(correctedMessage);
  const all = detectAllAMIIntents(correctedMessage);

  const selectedProject = context.selectedProjectSlug || context.projectSlug;
  const selectedService = context.selectedServiceSlug || context.serviceSlug;
  const selectedBlog = context.selectedBlogSlug;

  const referencing = REFERENCE.test(correctedMessage);
  let isFollowUp = false;
  let ambiguous = false;

  const lastTopic = context.lastTopic as LastTopic | undefined;

  const portfolioWanted =
    intent === "PROJECT_DISCOVERY" ||
    intent === "PROJECT_DETAILS" ||
    MORE_REQUEST.test(correctedMessage);

  const portfolio = portfolioWanted
    ? parsePortfolioRequest(correctedMessage, context)
    : undefined;

  /* "show me more" / "aur dikhao" continue the last collection. */
  if (MORE_REQUEST.test(correctedMessage)) {
    if (lastTopic === "blogs" || lastTopic === "blog") {
      intent = "BLOG";
      isFollowUp = true;
    } else if (lastTopic === "projects" || lastTopic === "project") {
      intent = "PROJECT_DISCOVERY";
      isFollowUp = true;
    }
  }

  /* Short yes / haan answers continue whatever was asked. */
  if (
    AFFIRMATION.test(correctedMessage.trim()) &&
    (context.lastQuestion || context.lastIntent)
  ) {
    isFollowUp = true;
    intent = context.lastIntent && context.lastIntent !== "GREETING" ? context.lastIntent : "START_PROJECT";
  }

  /* An answer to AMI's own question ("A restaurant.") is not a new topic. */
  if (
    (intent === "UNKNOWN" || intent === "GENERAL") &&
    words <= 14 &&
    (context.lastQuestion || context.conversationStage)
  ) {
    isFollowUp = true;
    intent =
      context.conversationStage && context.conversationStage !== "DISCOVERY"
        ? "START_PROJECT"
        : context.lastIntent && context.lastIntent !== "GREETING"
          ? context.lastIntent
          : "START_PROJECT";
  }

  /* Project attribute questions about the project we just discussed. */
  if (
    selectedProject &&
    (referencing || /\bproject\b/i.test(correctedMessage)) &&
    PROJECT_ATTRIBUTE.test(correctedMessage) &&
    ["SERVICE_DETAILS", "GENERAL", "UNKNOWN", "PROJECT_DISCOVERY", "FAQ"].includes(intent) &&
    !/\b(service|package|plan)\b/i.test(correctedMessage)
  ) {
    intent = "PROJECT_DETAILS";
    isFollowUp = true;
  }

  /* "Explain this article" / "isse samjhao" after a blog. */
  if (
    selectedBlog &&
    (lastTopic === "blog" || lastTopic === "blogs") &&
    /\b(explain|summar|samjhao|summary|kya likha|about this|is article|is blog|isse)\b/i.test(correctedMessage)
  ) {
    intent = "BLOG";
    isFollowUp = true;
  }

  /* "Thoda detail mein samjhao" continues the last topic. */
  if (
    /\b(detail|details|samjhao|explain more|thoda aur|more detail)\b/i.test(correctedMessage) &&
    words <= 8 &&
    (intent === "UNKNOWN" || intent === "GENERAL" || intent === "SERVICE_DETAILS")
  ) {
    isFollowUp = true;

    if (lastTopic === "project" && selectedProject) intent = "PROJECT_DETAILS";
    else if (lastTopic === "blog" && selectedBlog) intent = "BLOG";
    else if (selectedService) intent = "SERVICE_DETAILS";
  }

  /* "Iska price?" — which "this"? Ask when both are open and nothing decides. */
  if (intent === "PRICING" && referencing && words <= 6) {
    isFollowUp = true;

    if (selectedProject && selectedService && !lastTopic) {
      ambiguous = true;
    }
  }

  /* "Can you make something similar for my business?" */
  if (
    selectedProject &&
    /\b(something (?:similar|like)|similar to|aisa hi|jaisa)\b/i.test(correctedMessage)
  ) {
    intent = "START_PROJECT";
    isFollowUp = true;
  }

  const refersToProject =
    Boolean(selectedProject) &&
    (intent === "PROJECT_DETAILS" ||
      (referencing && (lastTopic === "project" || /\bproject\b/i.test(correctedMessage))));

  const refersToService =
    Boolean(selectedService) &&
    referencing &&
    lastTopic !== "project" &&
    lastTopic !== "blog";

  const refersToBlog =
    Boolean(selectedBlog) && referencing && (lastTopic === "blog" || intent === "BLOG");

  const secondaryIntents = all.filter((item) => item !== intent);

  return {
    intent,
    secondaryIntents,
    correctedMessage,
    isFollowUp,
    refersToProject,
    refersToService,
    refersToBlog,
    portfolio: intent === "PROJECT_DISCOVERY" ? portfolio : undefined,
    blogTopic: intent === "BLOG" ? extractBlogTopic(correctedMessage) ?? context.blogTopic : undefined,
    wantsLatestBlog: /\b(latest|newest|recent|new)\b/i.test(correctedMessage),
    ambiguous,
  };
}
