import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { analyzeMessage, correctSpelling, extractBlogTopic } from "../../lib/ami/understanding";
import type { AMIConversationContext } from "../../lib/ami/types";

const intentOf = (message: string, context: AMIConversationContext = {}) =>
  analyzeMessage(message, context).intent;

const projectContext: AMIConversationContext = {
  selectedProjectSlug: "mechanic-near-you",
  selectedServiceSlug: "website-development",
  lastTopic: "project",
  lastIntent: "PROJECT_DETAILS",
};

describe("intent: English", () => {
  it("understands common questions", () => {
    assert.equal(intentOf("hi"), "GREETING");
    assert.equal(intentOf("What services do you offer?"), "SERVICE_DISCOVERY");
    assert.equal(intentOf("How much does a website cost?"), "PRICING");
    assert.equal(intentOf("Show me your work"), "PROJECT_DISCOVERY");
    assert.equal(intentOf("Any offers running?"), "OFFER");
    assert.equal(intentOf("What are your payment terms?"), "POLICY");
    assert.equal(intentOf("Contact details"), "CONTACT");
  });

  it("does not let the word 'offer' override a services question", () => {
    assert.equal(intentOf("what do you offer"), "SERVICE_DISCOVERY");
  });
});

describe("intent: Hinglish and Hindi", () => {
  it("understands Roman-script Hindi", () => {
    assert.equal(intentOf("Bhai saare projects dikha"), "PROJECT_DISCOVERY");
    assert.equal(intentOf("Apne projects dikhao"), "PROJECT_DISCOVERY");
    assert.equal(intentOf("Portfolio bhejo"), "PROJECT_DISCOVERY");
    assert.equal(intentOf("Mujhe website banwani hai"), "START_PROJECT");
    assert.equal(intentOf("Kitna charge karoge?"), "PRICING");
    assert.equal(intentOf("SEO bhi karte ho?"), "SERVICE_DISCOVERY");
  });

  it("handles a mixed Hinglish question without dropping the second part", () => {
    const result = analyzeMessage("Website banani hai aur kitna charge karoge?");

    assert.equal(result.intent, "PRICING");
    assert.ok(result.secondaryIntents.includes("START_PROJECT"));
  });
});

describe("intent: typos and informal language", () => {
  it("corrects common spelling mistakes", () => {
    assert.equal(correctSpelling("pricng of websit"), "pricing of website");
    assert.equal(correctSpelling("show me porjects"), "show me projects");
    assert.equal(correctSpelling("resturant"), "restaurant");
  });

  it("does not corrupt ordinary words", () => {
    assert.equal(correctSpelling("our process is simple"), "our process is simple");
    assert.equal(correctSpelling("I need content for my site"), "I need content for my site");
  });

  it("understands messages with typos", () => {
    assert.equal(intentOf("pricng kya hai"), "PRICING");
    assert.equal(intentOf("show me ur porjects"), "PROJECT_DISCOVERY");
  });
});

describe("intent: portfolio requests", () => {
  it("returns one project for 'best' and a paged list for 'all'", () => {
    assert.equal(analyzeMessage("Which is your best project?").portfolio?.mode, "TOP");
    assert.equal(analyzeMessage("Show me your top project").portfolio?.mode, "TOP");
    assert.equal(analyzeMessage("Saare projects ek baar bhejo").portfolio?.mode, "ALL");
    assert.equal(analyzeMessage("Give me your complete portfolio").portfolio?.mode, "ALL");
    assert.equal(analyzeMessage("What websites have you built?").portfolio?.mode, "DEFAULT");
  });

  it("filters by topic and by classification", () => {
    const restaurant = analyzeMessage("Any restaurant projects?");

    assert.equal(restaurant.portfolio?.mode, "FILTER");
    assert.equal(restaurant.portfolio?.filter, "restaurant");

    const australia = analyzeMessage("Show me Australian client projects.");

    assert.equal(australia.portfolio?.filter, "australia");
    assert.equal(australia.portfolio?.classification, "CLIENT_PROJECT");

    assert.equal(analyzeMessage("show your concept projects").portfolio?.classification, "CONCEPT");
  });

  it("continues a collection when the visitor says 'show more'", () => {
    const more = analyzeMessage("Show me more", { lastTopic: "projects" });

    assert.equal(more.intent, "PROJECT_DISCOVERY");
    assert.equal(more.portfolio?.mode, "MORE");
    assert.equal(more.isFollowUp, true);

    assert.equal(intentOf("Aur blogs hain?", { lastTopic: "blogs" }), "BLOG");
    assert.equal(intentOf("show me more", { lastTopic: "blogs" }), "BLOG");
    assert.equal(
      analyzeMessage("Show me more blogs", { lastTopic: "blogs", blogTopic: "seo" }).blogTopic,
      "seo",
    );
  });
});

