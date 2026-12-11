import assert from "node:assert/strict";
import test from "node:test";

import { buildAnalyticsEvent } from "../../lib/analytics/track";

test("builds a GTM dataLayer event with only allow-listed dimensions", () => {
  const event = buildAnalyticsEvent("ami_message_sent", {
    message_length_bucket: "51-150",
    conversation_message_count: 4,
    page_path: "/services/website-development",
    message: "A private message that must not be sent",
    email: "customer@example.com",
    phone: "+911234567890",
  });

  assert.deepEqual(event, {
    event: "ami_message_sent",
    message_length_bucket: "51-150",
    conversation_message_count: 4,
    page_path: "/services/website-development",
  });
});

test("drops invalid values and trims analytics strings", () => {
  const event = buildAnalyticsEvent("navigation_click", {
    link_text: "  View services  ",
    destination_path: "/services",
    page_path: "/",
    email: "private@example.com",
    percent_scrolled: Number.NaN,
  });

  assert.deepEqual(event, {
    event: "navigation_click",
    link_text: "View services",
    destination_path: "/services",
    page_path: "/",
  });
});

test("preserves a boolean offer-claim dimension", () => {
  const event = buildAnalyticsEvent("project_request_submitted", {
    form_type: "project_request",
    page_path: "/start-a-project",
    offer_claimed: true,
    budget_range: "private form value",
  });

  assert.deepEqual(event, {
    event: "project_request_submitted",
    form_type: "project_request",
    page_path: "/start-a-project",
    offer_claimed: true,
  });
});


test("does not enqueue analytics before optional-cookie consent", () => {
  const originalWindow = globalThis.window;
  const queue: Array<Record<string, unknown>> = [];
  const fakeWindow = {
    localStorage: { getItem: () => "rejected" },
    dataLayer: queue,
  };

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: fakeWindow,
  });

  try {
    const { trackEvent } = require("../../lib/analytics/track") as typeof import("../../lib/analytics/track");
    assert.equal(trackEvent("page_view", { page_path: "/" }), false);
    assert.equal(queue.length, 0);
  } finally {
    if (originalWindow) {
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        writable: true,
        value: originalWindow,
      });
    } else {
      delete (globalThis as { window?: Window }).window;
    }
  }
});

test("enqueues analytics after optional-cookie consent", () => {
  const originalWindow = globalThis.window;
  const queue: Array<Record<string, unknown>> = [];
  const fakeWindow = {
    localStorage: { getItem: () => "accepted" },
    dataLayer: queue,
  };

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: fakeWindow,
  });

  try {
    const { trackEvent } = require("../../lib/analytics/track") as typeof import("../../lib/analytics/track");
    assert.equal(trackEvent("ami_open", { page_path: "/" }), true);
    assert.deepEqual(queue, [{ event: "ami_open", page_path: "/" }]);
  } finally {
    if (originalWindow) {
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        writable: true,
        value: originalWindow,
      });
    } else {
      delete (globalThis as { window?: Window }).window;
    }
  }
});
