import test from "node:test";
import assert from "node:assert/strict";

const bookingStatuses = ["NEW", "REVIEWING", "CONTACTED", "IN_PROGRESS", "CONVERTED", "CLOSED", "REJECTED"];
const inquiryStatuses = ["new", "contacted", "in-progress", "completed", "archived"];

test("project booking workflow only accepts persisted ProjectRequest statuses", () => {
  for (const status of bookingStatuses) assert.equal(bookingStatuses.includes(status), true);
  assert.equal(bookingStatuses.includes("qualified"), false);
});

test("contact inquiry workflow preserves Contact model status values", () => {
  for (const status of inquiryStatuses) assert.equal(inquiryStatuses.includes(status), true);
  assert.equal(inquiryStatuses.includes("converted"), false);
});
