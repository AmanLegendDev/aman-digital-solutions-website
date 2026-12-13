export type JsonRequestBodyResult =
  | { ok: true; data: unknown }
  | {
      ok: false;
      status: 400 | 413 | 415;
      error: string;
    };

/**
 * Read and parse a JSON request without trusting Content-Length.
 *
 * The stream is counted as it is consumed, so chunked requests and requests
 * without a Content-Length header are subject to the same byte limit.
 */
export async function readJsonRequestBody(
  request: Request,
  maxBytes: number,
): Promise<JsonRequestBodyResult> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError("maxBytes must be a positive safe integer.");
  }

  const contentType = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    return {
      ok: false,
      status: 415,
      error: "Content-Type must be application/json.",
    };
  }

  const contentLength = request.headers.get("content-length");

  if (contentLength !== null) {
    const normalizedLength = contentLength.trim();

    if (!/^\d+$/.test(normalizedLength)) {
      return {
        ok: false,
        status: 400,
        error: "Invalid Content-Length header.",
      };
    }

    if (Number(normalizedLength) > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: "Request is too large.",
      };
    }
  }

  if (!request.body) {
    return {
      ok: false,
      status: 400,
      error: "Request body is required.",
    };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;
      if (!value) continue;

      totalBytes += value.byteLength;

      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);

        return {
          ok: false,
          status: 413,
          error: "Request is too large.",
        };
      }

      chunks.push(value);
    }

    const bodyBytes = new Uint8Array(totalBytes);
    let offset = 0;

    for (const chunk of chunks) {
      bodyBytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    let bodyText: string;

    try {
      bodyText = new TextDecoder("utf-8", { fatal: true }).decode(bodyBytes);
    } catch {
      return {
        ok: false,
        status: 400,
        error: "Request body must be valid UTF-8.",
      };
    }

    try {
      return {
        ok: true,
        data: JSON.parse(bodyText) as unknown,
      };
    } catch {
      return {
        ok: false,
        status: 400,
        error: "Invalid JSON request body.",
      };
    }
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Unable to read request body.",
    };
  } finally {
    reader.releaseLock();
  }
}
