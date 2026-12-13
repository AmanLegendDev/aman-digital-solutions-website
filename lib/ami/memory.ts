import type {
  AMIConversationContext,
  AMILeadProfile,
} from "./types";

/*
 * Deterministic conversation memory
 * ---------------------------------
 * Pulls requirement details out of what the visitor actually typed, so AMI
 * remembers them without depending on the model to fill `contextPatch`.
 *
 * Rules
 *  - Only the visitor's own words are used. Nothing is inferred or invented.
 *  - A newer value replaces an older one; lists are merged.
 *  - Privacy consent is set ONLY by an explicit consent statement.
 *  - Pure functions, no I/O, so the behaviour is easy to test.
 */

export type MemoryExtraction = {
  /** Top-level conversation context fields. */
  context: Partial<AMIConversationContext>;
  /** Lead profile fields (mirrors the relevant context fields). */
  lead: Partial<AMILeadProfile>;
};

export type VisitorLanguage = "en" | "hi" | "hinglish";

/* ---------- language ---------- */

const HINGLISH_WORDS =
  /\b(hai|hain|kya|kaise|kaisa|kitna|kitne|kitni|mujhe|mere|mera|meri|chahiye|aap|apka|apki|apke|banao|banwani|banani|banana|batao|dikhao|karna|karte|karo|nahi|nahin|bhai|kaun|kahan|wala|wali|iska|iski|isme|usme|uska|wahi|aur|bhi|toh|karunga|chahta|chahti|dukan|paisa|kitna|samjhao|haan|ji)\b/i;

export function detectLanguage(message: string): VisitorLanguage {
  if (/[ऀ-ॿ]/.test(message)) return "hi";
  if (HINGLISH_WORDS.test(message)) return "hinglish";

  return "en";
}

/* ---------- dictionaries ---------- */

const BUSINESS_TYPES: Array<[RegExp, string]> = [
  [/\b(restaurant|resto|cafe|café|dhaba|eatery|food (?:business|outlet|court)|cloud kitchen)\b/i, "restaurant"],
  [/\b(hotel|resort|homestay|guest ?house|lodge)\b/i, "hospitality"],
  [/\b(bakery|bakeries|cake shop|bake shop)\b/i, "bakery"],
  [/\b(gift shop|gift store|gift gallery|birthday shop)\b/i, "gift shop"],
  [/\b(salon|saloon|parlou?r|spa|barber)\b/i, "salon"],
  [/\b(clinic|hospital|doctor|dentist|dental|pharmacy|medical)\b/i, "clinic"],
  [/\b(gym|fitness|yoga)\b/i, "fitness"],
  [/\b(school|coaching|institute|academy|tuition|classes)\b/i, "education"],
  [/\b(travel agency|travel|tour|tours|trekking|tourism)\b/i, "travel"],
  [/\b(mechanic|garage|workshop|car service|auto repair|battery)\b/i, "automotive"],
  [/\b(pest control)\b/i, "pest control"],
  [/\b(real estate|property|builder|realtor)\b/i, "real estate"],
  [/\b(lawyer|advocate|law firm|ca firm|accountant|consultant)\b/i, "professional services"],
  [/\b(photographer|photography|studio)\b/i, "photography"],
  [/\b(clothing|garment|boutique|fashion|apparel)\b/i, "fashion"],
  [/\b(ngo|trust|charity|foundation)\b/i, "non-profit"],
  [/\b(startup|saas)\b/i, "startup"],
  [/\b(shop|store|kirana|dukan|retail|showroom)\b/i, "retail"],
];

const PROJECT_TYPES: Array<[RegExp, string]> = [
  [/\b(qr (?:menu|ordering|order)|table order(?:ing)?|online order(?:ing)?|food order(?:ing)?)\b/i, "Online ordering system"],
  [/\b(e-?commerce|online store|online shop|webshop|sell (?:products )?online)\b/i, "E-commerce website"],
  [/\b(booking (?:website|system|app)|appointment (?:system|booking))\b/i, "Booking website"],
  [/\b(web ?app|web application|dashboard|crm|portal|software|erp)\b/i, "Custom web application"],
  [/\b(redesign|revamp|rebuild|improve my (?:existing )?(?:website|site)|purani website)\b/i, "Website redesign"],
  [/\b(seo|google ranking|rank on google|search ranking)\b/i, "SEO"],
  [/\b(website|web site|site|webpage|banwani|banani)\b/i, "Website"],
];

