import type {
  AMIConversationContext,
  AMIConversationStage,
  AMIIntent,
  AMILeadProfile,
  AMIMessage,
} from "./types";

/* =========================================================
   AMI — LEAD PROFILE & QUALIFICATION

   Scoring is deterministic and explainable: every point comes from a
   named factor (see scoreLead). Contact details alone can never make a
   lead look "hot".
========================================================= */

export type { AMILeadProfile } from "./types";

const PROFILE_STRING_FIELDS = [
  "name",
  "companyName",
  "email",
  "phone",
  "location",
  "service",
  "serviceSlug",
  "projectType",
  "industry",
  "businessType",
  "projectDescription",
  "timeline",
  "budget",
  "currentWebsite",
  "preferredContactMethod",
  "preferredStyle",
] as const satisfies readonly (keyof AMILeadProfile)[];

/* =========================================================
   SANITIZATION
========================================================= */

function cleanString(value: unknown, maxLength = 400): string | undefined {
  if (typeof value !== "string") return undefined;

  const cleaned = value.trim().slice(0, maxLength);

  return cleaned || undefined;
}

function cleanStringArray(value: unknown, maxItems = 15): string[] | undefined {
  if (!Array.isArray(value)) return undefined;

  const items = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, 150))
    .filter(Boolean)
    .slice(0, maxItems);

  return items.length > 0 ? items : undefined;
}

function cleanProfile(profile: Partial<AMILeadProfile>): AMILeadProfile {
  const result: AMILeadProfile = {};

  for (const field of PROFILE_STRING_FIELDS) {
    const value = cleanString(profile[field]);

    if (value) Object.assign(result, { [field]: value });
  }

  const requiredPages = cleanStringArray(profile.requiredPages);
  const requiredFeatures = cleanStringArray(profile.requiredFeatures);

  if (requiredPages) result.requiredPages = requiredPages;
  if (requiredFeatures) result.requiredFeatures = requiredFeatures;

  if (typeof profile.privacyConsent === "boolean") {
    result.privacyConsent = profile.privacyConsent;
  }

  if (
    typeof profile.qualificationScore === "number" &&
    Number.isFinite(profile.qualificationScore)
  ) {
    result.qualificationScore = Math.max(
      0,
      Math.min(100, Math.round(profile.qualificationScore)),
    );
  }

  return result;
}

/**
 * Newer information replaces older information; known values are kept
 * when the patch does not mention them.
 */
function mergeProfiles(
  current: Partial<AMILeadProfile>,
  patch: Partial<AMILeadProfile>,
): AMILeadProfile {
  return cleanProfile({ ...current, ...cleanProfile(patch) });
}

function fillMissingProfile(
  current: AMILeadProfile,
  patch: Partial<AMILeadProfile>,
): AMILeadProfile {
  const cleanedPatch = cleanProfile(patch);
  const result: AMILeadProfile = { ...current };

  for (const field of PROFILE_STRING_FIELDS) {
    if (!result[field] && cleanedPatch[field]) {
      Object.assign(result, { [field]: cleanedPatch[field] });
    }
  }

  if (!result.requiredPages && cleanedPatch.requiredPages) {
    result.requiredPages = cleanedPatch.requiredPages;
  }

  if (!result.requiredFeatures && cleanedPatch.requiredFeatures) {
    result.requiredFeatures = cleanedPatch.requiredFeatures;
  }

  return cleanProfile(result);
}

/* =========================================================
   CONTACT SIGNAL EXTRACTION
========================================================= */

const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;

const KNOWN_TLDS =
  "com|in|org|net|co|io|app|dev|au|uk|store|shop|online|site|xyz|info|biz|me|ai|co\\.in|com\\.au|co\\.uk|org\\.in|net\\.in";

