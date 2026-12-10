import { connectDB } from "@/lib/db/connect";
import SiteSettings from "@/models/SiteSettings";

/*
 * Used by middleware, which runs on every page request.
 * It must NOT hit MongoDB on every request, so the flag is kept in
 * memory for a short time per server instance. unstable_cache cannot be
 * used inside middleware, hence this small in-memory cache.
 *
 * Trade-off: switching maintenance mode on or off takes up to
 * CACHE_TTL_MS to apply on each instance.
 */
const CACHE_TTL_MS = 30_000;

let cachedValue = false;
let cachedAt = 0;
let inflight: Promise<boolean> | null = null;

async function readFromDatabase(): Promise<boolean> {
  await connectDB();

  const settings = await SiteSettings.findOne()
    .select("maintenanceMode")
    .lean<{ maintenanceMode?: boolean } | null>();

  return settings?.maintenanceMode === true;
}

export async function getMaintenanceMode(): Promise<boolean> {
  const now = Date.now();

  if (now - cachedAt < CACHE_TTL_MS) {
    return cachedValue;
  }

  if (!inflight) {
    inflight = readFromDatabase()
      .then((value) => {
        cachedValue = value;
        cachedAt = Date.now();
        return value;
      })
      .finally(() => {
        inflight = null;
      });
  }

  try {
    return await inflight;
  } catch (error) {
    // Keep serving the last known value instead of failing the request.
    console.error("[Maintenance] Failed to read settings:", error);
    cachedAt = Date.now() - CACHE_TTL_MS + 5_000; // retry in ~5s
    return cachedValue;
  }
}
