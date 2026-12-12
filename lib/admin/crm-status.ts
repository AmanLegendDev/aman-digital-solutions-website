export const PROJECT_BOOKING_STATUSES = ["NEW", "REVIEWING", "CONTACTED", "IN_PROGRESS", "CONVERTED", "CLOSED", "REJECTED"] as const;
export const CONTACT_INQUIRY_STATUSES = ["new", "contacted", "in-progress", "completed", "archived"] as const;

export function isProjectBookingStatus(value: string): value is (typeof PROJECT_BOOKING_STATUSES)[number] {
  return (PROJECT_BOOKING_STATUSES as readonly string[]).includes(value);
}

export function isContactInquiryStatus(value: string): value is (typeof CONTACT_INQUIRY_STATUSES)[number] {
  return (CONTACT_INQUIRY_STATUSES as readonly string[]).includes(value);
}
