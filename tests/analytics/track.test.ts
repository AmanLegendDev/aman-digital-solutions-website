import assert from "node:assert/strict";
import test from "node:test";

import {
  buildAnalyticsEvent,
  trackEvent,
} from "../../lib/analytics/track";

function withMockWindow(
  storedConsent: string | null,
  callback: (queue: unknown[]) => void,
  storageThrows = false
) {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalFetch = globalThis.fetch;
  const queue: unknown[] = [];
  const localValues = new Map<string, string>();
  const sessionValues = new Map<string, string>();

  if (storedConsent) localValues.set("ads-cookie-consent", storedConsent);

  const storage = (values: Map<string, string>) => ({
    getItem: (key: string) => {
      if (storageThrows) throw new Error("Storage unavailable");
      return values.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (storageThrows) throw new Error("Storage unavailable");
      values.set(key, value);
    },
    removeItem: (key: string) => values.delete(key),
    clear: () => values.clear(),
  });

  const fakeWindow = {
    localStorage: storage(localValues),
    sessionStorage: storage(sessionValues),
    crypto: { randomUUID: () => "123e4567-e89b-42d3-a456-426614174000" },
    location: { pathname: "/", search: "" },
    dataLayer: queue,
  };

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: fakeWindow,
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    writable: true,
    value: { referrer: "" },
  });
  globalThis.fetch = (() => Promise.resolve(new Response(null, { status: 204 }))) as typeof fetch;

  try {
    callback(queue);
  } finally {
    if (originalWindow) {
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        writable: true,
        value: originalWindow,
      });
    } else {
      delete (globalThis as unknown as { window?: Window }).window;
    }
    if (originalDocument) {
      Object.defineProperty(globalThis, "document", {
        configurable: true,
        writable: true,
        value: originalDocument,
      });
    } else {
      delete (globalThis as unknown as { document?: Document }).document;
    }
    globalThis.fetch = originalFetch;
  }
}

function consent(analytics: boolean, advertising: boolean) {
  return JSON.stringify({
    version: 1,
    necessary: true,
    analytics,
    advertising,
  });
}

test("builds a GTM event with only allow-listed dimensions", () => {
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

test("does not forward arbitrary link text that may contain personal data", () => {
  const event = buildAnalyticsEvent("navigation_click", {
    link_text: "Customer name customer@example.com",
    destination_path: "/services",
    page_path: "/",
  });

  assert.deepEqual(event, {
    event: "navigation_click",
    destination_path: "/services",
    page_path: "/",
  });
});

test("drops invalid values and trims analytics strings", () => {
  const event = buildAnalyticsEvent("navigation_click", {
    destination_path: "  /services  ",
    page_path: "/",
    email: "private@example.com",
    percent_scrolled: Number.NaN,
  });

  assert.deepEqual(event, {
    event: "navigation_click",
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

test("builds page engagement events with only measured duration", () => {
  const event = buildAnalyticsEvent("page_engagement", {
    active_seconds: 42,
    page_path: "/services/web-development",
    email: "private@example.com",
  });

  assert.deepEqual(event, {
    event: "page_engagement",
    active_seconds: 42,
    page_path: "/services/web-development",
  });
});

test("allows only the offer tracking dimensions needed by the side offer", () => {
  const event = buildAnalyticsEvent("offer_preview_open", {
    offer_slug: "website-growth",
    placement: "home_side_tab",
    customer_email: "private@example.com",
  });

  assert.deepEqual(event, {
    event: "offer_preview_open",
    offer_slug: "website-growth",
    placement: "home_side_tab",
  });
});

test("does not enqueue analytics when analytics consent is disabled", () => {
  withMockWindow(consent(false, true), (queue) => {
    assert.equal(trackEvent("page_view", { page_path: "/" }), false);
    assert.equal(queue.length, 0);
  });
});

test("does not enqueue analytics when consent is missing", () => {
  withMockWindow(null, (queue) => {
    assert.equal(trackEvent("page_view", { page_path: "/" }), false);
    assert.equal(queue.length, 0);
  });
});

test("does not enqueue analytics for legacy consent values", () => {
  withMockWindow("accepted", (queue) => {
    assert.equal(trackEvent("page_view", { page_path: "/" }), false);
    assert.equal(queue.length, 0);
  });
});

test("fails closed when browser storage cannot be read", () => {
  withMockWindow(null, (queue) => {
    assert.equal(trackEvent("page_view", { page_path: "/" }), false);
    assert.equal(queue.length, 0);
  }, true);
});

test("enqueues analytics when analytics is enabled and advertising is disabled", () => {
  withMockWindow(consent(true, false), (queue) => {
    assert.equal(trackEvent("ami_open", { page_path: "/" }), true);
    assert.equal(queue.length, 3);

    const consentUpdate = Array.from(queue[1] as IArguments);
    assert.deepEqual(consentUpdate, [
      "consent",
      "update",
      {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      },
    ]);

    assert.deepEqual(queue[2], {
      event: "ami_open",
      page_path: "/",
    });
  });
});

test("grants advertising consent only when advertising is enabled", () => {
  withMockWindow(consent(true, true), (queue) => {
    assert.equal(trackEvent("page_view", { page_path: "/" }), true);
    const consentUpdate = Array.from(queue[1] as IArguments);

    assert.deepEqual(consentUpdate, [
      "consent",
      "update",
      {
        analytics_storage: "granted",
        ad_storage: "granted",
        ad_user_data: "granted",
        ad_personalization: "granted",
      },
    ]);
  });
});

test("does not collect private message content or contact details", () => {
  const event = buildAnalyticsEvent("ami_message_sent", {
    message_length_bucket: "51-150",
    conversation_message_count: 2,
    page_path: "/",
    message: "My private message",
    name: "Customer Name",
    email: "customer@example.com",
    phone: "+911234567890",
  });

  assert.deepEqual(event, {
    event: "ami_message_sent",
    message_length_bucket: "51-150",
    conversation_message_count: 2,
    page_path: "/",
  });
});


test("direct Google tag uses gtag event commands rather than GTM objects", () => {
  withMockWindow(consent(true, false), (queue) => {
    Object.assign(window, { __ADS_DIRECT_GA_MODE: true, __ADS_DIRECT_GA_READY: true });
    assert.equal(trackEvent("ami_open", { page_path: "/" }), true);
    assert.deepEqual(Array.from(queue[2] as IArguments), ["event", "ami_open", { page_path: "/" }]);
  });
});

test("direct Google tag queues early events until configured", () => {
  withMockWindow(consent(true, false), (queue) => {
    Object.assign(window, { __ADS_DIRECT_GA_MODE: true, __ADS_DIRECT_GA_READY: false });
    assert.equal(trackEvent("page_view", { page_path: "/" }), true);
    assert.equal(queue.length, 2);
    assert.deepEqual((window as Window & { __ADS_PENDING_GA_EVENTS?: unknown[] }).__ADS_PENDING_GA_EVENTS, [{ event: "page_view", page_path: "/" }]);
  });
});

test("private billing pages cannot enqueue analytics even with consent", () => {
  withMockWindow(consent(true, true), (queue) => {
    Object.assign(window.location, { pathname: "/bill/synthetic-token" });
    assert.equal(trackEvent("page_view", { page_path: "/bill/synthetic-token" }), false);
    assert.equal(queue.length, 0);
  });
});
