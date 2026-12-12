import test from "node:test";
import assert from "node:assert/strict";
import { isContactInquiryStatus, isProjectBookingStatus } from "../../lib/admin/crm-status";

test("project bookings accept only ProjectRequest model statuses", () => {
  for (const status of ["NEW", "REVIEWING", "CONTACTED", "IN_PROGRESS", "CONVERTED", "CLOSED", "REJECTED"]) assert.equal(isProjectBookingStatus(status), true);
  for (const status of ["new", "qualified", "booked", "deleted"]) assert.equal(isProjectBookingStatus(status), false);
});

test("contact inquiries accept only Contact model statuses", () => {
  for (const status of ["new", "contacted", "in-progress", "completed", "archived"]) assert.equal(isContactInquiryStatus(status), true);
  for (const status of ["NEW", "converted", "qualified"]) assert.equal(isContactInquiryStatus(status), false);
});
