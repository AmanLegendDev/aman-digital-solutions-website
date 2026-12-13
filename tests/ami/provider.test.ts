import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { callAIProvider, extractJson, getProviderConfig, recoverFailedGeneration } from "../../lib/ami/provider";

const provider = {
  apiKey: "test-key",
  baseUrl: "https://api.example.com/v1",
  model: "primary",
  fallbackModel: "backup",
};

const okBody = (content: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });

const noSleep = async () => {};

function scripted(responses: Array<Response | Error | ((init: RequestInit) => Promise<Response>)>) {
  const calls: Array<{ model: string }> = [];
  let i = 0;

  const fetchImpl = (async (_url: unknown, init: RequestInit) => {
    calls.push({ model: JSON.parse(String(init.body)).model });

    const next = responses[Math.min(i++, responses.length - 1)];

    if (next instanceof Error) throw next;
    if (typeof next === "function") return next(init);

    return next.clone();
  }) as typeof fetch;

  return { fetchImpl, calls };
}

describe("provider configuration", () => {
  it("requires key, URL and model", () => {
    assert.equal(getProviderConfig({}), null);
    assert.equal(getProviderConfig({ AMI_AI_API_KEY: "k", AMI_AI_BASE_URL: "https://x.com/v1" }), null);
  });

  it("accepts https and rejects unsafe URLs", () => {
    const base = { AMI_AI_API_KEY: "k", AMI_AI_MODEL: "m" };

    assert.ok(getProviderConfig({ ...base, AMI_AI_BASE_URL: "https://api.example.com/v1/" }));
    assert.equal(getProviderConfig({ ...base, AMI_AI_BASE_URL: "http://api.example.com/v1" }), null);
    assert.equal(getProviderConfig({ ...base, AMI_AI_BASE_URL: "https://user:pw@api.example.com" }), null);
    assert.equal(getProviderConfig({ ...base, AMI_AI_BASE_URL: "https://api.example.com?x=1" }), null);
    assert.ok(getProviderConfig({ ...base, AMI_AI_BASE_URL: "http://localhost:11434/v1" }));
  });

  it("ignores a fallback model equal to the primary", () => {
    const config = getProviderConfig({
      AMI_AI_API_KEY: "k", AMI_AI_MODEL: "m", AMI_AI_BASE_URL: "https://x.com/v1", AMI_AI_FALLBACK_MODEL: "m",
    });

    assert.equal(config?.fallbackModel, undefined);
  });
});

describe("JSON recovery", () => {
  it("parses plain, fenced and text-wrapped JSON", () => {
    assert.deepEqual(extractJson('{"a":1}'), { a: 1 });
    assert.deepEqual(extractJson('```json\n{"a":2}\n```'), { a: 2 });
    assert.deepEqual(extractJson('Here you go: {"a":3} hope it helps'), { a: 3 });
  });

  it("returns null for invalid or non-object JSON", () => {
    assert.equal(extractJson("not json at all"), null);
    assert.equal(extractJson("[1,2,3]"), null);
    assert.equal(extractJson(""), null);
  });

  it("turns a json_validate_failed error into a usable reply", () => {
    const err = JSON.stringify({ error: { code: "json_validate_failed", failed_generation: "Hello there" } });
    const recovered = recoverFailedGeneration(err);

    assert.equal(JSON.parse(recovered ?? "{}").message, "Hello there");
    assert.equal(recoverFailedGeneration(JSON.stringify({ error: { code: "other" } })), null);
    assert.equal(recoverFailedGeneration("not json"), null);
  });
});

