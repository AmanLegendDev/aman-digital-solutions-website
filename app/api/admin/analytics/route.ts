
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/auth";
import { connectDB } from "@/lib/db/connect";
import { publicAnalyticsFilter } from "@/lib/analytics/privacy";
import AnalyticsEvent from "@/models/AnalyticsEvent";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 180;

const ZERO_TOTALS = {
  pageViews: 0,
  visitors: 0,
  sessions: 0,
  enquiries: 0,
};

function safeNumber(value: unknown): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function normalizeTotals(value: unknown) {
  const totals =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};

  return {
    pageViews: safeNumber(totals.pageViews),
    visitors: safeNumber(totals.visitors),
    sessions: safeNumber(totals.sessions),
    enquiries: safeNumber(totals.enquiries),
  };
}

function getRange(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const now = new Date();

  const to = params.get("to")
    ? new Date(params.get("to")!)
    : now;

  const requestedFrom = params.get("from")
    ? new Date(params.get("from")!)
    : new Date(now.getTime() - 29 * DAY_MS);

  if (
    Number.isNaN(to.getTime()) ||
    Number.isNaN(requestedFrom.getTime()) ||
    requestedFrom >= to
  ) {
    return null;
  }

  return {
    from: new Date(
      Math.max(
        requestedFrom.getTime(),
        to.getTime() - MAX_RANGE_DAYS * DAY_MS
      )
    ),
    to,
  };
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  const range = getRange(request);

  if (!range) {
    return NextResponse.json(
      { success: false, error: "Invalid date range." },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const match = {
      ...publicAnalyticsFilter,
      createdAt: {
        $gte: range.from,
        $lte: range.to,
      },
    };

    const ownOrigin = new URL(request.url).origin;

    const periodMs = range.to.getTime() - range.from.getTime();

    const previousTo = new Date(range.from.getTime() - 1);

    const previousFrom = new Date(
      previousTo.getTime() - periodMs
    );

    const retentionStart = new Date(
      range.to.getTime() - MAX_RANGE_DAYS * DAY_MS
    );

    const comparisonAvailable = previousFrom >= retentionStart;

    const previousMatch = {
      ...publicAnalyticsFilter,
      createdAt: {
        $gte: previousFrom,
        $lte: previousTo,
      },
    };

    const sourceExpression = {
      $let: {
        vars: {
          utmSource: { $ifNull: ["$utmSource", ""] },
          referrer: { $ifNull: ["$referrer", ""] },
        },
        in: {
          $switch: {
            branches: [
              {
                case: { $ne: ["$$utmSource", ""] },
                then: "$$utmSource",
              },
              {
                case: {
                  $or: [
                    { $eq: ["$$referrer", ""] },
                    { $eq: ["$$referrer", ownOrigin] },
                  ],
                },
                then: "Direct",
              },
              {
                case: {
                  $regexMatch: {
                    input: "$$referrer",
                    regex:
                      "google|bing|duckduckgo|yahoo|baidu|yandex|ecosia",
                    options: "i",
                  },
                },
                then: "Organic search",
              },
              {
                case: {
                  $regexMatch: {
                    input: "$$referrer",
                    regex:
                      "facebook|instagram|linkedin|youtube|tiktok|pinterest|x\\.com|twitter",
                    options: "i",
                  },
                },
                then: "Social",
              },
            ],
            default: {
              $arrayElemAt: [
                { $split: ["$$referrer", "/"] },
                2,
              ],
            },
          },
        },
      },
    };

    const [
      totalsRows,
      daily,
      topPages,
      events,
      topSources,
      newReturningRows,
      sessionMetricRows,
      pageEngagementRows,
      conversionPageRows,
      comparisonRows,
      sessionPageRows,
      scrollDepthRows,
      contentViewRows,
    ] = await Promise.all([
      // Overall totals
      AnalyticsEvent.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            pageViews: {
              $sum: {
                $cond: [
                  { $eq: ["$eventName", "page_view"] },
                  1,
                  0,
                ],
              },
            },
            visitors: { $addToSet: "$visitorId" },
            sessions: { $addToSet: "$sessionId" },
            enquiries: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      "$eventName",
                      [
                        "contact_enquiry_submitted",
                        "project_request_submitted",
                      ],
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            pageViews: 1,
            visitors: { $size: "$visitors" },
            sessions: { $size: "$sessions" },
            enquiries: 1,
          },
        },
      ]).allowDiskUse(true),

      // Daily traffic
      AnalyticsEvent.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Asia/Kolkata",
              },
            },
            pageViews: {
              $sum: {
                $cond: [
                  { $eq: ["$eventName", "page_view"] },
                  1,
                  0,
                ],
              },
            },
            visitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            date: "$_id",
            _id: 0,
            pageViews: 1,
            visitors: { $size: "$visitors" },
          },
        },
        { $sort: { date: 1 } },
      ]).allowDiskUse(true),

      // Top pages
      AnalyticsEvent.aggregate([
        { $match: { ...match, eventName: "page_view" } },
        {
          $group: {
            _id: "$pagePath",
            views: { $sum: 1 },
            visitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            pagePath: "$_id",
            _id: 0,
            views: 1,
            visitors: { $size: "$visitors" },
          },
        },
        { $sort: { views: -1 } },
        { $limit: 10 },
      ]).allowDiskUse(true),

      // Event breakdown
      AnalyticsEvent.aggregate([
        { $match: match },
        {
          $group: {
            _id: "$eventName",
            count: { $sum: 1 },
            visitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            eventName: "$_id",
            _id: 0,
            count: 1,
            visitors: { $size: "$visitors" },
          },
        },
        { $sort: { count: -1 } },
      ]).allowDiskUse(true),

      // Scroll depth
      AnalyticsEvent.aggregate([
        { $match: { ...match, eventName: "scroll_depth" } },
        {
          $group: {
            _id: "$properties.percent_scrolled",
            events: { $sum: 1 },
            visitors: { $addToSet: "$visitorId" },
            pages: { $addToSet: "$pagePath" },
          },
        },
        {
          $project: {
            _id: 0,
            percentScrolled: "$_id",
            events: 1,
            visitors: { $size: "$visitors" },
            pages: { $size: "$pages" },
          },
        },
        { $sort: { percentScrolled: 1 } },
      ]).allowDiskUse(true),

      // Service, project and blog views
      AnalyticsEvent.aggregate([
        {
          $match: {
            ...match,
            eventName: {
              $in: ["service_view", "project_view", "blog_view"],
            },
          },
        },
        {
          $addFields: {
            contentType: {
              $switch: {
                branches: [
                  {
                    case: { $eq: ["$eventName", "service_view"] },
                    then: "Service",
                  },
                  {
                    case: { $eq: ["$eventName", "project_view"] },
                    then: "Project",
                  },
                  {
                    case: { $eq: ["$eventName", "blog_view"] },
                    then: "Blog",
                  },
                ],
                default: "Content",
              },
            },
            contentSlug: {
              $switch: {
                branches: [
                  {
                    case: { $eq: ["$eventName", "service_view"] },
                    then: "$properties.service_slug",
                  },
                  {
                    case: { $eq: ["$eventName", "project_view"] },
                    then: "$properties.project_slug",
                  },
                  {
                    case: { $eq: ["$eventName", "blog_view"] },
                    then: "$properties.blog_slug",
                  },
                ],
                default: null,
              },
            },
          },
        },
        {
          $match: {
            contentSlug: { $type: "string", $ne: "" },
          },
        },
        {
          $group: {
            _id: {
              type: "$contentType",
              slug: "$contentSlug",
            },
            views: { $sum: 1 },
            visitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            _id: 0,
            type: "$_id.type",
            slug: "$_id.slug",
            views: 1,
            visitors: { $size: "$visitors" },
          },
        },
        { $sort: { views: -1 } },
        { $limit: 12 },
      ]).allowDiskUse(true),

      // Acquisition sources
      AnalyticsEvent.aggregate([
        { $match: { ...match, eventName: "page_view" } },
        { $sort: { createdAt: 1, _id: 1 } },
        {
          $group: {
            _id: "$sessionId",
            visitorId: { $first: "$visitorId" },
            utmSource: {
              $first: { $ifNull: ["$utm.source", ""] },
            },
            utmMedium: {
              $first: { $ifNull: ["$utm.medium", ""] },
            },
            referrer: {
              $first: { $ifNull: ["$referrer", ""] },
            },
          },
        },
        {
          $addFields: {
            sourceLabel: sourceExpression,
            mediumLabel: {
              $cond: [
                { $ne: ["$utmMedium", ""] },
                "$utmMedium",
                "Unspecified",
              ],
            },
          },
        },
        {
          $group: {
            _id: {
              source: "$sourceLabel",
              medium: "$mediumLabel",
            },
            visitors: { $addToSet: "$visitorId" },
            sessions: { $addToSet: "$_id" },
          },
        },
        {
          $project: {
            _id: 0,
            source: "$_id.source",
            medium: "$_id.medium",
            visitors: { $size: "$visitors" },
            sessions: { $size: "$sessions" },
          },
        },
        { $sort: { visitors: -1, sessions: -1 } },
        { $limit: 10 },
      ]).allowDiskUse(true),

      // New and returning visitors
      AnalyticsEvent.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(
                range.to.getTime() - MAX_RANGE_DAYS * DAY_MS
              ),
              $lte: range.to,
            },
          },
        },
        {
          $group: {
            _id: "$visitorId",
            firstSeen: { $min: "$createdAt" },
            activeInRange: {
              $max: {
                $cond: [
                  { $gte: ["$createdAt", range.from] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $match: { activeInRange: 1 } },
        {
          $group: {
            _id: null,
            newVisitors: {
              $sum: {
                $cond: [
                  { $gte: ["$firstSeen", range.from] },
                  1,
                  0,
                ],
              },
            },
            returningVisitors: {
              $sum: {
                $cond: [
                  { $lt: ["$firstSeen", range.from] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            newVisitors: 1,
            returningVisitors: 1,
          },
        },
      ]).allowDiskUse(true),

      // Session metrics
      AnalyticsEvent.aggregate([
        { $match: match },
        { $sort: { createdAt: 1, _id: 1 } },
        {
          $group: {
            _id: "$sessionId",
            firstSeen: { $first: "$createdAt" },
            lastSeen: { $last: "$createdAt" },
            pageViews: {
              $sum: {
                $cond: [
                  { $eq: ["$eventName", "page_view"] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        {
          $project: {
            observedDurationSeconds: {
              $max: [
                0,
                {
                  $divide: [
                    { $subtract: ["$lastSeen", "$firstSeen"] },
                    1000,
                  ],
                },
              ],
            },
            pageViews: 1,
          },
        },
        {
          $group: {
            _id: null,
            sessions: { $sum: 1 },
            averageObservedDurationSeconds: {
              $avg: "$observedDurationSeconds",
            },
            sessionsWithMultiplePageViews: {
              $sum: {
                $cond: [{ $gt: ["$pageViews", 1] }, 1, 0],
              },
            },
            sessionsWithTenSecondSpan: {
              $sum: {
                $cond: [
                  { $gte: ["$observedDurationSeconds", 10] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            sessions: 1,
            averageObservedDurationSeconds: {
              $round: ["$averageObservedDurationSeconds", 1],
            },
            sessionsWithMultiplePageViews: 1,
            sessionsWithTenSecondSpan: 1,
          },
        },
      ]).allowDiskUse(true),

      // Page engagement
      AnalyticsEvent.aggregate([
        { $match: { ...match, eventName: "page_engagement" } },
        {
          $group: {
            _id: "$pagePath",
            activeSeconds: {
              $sum: {
                $ifNull: ["$properties.active_seconds", 0],
              },
            },
            eventCount: { $sum: 1 },
            visitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            _id: 0,
            pagePath: "$_id",
            activeSeconds: 1,
            eventCount: 1,
            visitors: { $size: "$visitors" },
            averageSecondsPerRecordedVisit: {
              $round: [
                {
                  $divide: [
                    "$activeSeconds",
                    { $max: [1, "$eventCount"] },
                  ],
                },
                1,
              ],
            },
          },
        },
        { $sort: { activeSeconds: -1 } },
        { $limit: 10 },
      ]).allowDiskUse(true),

      // Enquiry attribution by page
      AnalyticsEvent.aggregate([
        {
          $match: {
            ...match,
            eventName: {
              $in: [
                "contact_enquiry_submitted",
                "project_request_submitted",
              ],
            },
          },
        },
        {
          $group: {
            _id: "$pagePath",
            enquiries: { $sum: 1 },
            visitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            _id: 0,
            pagePath: "$_id",
            enquiries: 1,
            visitors: { $size: "$visitors" },
          },
        },
        { $sort: { enquiries: -1 } },
        { $limit: 10 },
      ]).allowDiskUse(true),

      // Previous-period comparison
      comparisonAvailable
        ? AnalyticsEvent.aggregate([
            { $match: previousMatch },
            {
              $group: {
                _id: null,
                pageViews: {
                  $sum: {
                    $cond: [
                      { $eq: ["$eventName", "page_view"] },
                      1,
                      0,
                    ],
                  },
                },
                visitors: { $addToSet: "$visitorId" },
                sessions: { $addToSet: "$sessionId" },
                enquiries: {
                  $sum: {
                    $cond: [
                      {
                        $in: [
                          "$eventName",
                          [
                            "contact_enquiry_submitted",
                            "project_request_submitted",
                          ],
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
            {
              $project: {
                _id: 0,
                pageViews: 1,
                visitors: { $size: "$visitors" },
                sessions: { $size: "$sessions" },
                enquiries: 1,
              },
            },
          ]).allowDiskUse(true)
        : Promise.resolve([]),

      // Landing and exit pages
      AnalyticsEvent.aggregate([
        { $match: { ...match, eventName: "page_view" } },
        { $sort: { createdAt: 1, _id: 1 } },
        {
          $group: {
            _id: "$sessionId",
            visitorId: { $first: "$visitorId" },
            entryPage: { $first: "$pagePath" },
            exitPage: { $last: "$pagePath" },
          },
        },
        {
          $facet: {
            landingPages: [
              {
                $group: {
                  _id: "$entryPage",
                  sessions: { $sum: 1 },
                  visitors: { $addToSet: "$visitorId" },
                },
              },
              {
                $project: {
                  _id: 0,
                  pagePath: "$_id",
                  sessions: 1,
                  visitors: { $size: "$visitors" },
                },
              },
              { $sort: { sessions: -1 } },
              { $limit: 8 },
            ],
            exitPages: [
              {
                $group: {
                  _id: "$exitPage",
                  sessions: { $sum: 1 },
                  visitors: { $addToSet: "$visitorId" },
                },
              },
              {
                $project: {
                  _id: 0,
                  pagePath: "$_id",
                  sessions: 1,
                  visitors: { $size: "$visitors" },
                },
              },
              { $sort: { sessions: -1 } },
              { $limit: 8 },
            ],
          },
        },
      ]).allowDiskUse(true),
    ]);

    const eventCounts = new Map<
      string,
      { count: number; visitors: number }
    >(
      events.map(
        (event: {
          eventName: string;
          count: number;
          visitors: number;
        }) => [event.eventName, event] as const
      )
    );

    const funnel = [
      {
        step: "Project intent clicks",
        eventName: "start_project_click",
      },
      {
        step: "Contact enquiries received",
        eventName: "contact_enquiry_submitted",
      },
      {
        step: "Project requests received",
        eventName: "project_request_submitted",
      },
    ].map((item) => {
      const metric = eventCounts.get(item.eventName);

      return {
        ...item,
        count: safeNumber(metric?.count),
        visitors: safeNumber(metric?.visitors),
      };
    });

    const comparisonTotals = comparisonAvailable
      ? normalizeTotals(comparisonRows[0])
      : null;

    const sessionMetrics = sessionMetricRows[0] ?? {
      sessions: 0,
      averageObservedDurationSeconds: 0,
      sessionsWithMultiplePageViews: 0,
      sessionsWithTenSecondSpan: 0,
    };

    const newReturning = newReturningRows[0] ?? {
      newVisitors: 0,
      returningVisitors: 0,
    };

    return NextResponse.json({
      success: true,

      range: {
        from: range.from.toISOString(),
        to: range.to.toISOString(),
      },

      retentionDays: MAX_RANGE_DAYS,

      totals: normalizeTotals(totalsRows[0]),

      daily,
      topPages,
      events,
      topSources,

      pageEngagement: pageEngagementRows,
      conversionPages: conversionPageRows,

      landingPages: sessionPageRows[0]?.landingPages ?? [],
      exitPages: sessionPageRows[0]?.exitPages ?? [],

      scrollDepth: scrollDepthRows,
      contentViews: contentViewRows,

      comparison: {
        available: comparisonAvailable,
        from: comparisonAvailable
          ? previousFrom.toISOString()
          : null,
        to: comparisonAvailable
          ? previousTo.toISOString()
          : null,
        totals: comparisonTotals,
      },

      newReturning: {
        newVisitors: safeNumber(newReturning.newVisitors),
        returningVisitors: safeNumber(newReturning.returningVisitors),
      },

      sessionMetrics: {
        sessions: safeNumber(sessionMetrics.sessions),
        averageObservedDurationSeconds: safeNumber(
          sessionMetrics.averageObservedDurationSeconds
        ),
        sessionsWithMultiplePageViews: safeNumber(
          sessionMetrics.sessionsWithMultiplePageViews
        ),
        sessionsWithTenSecondSpan: safeNumber(
          sessionMetrics.sessionsWithTenSecondSpan
        ),
      },

      funnel,
    });
  } catch (error) {
    console.error("ADMIN_ANALYTICS_ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to load analytics.",
      },
      { status: 500 }
    );
  }
}
