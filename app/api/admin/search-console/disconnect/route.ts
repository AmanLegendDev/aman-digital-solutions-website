import { NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE() {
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
    await db.collection("google_oauth_tokens").deleteOne({ provider: "google-search-console" });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("GSC disconnect failed:", error);
    return NextResponse.json({ error: "Unable to disconnect Search Console." }, { status: 500 });
  } finally {
    await client.close();
  }
}
