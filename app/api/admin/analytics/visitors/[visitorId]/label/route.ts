import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/auth";
import { connectDB } from "@/lib/db/connect";
import AnalyticsEvent from "@/models/AnalyticsEvent";
import AnalyticsVisitorLabel from "@/models/AnalyticsVisitorLabel";
import { analyticsVisitorLabelSchema } from "@/schemas/analytics-admin.schema";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ visitorId: string }>;
};

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  return Boolean(session?.user && session.user.role === "admin");
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const { visitorId } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = analyticsVisitorLabelSchema.safeParse({ ...(body || {}), visitorId });

  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || "Invalid visitor label." },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const exists = await AnalyticsEvent.exists({ visitorId });
    if (!exists) {
      return NextResponse.json({ success: false, error: "This anonymous visitor has no retained activity." }, { status: 404 });
    }

    const label = await AnalyticsVisitorLabel.findOneAndUpdate(
      { visitorId },
      { $set: { label: parsed.data.label } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).lean();

    return NextResponse.json({
      success: true,
      visitorId,
      label: label?.label || parsed.data.label,
      updatedAt: label?.updatedAt || new Date(),
    });
  } catch (error) {
    console.error("ADMIN_ANALYTICS_VISITOR_LABEL_ERROR:", error);
    return NextResponse.json({ success: false, error: "Unable to save visitor label." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const { visitorId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitorId)) {
    return NextResponse.json({ success: false, error: "Invalid visitor ID." }, { status: 400 });
  }

  try {
    await connectDB();
    await AnalyticsVisitorLabel.deleteOne({ visitorId });
    return NextResponse.json({ success: true, visitorId, label: null });
  } catch (error) {
    console.error("ADMIN_ANALYTICS_VISITOR_LABEL_DELETE_ERROR:", error);
    return NextResponse.json({ success: false, error: "Unable to clear visitor label." }, { status: 500 });
  }
}
