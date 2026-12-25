import mongoose from "mongoose";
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
const PAGE_SIZE = 100;

function getRange(request: NextRequest) {
  const now = new Date();
  const params = request.nextUrl.searchParams;
  const to = params.get("to") ? new Date(params.get("to")!) : now;
  const requestedFrom = params.get("from")
    ? new Date(params.get("from")!)
    : new Date(now.getTime() - MAX_RANGE_DAYS * DAY_MS);

  if (
    Number.isNaN(to.getTime()) ||
    Number.isNaN(requestedFrom.getTime()) ||
    requestedFrom >= to
  ) return null;

  return {
    from: new Date(Math.max(requestedFrom.getTime(), to.getTime() - MAX_RANGE_DAYS * DAY_MS)),
    to,
  };
}

function isVisitorId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const range = getRange(request);
  if (!range) {
    return NextResponse.json({ success: false, error: "Invalid date range." }, { status: 400 });
  }

  try {
    await connectDB();

    const visitorId = request.nextUrl.searchParams.get("visitorId");
    const match = {
      ...publicAnalyticsFilter,
      createdAt: { $gte: range.from, $lte: range.to },
      ...(visitorId ? { visitorId } : {}),
    };

    if (visitorId) {
      if (!isVisitorId(visitorId)) {
        return NextResponse.json({ success: false, error: "Invalid visitor ID." }, { status: 400 });
      }

      const cursorValue = request.nextUrl.searchParams.get("cursor");
      const cursorCondition: Array<{
        createdAt: Date | { $lt: Date };
        _id?: { $lt: mongoose.Types.ObjectId };
      }> | null = (() => {
        if (!cursorValue) return null;
        const [dateValue, idValue] = cursorValue.split("~");
        const cursorDate = new Date(dateValue);
        if (
          Number.isNaN(cursorDate.getTime()) ||
          !mongoose.Types.ObjectId.isValid(idValue || "")
        ) {
          return null;
        }
        return [
          { createdAt: { $lt: cursorDate } },
          { createdAt: cursorDate, _id: { $lt: new mongoose.Types.ObjectId(idValue) } },
        ];
      })();

      if (cursorValue && !cursorCondition) {
        return NextResponse.json({ success: false, error: "Invalid activity cursor." }, { status: 400 });
      }

      const eventMatch = cursorCondition
        ? { ...match, $or: cursorCondition }
        : match;

      const [summaryRows, sessionRows, eventCount, labelRecord, eventRows] = await Promise.all([
        AnalyticsEvent.aggregate([
          { $match: match },
          { $group: {
            _id: null,
            firstSeen: { $min: "$createdAt" },
            lastSeen: { $max: "$createdAt" },
            sessions: { $addToSet: "$sessionId" },
            pageViews: { $sum: { $cond: [{ $eq: ["$eventName", "page_view"] }, 1, 0] } },
            activeSeconds: { $sum: { $cond: [{ $eq: ["$eventName", "page_engagement"] }, { $ifNull: ["$properties.active_seconds", 0] }, 0] } },
            pages: { $addToSet: { $cond: [{ $eq: ["$eventName", "page_view"] }, "$pagePath", null] } },
            enquiries: { $sum: { $cond: [{ $in: ["$eventName", ["contact_enquiry_submitted", "project_request_submitted"]] }, 1, 0] } },
          } },
          { $project: {
            _id: 0,
            firstSeen: 1,
            lastSeen: 1,
            sessions: { $size: "$sessions" },
            pageViews: 1,
            activeSeconds: 1,
            uniquePages: { $size: { $filter: { input: "$pages", as: "page", cond: { $ne: ["$$page", null] } } } },
            pages: { $filter: { input: "$pages", as: "page", cond: { $ne: ["$$page", null] } } },
            enquiries: 1,
          } },
        ]).allowDiskUse(true),
        AnalyticsEvent.aggregate([
          { $match: match },
          { $sort: { createdAt: 1, _id: 1 } },
          { $group: {
            _id: "$sessionId",
            firstSeen: { $first: "$createdAt" },
            lastSeen: { $last: "$createdAt" },
            events: { $sum: 1 },
            pageViews: { $sum: { $cond: [{ $eq: ["$eventName", "page_view"] }, 1, 0] } },
            activeSeconds: { $sum: { $cond: [{ $eq: ["$eventName", "page_engagement"] }, { $ifNull: ["$properties.active_seconds", 0] }, 0] } },
            entryPage: { $first: "$pagePath" },
            exitPage: { $last: "$pagePath" },
            source: { $first: "$utm.source" },
            referrer: { $first: "$referrer" },
          } },
          { $project: {
            _id: 0,
            sessionId: "$_id",
            firstSeen: 1,
            lastSeen: 1,
            events: 1,
            pageViews: 1,
            activeSeconds: 1,
            entryPage: 1,
            exitPage: 1,
            source: 1,
            referrer: 1,
            observedDurationSeconds: { $max: [0, { $divide: [{ $subtract: ["$lastSeen", "$firstSeen"] }, 1000] }] },
          } },
          { $sort: { lastSeen: -1 } },
          { $limit: 100 },
        ]).allowDiskUse(true),
        AnalyticsEvent.countDocuments(match),
        AnalyticsVisitorLabel.findOne({ visitorId }).select({ _id: 0, label: 1, updatedAt: 1 }).lean(),
        AnalyticsEvent.find(eventMatch)
          .sort({ createdAt: -1, _id: -1 })
          .limit(PAGE_SIZE + 1)
          .select({ visitorId: 1, sessionId: 1, eventName: 1, pagePath: 1, referrer: 1, utm: 1, properties: 1, createdAt: 1 })
          .lean(),
      ]);

      const summary = summaryRows[0];
      if (!summary) {
        return NextResponse.json({
          success: true,
          range: { from: range.from.toISOString(), to: range.to.toISOString() },
          visitor: null,
          sessions: [],
          events: [],
          totalEvents: 0,
          hasMore: false,
          nextCursor: null,
        });
      }

      const hasMore = eventRows.length > PAGE_SIZE;
      const pageEvents = eventRows.slice(0, PAGE_SIZE);
      const lastEvent = pageEvents[pageEvents.length - 1];
      const nextCursor = hasMore && lastEvent
        ? new Date(lastEvent.createdAt).toISOString() + "~" + String(lastEvent._id)
        : null;

      return NextResponse.json({
        success: true,
        range: { from: range.from.toISOString(), to: range.to.toISOString() },
        visitor: {
          visitorId,
          label: labelRecord?.label || null,
          labelUpdatedAt: labelRecord?.updatedAt || null,
          ...summary,
        },
        sessions: sessionRows,
        events: pageEvents.map((event) => ({
          id: String(event._id),
          visitorId: event.visitorId,
          sessionId: event.sessionId,
          eventName: event.eventName,
          pagePath: event.pagePath,
          referrer: event.referrer,
          utm: event.utm,
          properties: event.properties,
          createdAt: event.createdAt,
        })),
        totalEvents: eventCount,
        hasMore,
        nextCursor,
      });
    }

    const requestedPage = Number(request.nextUrl.searchParams.get("page") || 0);
    const page = Number.isInteger(requestedPage) && requestedPage >= 0
      ? Math.min(requestedPage, 1000)
      : 0;
    const query = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 80);
    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const [directoryRows] = await AnalyticsEvent.aggregate([
      { $match: match },
      { $sort: { createdAt: -1, _id: -1 } },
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
        _id: 0,
        visitorId: "$_id",
        firstSeen: 1,
        lastSeen: 1,
        pageViews: 1,
        sessions: { $size: "$sessions" },
        uniquePages: { $size: { $filter: { input: "$pages", as: "page", cond: { $ne: ["$$page", null] } } } },
        enquiries: 1,
        lastPage: 1,
        lastEvent: 1,
        source: { $ifNull: ["$source", "Direct / unknown"] },
      } },
      {
        $lookup: {
          from: AnalyticsVisitorLabel.collection.name,
          localField: "visitorId",
          foreignField: "visitorId",
          as: "labelRecords",
        },
      },
      { $unwind: { path: "$labelRecords", preserveNullAndEmptyArrays: true } },
      { $addFields: { label: { $ifNull: ["$labelRecords.label", null] } } },
      ...(safeQuery ? [{
        $match: {
          $or: [
            { visitorId: { $regex: safeQuery, $options: "i" } },
            { label: { $regex: safeQuery, $options: "i" } },
            { source: { $regex: safeQuery, $options: "i" } },
            { lastPage: { $regex: safeQuery, $options: "i" } },
          ],
        },
      }] : []),
      { $project: {
        visitorId: 1,
        label: 1,
        firstSeen: 1,
        lastSeen: 1,
        pageViews: 1,
        sessions: 1,
        uniquePages: 1,
        enquiries: 1,
        lastPage: 1,
        lastEvent: 1,
        source: 1,
      } },
      { $sort: { lastSeen: -1 } },
      { $facet: {
        visitors: [{ $skip: page * PAGE_SIZE }, { $limit: PAGE_SIZE }],
        metadata: [{ $count: "total" }],
      } },
    ]).allowDiskUse(true);

    const visitors = directoryRows?.visitors || [];
    const total = directoryRows?.metadata?.[0]?.total || 0;
    return NextResponse.json({
      success: true,
      range: { from: range.from.toISOString(), to: range.to.toISOString() },
      visitors,
      total,
      page,
      pageSize: PAGE_SIZE,
      hasMore: (page + 1) * PAGE_SIZE < total,
    });
  } catch (error) {
    console.error("ADMIN_ANALYTICS_VISITORS_ERROR:", error);
    return NextResponse.json({ success: false, error: "Unable to load visitor activity." }, { status: 500 });
  }
}
