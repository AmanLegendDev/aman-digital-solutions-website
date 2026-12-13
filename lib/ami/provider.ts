/*
 * AI provider access
 * ------------------
 * One place for: configuration, the request/retry/fallback policy and
 * parsing of the model's JSON. The network function is injectable so every
 * failure mode (timeout, 429, 500, bad JSON, empty reply) can be tested
 * without a real provider.
 */

export type ProviderConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
  fallbackModel?: string;
};

export type ProviderFailure =
  | "not_configured"
  | "timeout"
  | "cancelled"
  | "rate_limited"
  | "server_error"
  | "network"
  | "bad_response"
  | "empty";

export type ProviderOutcome =
  | { ok: true; content: string; model: string }
  | { ok: false; reason: ProviderFailure };

type EnvLike = Record<string, string | undefined>;

export function getProviderConfig(env: EnvLike = process.env): ProviderConfig | null {
  const apiKey = env.AMI_AI_API_KEY?.trim();
  const rawBaseUrl = env.AMI_AI_BASE_URL?.trim();
  const model = env.AMI_AI_MODEL?.trim();

  if (!apiKey || !rawBaseUrl || !model) return null;

  try {
    const url = new URL(rawBaseUrl);

    const isLocalHttp =
      url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1");

    if (url.protocol !== "https:" && !isLocalHttp) return null;
    if (url.username || url.password || url.search || url.hash) return null;

    const fallbackModel = env.AMI_AI_FALLBACK_MODEL?.trim();

    return {
      apiKey,
      baseUrl: url.toString().replace(/\/+$/, ""),
      model,
      ...(fallbackModel && fallbackModel !== model ? { fallbackModel } : {}),
    };
  } catch {
    return null;
  }
}

/* ---------- parsing ---------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Pulls a JSON object out of plain, fenced or text-wrapped model output. */
export function extractJson(text: string): Record<string, unknown> | null {
  const attempts: string[] = [text.trim()];

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);

  if (fenced) attempts.push(fenced[1].trim());

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start >= 0 && end > start) attempts.push(text.slice(start, end + 1));

  for (const candidate of attempts) {
    try {
      const parsed: unknown = JSON.parse(candidate);

      if (isRecord(parsed)) return parsed;
    } catch {
      // try the next shape
    }
  }

  return null;
}

/**
 * Some providers reject a correct plain-text answer because it is not JSON
 * (HTTP 400, "json_validate_failed") but return the text in
 * `failed_generation`. Wrap it so the visitor still gets the answer.
 */
export function recoverFailedGeneration(errText: string): string | null {
  try {
    const parsed: unknown = JSON.parse(errText);

    if (!isRecord(parsed) || !isRecord(parsed.error)) return null;
    if (parsed.error.code !== "json_validate_failed") return null;

    const text = parsed.error.failed_generation;

    if (typeof text !== "string" || !text.trim()) return null;

    // If the failed text already is a JSON object, keep it as is.
    if (extractJson(text)) return text.trim();

    return JSON.stringify({
      message: text.trim().slice(0, 1800),
      intent: "GENERAL",
      blocks: [],
      actions: [],
      contextPatch: {},
      needsInput: false,
      nextQuestion: null,
    });
  } catch {
    return null;
  }
}

function readContent(body: unknown): string | null {
  if (!isRecord(body) || !Array.isArray(body.choices)) return null;

  const first = body.choices[0];

  if (!isRecord(first) || !isRecord(first.message)) return null;

  const content = first.message.content;

  return typeof content === "string" && content.trim() ? content : null;
}

/* ---------- request policy ---------- */

export type CallOptions = {
  provider: ProviderConfig;
  payload: Record<string, unknown>;
  /** Aborts when the visitor cancels. */
  clientSignal?: AbortSignal;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function logFailure(model: string, status: number | string, code?: string) {
  // Status and model only. Provider bodies can echo visitor text.
  console.error("[AMI] Provider failure:", { model, status, ...(code ? { code } : {}) });
}

/**
 * Policy: primary model, then the fallback model. Each model gets at most
 * one retry, and only for a short rate-limit wait or a 5xx. Never loops.
 */
export async function callAIProvider({
  provider,
  payload,
  clientSignal,
  timeoutMs = 20_000,
  fetchImpl = fetch,
  sleep = defaultSleep,
}: CallOptions): Promise<ProviderOutcome> {
  const models = [provider.model, provider.fallbackModel].filter(
    (model): model is string => Boolean(model),
  );

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onClientAbort = () => controller.abort();

  if (clientSignal?.aborted) {
    clearTimeout(timer);
    return { ok: false, reason: "cancelled" };
  }

  clientSignal?.addEventListener("abort", onClientAbort, { once: true });

  let lastFailure: ProviderFailure = "network";

  try {
    for (const model of models) {
      for (let attempt = 0; attempt < 2; attempt++) {
        let res: Response;

        try {
          res = await fetchImpl(`${provider.baseUrl}/chat/completions`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${provider.apiKey}`,
            },
            body: JSON.stringify({
              ...payload,
              model,
              ...(model.includes("gpt-oss") ? { reasoning_effort: "low" } : {}),
            }),
            signal: controller.signal,
            cache: "no-store",
          });
        } catch (error) {
          if (clientSignal?.aborted) return { ok: false, reason: "cancelled" };

          const aborted =
            controller.signal.aborted ||
            (error instanceof Error && error.name === "AbortError");

          logFailure(model, aborted ? "timeout" : "network");

          // A timeout or dead network will not improve by retrying: stop.
          return { ok: false, reason: aborted ? "timeout" : "network" };
        }

        if (res.ok) {
          let body: unknown;

          try {
            body = await res.json();
          } catch {
            lastFailure = "bad_response";
            logFailure(model, "invalid-json-body");
            break;
          }

          const content = readContent(body);

          if (content) return { ok: true, content, model };

          lastFailure = "empty";
          logFailure(model, "empty-content");
          break;
        }

        const errText = await res.text().catch(() => "");

        if (res.status === 400) {
          const recovered = recoverFailedGeneration(errText);

          if (recovered) return { ok: true, content: recovered, model };
        }

        logFailure(model, res.status);

        if (res.status === 429) {
          lastFailure = "rate_limited";

          const match = errText.match(/try again in ([\d.]+)s/i);
          const waitMs = match ? Math.ceil(parseFloat(match[1]) * 1000) + 200 : 1500;

          if (attempt === 0 && waitMs <= 4000) {
            await sleep(waitMs);
            continue;
          }

          break;
        }

        if (res.status >= 500) {
          lastFailure = "server_error";

          if (attempt === 0) {
            await sleep(400);
            continue;
          }

          break;
        }

        // 4xx other than the cases above: bad key, bad request. Try fallback.
        lastFailure = "bad_response";
        break;
      }
    }

    return { ok: false, reason: lastFailure };
  } finally {
    clearTimeout(timer);
    clientSignal?.removeEventListener("abort", onClientAbort);
  }
}
