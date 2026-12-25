/** wa.me needs an international number without a + or formatting. Never guess
 * a missing country code or turn arbitrary strings into telephone numbers. */
export function whatsappLink(value?: string | null, message?: string): string | undefined {
  const raw = value?.trim();
  if (!raw || !/^\+?[\d ()-]+$/.test(raw)) return;
  const digits = raw.replace(/\D/g, "");
  if (!/^[1-9]\d{7,14}$/.test(digits)) return;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function settingsWhatsApp(settings?: {
  whatsappNumber?: string | null;
  contact?: { whatsapp?: string | null } | null;
} | null, message?: string) {
  return whatsappLink(settings?.whatsappNumber, message) ??
    whatsappLink(settings?.contact?.whatsapp, message);
}
