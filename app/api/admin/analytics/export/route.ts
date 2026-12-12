import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/auth";
import { connectDB } from "@/lib/db/connect";
import AnalyticsEvent from "@/models/AnalyticsEvent";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function csv(value: unknown) {
  const text = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  return '"' + text.replace(/"/g, '""') + '"';
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const now = new Date();
  const params = request.nextUrl.searchParams;
  const to = params.get("to") ? new Date(params.get("to")!) : now;
  const requestedFrom = params.get("from") ? new Date(params.get("from")!) : new Date(now.getTime() - 29 * 86400000);
  if (Number.isNaN(to.getTime()) || Number.isNaN(requestedFrom.getTime()) || requestedFrom >= to) {
    return NextResponse.json({ success: false, error: "Invalid date range." }, { status: 400 });
  }
  const from = new Date(Math.max(requestedFrom.getTime(), to.getTime() - 90 * 86400000));

  try {
    await connectDB();
    const cursor = AnalyticsEvent.find({ createdAt: { $gte: from, $lte: to } })
      .sort({ createdAt: 1 })
      .select({ _id: 0, visitorId: 1, sessionId: 1, eventName: 1, pagePath: 1, referrer: 1, utm: 1, properties: 1, createdAt: 1 })
      .lean()
      .cursor();

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        controller.enqueue(encoder.encode("timestamp_utc,visitor_id,session_id,event_name,page_path,referrer,utm_source,utm_medium,utm_campaign,utm_term,utm_content,event_properties\r\n"));
        try {
          for await (const event of cursor) {
            const row = [
              event.createdAt instanceof Date ? event.createdAt.toISOString() : event.createdAt,
              event.visitorId, event.sessionId, event.eventName, event.pagePath, event.referrer,
              event.utm?.source, event.utm?.medium, event.utm?.campaign, event.utm?.term,
              event.utm?.content, event.properties,
            ].map(csv).join(",");
            controller.enqueue(encoder.encode(row + "\r\n"));
          }
          controller.close();
        } catch {
          controller.error(new Error("Analytics export interrupted."));
        } finally {
          await cursor.close();
        }
      },
      async cancel() {
        await cursor.close();
      },
    });

    const filename = "ads-analytics-" + from.toISOString().slice(0, 10) + "-to-" + to.toISOString().slice(0, 10) + ".csv";
    return new NextResponse(stream, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("ADMIN_ANALYTICS_EXPORT_ERROR:", error);
    return NextResponse.json({ success: false, error: "Unable to export analytics." }, { status: 500 });
  }
}
