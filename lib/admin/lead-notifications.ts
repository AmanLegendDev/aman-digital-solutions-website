// A failed attempt can be retried after a short cooldown; a pending attempt
// must first age out to avoid racing the original request or another retry.
export const NOTIFICATION_FAILED_COOLDOWN_MS = 30_000;
export const NOTIFICATION_PENDING_TIMEOUT_MS = 5 * 60_000;

export function notificationRetryFilter<T>(id: T, now: Date) {
  return {
    _id: id,
    $or: [
      {
        notificationStatus: "failed" as const,
        notificationUpdatedAt: { $lte: new Date(now.getTime() - NOTIFICATION_FAILED_COOLDOWN_MS) },
      },
      {
        notificationStatus: "pending" as const,
        notificationUpdatedAt: { $lte: new Date(now.getTime() - NOTIFICATION_PENDING_TIMEOUT_MS) },
      },
    ],
  };
}

export function notificationReminderKey(kind: "booking" | "inquiry", id: string) {
  return `ads-admin-reminder-${kind}-${id}`;
}
