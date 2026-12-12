import { z } from "zod";

const optionalUrl = z.preprocess(
  (value) => (typeof value === "string" && !value.trim() ? undefined : value),
  z.string().trim().url().optional()
);

const optionalEmail = z.preprocess(
  (value) => (typeof value === "string" && !value.trim() ? undefined : value),
  z.string().trim().email().optional()
);

const imageSchema = z.object({
  url: z.string().trim().url(),
  publicId: z.string().trim().optional(),
  alt: z.string().trim().max(160).optional(),
});

const businessHourSchema = z.object({
  day: z.string().trim().optional().default(""),
  isOpen: z.boolean().optional().default(true),
  openTime: z.string().trim().optional(),
  closeTime: z.string().trim().optional(),
});

const socialLinksSchema = z.object({
  instagram: optionalUrl,
  facebook: optionalUrl,
  linkedin: optionalUrl,
  youtube: optionalUrl,
  twitter: optionalUrl,
  github: optionalUrl,
});

const contactSchema = z.object({
  email: optionalEmail,
  phone: z.string().trim().optional(),
  whatsapp: z.string().trim().optional(),
  address: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  country: z.string().trim().optional(),
  postalCode: z.string().trim().optional(),
});

export const siteSettingsSchema =
  z.object({
    siteName: z.preprocess(
      (value) => (typeof value === "string" && !value.trim() ? undefined : value),
      z.string().trim().min(2).max(150).optional().default("Aman Digital Solutions")
    ),

    tagline: z
      .string()
      .trim()
      .max(250)
      .optional(),

    description: z
      .string()
      .trim()
      .max(1000)
      .optional(),

    logo: imageSchema.nullable().optional(),

    favicon: imageSchema.nullable().optional(),

    contact: contactSchema.optional().default({}),

    socialLinks: socialLinksSchema.optional().default({}),

    businessHours: z
      .array(businessHourSchema)
      .default([]),

    primaryEmail: optionalEmail,

    primaryPhone: z
      .string()
      .trim()
      .optional(),

    whatsappNumber: z
      .string()
      .trim()
      .optional(),

    defaultOgImage: imageSchema.nullable().optional(),

    footerText: z
      .string()
      .trim()
      .max(500)
      .optional(),

    copyrightText: z
      .string()
      .trim()
      .max(250)
      .optional(),

    googleMapsUrl: optionalUrl,

    googleAnalyticsId: z
      .string()
      .trim()
      .optional(),

    googleTagManagerId: z
      .string()
      .trim()
      .optional(),

    facebookPixelId: z
      .string()
      .trim()
      .optional(),

    maintenanceMode:
      z.boolean().default(false),

    maintenanceTitle: z
      .string()
      .trim()
      .max(150)
      .optional(),

    maintenanceMessage: z
      .string()
      .trim()
      .max(500)
      .optional(),

    showCookieBanner:
      z.boolean().default(false),

    cookieMessage: z
      .string()
      .trim()
      .max(500)
      .optional(),

    seoTitle: z
      .string()
      .trim()
      .max(70)
      .optional(),

    seoDescription: z
      .string()
      .trim()
      .max(160)
      .optional(),

    defaultCanonicalBaseUrl: z.preprocess(
      (value) => (typeof value === "string" && !value.trim() ? undefined : value),
      z.string().trim().url().optional().default("https://www.amandigitalsolutions.com")
    ),
  });

export type SiteSettingsInput =
  z.infer<typeof siteSettingsSchema>;