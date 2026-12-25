import { config } from "dotenv";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { HOME_METADATA, SERVICE_FAQS, SERVICE_METADATA, refreshArticleHtml } from "../lib/content/cms-refresh";
import { serviceQuoteLink } from "../lib/services/quote-link";

config({ path: ".env.local", quiet: true });
const DATABASE = "aman-digital-solutions";
const BACKUPS = "ads_public_cms_refresh_backups";
const COLLECTIONS = ["services", "faqs", "blogs", "offers", "pricingplans", "sitesettings"] as const;
type CollectionName = typeof COLLECTIONS[number];
type Row = mongoose.mongo.Document;
type Field = { path: string; existed: boolean; before?: unknown; after: unknown };
type Change = { collection: CollectionName; sourceId: mongoose.Types.ObjectId; label: string; updatedAt?: Date; fields: Field[] };
const argv = process.argv.slice(2);
const apply = argv.includes("--apply");
const ensureIndexes = argv.includes("--ensure-indexes");
const rollbackId = argv.find(arg => arg.startsWith("--rollback="))?.slice("--rollback=".length);
const dbName = DATABASE;

function get(row: Row, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => value && typeof value === "object" ? (value as Row)[key] : undefined, row);
}

function change(collection: CollectionName, row: Row, values: Record<string, unknown>): Change | null {
  const fields = Object.entries(values).flatMap(([path, after]) => {
    const before = get(row, path);
    return isDeepStrictEqual(before, after) ? [] : [{ path, existed: before !== undefined, before, after }];
  });
  return fields.length ? { collection, sourceId: row._id, label: row.slug ?? "site-settings", updatedAt: row.updatedAt, fields } : null;
}

function compareFields(fields: Field[], mode: "before" | "after") {
  return fields.map(field => ({
    [field.path]: mode === "after" ? { $eq: field.after } : field.existed ? { $eq: field.before } : { $exists: false },
  }));
}

