import { NextRequest, NextResponse } from "next/server";

import { safeAnalyticsPath } from "@/lib/analytics/privacy";
import AnalyticsEvent from "@/models/AnalyticsEvent";
import { connectDB } from "@/lib/db/connect";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { readJsonRequestBody } from "@/lib/security/read-json-request";
import {
  analyticsEventSchema,
  hasOnlyAllowedAnalyticsProperties,
} from "@/schemas/analytics.schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8 * 1024;
const RATE_LIMIT = 60;
const RATE_WINDOW_MS = 60_000;

function safeReferrer(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return url.origin.slice(0, 240);
  } catch {
    return undefined;
  }
}

function cleanUtm(value: string | undefined) {
  const cleaned = value?.replace(/[<>]/g, "").trim().slice(0, 100) || "";
  if (!cleaned || /(?:@|https?:\/\/|\+?\d[\d\s().-]{7,})/.test(cleaned)) {
    return undefined;
  }
  return cleaned;
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const requestOrigin = new URL(request.url).origin;

  // Browser analytics must be same-origin; reject cross-site submissions.
  if (!origin || origin !== requestOrigin) {
    return NextResponse.json({ success: false }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`analytics:ingest:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
  if (limit.limited) {
    return NextResponse.json(
      { success: false, error: "Rate limit exceeded." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const body = await readJsonRequestBody(request, MAX_BODY_BYTES);
  if (!body.ok) {
    return NextResponse.json(
      { success: false, error: body.error },
      { status: body.status }
    );
  }

  const parsed = analyticsEventSchema.safeParse(body.data);
  if (!parsed.success || !hasOnlyAllowedAnalyticsProperties(
    parsed.success ? parsed.data.eventName : "page_view",
    parsed.success ? parsed.data.properties : undefined
  )) {
    return NextResponse.json(
      { success: false, error: "Invalid analytics event." },
      { status: 422 }
    );
  }

  const event = parsed.data;
  const properties = event.properties ?? {};
  const pagePath = safeAnalyticsPath(event.pagePath);
  if (!pagePath || (typeof properties.destination_path === "string" && !safeAnalyticsPath(properties.destination_path))) {
    return NextResponse.json({ success: false, error: "Private or unknown analytics path." }, { status: 422 });
  }

  // Refuse URL-like values in arbitrary dimensions. Only compact, allow-listed
  // metadata is accepted; no form values, message bodies, emails or phone data.
  for (const [key, value] of Object.entries(properties)) {
    if (typeof value === "string" && (
      /(?:@|https?:\/\/|\+?\d[\d\s().-]{7,})/.test(value)
    )) {
      delete properties[key];
    }
  }

  try {
    await connectDB();
    const eventDocument = {
      eventId: event.eventId,
      visitorId: event.visitorId,
      sessionId: event.sessionId,
      eventName: event.eventName,
      pagePath,
      referrer: safeReferrer(event.referrer),
      utm: event.utm ? {
        source: cleanUtm(event.utm.source),
        medium: cleanUtm(event.utm.medium),
        campaign: cleanUtm(event.utm.campaign),
        term: cleanUtm(event.utm.term),
        content: cleanUtm(event.utm.content),
      } : undefined,
      properties,
    };

    if (event.eventId) {
      try {
        await AnalyticsEvent.updateOne(
          { eventId: event.eventId },
          { $setOnInsert: eventDocument },
          { upsert: true, setDefaultsOnInsert: true }
        );
      } catch (error) {
        // A simultaneous retry can race the unique index. Treat an existing
        // event ID as already accepted rather than recording a second event.
        if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) {
          throw error;
        }
      }
    } else {
      await AnalyticsEvent.create(eventDocument);
    }

    return NextResponse.json({ success: true }, { status: 202 });
  } catch (error) {
    console.error("ANALYTICS_INGEST_ERROR:", error);
    return NextResponse.json(
      { success: false, error: "Unable to record analytics event." },
      { status: 503 }
    );
  }
}
