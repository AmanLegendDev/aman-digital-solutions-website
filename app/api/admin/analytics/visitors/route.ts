import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/auth";
import { connectDB } from "@/lib/db/connect";
import AnalyticsEvent from "@/models/AnalyticsEvent";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 180;

function getRange(request: NextRequest) {
  const now = new Date();
  const params = request.nextUrl.searchParams;
  const to = params.get("to") ? new Date(params.get("to")!) : now;
  const requestedFrom = params.get("from")
    ? new Date(params.get("from")!)
    : new Date(now.getTime() - 179 * DAY_MS);
  if (Number.isNaN(to.getTime()) || Number.isNaN(requestedFrom.getTime()) || requestedFrom >= to) {
    return null;
  }
  return {
    from: new Date(Math.max(requestedFrom.getTime(), to.getTime() - MAX_RANGE_DAYS * DAY_MS)),
    to,
  };
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const range = getRange(request);
  if (!range) return NextResponse.json({ success: false, error: "Invalid date range." }, { status: 400 });

  try {
    await connectDB();
    const visitorId = request.nextUrl.searchParams.get("visitorId");
    const match = { createdAt: { $gte: range.from, $lte: range.to }, ...(visitorId ? { visitorId } : {}) };

    if (visitorId) {
      const events = await AnalyticsEvent.find(match)
        .sort({ createdAt: 1 })
        .select({ _id: 0, visitorId: 1, sessionId: 1, eventName: 1, pagePath: 1, referrer: 1, utm: 1, properties: 1, createdAt: 1 })
        .lean();
      if (!events.length) return NextResponse.json({ success: true, visitor: null, events: [] });

      const sessionIds = [...new Set(events.map((event) => event.sessionId))];
      const pagePaths = [...new Set(events.filter((event) => event.eventName === "page_view").map((event) => event.pagePath))];
      const firstSeen = events[0].createdAt;
      const lastSeen = events[events.length - 1].createdAt;
      const enquiryCount = events.filter((event) => ["contact_enquiry_submitted", "project_request_submitted"].includes(event.eventName)).length;

      return NextResponse.json({
        success: true,
        range: { from: range.from.toISOString(), to: range.to.toISOString() },
        visitor: {
          visitorId,
          firstSeen,
          lastSeen,
          sessions: sessionIds.length,
          pageViews: events.filter((event) => event.eventName === "page_view").length,
          uniquePages: pagePaths.length,
          enquiries: enquiryCount,
          status: firstSeen >= new Date(Date.now() - 30 * DAY_MS) ? "Recently active" : "Returning history",
          pages: pagePaths,
        },
        events,
      });
    }

    const visitors = await AnalyticsEvent.aggregate([
      { $match: match },
      { $sort: { createdAt: -1 } },
      { $group: {
        _id: "$visitorId",
        firstSeen: { $min: "$createdAt" },
        lastSeen: { $max: "$createdAt" },
        sessions: { $addToSet: "$sessionId" },
        pageViews: { $sum: { $cond: [{ $eq: ["$eventName", "page_view"] }, 1, 0] } },
        pages: { $addToSet: { $cond: [{ $eq: ["$eventName", "page_view"] }, "$pagePath", null] } },
        enquiries: { $sum: { $cond: [{ $in: ["$eventName", ["contact_enquiry_submitted", "project_request_submitted"]] }, 1, 0] } },
        lastPage: { $first: "$pagePath" },
        lastEvent: { $first: "$eventName" },
        source: { $first: "$utm.source" },
      } },
      { $project: {
        _id: 0, visitorId: "$_id", firstSeen: 1, lastSeen: 1, pageViews: 1,
        sessions: { $size: "$sessions" }, uniquePages: { $size: { $filter: { input: "$pages", as: "page", cond: { $ne: ["$page", null] } } } },
        enquiries: 1, lastPage: 1, lastEvent: 1, source: { $ifNull: ["$source", "Direct / unknown"] },
      } },
      { $sort: { lastSeen: -1 } },
      { $limit: 500 },
    ]);

    return NextResponse.json({
      success: true,
      range: { from: range.from.toISOString(), to: range.to.toISOString() },
      visitors,
      capped: visitors.length === 500,
    });
  } catch (error) {
    console.error("ADMIN_ANALYTICS_VISITORS_ERROR:", error);
    return NextResponse.json({ success: false, error: "Unable to load visitor activity." }, { status: 500 });
  }
}
