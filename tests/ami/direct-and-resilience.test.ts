import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { resolveProjectClassification, isClientWork, parseClassification } from "../../lib/ami/classification";
import { buildDirectResponse, type DirectContext } from "../../lib/ami/direct";
import { buildFailureResponse } from "../../lib/ami/fallback";
import { emptyAMIData } from "../../lib/ami/retrieve";
import { createSendGuard } from "../../lib/ami/sendGuard";
import { analyzeMessage } from "../../lib/ami/understanding";
import { buildTurnState } from "../../lib/ami/session";
import { mergeAMIContext } from "../../lib/ami/context";
import type { AMIConversationContext } from "../../lib/ami/types";

/* ---------- classification ---------- */

describe("project classification", () => {
  it("uses the record field when it is set", () => {
    const r = resolveProjectClassification({ title: "Anything", classification: "CONCEPT" });

    assert.equal(r.value, "CONCEPT");
    assert.equal(r.source, "record");
    assert.equal(r.verified, true);
  });

  it("recognises the owner-confirmed projects when the field is missing", () => {
    for (const title of ["Mechanic Near You", "Car Battery Services Australia", "Aarav Gift Gallery"]) {
      assert.equal(resolveProjectClassification({ title }).value, "CLIENT_PROJECT", title);
    }

    for (const title of ["Altitude Escapes", "Veloura Bakery"]) {
      assert.equal(resolveProjectClassification({ title }).value, "CONCEPT", title);
    }

    assert.equal(resolveProjectClassification({ title: "Digital Menu & Restaurant Ordering System" }).value, "INTERNAL_DEMO");

    // The Musafir Diaries is Aman’s own travel website, not a client project.
    // GR Pest Control has not been confirmed as client work in this audit.
    assert.equal(resolveProjectClassification({ title: "The Musafir Diaries" }).value, "UNVERIFIED");
    assert.equal(resolveProjectClassification({ title: "GR Pest Control" }).value, "UNVERIFIED");
  });

  it("never treats an unknown project as client work", () => {
    const r = resolveProjectClassification({ title: "Some New Thing" });

    assert.equal(r.value, "UNVERIFIED");
    assert.equal(r.verified, false);
    assert.equal(isClientWork(r.value), false);
  });

  it("ignores invalid classification values", () => {
    assert.equal(parseClassification("REAL_CLIENT"), undefined);
    assert.equal(parseClassification(42), undefined);
    assert.equal(parseClassification("client project"), "CLIENT_PROJECT");
    assert.equal(resolveProjectClassification({ title: "Zed", classification: "bogus" }).value, "UNVERIFIED");
  });

  it("lets an explicit record value beat the title fallback", () => {
    assert.equal(resolveProjectClassification({ title: "Veloura Bakery", classification: "CLIENT_PROJECT" }).value, "CLIENT_PROJECT");
  });
});

/* ---------- direct answers ---------- */

const project = (title: string, slug: string, classification: string, extra: Record<string, unknown> = {}) => ({
  title, slug, href: `/projects/${slug}`, classification,
  classificationLabel: classification === "CLIENT_PROJECT" ? "Client project" : classification === "CONCEPT" ? "Concept project" : classification === "INTERNAL_DEMO" ? "Internal demo" : "Unverified",
  client: "", shortDescription: `${title} description`, ...extra,
});

const ctx = (over: Partial<DirectContext> = {}): DirectContext => ({
  profile: {}, stage: "DISCOVERY", language: "en", hasProjectContext: false, ...over,
});

const collection = (mode: "TOP" | "ALL" | "MORE" | "FILTER" | "DEFAULT", over = {}) => ({
  mode, total: 8, offset: 0, returned: 1, nextOffset: null as number | null, noMatch: false, ...over,
});