async function main() {
  if (argv.some(arg => arg !== "--apply" && arg !== "--ensure-indexes" && !arg.startsWith("--rollback=")) || (rollbackId && (!apply || ensureIndexes))) {
    throw new Error("Usage: npm run cms:refresh [-- --apply] [--ensure-indexes] or -- --apply --rollback=BATCH_ID");
  }
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI must be configured in the environment or .env.local");
  const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  // Reject credentials pointing at an unintended database, even if authorized.
  if (client.options.dbName !== dbName) throw new Error(`MONGODB_URI must explicitly select ${dbName}`);
  await client.connect();
  try {
    const db = client.db(dbName);
    if (rollbackId) {
      const rows = await db.collection<Change & { batchId: string }>(BACKUPS).find({ batchId: rollbackId }).toArray();
      if (!rows.length) throw new Error("Backup batch not found");
      let restored = 0, conflicts = 0;
      for (const row of rows) {
        if (!COLLECTIONS.includes(row.collection)) throw new Error("Unexpected backup collection");
        // Do not overwrite edits made since this migration.
        const set = Object.fromEntries(row.fields.filter(f => f.existed).map(f => [f.path, f.before]));
        const unset = Object.fromEntries(row.fields.filter(f => !f.existed).map(f => [f.path, ""]));
        const result = await db.collection(row.collection).updateOne(
          { _id: row.sourceId, $and: compareFields(row.fields, "after") },
          { ...(Object.keys(set).length ? { $set: set } : {}), ...(Object.keys(unset).length ? { $unset: unset } : {}), $currentDate: { updatedAt: true } },
        );
        restored += result.modifiedCount;
        conflicts += result.matchedCount === 0 ? 1 : 0;
      }
      console.log({ batchId: rollbackId, restored, conflicts });
      if (conflicts) process.exitCode = 1;
      return;
    }
    const [services, faqs, blogs, offers, plans, settings] = await Promise.all([
      db.collection("services").find({ published: true }, { projection: { slug: 1, image: 1, faqIds: 1, seoTitle: 1, seoDescription: 1, ogTitle: 1, ogDescription: 1, updatedAt: 1 } }).toArray(),
      db.collection("faqs").find({ published: true }, { projection: { slug: 1 } }).toArray(),
      db.collection("blogs").find({ published: true }, { projection: { slug: 1, content: 1, updatedAt: 1 } }).toArray(),
      db.collection("offers").find({ published: true, slug: "get-your-business-online-before-2027" }, { projection: { slug: 1, title: 1, description: 1, ctaLabel: 1, ogTitle: 1, updatedAt: 1 } }).toArray(),
      db.collection("pricingplans").find({ isPublished: true }, { projection: { slug: 1, serviceId: 1, ctaLink: 1, updatedAt: 1 } }).toArray(),
      db.collection("sitesettings").find({}, { projection: { seoTitle: 1, seoDescription: 1, updatedAt: 1 } }).limit(2).toArray(),
    ]);
    if (settings.length !== 1) throw new Error("Expected exactly one site settings document; refusing ambiguous migration");
    const faqMap = new Map(faqs.map(f => [f.slug, f._id]));
    const serviceMap = new Map(services.map(s => [String(s._id), s.slug as string]));
    const changes: Change[] = [];
    const add = (entry: Change | null) => { if (entry) changes.push(entry); };
    for (const service of services) {
      const metadata = SERVICE_METADATA[service.slug];
      const values: Record<string, unknown> = {};
      if (metadata) {
        const [title, description] = metadata;
        values.seoTitle = values.ogTitle = title + " | Aman Digital Solutions";
        values.seoDescription = values.ogDescription = description;
      }
      if (service.slug === "website-development" && service.image?.url && !service.image?.alt?.trim()) {
        values["image.alt"] = "Business website design on desktop and mobile devices";
      }
      const existing = Array.isArray(service.faqIds) ? service.faqIds : [];
      const missing = (SERVICE_FAQS[service.slug] ?? []).map(slug => faqMap.get(slug)).filter(id => id && !existing.some(old => String(old) === String(id)));
      if (missing.length) values.faqIds = [...existing, ...missing];
      add(change("services", service, values));
    }
    for (const blog of blogs) {
      if (typeof blog.content === "string") add(change("blogs", blog, { content: refreshArticleHtml(blog.content) }));
    }
    for (const offer of offers) {
      const values: Record<string, unknown> = {};
      if (offer.title === "Get Your Business Online Before 2027 — Website Development Offer") values.title = "New Year Business Website Offer";
      if (offer.ctaLabel === "Claim Your 2027 Website Offer") values.ctaLabel = "Request Website Offer";
      for (const field of ["description", "ogTitle"] as const) {
        if (typeof offer[field] === "string") values[field] = offer[field].replace(/Get Your Business Online Before 2027/gi, "New Year Business Website Offer").replace(/before 2027/gi, "this New Year");
      }
      add(change("offers", offer, values));
    }
    for (const plan of plans) {
      const slug = serviceMap.get(String(plan.serviceId));
      if (slug && plan.ctaLink === "/start-a-project") add(change("pricingplans", plan, { ctaLink: serviceQuoteLink(plan.ctaLink, slug) }));
    }
    add(change("sitesettings", settings[0], HOME_METADATA));
    console.table(changes.map(row => ({ collection: row.collection, record: row.label, fields: row.fields.map(f => f.path).join(", ") })));
    console.log(`${changes.length} public records would change (${apply ? "apply" : "dry run"}).`);
    if (ensureIndexes) {
      // Inspect only the index definition, never read enquiry documents.
      for (const name of ["contacts", "projectrequests"]) {
        const indexes = await db.collection(name).indexes();
        const existing = indexes.find(index => Object.keys(index.key).length === 1 && index.key.submissionKey === 1);
        if (existing && (!existing.unique || !existing.sparse)) throw new Error(`${name}: conflicting submissionKey index; resolve manually`);
        if (!existing) {
          console.log(`${name}: missing unique sparse submissionKey index`);
          if (apply) await db.collection(name).createIndex({ submissionKey: 1 }, { name: "submissionKey_1", unique: true, sparse: true });
        } else console.log(`${name}: submissionKey index verified`);
      }
    }
    if (!apply || !changes.length) return;
    const batchId = randomUUID();
    // Back up only the exact public fields being changed; no credentials/leads.
    await db.collection(BACKUPS).insertMany(changes.map(row => ({ ...row, batchId, savedAt: new Date() })), { ordered: true });
    console.log(`Backup batch: ${batchId}`);
    let modified = 0, conflicts = 0;
    for (const row of changes) {
      const result = await db.collection(row.collection).updateOne(
        { _id: row.sourceId, ...(row.updatedAt ? { updatedAt: row.updatedAt } : {}), $and: compareFields(row.fields, "before") },
        { $set: Object.fromEntries(row.fields.map(f => [f.path, f.after])), $currentDate: { updatedAt: true } },
      );
      modified += result.modifiedCount;
      conflicts += result.matchedCount === 0 ? 1 : 0;
    }
    console.log({ batchId, modified, conflicts });
    if (conflicts) process.exitCode = 1;
  } finally {
    await client.close();
  }
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Migration failed"); process.exitCode = 1; });