const FEATURES: Array<[RegExp, string]> = [
  [/\b(online order(?:ing)?|order online|food order(?:ing)?)\b/i, "Online ordering"],
  [/\b(qr (?:menu|code)|digital menu)\b/i, "QR menu"],
  [/\b(table order(?:ing)?|table qr)\b/i, "Table ordering"],
  [/\b(kot|kitchen order)\b/i, "Kitchen order management"],
  [/\b(payment gateway|online payment|razorpay|upi|pay online)\b/i, "Online payments"],
  [/\b(booking|appointment|reservation)s?\b/i, "Booking system"],
  [/\b(whatsapp (?:integration|button|order|chat)|whatsapp pe order)\b/i, "WhatsApp integration"],
  [/\b(admin (?:panel|dashboard)|dashboard|manage (?:orders|products|content))\b/i, "Admin dashboard"],
  [/\b(login|sign ?up|user account|customer account)s?\b/i, "User accounts"],
  [/\b(product (?:catalogue|catalog|listing)|catalogue|catalog)\b/i, "Product catalogue"],
  [/\b(cart|checkout)\b/i, "Cart and checkout"],
  [/\b(blog|articles)\b/i, "Blog"],
  [/\b(multi-?language|hindi and english|bilingual)\b/i, "Multi-language"],
  [/\b(contact form|enquiry form|inquiry form|lead form)\b/i, "Contact form"],
  [/\b(gallery|photo gallery)\b/i, "Gallery"],
  [/\b(delivery tracking|order tracking)\b/i, "Order tracking"],
  [/\b(inventory|stock management)\b/i, "Inventory management"],
];

const PAGES: Array<[RegExp, string]> = [
  [/\bhome ?page\b/i, "Home"],
  [/\babout (?:us )?page\b/i, "About"],
  [/\bservices? page\b/i, "Services"],
  [/\bcontact (?:us )?page\b/i, "Contact"],
  [/\bgallery page\b/i, "Gallery"],
  [/\b(blog page|blog section)\b/i, "Blog"],
  [/\bpricing page\b/i, "Pricing"],
  [/\bmenu page\b/i, "Menu"],
  [/\bproducts? page\b/i, "Products"],
  [/\bportfolio page\b/i, "Portfolio"],
];

const LOCATIONS = [
  "Shimla", "Solan", "Mandi", "Manali", "Kullu", "Dharamshala", "Chandigarh",
  "Delhi", "Mumbai", "Pune", "Bengaluru", "Bangalore", "Hyderabad", "Chennai",
  "Kolkata", "Jaipur", "Lucknow", "Ahmedabad", "Gurgaon", "Gurugram", "Noida",
  "Himachal Pradesh", "Himachal", "Punjab", "Haryana", "India",
  "Australia", "Melbourne", "Sydney", "Brisbane", "Perth", "Dubai", "UK",
  "London", "USA", "Canada",
];

const NAME_STOP_WORDS = new Set([
  "looking", "interested", "planning", "trying", "thinking", "wondering",
  "here", "from", "not", "just", "also", "new", "a", "an", "the", "sure",
  "ready", "fine", "good", "okay", "ok", "in", "with", "building", "starting",
  "owner", "founder", "running", "having", "want", "need", "wanting", "hi",
]);

const STYLE_WORDS = [
  "minimal", "minimalist", "modern", "luxury", "premium", "clean", "colorful",
  "colourful", "dark", "simple", "professional", "elegant", "bold", "playful",
  "classic",
];

/* ---------- small helpers ---------- */

function firstMatch(
  text: string,
  table: Array<[RegExp, string]>,
): string | undefined {
  for (const [pattern, label] of table) {
    if (pattern.test(text)) return label;
  }

  return undefined;
}

