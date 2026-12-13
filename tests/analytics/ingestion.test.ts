import assert from "node:assert/strict";
import test from "node:test";

import {
  analyticsEventSchema,
  hasOnlyAllowedAnalyticsProperties,
} from "../../schemas/analytics.schema";

const validEvent = {
  visitorId: "550e8400-e29b-41d4-a716-446655440000",
  sessionId: "550e8400-e29b-41d4-a716-446655440001",
  eventName: "page_view" as const,
  pagePath: "/services/web-development",
};

test("accepts a minimal consented page view payload", () => {
  assert.equal(analyticsEventSchema.safeParse(validEvent).success, true);
});

test("rejects invalid visitor and session identifiers", () => {
  const result = analyticsEventSchema.safeParse({
    ...validEvent,
    visitorId: "not-a-uuid",
  });
  assert.equal(result.success, false);
});

test("rejects page paths containing query strings or fragments", () => {
  assert.equal(
    analyticsEventSchema.safeParse({
      ...validEvent,
      pagePath: "/contact?email=private@example.com",
    }).success,
    false
  );
  assert.equal(
    analyticsEventSchema.safeParse({
      ...validEvent,
      pagePath: "/contact#form",
    }).success,
    false
  );
});

test("rejects unknown payload fields", () => {
  assert.equal(
    analyticsEventSchema.safeParse({
      ...validEvent,
      email: "private@example.com",
    }).success,
    false
  );
});

test("allows only event-specific, approved properties", () => {
  assert.equal(
    hasOnlyAllowedAnalyticsProperties("page_view", { page_title: "Home" }),
    true
  );
  assert.equal(
    hasOnlyAllowedAnalyticsProperties("page_view", { email: "person@example.com" }),
    false
  );
});

test("accepts consented offer engagement events with allow-listed dimensions", () => {
  const result = analyticsEventSchema.safeParse({
    ...validEvent,
    eventName: "offer_preview_open",
    properties: {
      offer_slug: "website-growth",
      placement: "home_side_tab",
    },
  });

  assert.equal(result.success, true);
  assert.equal(
    hasOnlyAllowedAnalyticsProperties("offer_preview_open", {
      offer_slug: "website-growth",
      placement: "home_side_tab",
    }),
    true
  );
  assert.equal(
    hasOnlyAllowedAnalyticsProperties("offer_preview_open", {
      offer_slug: "website-growth",
      email: "private@example.com",
    }),
    false
  );
});

test("rejects oversized property names and values", () => {
  assert.equal(
    analyticsEventSchema.safeParse({
      ...validEvent,
      properties: { ["x".repeat(50)]: "value" },
    }).success,
    false
  );
  assert.equal(
    analyticsEventSchema.safeParse({
      ...validEvent,
      properties: { page_title: "x".repeat(101) },
    }).success,
    false
  );
});

test("accepts page engagement events with numeric active seconds", () => {
  assert.equal(
    analyticsEventSchema.safeParse({
      ...validEvent,
      eventName: "page_engagement",
      properties: { active_seconds: 25 },
    }).success,
    true
  );
});

test("rejects unapproved page engagement properties", () => {
  assert.equal(
    hasOnlyAllowedAnalyticsProperties("page_engagement", { message: "private content" }),
    false
  );
});

test("accepts a unique event ID while preserving backwards-compatible payloads", () => {
  assert.equal(
    analyticsEventSchema.safeParse({
      ...validEvent,
      eventId: "550e8400-e29b-41d4-a716-446655440002",
    }).success,
    true
  );
  assert.equal(
    analyticsEventSchema.safeParse({
      ...validEvent,
      eventId: "not-a-uuid",
    }).success,
    false
  );
});

test("rejects unbounded engagement and non-standard scroll milestones", () => {
  assert.equal(
    hasOnlyAllowedAnalyticsProperties("page_engagement", { active_seconds: 86400 }),
    true
  );
  assert.equal(
    hasOnlyAllowedAnalyticsProperties("page_engagement", { active_seconds: 86401 }),
    false
  );
  assert.equal(
    hasOnlyAllowedAnalyticsProperties("scroll_depth", { percent_scrolled: 63 }),
    false
  );
});
