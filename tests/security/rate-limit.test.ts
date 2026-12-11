import assert from "node:assert/strict";
import test from "node:test";

import {
  checkRateLimit,
  resetRateLimit,
} from "../../lib/security/rate-limit";

function withMockedTime(
  initialTime: number,
  run: (advance: (milliseconds: number) => void) => void,
) {
  const originalNow = Date.now;
  let now = initialTime;

  Date.now = () => now;

  try {
    run((milliseconds) => {
      now += milliseconds;
    });
  } finally {
    Date.now = originalNow;
  }
}

test("allows the configured request count and blocks the next request", () => {
  const key = "test:ami-rate-limit:boundary";

  withMockedTime(10_000, () => {
    assert.deepEqual(checkRateLimit(key, 2, 60_000), {
      limited: false,
      retryAfterSeconds: 0,
    });

    assert.deepEqual(checkRateLimit(key, 2, 60_000), {
      limited: false,
      retryAfterSeconds: 0,
    });

    const blocked = checkRateLimit(key, 2, 60_000);

    assert.equal(blocked.limited, true);
    assert.equal(blocked.retryAfterSeconds, 60);
  });

  resetRateLimit(key);
});

test("blocked attempts do not extend the original rate-limit window", () => {
  const key = "test:ami-rate-limit:no-extension";

  withMockedTime(20_000, (advance) => {
    assert.equal(checkRateLimit(key, 1, 60_000).limited, false);
    assert.equal(checkRateLimit(key, 1, 60_000).limited, true);

    advance(59_000);

    const stillBlocked = checkRateLimit(key, 1, 60_000);
    assert.equal(stillBlocked.limited, true);
    assert.equal(stillBlocked.retryAfterSeconds, 1);

    advance(1_000);

    assert.deepEqual(checkRateLimit(key, 1, 60_000), {
      limited: false,
      retryAfterSeconds: 0,
    });
  });

  resetRateLimit(key);
});

test("keeps rate-limit buckets isolated by key", () => {
  const firstKey = "test:ami-rate-limit:first";
  const secondKey = "test:ami-rate-limit:second";

  withMockedTime(30_000, () => {
    assert.equal(checkRateLimit(firstKey, 1, 60_000).limited, false);
    assert.equal(checkRateLimit(firstKey, 1, 60_000).limited, true);

    assert.deepEqual(checkRateLimit(secondKey, 1, 60_000), {
      limited: false,
      retryAfterSeconds: 0,
    });
  });

  resetRateLimit(firstKey);
  resetRateLimit(secondKey);
});

test("expires requests at the sliding-window boundary", () => {
  const key = "test:ami-rate-limit:expiry";

  withMockedTime(40_000, (advance) => {
    assert.equal(checkRateLimit(key, 1, 1_000).limited, false);

    advance(1_000);

    assert.deepEqual(checkRateLimit(key, 1, 1_000), {
      limited: false,
      retryAfterSeconds: 0,
    });
  });

  resetRateLimit(key);
});
