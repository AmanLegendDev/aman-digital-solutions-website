import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { MongoClient } from "mongodb";

const PROVIDER = "google-search-console";
export const GSC_PROPERTY = "sc-domain:amandigitalsolutions.com";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API_BASE = "https://www.googleapis.com/webmasters/v3/sites";

type EncryptedToken = { iv: string; tag: string; data: string };
type TokenDocument = {
  provider: string;
  encryptedRefreshToken: EncryptedToken;
  scope?: string;
  updatedAt?: Date;
};

function getEncryptionKey() {
  const keyHex = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;
  if (!keyHex || !/^[a-f0-9]{64}$/i.test(keyHex)) {
    throw new Error("Google token encryption key is not configured correctly.");
  }
  return Buffer.from(keyHex, "hex");
}

export function encryptGscRefreshToken(token: string): EncryptedToken {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return {
    iv: iv.toString("hex"),
    tag: cipher.getAuthTag().toString("hex"),
    data: data.toString("hex"),
  };
}

function decryptGscRefreshToken(encrypted: EncryptedToken) {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(encrypted.iv, "hex")
  );
  decipher.setAuthTag(Buffer.from(encrypted.tag, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(encrypted.data, "hex")),
    decipher.final(),
  ]).toString("utf8");
}

async function getRefreshTokenDocument() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("Database connection is not configured.");
  const client = new MongoClient(mongoUri);
  await client.connect();
  try {
    const dbName = process.env.MONGODB_DB_NAME;
    const db = dbName ? client.db(dbName) : client.db();
    const document = await db.collection<TokenDocument>("google_oauth_tokens").findOne({
      provider: PROVIDER,
    });
    if (!document?.encryptedRefreshToken) {
      throw new Error("Google Search Console is not connected. Connect it from this dashboard.");
    }
    return {
      refreshToken: decryptGscRefreshToken(document.encryptedRefreshToken),
      client,
    };
  } catch (error) {
    await client.close();
    throw error;
  }
}

export async function getGscAccessToken() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth credentials are not configured.");
  }

  const { refreshToken, client } = await getRefreshTokenDocument();
  await client.close();

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });
  const payload = await response.json() as { access_token?: string; error?: string };
  if (!response.ok || !payload.access_token) {
    console.error("GSC access-token refresh failed:", payload.error || response.status);
    throw new Error("Google authorization expired or was revoked. Reconnect Search Console.");
  }
  return payload.access_token;
}

export type GscApiRow = {
  keys?: string[];
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
};

export async function queryGsc(
  accessToken: string,
  startDate: string,
  endDate: string,
  dimensions: string[] = [],
  filters: Array<{ dimension: string; expression: string }> = [],
  rowLimit = 25000
): Promise<GscApiRow[]> {
  const dimensionFilterGroups = filters.length
    ? [{ groupType: "and", filters: filters.map((filter) => ({
        dimension: filter.dimension,
        operator: "equals",
        expression: filter.expression,
      })) }]
    : undefined;

  const response = await fetch(
    API_BASE + "/" + encodeURIComponent(GSC_PROPERTY) + "/searchAnalytics/query",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        startDate,
        endDate,
        dimensions,
        rowLimit,
        searchType: "web",
        dataState: "final",
        ...(dimensionFilterGroups ? { dimensionFilterGroups } : {}),
      }),
      cache: "no-store",
    }
  );
  const payload = await response.json() as {
    rows?: GscApiRow[];
    error?: { message?: string };
  };
  if (!response.ok) {
    console.error("GSC Search Analytics request failed:", response.status, payload.error?.message);
    throw new Error(
      response.status === 403
        ? "Google denied Search Console access. Check the connected Google account and property permissions."
        : response.status === 429
          ? "Google Search Console rate limit reached. Wait a moment and refresh."
          : "Google Search Console could not return this report."
    );
  }
  return payload.rows ?? [];
}

export function getMetricTotals(rows: GscApiRow[]) {
  const row = rows[0];
  return {
    clicks: Number(row?.clicks ?? 0),
    impressions: Number(row?.impressions ?? 0),
    ctr: Number(row?.ctr ?? 0),
    position: Number(row?.position ?? 0),
  };
}