const WEBSITE_PATTERN = new RegExp(
  `(?:\\bhttps?:\\/\\/[a-z0-9-]+(?:\\.[a-z0-9-]+)+(?:\\/[^\\s]*)?)|(?:\\bwww\\.[a-z0-9-]+(?:\\.[a-z0-9-]+)+(?:\\/[^\\s]*)?)|(?:\\b[a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.(?:${KNOWN_TLDS})\\b(?:\\/[^\\s]*)?)`,
  "i",
);

export function extractEmail(text: string): string | undefined {
  return text.match(EMAIL_PATTERN)?.[0];
}

export function extractPhone(text: string): string | undefined {
  return text.match(/(?<![\d])(?:\+91[\s-]?)?[6-9]\d{9}(?![\d])/)?.[0];
}

export function extractWebsite(text: string): string | undefined {
  // "aman@gmail.com" must not become the website "gmail.com".
  const withoutEmails = text.replace(
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    " ",
  );

  const website = withoutEmails
    .match(WEBSITE_PATTERN)?.[0]
    ?.replace(/[.,!?;)]+$/, "");

  if (!website || website.includes("@")) return undefined;

  // Technology names such as "next.js" are not websites.
  if (/^(next|node|vue|react|express|nuxt)\.js$/i.test(website)) return undefined;

  return website;
}

export function extractLeadSignals(text: string): Partial<AMILeadProfile> {
  const patch: Partial<AMILeadProfile> = {};

  const email = extractEmail(text);
  const phone = extractPhone(text);
  const website = extractWebsite(text);

  if (email) patch.email = email;
  if (phone) patch.phone = phone;
  if (website) patch.currentWebsite = website;

  return patch;
}

/* =========================================================
   CONTEXT MERGING
========================================================= */

export function mergeLeadContext(
  context: AMIConversationContext | undefined,
  patch: Partial<AMILeadProfile>,
): AMIConversationContext {
  const currentProfile = cleanProfile(context?.leadProfile ?? {});

  return {
    ...context,
    leadProfile: mergeProfiles(currentProfile, patch),
  };
}

export function buildLeadProfileFromConversation(
  messages: AMIMessage[],
  context?: AMIConversationContext,
): AMILeadProfile {
  let profile = cleanProfile(context?.leadProfile ?? {});

  // Newest user message first, so older details never overwrite newer ones.
  for (const message of [...messages].reverse()) {
    if (message.role !== "user") continue;

    profile = fillMissingProfile(profile, extractLeadSignals(message.content));
  }

  return profile;
}

/* =========================================================
   LEAD SCORE (transparent)
========================================================= */

export type LeadScoreFactor = {
  factor: string;
  points: number;
  max: number;
};

export type LeadScore = {
  score: number;
  factors: LeadScoreFactor[];
  capped: boolean;
};

const hasText = (value: unknown): boolean =>
  typeof value === "string" && value.trim().length > 0;

export function scoreLead(
  profile: AMILeadProfile,
  stage: AMIConversationStage = "DISCOVERY",
): LeadScore {
  const features = profile.requiredFeatures?.length ?? 0;
  const pages = profile.requiredPages?.length ?? 0;

  const hasRequirement = hasText(profile.projectType) || hasText(profile.service);
  const hasContact =
    hasText(profile.email) || hasText(profile.phone);

  const factors: LeadScoreFactor[] = [
    { factor: "Clear requirement (project type or service)", points: hasRequirement ? 15 : 0, max: 15 },
    { factor: "Project description", points: hasText(profile.projectDescription) ? 10 : 0, max: 10 },
    { factor: "Business context", points: hasText(profile.businessType) || hasText(profile.industry) || hasText(profile.companyName) ? 10 : 0, max: 10 },
    { factor: "Features and pages", points: features >= 3 ? 10 : features + pages > 0 ? 5 : 0, max: 10 },
    { factor: "Timeline", points: hasText(profile.timeline) ? 10 : 0, max: 10 },
    { factor: "Budget clarity", points: hasText(profile.budget) ? 10 : 0, max: 10 },
    { factor: "Existing website known", points: hasText(profile.currentWebsite) ? 5 : 0, max: 5 },
    { factor: "Service fit", points: hasText(profile.serviceSlug) ? 5 : 0, max: 5 },
    {
      factor: "Decision readiness",
      points: stage === "READY_TO_START" ? 15 : stage === "QUALIFICATION" ? 7 : 0,
      max: 15,
    },
    {
      factor: "Contact availability",
      points: hasText(profile.name) && hasContact ? 10 : hasContact ? 4 : 0,
      max: 10,
    },
  ];

  let score = factors.reduce((sum, item) => sum + item.points, 0);

  // Without a real requirement, contact details cannot make a lead look ready.
  const capped = !hasRequirement && score > 15;

  if (capped) score = 15;

  return { score: Math.min(100, score), factors, capped };
}