describe("intent: blogs", () => {
  it("detects blog requests and their topic", () => {
    assert.equal(intentOf("Any blogs about SEO?"), "BLOG");
    assert.equal(intentOf("Do you publish articles?"), "BLOG");
    assert.equal(analyzeMessage("Any guides about local SEO?").blogTopic, "local seo");
    assert.equal(extractBlogTopic("blogs about Shimla businesses"), "shimla");
    assert.equal(analyzeMessage("Send me your latest blog").wantsLatestBlog, true);
  });

  it("explains the article that was just shown", () => {
    const result = analyzeMessage("Explain this article", {
      selectedBlogSlug: "seo-guide",
      lastTopic: "blog",
    });

    assert.equal(result.intent, "BLOG");
    assert.equal(result.refersToBlog, true);
  });
});

describe("intent: context-dependent follow-ups", () => {
  it("resolves project attribute questions to the project just discussed", () => {
    assert.equal(intentOf("Ye kis technology se bana hai?", projectContext), "PROJECT_DETAILS");
    assert.equal(intentOf("Iska live link?", projectContext), "PROJECT_DETAILS");
    assert.equal(intentOf("Is project mein kya features hain?", projectContext), "PROJECT_DETAILS");
    assert.equal(intentOf("What technology did you use in that project?", projectContext), "PROJECT_DETAILS");
    assert.equal(analyzeMessage("Iska live link?", projectContext).refersToProject, true);
  });

  it("answers 'is this your own project or a client project?' about the remembered project", () => {
    const result = analyzeMessage("Is this your own project or a client project?", projectContext);

    assert.equal(result.intent, "PROJECT_DETAILS");
    assert.equal(result.portfolio, undefined);
  });

  it("treats a short answer to AMI's question as part of the project discussion", () => {
    const result = analyzeMessage("A restaurant", {
      lastQuestion: "What type of business is this website for?",
      lastIntent: "START_PROJECT",
      conversationStage: "QUALIFICATION",
    });

    assert.equal(result.intent, "START_PROJECT");
    assert.equal(result.isFollowUp, true);
  });

  it("continues the last topic after 'yes' or 'haan'", () => {
    const context = { lastIntent: "PROJECT_DISCOVERY", lastQuestion: "Want to see more?" } as const;

    assert.equal(intentOf("haan", context), "PROJECT_DISCOVERY");
    assert.equal(intentOf("yes please", context), "PROJECT_DISCOVERY");
  });

  it("turns 'make something similar' into a project request when a project is selected", () => {
    assert.equal(intentOf("Can you make something similar for my business?", projectContext), "START_PROJECT");
  });

  it("asks for clarification when 'its price' could mean a project or a service", () => {
    const result = analyzeMessage("Iska price?", {
      selectedProjectSlug: "mechanic-near-you",
      selectedServiceSlug: "website-development",
    });

    assert.equal(result.intent, "PRICING");
    assert.equal(result.ambiguous, true);
  });

  it("does not guess when the topic is clear", () => {
    const result = analyzeMessage("Iska price?", { selectedServiceSlug: "website-development", lastTopic: "service" });

    assert.equal(result.ambiguous, false);
    assert.equal(result.refersToService, true);
  });

  it("is deterministic", () => {
    const a = analyzeMessage("Website banani hai aur kitna charge karoge?");
    const b = analyzeMessage("Website banani hai aur kitna charge karoge?");

    assert.deepEqual(a, b);
  });
});
