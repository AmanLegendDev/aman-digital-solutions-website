import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { mergeAMIContext } from "../../lib/ami/context";
import { extractMemory, hasExplicitPrivacyConsent } from "../../lib/ami/memory";
import {
  deriveConversationStage,
  extractLeadSignals,
  nextDiscoveryQuestion,
  scoreLead,
} from "../../lib/ami/lead";
import { analyzeMessage } from "../../lib/ami/understanding";
import { buildTurnState, profileFromContext } from "../../lib/ami/session";
import type { AMIConversationContext } from "../../lib/ami/types";

/** Plays a conversation the way the browser does: send, then merge the patch. */
function play(messages: string[]) {
  let context: AMIConversationContext = {};
  const turns: Array<ReturnType<typeof buildTurnState>> = [];

  for (const message of messages) {
    const analysis = analyzeMessage(message, context);
    const turn = buildTurnState(context, message, analysis.intent);

    turns.push(turn);
    context = mergeAMIContext(context, turn.patch);
    context = mergeAMIContext(context, { lastIntent: analysis.intent });
  }

  return { context, turns };
}

describe("conversation memory", () => {
  it("remembers a restaurant website with ordering across turns", () => {
    const { context, turns } = play([
      "I need a website",
      "A restaurant",
      "I want online ordering too",
    ]);

    const profile = profileFromContext(context);

    assert.equal(profile.businessType, "restaurant");
    assert.ok(profile.requiredFeatures?.includes("Online ordering"));
    // Already known: AMI must not ask for the business type again.
    const next = turns[2].nextQuestion;
    assert.notEqual(next?.field, "businessType");
    assert.notEqual(next?.field, "projectType");
  });

  it("does not ask for details that are already known", () => {
    const { turns } = play([
      "I want an e-commerce website for my gift shop, budget is 50k, need it within 3 weeks",
    ]);

    const profile = turns[0].profile;

    assert.equal(profile.budget, "₹50,000");
    assert.equal(profile.timeline, "Within 3 weeks");

    const asked = nextDiscoveryQuestion(profile, turns[0].stage, "en");

    assert.notEqual(asked?.field, "budget");
    assert.notEqual(asked?.field, "timeline");
    assert.notEqual(asked?.field, "businessType");
  });

  it("replaces older information with newer information", () => {
    const { context } = play([
      "budget is 30k",
      "actually my budget is 80k",
      "I need it by December",
      "make that within 2 weeks",
    ]);

    const profile = profileFromContext(context);

    assert.equal(profile.budget, "₹80,000");
    assert.equal(profile.timeline, "Within 2 weeks");
  });

  it("merges features instead of overwriting them", () => {
    const { context } = play([
      "I want online ordering",
      "also add a blog and WhatsApp integration",
    ]);

    const features = profileFromContext(context).requiredFeatures ?? [];

    assert.ok(features.includes("Online ordering"));
    assert.ok(features.includes("Blog"));
    assert.ok(features.includes("WhatsApp integration"));
  });

  it("keeps unrelated context when one detail changes", () => {
    const { context } = play([
      "I run a restaurant in Shimla",
      "my budget is 40k",
    ]);

    const profile = profileFromContext(context);

    assert.equal(profile.businessType, "restaurant");
    assert.equal(profile.location, "Shimla");
    assert.equal(profile.budget, "₹40,000");
  });

  it("keeps the selected project across turns", () => {
    let context = mergeAMIContext({}, { selectedProjectSlug: "mechanic-near-you", lastTopic: "project" });
    const turn = buildTurnState(context, "what is the budget for something like this", "PRICING");

    context = mergeAMIContext(context, turn.patch);

    assert.equal(context.selectedProjectSlug, "mechanic-near-you");
  });

  it("keeps what the visitor said even if the reply fails", () => {
    const turn = buildTurnState({}, "I need a restaurant website, my number is 9876543210", "START_PROJECT");

    // The patch is what the failure response carries back to the browser.
    assert.equal(turn.patch.phone, "9876543210");
    assert.equal(turn.patch.businessType, "restaurant");
  });

  it("never assumes privacy consent", () => {
    const { context } = play([
      "my name is Rahul and my number is 9876543210",
      "yes please contact me",
      "sure, my email is rahul@example.com",
    ]);

    const profile = profileFromContext(context);

    assert.equal(profile.phone, "9876543210");
    assert.equal(profile.email, "rahul@example.com");
    assert.equal(profile.privacyConsent, undefined);
    assert.notEqual(context.privacyConsent, true);
  });

  it("records consent only from an explicit statement", () => {
    assert.equal(hasExplicitPrivacyConsent("I consent to you storing my details"), true);
    assert.equal(hasExplicitPrivacyConsent("I agree to the privacy policy"), true);
    assert.equal(hasExplicitPrivacyConsent("yes, call me"), false);
    assert.equal(hasExplicitPrivacyConsent("here is my phone 9876543210"), false);
  });

  it("does not treat a duration question as a timeline", () => {
    assert.equal(extractMemory("how long will it take?").context.timeline, undefined);
    assert.equal(extractMemory("kitna time lagega?").context.timeline, undefined);
  });

  it("does not mistake 'I'm looking for' for a name", () => {
    assert.equal(extractMemory("I'm looking for a website").context.name, undefined);
    assert.equal(extractMemory("Mera naam Rahul hai").context.name, "Rahul");
  });

  it("does not treat an email domain or a framework as the visitor's website", () => {
    assert.equal(extractLeadSignals("mail me at aman@gmail.com").currentWebsite, undefined);
    assert.equal(extractLeadSignals("I like next.js").currentWebsite, undefined);
    assert.equal(extractLeadSignals("my site is www.example.com").currentWebsite, "www.example.com");
  });
});