function allMatches(text: string, table: Array<[RegExp, string]>): string[] {
  return table.filter(([pattern]) => pattern.test(text)).map(([, label]) => label);
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

function titleCase(value: string): string {
  return value
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function isDurationQuestion(text: string): boolean {
  return /\b(how long|how much time|kitna time|kitne din|kitna samay|kab tak (?:ban|ho))\b/i.test(text);
}

/* ---------- individual extractors ---------- */

export function extractBudget(text: string): string | undefined {
  const hasBudgetWord = /\b(budget|afford|spend|invest|tak|around|approx|approximately|under|within|upto|up to)\b/i.test(text);
  const currency = /(?:₹|\brs\.?|\binr\b)\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lac|lacs|l|thousand)?/i.exec(text);

  if (currency) {
    return formatMoney(currency[1], currency[2]);
  }

  const short = /\b(\d+(?:\.\d+)?)\s*(k|lakh|lac|lacs|thousand)\b/i.exec(text);

  if (short && hasBudgetWord) {
    return formatMoney(short[1], short[2]);
  }

  const bare = /\bbudget\s*(?:is|hai|:)?\s*(?:around|about|approx)?\s*(\d{4,8})\b/i.exec(text);

  if (bare) return formatMoney(bare[1], undefined);

  return undefined;
}

function formatMoney(amount: string, unit?: string): string {
  const numeric = Number(amount.replace(/,/g, ""));

  if (!Number.isFinite(numeric)) return `₹${amount}`;

  const u = (unit ?? "").toLowerCase();
  const multiplier =
    u === "k" || u === "thousand"
      ? 1_000
      : u === "lakh" || u === "lac" || u === "lacs" || u === "l"
        ? 100_000
        : 1;

  return `₹${Math.round(numeric * multiplier).toLocaleString("en-IN")}`;
}

export function extractTimeline(text: string): string | undefined {
  if (isDurationQuestion(text)) return undefined;

  if (/\b(asap|urgent(?:ly)?|immediately|jaldi se jaldi|as soon as possible)\b/i.test(text)) {
    return "As soon as possible";
  }

  const relative = /\b(?:within|in|next|under)\s+(\d+|a|one|two|three|four|five|six)\s*(day|days|week|weeks|month|months)\b/i.exec(text);

  if (relative) return `Within ${relative[1]} ${relative[2]}`.replace(/\bwithin a\b/i, "Within 1");

  const hinglish = /\b(\d+)\s*(din|hafte|haftे|mahine|mahina)\s*(?:mein|me|tak|ke andar)\b/i.exec(text);

  if (hinglish) return `Within ${hinglish[1]} ${hinglish[2]}`;

  if (/\b(next month|agle mahine)\b/i.test(text)) return "Next month";
  if (/\b(next week|agle hafte)\b/i.test(text)) return "Next week";

  const by = /\bby\s+(january|february|march|april|may|june|july|august|september|october|november|december|diwali|new year)\b/i.exec(text);

  if (by) return `By ${titleCase(by[1])}`;

  return undefined;
}

export function extractName(text: string): string | undefined {
  const explicit = /\b(?:my name is|mera naam|mera name|name is|naam hai|this is)\s+([A-Za-z][A-Za-z]{1,20}(?:\s[A-Za-z][A-Za-z]{1,20})?)/i.exec(text);
  const intro = /\b(?:i am|i'm|im)\s+([A-Z][a-z]{1,20}(?:\s[A-Z][a-z]{1,20})?)\b/.exec(text);

  const raw = explicit?.[1] ?? intro?.[1];

  if (!raw) return undefined;

  const words = raw
    .trim()
    .split(/\s+/)
    .filter((word) => !NAME_STOP_WORDS.has(word.toLowerCase()));

  // "mera naam Rahul hai" captures "Rahul hai": drop trailing filler.
  while (words.length > 0 && /^(hai|h|here|and|aur)$/i.test(words[words.length - 1])) {
    words.pop();
  }

  return words.length > 0 ? titleCase(words.slice(0, 2).join(" ")) : undefined;
}

export function extractCompanyName(text: string): string | undefined {
  const match = /\b(?:my (?:business|company|shop|restaurant|brand|store|firm|agency|cafe) (?:is called|is named|name is|is)|business name is|company name is|mere (?:business|company|shop|dukan|brand) ka naam|brand name is)\s+["“]?([A-Za-z0-9][A-Za-z0-9&' .-]{1,50}?)["”]?(?=$|[,.!?]| and | aur | hai\b| in | for )/i.exec(text);

  const value = match?.[1]?.trim();

  if (!value || NAME_STOP_WORDS.has(value.toLowerCase())) return undefined;

  return value;
}

export function extractLocation(text: string): string | undefined {
  for (const place of LOCATIONS) {
    const pattern = new RegExp(`\\b${place.replace(/\s+/g, "\\s+")}\\b`, "i");

    if (pattern.test(text)) return place;
  }

  return undefined;
}

export function extractContactMethod(
  text: string,
): "WHATSAPP" | "PHONE" | "EMAIL" | undefined {
  if (/\b(whatsapp (?:pe|par|me|on)? ?(?:contact|baat|message|reply)|contact (?:me )?on whatsapp|message me on whatsapp|whatsapp karo|whatsapp pe)\b/i.test(text)) {
    return "WHATSAPP";
  }

  if (/\b(call me|phone call|call karo|phone pe baat|give me a call)\b/i.test(text)) {
    return "PHONE";
  }

  if (/\b(email me|mail me|mail karo|email karo|send (?:it )?(?:by|on) email)\b/i.test(text)) {
    return "EMAIL";
  }

  return undefined;
}

export function extractStyle(text: string): string | undefined {
  if (!/\b(design|look|style|theme|feel|layout|colou?rs?)\b/i.test(text)) {
    return undefined;
  }

  const found = STYLE_WORDS.filter((word) =>
    new RegExp(`\\b${word}\\b`, "i").test(text),
  );

  return found.length > 0 ? found.slice(0, 4).join(", ") : undefined;
}

/**
 * Explicit consent only. Giving a phone number, asking to be contacted or
 * simply saying "yes" is NOT consent.
 */
export function hasExplicitPrivacyConsent(text: string): boolean {
  return (
    /\bi (?:hereby )?(?:consent|agree|accept)\b[^.]{0,60}\b(privacy|data|details|information|share|store|stored|contact)\b/i.test(text) ||
    /\bi (?:have )?(?:read and )?(?:accept|agree to) (?:the |your )?(?:privacy policy|terms)\b/i.test(text) ||
    /\b(?:main|mai|mein)\s+(?:privacy policy\s+)?(?:se )?sahmat\s+(?:hoon|hu|hun)\b/i.test(text)
  );
}

function extractExistingWebsiteState(text: string): string | undefined {
  if (/\b(no website|don'?t have a website|do not have a website|first website|pehli website|website nahi hai|abhi website nahi)\b/i.test(text)) {
    return "No website yet";
  }

  if (/\b(already have (?:a |an )?(?:website|site)|existing website|current website|purani website|meri website hai|website hai (?:mere|meri))\b/i.test(text)) {
    return "Has an existing website";
  }

  return undefined;
}

/* ---------- main extraction ---------- */

export function extractMemory(
  message: string,
  current: AMIConversationContext = {},
): MemoryExtraction {
  const text = message.trim().slice(0, 2000);
  const context: Partial<AMIConversationContext> = {};
  const lead: Partial<AMILeadProfile> = {};

  if (!text) return { context, lead };

  const businessType = firstMatch(text, BUSINESS_TYPES);
  const projectType = firstMatch(text, PROJECT_TYPES);
  const features = allMatches(text, FEATURES);
  const pages = allMatches(text, PAGES);
  const budget = extractBudget(text);
  const timeline = extractTimeline(text);
  const name = extractName(text);
  const companyName = extractCompanyName(text);
  const location = extractLocation(text);
  const contactMethod = extractContactMethod(text);
  const style = extractStyle(text);
  const website = extractExistingWebsiteState(text);

  if (businessType) {
    context.businessType = businessType;
    context.industry = businessType;
    lead.businessType = businessType;
    lead.industry = businessType;
  }

  // A generic "website" must not overwrite a more specific project type
  // the visitor already gave ("QR ordering" then "website").
  if (projectType) {
    const keepSpecific =
      projectType === "Website" &&
      current.projectType &&
      current.projectType !== "Website";

    if (!keepSpecific) {
      context.projectType = projectType;
      lead.projectType = projectType;
    }
  }

  if (features.length > 0) {
    const merged = unique([...(current.requiredFeatures ?? []), ...features]).slice(0, 15);

    context.requiredFeatures = merged;
    lead.requiredFeatures = merged;
  }

  if (pages.length > 0) {
    const merged = unique([...(current.requiredPages ?? []), ...pages]).slice(0, 15);

    context.requiredPages = merged;
    lead.requiredPages = merged;
  }

  if (budget) {
    context.budget = budget;
    lead.budget = budget;
  }

  if (timeline) {
    context.timeline = timeline;
    lead.timeline = timeline;
  }

  if (name) {
    context.name = name;
    lead.name = name;
  }

  if (companyName) {
    context.companyName = companyName;
    lead.companyName = companyName;
  }

  if (location) {
    context.location = location;
    lead.location = location;
  }

  if (contactMethod) {
    context.preferredContactMethod = contactMethod;
    lead.preferredContactMethod = contactMethod;
  }

  if (style) {
    context.preferredStyle = style;
    lead.preferredStyle = style;
  }

  if (website) {
    context.currentWebsite = website;
    lead.currentWebsite = website;
  }

  // The visitor's own requirement statement, kept in their words.
  const wordCount = text.split(/\s+/).length;
  const looksLikeRequirement =
    wordCount >= 8 &&
    !text.trim().endsWith("?") &&
    (projectType || features.length > 0) &&
    /\b(need|want|looking|require|chahiye|banwani|banani|build|make|create|develop)\b/i.test(text);

  if (looksLikeRequirement) {
    const description = text.slice(0, 400);

    context.projectDescription = description;
    lead.projectDescription = description;
  }

  if (hasExplicitPrivacyConsent(text)) {
    context.privacyConsent = true;
    lead.privacyConsent = true;
  }

  const language = detectLanguage(text);

  if (language !== "en" || wordCount >= 4) {
    context.language = language;
  }

  return { context, lead };
}
