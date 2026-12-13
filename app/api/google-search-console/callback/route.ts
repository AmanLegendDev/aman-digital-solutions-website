import { NextRequest, NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/auth";
import { encryptGscRefreshToken } from "@/lib/google-search-console";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const savedState = request.cookies.get("gsc_oauth_state")?.value;
  const oauthError = url.searchParams.get("error");
  const destination = new URL("/admin/search-console", request.url);

  const fail = (reason: string, status = 400) => {
    destination.searchParams.set("connection", "error");
    destination.searchParams.set("reason", reason);
    const response = NextResponse.redirect(destination, status === 400 ? 303 : 303);
    response.cookies.delete("gsc_oauth_state");
    return response;
  };

  if (oauthError) return fail("Google authorization was cancelled or denied.");
  if (!state || !savedState || state !== savedState) {
    return fail("OAuth state validation failed. Start the connection again.");
  }
  if (!code) return fail("Google did not return an authorization code.");

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_SEARCH_CONSOLE_REDIRECT_URI;
  const mongoUri = process.env.MONGODB_URI;
  const encryptionKey = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
  if (!clientId || !clientSecret || !redirectUri || !mongoUri || !encryptionKey) {
    return fail("Required server configuration is missing.", 500);
  }

  let mongo: MongoClient | undefined;
  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });
    const tokens = await tokenResponse.json() as {
      refresh_token?: string;
      scope?: string;
      token_type?: string;
      error?: string;
    };
    if (!tokenResponse.ok) {
      console.error("GSC OAuth token exchange failed:", tokens.error);
      return fail("Google token exchange failed. Check server logs.", 500);
    }
    if (tokens.scope && !tokens.scope.includes("webmasters.readonly")) {
      return fail("Google did not grant the required Search Console read-only scope.");
    }

    mongo = new MongoClient(mongoUri);
    await mongo.connect();
    const dbName = process.env.MONGODB_DB_NAME;
    const db = dbName ? mongo.db(dbName) : mongo.db();
    const collection = db.collection("google_oauth_tokens");
    const existing = await collection.findOne({ provider: "google-search-console" });
    if (!tokens.refresh_token && !existing?.encryptedRefreshToken) {
      return fail("Google did not return a refresh token. Revoke the previous app grant in your Google Account and reconnect.");
    }

    await collection.updateOne(
      { provider: "google-search-console" },
      {
        $set: {
          provider: "google-search-console",
          ...(tokens.refresh_token
            ? { encryptedRefreshToken: encryptGscRefreshToken(tokens.refresh_token) }
            : {}),
          scope: tokens.scope || existing?.scope || "https://www.googleapis.com/auth/webmasters.readonly",
          tokenType: tokens.token_type || "Bearer",
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    destination.searchParams.set("connection", "connected");
    const response = NextResponse.redirect(destination);
    response.cookies.delete("gsc_oauth_state");
    return response;
  } catch (error) {
    console.error("GSC OAuth callback failed:", error);
    return fail("Search Console connection failed. Check server logs.", 500);
  } finally {
    await mongo?.close();
  }
}
