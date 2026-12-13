/*
 * Project classification
 * ----------------------
 * Tells AMI (and the UI) whether a portfolio entry is real client work,
 * an internal demo, or a concept. The value is stored on the Project
 * document in the optional `classification` field.
 *
 * Rules:
 *  - Only an explicit, valid value on the record is trusted.
 *  - A record without the field is NOT assumed to be client work.
 *  - For the records the owner has personally confirmed (see
 *    OWNER_CONFIRMED below) a documented fallback is used until the
 *    field is set in the admin panel. Anything else is "UNVERIFIED".
 */

export const PROJECT_CLASSIFICATIONS = [
  "CLIENT_PROJECT",
  "INTERNAL_DEMO",
  "CONCEPT",
] as const;

export type ProjectClassification = (typeof PROJECT_CLASSIFICATIONS)[number];

export type ResolvedClassification = ProjectClassification | "UNVERIFIED";

export type ClassificationSource = "record" | "owner-confirmed" | "none";

export const CLASSIFICATION_LABELS: Record<ResolvedClassification, string> = {
  CLIENT_PROJECT: "Client project",
  INTERNAL_DEMO: "Internal demo",
  CONCEPT: "Concept project",
  UNVERIFIED: "Classification not verified",
};

export const CLASSIFICATION_DESCRIPTIONS: Record<ResolvedClassification, string> = {
  CLIENT_PROJECT: "Built for a real client.",
  INTERNAL_DEMO:
    "A self-initiated demo by Aman Digital Solutions, not a paid client deployment.",
  CONCEPT:
    "A concept design project, not a delivered client project.",
  UNVERIFIED: "",
};

/*
 * Owner-confirmed titles (stated by the founder, December 2026).
 * Used ONLY when a record has no classification value of its own.
 * Matching is by normalised title so it never touches the database.
 * Once the field is set in the admin panel for these records this map
 * can be deleted.
 */
const OWNER_CONFIRMED: Array<{
  match: RegExp;
  value: ProjectClassification;
}> = [
  { match: /\bmechanic near you\b/, value: "CLIENT_PROJECT" },
  { match: /\bcar battery services australia\b/, value: "CLIENT_PROJECT" },
  { match: /\bmusafir diaries\b/, value: "CLIENT_PROJECT" },
  { match: /\baarav gift gallery\b/, value: "CLIENT_PROJECT" },
  { match: /\bgr pest control\b/, value: "CLIENT_PROJECT" },
  { match: /\baltitude escapes\b/, value: "CONCEPT" },
  { match: /\bveloura bakery\b/, value: "CONCEPT" },
  {
    match: /\b(digital menu|restaurant ordering|qr (menu|ordering))\b/,
    value: "INTERNAL_DEMO",
  },
];

export function parseClassification(
  value: unknown,
): ProjectClassification | undefined {
  if (typeof value !== "string") return undefined;

  const normalized = value.trim().toUpperCase().replace(/[\s-]+/g, "_");

  return (PROJECT_CLASSIFICATIONS as readonly string[]).includes(normalized)
    ? (normalized as ProjectClassification)
    : undefined;
}

function normalizeTitle(title: unknown): string {
  return typeof title === "string"
    ? title.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim()
    : "";
}

export function resolveProjectClassification(record: {
  classification?: unknown;
  title?: unknown;
}): {
  value: ResolvedClassification;
  source: ClassificationSource;
  label: string;
  verified: boolean;
} {
  const explicit = parseClassification(record.classification);

  if (explicit) {
    return {
      value: explicit,
      source: "record",
      label: CLASSIFICATION_LABELS[explicit],
      verified: true,
    };
  }

  const title = normalizeTitle(record.title);
  const confirmed = OWNER_CONFIRMED.find((entry) => entry.match.test(title));

  if (confirmed) {
    return {
      value: confirmed.value,
      source: "owner-confirmed",
      label: CLASSIFICATION_LABELS[confirmed.value],
      verified: true,
    };
  }

  return {
    value: "UNVERIFIED",
    source: "none",
    label: CLASSIFICATION_LABELS.UNVERIFIED,
    verified: false,
  };
}

/** True only for work that is confirmed to be for a real client. */
export function isClientWork(value: unknown): boolean {
  return parseClassification(value) === "CLIENT_PROJECT";
}