describe("direct project answers", () => {
  it("TOP returns exactly one project and no pagination", () => {
    const data = { ...emptyAMIData(), projects: [project("Mechanic Near You", "mechanic-near-you", "CLIENT_PROJECT")], projectCollection: collection("TOP", { nextOffset: 1 }) };
    const res = buildDirectResponse("PROJECT_DISCOVERY", data, undefined, "show me your best project", ctx());

    assert.ok(res);
    assert.equal(res.blocks.filter((b) => b.type === "project").length, 1);
    assert.equal(res.contextPatch?.selectedProjectSlug, "mechanic-near-you");
  });

  it("ALL gives the first page with a Show more action", () => {
    const projects = ["a", "b", "c", "d"].map((s) => project(`P ${s}`, s, "CLIENT_PROJECT"));
    const data = { ...emptyAMIData(), projects, projectCollection: collection("ALL", { returned: 4, nextOffset: 4 }) };
    const res = buildDirectResponse("PROJECT_DISCOVERY", data, undefined, "show all projects", ctx());

    assert.ok(res);
    assert.equal(res.blocks.length, 4);

    const more = res.actions.find((a) => a.type === "ASK");

    assert.ok(more);
    assert.match(more.label, /4 left/);
    assert.equal(res.contextPatch?.projectOffset, 4);
  });

  it("MORE at the end of the list says so and offers no further paging", () => {
    const data = { ...emptyAMIData(), projects: [project("Last", "last", "CONCEPT")], projectCollection: collection("MORE", { offset: 7, nextOffset: null }) };
    const res = buildDirectResponse("PROJECT_DISCOVERY", data, undefined, "show more", ctx());

    assert.ok(res);
    assert.match(res.message, /last one/);
    assert.equal(res.actions.some((a) => a.type === "ASK"), false);
  });

  it("explains concept and demo cards instead of presenting them as client work", () => {
    const data = { ...emptyAMIData(), projects: [project("Veloura Bakery", "veloura", "CONCEPT", { client: "Fake Client" })], projectCollection: collection("DEFAULT") };
    const res = buildDirectResponse("PROJECT_DISCOVERY", data, undefined, "show projects", ctx());

    assert.ok(res);
    assert.match(res.message, /client project, an internal demo or a concept/);

    const block = res.blocks[0];

    assert.ok(block.type === "project");
    assert.equal(block.classification, "CONCEPT");
  });

  it("is honest when nothing matches a filter", () => {
    const data = { ...emptyAMIData(), projects: [], projectCollection: collection("FILTER", { noMatch: true, filter: "ecommerce", returned: 0 }) };
    const res = buildDirectResponse("PROJECT_DISCOVERY", data, undefined, "ecommerce projects", ctx());

    assert.ok(res);
    assert.equal(res.blocks.length, 0);
    assert.match(res.message, /don't have a published ecommerce project/);
  });

  it("works in Hinglish", () => {
    const data = { ...emptyAMIData(), projects: [project("A", "a", "CLIENT_PROJECT")], projectCollection: collection("TOP") };
    const res = buildDirectResponse("PROJECT_DISCOVERY", data, undefined, "sabse accha project dikhao", ctx({ language: "hinglish" }));

    assert.ok(res);
    assert.match(res.message, /Agar ek hi project/);
  });

  it("returns null without a collection so the AI can answer", () => {
    assert.equal(buildDirectResponse("PROJECT_DISCOVERY", emptyAMIData(), undefined, "x", ctx()), null);
  });
});

describe("direct blog answers", () => {
  it("is honest when there is no matching article", () => {
    const res = buildDirectResponse("BLOG", emptyAMIData(), undefined, "blogs about quantum", ctx());

    assert.ok(res);
    assert.match(res.message, /couldn't find a published article/);
  });

  it("leaves a focused article to the AI summary", () => {
    const data = { ...emptyAMIData(), blogDetail: { title: "T", contentExcerpt: "text" }, blogs: [{ title: "T", slug: "t", href: "/blog/t" }] };

    assert.equal(buildDirectResponse("BLOG", data, undefined, "explain this article", ctx()), null);
  });

  it("returns a real blog card and remembers the selected article", () => {
    const data = { ...emptyAMIData(), blogs: [{ title: "SEO Guide", slug: "seo-guide", href: "/blog/seo-guide", excerpt: "e" }] };
    const res = buildDirectResponse("BLOG", data, undefined, "any blog on seo", ctx());

    assert.ok(res);
    assert.equal(res.blocks[0].type, "blog");
    assert.equal(res.contextPatch?.selectedBlogSlug, "seo-guide");
  });
});

describe("pricing uses what the visitor already said", () => {
  const data = {
    ...emptyAMIData(),
    pricing: [{ source: "pricing-plan", name: "Starter", slug: "starter", price: 25000, currency: "INR", pricingType: "FIXED", href: "/pricing" }],
    services: [{ title: "Website Development", slug: "website-development", href: "/services/website-development", startingPrice: 25000 }],
  };

  it("does not dump the generic price list when a project is being discussed", () => {
    assert.equal(buildDirectResponse("PRICING", data, undefined, "what about the price?", ctx({ hasProjectContext: true })), null);
  });

  it("still answers from the database when the AI is unavailable", () => {
    const res = buildDirectResponse("PRICING", data, undefined, "what about the price?", ctx({ hasProjectContext: true, ignoreContext: true }));

    assert.ok(res);
    assert.ok(res.message.length > 0);
  });
});

/* ---------- failure responses ---------- */

describe("failure fallbacks", () => {
  const kinds = ["timeout", "cancelled", "rate_limited", "server_error", "network", "bad_response", "empty", "not_configured", "retrieval", "rate_limit", "client"] as const;

  it("always returns a non-empty, safe reply with a next step", () => {
    for (const kind of kinds) {
      for (const language of ["en", "hinglish"] as const) {
        const res = buildFailureResponse(kind, { language });

        assert.ok(res.message.length > 20, `${kind}/${language}`);
        assert.ok(res.actions.length > 0, `${kind}/${language}`);
        assert.doesNotMatch(res.message, /api key|stack|undefined|\bnull\b|429|500|openai|groq|token/i, `${kind}/${language}`);
      }
    }
  });

  it("speaks Hinglish when asked", () => {
    const res = buildFailureResponse("timeout", { language: "hinglish" });

    assert.match(res.message, /\b(hai|hain|kar|karo|abhi|dobara|aap|apka|aapka|mein|thoda|nahi|ho)\b/i);
  });

  it("keeps the context patch so nothing is lost on an error", () => {
    const res = buildFailureResponse("server_error", { contextPatch: { businessType: "restaurant" } });

    assert.equal(res.contextPatch?.businessType, "restaurant");
  });

  it("offers pricing actions for a pricing question", () => {
    const res = buildFailureResponse("timeout", { intent: "PRICING" });

    assert.ok(res.actions.some((a) => a.type === "VIEW_PRICING"));
  });
});

/* ---------- duplicate send ---------- */

describe("send guard", () => {
  it("rejects a second send until the first is released", () => {
    const guard = createSendGuard();

    assert.equal(guard.tryAcquire(), true);
    assert.equal(guard.tryAcquire(), false);
    assert.equal(guard.isBusy(), true);
    guard.release();
    assert.equal(guard.isBusy(), false);
    assert.equal(guard.tryAcquire(), true);
  });
});

/* ---------- multi-turn scenario ---------- */

describe("multi-turn conversation", () => {
  it("keeps the restaurant and ordering context through a vague price question", () => {
    let context: AMIConversationContext = {} as AMIConversationContext;

    for (const message of ["I need a website", "A restaurant", "I want online ordering too", "What about the price?"]) {
      const analysis = analyzeMessage(message, context);
      const turn = buildTurnState(context, message, analysis.intent);

      context = mergeAMIContext(context, turn.patch);
    }

    assert.equal(context.businessType, "restaurant");
    assert.ok((context.leadProfile?.requiredFeatures ?? []).some((f) => /order/i.test(f)));
    assert.equal(context.leadProfile?.privacyConsent ?? false, false);
  });

  it("does not ask for contact details this early", () => {
    let context: AMIConversationContext = {} as AMIConversationContext;
    let last = null as ReturnType<typeof buildTurnState> | null;

    for (const message of ["I need a website", "A restaurant"]) {
      const analysis = analyzeMessage(message, context);

      last = buildTurnState(context, message, analysis.intent);
      context = mergeAMIContext(context, last.patch);
    }

    assert.doesNotMatch(`${last?.nextQuestion?.field ?? ""} ${last?.nextQuestion?.question ?? ""}`, /phone|email|whatsapp|contact number/i);
  });
});
