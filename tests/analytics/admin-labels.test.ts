import assert from "node:assert/strict";
import test from "node:test";

import { analyticsVisitorLabelSchema } from "../../schemas/analytics-admin.schema";

const visitorId = "550e8400-e29b-41d4-a716-446655440000";

test("accepts and trims an administrator-assigned visitor label", () => {
  const result = analyticsVisitorLabelSchema.safeParse({
    visitorId,
    label: "  Shimla restaurant lead  ",
  });

  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.label, "Shimla restaurant lead");
});

test("rejects email addresses, phone numbers and URLs as visitor labels", () => {
  for (const label of [
    "customer@example.com",
    "Lead name: customer@example.com",
    "+91 98765 43210",
    "https://example.com",
  ]) {
    assert.equal(
      analyticsVisitorLabelSchema.safeParse({ visitorId, label }).success,
      false
    );
  }
});

test("rejects labels longer than 50 characters", () => {
  assert.equal(
    analyticsVisitorLabelSchema.safeParse({
      visitorId,
      label: "x".repeat(51),
    }).success,
    false
  );
});
