/**
 * Adds Cloudinary delivery optimisation to an image URL:
 *  - f_auto : serves AVIF / WebP when the browser supports it
 *  - q_auto : picks a sensible quality automatically
 *  - c_limit,w_N : downsizes to at most N px wide (never upscales)
 *
 * Non-Cloudinary URLs, video URLs and URLs that already contain
 * a transformation are returned unchanged, so this is safe to call
 * on any image source.
 */
export function optimizeCloudinaryUrl(
  url: string | null | undefined,
  width = 1200
): string {
  if (!url) return "";

  const marker = "/image/upload/";
  const index = url.indexOf(marker);

  if (!url.includes("res.cloudinary.com") || index === -1) {
    return url;
  }

  const head = url.slice(0, index + marker.length);
  const tail = url.slice(index + marker.length);

  // Only inject when the next segment is a version (v123...) or the
  // public id, i.e. there is no transformation already present.
  const firstSegment = tail.split("/")[0];
  const hasTransformation =
    firstSegment.includes(",") || /^[a-z]{1,3}_/.test(firstSegment);

  if (hasTransformation) return url;

  return `${head}f_auto,q_auto,c_limit,w_${width}/${tail}`;
}
