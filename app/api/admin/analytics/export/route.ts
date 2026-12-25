import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/auth";
import { connectDB } from "@/lib/db/connect";
import { publicAnalyticsFilter } from "@/lib/analytics/privacy";
import AnalyticsEvent from "@/models/AnalyticsEvent";
import AnalyticsVisitorLabel from "@/models/AnalyticsVisitorLabel";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 180;

function csv(value: unknown) {
  let text = value == null
    ? ""
    : typeof value === "object"
      ? JSON.stringify(value)
      : String(value);

  // Prevent spreadsheet formula execution when a cell starts with a formula marker.
  if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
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
  const requestedFrom = params.get("from")
    ? new Date(params.get("from")!)
    : new Date(now.getTime() - 29 * DAY_MS);

  if (
    Number.isNaN(to.getTime()) ||
    Number.isNaN(requestedFrom.getTime()) ||
    requestedFrom >= to
  ) {
    return NextResponse.json({ success: false, error: "Invalid date range." }, { status: 400 });
  }

  const from = new Date(Math.max(requestedFrom.getTime(), to.getTime() - MAX_RANGE_DAYS * DAY_MS));

  try {
    await connectDB();

    const cursor = AnalyticsEvent.aggregate([
      { $match: { ...publicAnalyticsFilter, createdAt: { $gte: from, $lte: to } } },
      { $sort: { createdAt: 1, _id: 1 } },
      {
        $lookup: {
          from: AnalyticsVisitorLabel.collection.name,
          localField: "visitorId",
          foreignField: "visitorId",
          as: "visitorMetadata",
        },
      },
      {
        $unwind: {
          path: "$visitorMetadata",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          eventId: 1,
          visitorId: 1,
          sessionId: 1,
          eventName: 1,
          pagePath: 1,
          referrer: 1,
          utm: 1,
          properties: 1,
          createdAt: 1,
          visitorLabel: "$visitorMetadata.label",
        },
      },
    ]).cursor({ batchSize: 500 });

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        controller.enqueue(encoder.encode(
          "timestamp_utc,event_id,visitor_id,visitor_label,session_id,event_name,page_path,referrer,utm_source,utm_medium,utm_campaign,utm_term,utm_content,event_properties\r\n"
        ));

        try {
          for await (const event of cursor) {
            const row = [
              event.createdAt instanceof Date ? event.createdAt.toISOString() : event.createdAt,
              event.eventId,
              event.visitorId,
              event.visitorLabel,
              event.sessionId,
              event.eventName,
              event.pagePath,
              event.referrer,
              event.utm?.source,
              event.utm?.medium,
              event.utm?.campaign,
              event.utm?.term,
              event.utm?.content,
              event.properties,
            ].map(csv).join(",");

            controller.enqueue(encoder.encode(row + "\r\n"));
          }
          controller.close();
        } catch (error) {
          console.error("ADMIN_ANALYTICS_EXPORT_STREAM_ERROR:", error);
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
        "X-Analytics-Retention-Days": String(MAX_RANGE_DAYS),
      },
    });
  } catch (error) {
    console.error("ADMIN_ANALYTICS_EXPORT_ERROR:", error);
    return NextResponse.json({ success: false, error: "Unable to export analytics." }, { status: 500 });
  }
}