describe("provider failures", () => {
  it("returns content on success", async () => {
    const { fetchImpl } = scripted([okBody('{"message":"hi"}')]);
    const result = await callAIProvider({ provider, payload: {}, fetchImpl, sleep: noSleep });

    assert.deepEqual(result, { ok: true, content: '{"message":"hi"}', model: "primary" });
  });

  it("retries once after a 429 then succeeds", async () => {
    const { fetchImpl, calls } = scripted([
      new Response("try again in 0.5s", { status: 429 }),
      okBody("{}"),
    ]);
    const result = await callAIProvider({ provider, payload: {}, fetchImpl, sleep: noSleep });

    assert.equal(result.ok, true);
    assert.equal(calls.length, 2);
  });

  it("switches to the fallback model on a persistent 429, and gives up after that", async () => {
    const { fetchImpl, calls } = scripted([new Response("rate limited", { status: 429 })]);
    const result = await callAIProvider({ provider, payload: {}, fetchImpl, sleep: noSleep });

    assert.deepEqual(result, { ok: false, reason: "rate_limited" });
    assert.deepEqual(calls.map((c) => c.model), ["primary", "primary", "backup", "backup"]);
  });

  it("falls back to the second model after a 500", async () => {
    const { fetchImpl, calls } = scripted([
      new Response("boom", { status: 500 }),
      new Response("boom", { status: 500 }),
      okBody('{"message":"from backup"}'),
    ]);
    const result = await callAIProvider({ provider, payload: {}, fetchImpl, sleep: noSleep });

    assert.equal(result.ok && result.model, "backup");
    assert.equal(calls.length, 3);
  });

  it("reports a server error when every attempt fails", async () => {
    const { fetchImpl } = scripted([new Response("boom", { status: 503 })]);
    const result = await callAIProvider({ provider, payload: {}, fetchImpl, sleep: noSleep });

    assert.deepEqual(result, { ok: false, reason: "server_error" });
  });

  it("times out instead of hanging, and does not retry a timeout", async () => {
    const { fetchImpl, calls } = scripted([
      (init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
        }),
    ]);

    const result = await callAIProvider({ provider, payload: {}, fetchImpl, sleep: noSleep, timeoutMs: 30 });

    assert.deepEqual(result, { ok: false, reason: "timeout" });
    assert.equal(calls.length, 1);
  });

  it("reports a cancelled request when the visitor aborts", async () => {
    const controller = new AbortController();
    const { fetchImpl } = scripted([
      (init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
          setTimeout(() => controller.abort(), 5);
        }),
    ]);

    const result = await callAIProvider({
      provider, payload: {}, fetchImpl, sleep: noSleep, clientSignal: controller.signal, timeoutMs: 1000,
    });

    assert.deepEqual(result, { ok: false, reason: "cancelled" });
  });

  it("handles a network failure", async () => {
    const { fetchImpl } = scripted([new Error("ECONNRESET")]);
    const result = await callAIProvider({ provider, payload: {}, fetchImpl, sleep: noSleep });

    assert.deepEqual(result, { ok: false, reason: "network" });
  });

  it("treats an empty reply as a failure and tries the fallback model", async () => {
    const { fetchImpl, calls } = scripted([okBody("   "), okBody('{"message":"ok"}')]);
    const result = await callAIProvider({ provider, payload: {}, fetchImpl, sleep: noSleep });

    assert.equal(result.ok, true);
    assert.deepEqual(calls.map((c) => c.model), ["primary", "backup"]);
  });

  it("handles an unexpected response structure", async () => {
    const { fetchImpl } = scripted([new Response(JSON.stringify({ unexpected: true }), { status: 200 })]);
    const result = await callAIProvider({ provider, payload: {}, fetchImpl, sleep: noSleep });

    assert.deepEqual(result, { ok: false, reason: "empty" });
  });

  it("handles a response body that is not JSON", async () => {
    const { fetchImpl } = scripted([new Response("<html>gateway</html>", { status: 200 })]);
    const result = await callAIProvider({ provider, payload: {}, fetchImpl, sleep: noSleep });

    assert.deepEqual(result, { ok: false, reason: "bad_response" });
  });

  it("recovers a json_validate_failed 400 without a second call", async () => {
    const body = JSON.stringify({ error: { code: "json_validate_failed", failed_generation: "Plain answer" } });
    const { fetchImpl, calls } = scripted([new Response(body, { status: 400 })]);
    const result = await callAIProvider({ provider, payload: {}, fetchImpl, sleep: noSleep });

    assert.equal(result.ok, true);
    assert.equal(calls.length, 1);
  });

  it("never sends the API key anywhere except the Authorization header", async () => {
    let seenBody = "";
    const fetchImpl = (async (_url: unknown, init: RequestInit) => {
      seenBody = String(init.body);
      return okBody("{}");
    }) as typeof fetch;

    await callAIProvider({ provider, payload: { messages: [] }, fetchImpl, sleep: noSleep });

    assert.equal(seenBody.includes("test-key"), false);
  });
});
