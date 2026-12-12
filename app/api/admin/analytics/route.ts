import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/auth";
import { connectDB } from "@/lib/db/connect";
import AnalyticsEvent from "@/models/AnalyticsEvent";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 90;

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const now = new Date();
  const to = params.get("to") ? new Date(params.get("to")!) : now;
  const requestedFrom = params.get("from") ? new Date(params.get("from")!) : new Date(now.getTime() - 29 * DAY_MS);

  if (Number.isNaN(to.getTime()) || Number.isNaN(requestedFrom.getTime()) || requestedFrom >= to) {
    return NextResponse.json({ success: false, error: "Invalid date range." }, { status: 400 });
  }

  const from = new Date(Math.max(requestedFrom.getTime(), to.getTime() - MAX_RANGE_DAYS * DAY_MS));

  try {
    await connectDB();
    const match = { createdAt: { $gte: from, $lte: to } };

    const [totals, daily, topPages, events, topSources] = await Promise.all([
      AnalyticsEvent.aggregate([
        { $match: match },
        { $group: {
          _id: null,
          pageViews: { $sum: { $cond: [{ $eq: ["$eventName", "page_view"] }, 1, 0] } },
          visitors: { $addToSet: "$visitorId" },
          sessions: { $addToSet: "$sessionId" },
          enquiries: { $sum: { $cond: [{ $in: ["$eventName", ["contact_enquiry_submitted", "project_request_submitted"]] }, 1, 0] } },
        } },
        { $project: {
          _id: 0,
          pageViews: 1,
          visitors: { $size: "$visitors" },
          sessions: { $size: "$sessions" },
          enquiries: 1,
        } },
      ]),
      AnalyticsEvent.aggregate([
        { $match: match },
        { $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          pageViews: { $sum: { $cond: [{ $eq: ["$eventName", "page_view"] }, 1, 0] } },
          visitors: { $addToSet: "$visitorId" },
        } },
        { $project: { date: "$_id", _id: 0, pageViews: 1, visitors: { $size: "$visitors" } } },
        { $sort: { date: 1 } },
      ]),
      AnalyticsEvent.aggregate([
        { $match: { ...match, eventName: "page_view" } },
        { $group: { _id: "$pagePath", views: { $sum: 1 }, visitors: { $addToSet: "$visitorId" } } },
        { $project: { pagePath: "$_id", _id: 0, views: 1, visitors: { $size: "$visitors" } } },
        { $sort: { views: -1 } },
        { $limit: 10 },
      ]),
      AnalyticsEvent.aggregate([
        { $match: match },
        { $group: { _id: "$eventName", count: { $sum: 1 } } },
        { $project: { eventName: "$_id", _id: 0, count: 1 } },
        { $sort: { count: -1 } },
      ]),
      AnalyticsEvent.aggregate([
        { $match: { ...match, eventName: "page_view", "utm.source": { $exists: true } } },
        { $group: { _id: "$utm.source", visits: { $addToSet: "$visitorId" } } },
        { $project: { source: "$_id", _id: 0, visitors: { $size: "$visits" } } },
        { $sort: { visitors: -1 } },
        { $limit: 8 },
      ]),
    ]);

    return NextResponse.json({
      success: true,
      range: { from: from.toISOString(), to: to.toISOString() },
      totals: totals[0] ?? { pageViews: 0, visitors: 0, sessions: 0, enquiries: 0 },
      daily,
      topPages,
      events,
      topSources,
    });
  } catch (error) {
    console.error("ADMIN_ANALYTICS_ERROR:", error);
    return NextResponse.json({ success: false, error: "Unable to load analytics." }, { status: 500 });
  }
}