export function calculateQualificationScore(
  profile: AMILeadProfile,
  stage: AMIConversationStage = "DISCOVERY",
): number {
  return scoreLead(profile, stage).score;
}

/* =========================================================
   CONVERSATION STAGE
========================================================= */

const START_SIGNALS =
  /\b(start|begin|get started|ready|let'?s (?:go|start|do)|hire|book|go ahead|proceed|shuru|start karna|final karte|karwana hai|banwana hai)\b/i;

export function deriveConversationStage(
  profile: AMILeadProfile,
  options: {
    intent?: AMIIntent;
    message?: string;
    previous?: AMIConversationStage;
  } = {},
): AMIConversationStage {
  const rank: Record<AMIConversationStage, number> = {
    DISCOVERY: 0,
    QUALIFICATION: 1,
    READY_TO_START: 2,
  };

  const hasRequirement = hasText(profile.projectType) || hasText(profile.service);
  const hasShape =
    hasText(profile.businessType) ||
    hasText(profile.industry) ||
    hasText(profile.projectDescription) ||
    (profile.requiredFeatures?.length ?? 0) > 0;

  const wantsToStart =
    options.intent === "START_PROJECT" ||
    (options.message ? START_SIGNALS.test(options.message) : false);

  let next: AMIConversationStage = "DISCOVERY";

  if (hasRequirement || options.intent === "START_PROJECT") {
    next = "QUALIFICATION";
  }

  if (
    hasRequirement &&
    hasShape &&
    wantsToStart &&
    (hasText(profile.timeline) || hasText(profile.budget))
  ) {
    next = "READY_TO_START";
  }

  const previous = options.previous ?? "DISCOVERY";

  return rank[previous] > rank[next] ? previous : next;
}

/* =========================================================
   PROGRESSIVE DISCOVERY
========================================================= */

export type DiscoveryQuestion = {
  field: keyof AMILeadProfile;
  question: string;
};

type Language = "en" | "hi" | "hinglish";

function ask(language: Language, en: string, hinglish: string): string {
  return language === "en" ? en : hinglish;
}

/**
 * Returns the single most useful thing to ask next, or null when enough
 * is known. Never returns something the visitor already told us, and never
 * asks for contact details before the visitor is ready to start.
 */
export function nextDiscoveryQuestion(
  profile: AMILeadProfile,
  stage: AMIConversationStage,
  language: Language = "en",
): DiscoveryQuestion | null {
  const type = (profile.projectType ?? "").toLowerCase();

  if (!hasText(profile.projectType) && !hasText(profile.service)) {
    return {
      field: "projectType",
      question: ask(language, "What would you like to build or improve?", "Aap kya banwana ya improve karwana chahte ho?"),
    };
  }

  if (!hasText(profile.businessType) && !hasText(profile.industry) && !hasText(profile.companyName)) {
    return {
      field: "businessType",
      question: ask(language, "What type of business is it for?", "Ye kis type ke business ke liye hai?"),
    };
  }

  if ((profile.requiredFeatures?.length ?? 0) === 0) {
    if (type.includes("ordering")) {
      return {
        field: "requiredFeatures",
        question: ask(language, "Should customers order from a table QR code, order online for delivery, or both?", "Customers table QR se order karenge, online delivery ke liye, ya dono?"),
      };
    }

    if (type.includes("e-commerce")) {
      return {
        field: "requiredFeatures",
        question: ask(language, "Roughly how many products will you sell, and do you need online payments?", "Lagbhag kitne products bechne hain, aur online payment chahiye?"),
      };
    }

    if (type.includes("seo")) {
      return {
        field: "requiredFeatures",
        question: ask(language, "Which city or area do you want to rank in, and do you already have a website?", "Kis city ya area mein rank karna chahte ho, aur website pehle se hai?"),
      };
    }

    return {
      field: "requiredFeatures",
      question: ask(language, "Which features matter most to you, for example booking, online payments or a product catalogue?", "Aapke liye sabse zaroori features kaunse hain, jaise booking, online payment ya product catalogue?"),
    };
  }

  if (!hasText(profile.currentWebsite)) {
    return {
      field: "currentWebsite",
      question: ask(language, "Do you already have a website, or will this be your first one?", "Aapki website pehle se hai, ya ye pehli hogi?"),
    };
  }

  if (!hasText(profile.timeline)) {
    return {
      field: "timeline",
      question: ask(language, "When would you like to have it live?", "Ye kab tak live chahiye?"),
    };
  }

  if (!hasText(profile.budget) && stage !== "DISCOVERY") {
    return {
      field: "budget",
      question: ask(language, "Do you have an approximate budget in mind? A rough range is enough.", "Koi approximate budget socha hai? Rough range bhi chalega."),
    };
  }

  // Contact details only once the visitor is ready to start.
  if (stage === "READY_TO_START" && !hasText(profile.name)) {
    return {
      field: "name",
      question: ask(language, "What name should Aman use when he gets back to you?", "Aman aapko kis naam se contact kare?"),
    };
  }

  return null;
}

/** Plain-language summary of what is already known, for the model. */
export function summarizeKnownDetails(profile: AMILeadProfile): string[] {
  const lines: string[] = [];
  const add = (label: string, value: unknown) => {
    if (typeof value === "string" && value.trim()) lines.push(`${label}: ${value}`);
  };

  add("Project type", profile.projectType);
  add("Service", profile.service);
  add("Business type", profile.businessType ?? profile.industry);
  add("Business name", profile.companyName);
  add("Location", profile.location);
  add("Existing website", profile.currentWebsite);
  add("Timeline", profile.timeline);
  add("Budget", profile.budget);
  add("Design preference", profile.preferredStyle);

  if (profile.requiredFeatures?.length) {
    lines.push(`Features: ${profile.requiredFeatures.join(", ")}`);
  }

  if (profile.requiredPages?.length) {
    lines.push(`Pages: ${profile.requiredPages.join(", ")}`);
  }

  if (hasText(profile.name)) lines.push("Visitor name is known");
  if (hasText(profile.email) || hasText(profile.phone)) {
    lines.push("Visitor has shared a contact detail (do not repeat it back or ask again)");
  }

  return lines;
}

export function getMissingLeadFields(
  profile: AMILeadProfile,
): Array<keyof AMILeadProfile> {
  const required = [
    "projectType",
    "businessType",
    "projectDescription",
    "timeline",
    "budget",
    "name",
  ] as const;

  return required.filter((field) => {
    if (field === "businessType") {
      return !hasText(profile.businessType) && !hasText(profile.industry);
    }

    return !hasText(profile[field]);
  });
}

export function prepareLeadContext(
  context: AMIConversationContext | undefined,
  messages: AMIMessage[],
): AMIConversationContext {
  const profile = buildLeadProfileFromConversation(messages, context);
  const stage = deriveConversationStage(profile, {
    previous: context?.conversationStage,
  });

  return {
    ...context,
    conversationStage: stage,
    leadProfile: {
      ...profile,
      qualificationScore: calculateQualificationScore(profile, stage),
    },
  };
}
