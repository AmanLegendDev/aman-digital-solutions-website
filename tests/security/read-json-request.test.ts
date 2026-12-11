import assert from "node:assert/strict";
import test from "node:test";

import { readJsonRequestBody } from "../../lib/security/read-json-request";

const makeRequest = (
  body: string,
  headers: Record<string, string> = {},
) =>
  new Request("https://example.test/api/project-requests", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...headers,
    },
    body,
  });

test("accepts a valid JSON body when Content-Length is absent", async () => {
  const request = makeRequest(JSON.stringify({ fullName: "Aman" }));

  assert.equal(request.headers.get("content-length"), null);

  const result = await readJsonRequestBody(request, 100);

  assert.deepEqual(result, {
    ok: true,
    data: { fullName: "Aman" },
  });
});

test("rejects a body that exceeds the byte limit without Content-Length", async () => {
  const request = makeRequest(
    JSON.stringify({ description: "x".repeat(200) }),
  );

  const result = await readJsonRequestBody(request, 32);

  assert.equal(result.ok, false);

  if (!result.ok) {
    assert.equal(result.status, 413);
    assert.equal(result.error, "Request is too large.");
  }
});

test("rejects an oversized declared Content-Length before reading the body", async () => {
  const request = makeRequest("{}", { "content-length": "2048" });

  const result = await readJsonRequestBody(request, 100);

  assert.equal(result.ok, false);

  if (!result.ok) {
    assert.equal(result.status, 413);
  }
});

test("returns a client error for malformed JSON", async () => {
  const result = await readJsonRequestBody(makeRequest("{"), 100);

  assert.equal(result.ok, false);

  if (!result.ok) {
    assert.equal(result.status, 400);
    assert.equal(result.error, "Invalid JSON request body.");
  }
});

test("rejects non-JSON content types", async () => {
  const request = makeRequest("{}", {
    "content-type": "text/plain",
  });

  const result = await readJsonRequestBody(request, 100);

  assert.equal(result.ok, false);

  if (!result.ok) {
    assert.equal(result.status, 415);
  }
});

test("counts UTF-8 bytes rather than JavaScript characters", async () => {
  const body = JSON.stringify({ value: "🧪" });
  const byteLength = new TextEncoder().encode(body).byteLength;

  const accepted = await readJsonRequestBody(makeRequest(body), byteLength);
  const rejected = await readJsonRequestBody(makeRequest(body), byteLength - 1);

  assert.equal(accepted.ok, true);
  assert.equal(rejected.ok, false);

  if (!rejected.ok) {
    assert.equal(rejected.status, 413);
  }
});