describe("lead qualification", () => {
  it("scores a contact-only lead low", () => {
    const score = scoreLead({ name: "Rahul", phone: "9876543210", email: "r@example.com" }, "DISCOVERY");

    assert.ok(score.score <= 15, `expected <= 15, got ${score.score}`);
    assert.equal(score.capped, false);
  });

  it("caps contact details without any requirement", () => {
    const score = scoreLead(
      { name: "Rahul", phone: "9876543210", timeline: "ASAP", budget: "₹50,000", businessType: "retail" },
      "READY_TO_START",
    );

    assert.ok(score.score <= 15);
    assert.equal(score.capped, true);
  });

  it("scores a partial lead in the middle", () => {
    const score = scoreLead(
      { projectType: "Website", businessType: "restaurant", requiredFeatures: ["Online ordering"] },
      "QUALIFICATION",
    );

    assert.ok(score.score > 20 && score.score < 60, `got ${score.score}`);
  });

  it("scores a complete, ready lead high and explains it", () => {
    const score = scoreLead(
      {
        projectType: "Online ordering system",
        projectDescription: "QR ordering for my restaurant",
        businessType: "restaurant",
        requiredFeatures: ["Online ordering", "QR menu", "Admin dashboard"],
        timeline: "Within 4 weeks",
        budget: "₹60,000",
        currentWebsite: "No website yet",
        serviceSlug: "custom-web-application",
        name: "Rahul",
        email: "r@example.com",
      },
      "READY_TO_START",
    );

    assert.ok(score.score >= 85, `got ${score.score}`);
    assert.equal(score.factors.reduce((s, f) => s + f.points, 0), score.score);
    assert.ok(score.factors.every((f) => f.points <= f.max));
  });

  it("moves through stages without forcing every step", () => {
    assert.equal(deriveConversationStage({}, { intent: "SERVICE_DISCOVERY" }), "DISCOVERY");
    assert.equal(deriveConversationStage({ projectType: "Website" }, { intent: "GENERAL" }), "QUALIFICATION");
    assert.equal(
      deriveConversationStage(
        { projectType: "Website", businessType: "retail", timeline: "ASAP" },
        { intent: "START_PROJECT", message: "I want to get started" },
      ),
      "READY_TO_START",
    );
    // Never goes backwards.
    assert.equal(deriveConversationStage({}, { previous: "READY_TO_START" }), "READY_TO_START");
  });

  it("does not ask for contact details before the visitor is ready", () => {
    const profile = {
      projectType: "Website",
      businessType: "retail",
      requiredFeatures: ["Cart and checkout"],
      currentWebsite: "No website yet",
      timeline: "Next month",
      budget: "₹40,000",
    };

    assert.equal(nextDiscoveryQuestion(profile, "QUALIFICATION", "en"), null);
    assert.equal(nextDiscoveryQuestion(profile, "READY_TO_START", "en")?.field, "name");
  });

  it("asks one question that fits the project type", () => {
    const ordering = nextDiscoveryQuestion(
      { projectType: "Online ordering system", businessType: "restaurant" },
      "QUALIFICATION",
      "en",
    );

    assert.match(ordering?.question ?? "", /QR|table|delivery/i);

    const hinglish = nextDiscoveryQuestion({}, "DISCOVERY", "hinglish");

    assert.match(hinglish?.question ?? "", /Aap|kya/);
  });
});
