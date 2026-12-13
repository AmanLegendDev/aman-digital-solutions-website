import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) return NextResponse.json({ error: "Database is not configured." }, { status: 500 });

  const client = new MongoClient(mongoUri);
  try {
    await client.connect();
    const dbName = process.env.MONGODB_DB_NAME;
    const db = dbName ? client.db(dbName) : client.db();
    const token = await db.collection("google_oauth_tokens").findOne(
      { provider: "google-search-console" },
      { projection: { updatedAt: 1, scope: 1 } }
    );
    return NextResponse.json({
      connected: Boolean(token),
      connectedAt: token?.updatedAt ?? null,
      scope: token?.scope ?? null,
      property: "sc-domain:amandigitalsolutions.com",
    });
  } catch (error) {
    console.error("GSC connection status failed:", error);
    return NextResponse.json({ error: "Unable to check Search Console connection." }, { status: 500 });
  } finally {
    await client.close();
  }
}
