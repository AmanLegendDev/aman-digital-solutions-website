"use server";

import { getServerSession } from "next-auth";
import { Types, type Model } from "mongoose";
import sanitizeHtml from "sanitize-html";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth/auth";
import { connectDB } from "@/lib/db/connect";
import Blog from "@/models/Blog";
import FAQ from "@/models/FAQ";
import Gallery from "@/models/Gallery";
import Location from "@/models/Location";
import Offer from "@/models/Offer";
import PricingPlan from "@/models/PricingPlan";
import Testimonial from "@/models/Testimonial";

export type AdminContentType = "blog" | "faq" | "gallery" | "locations" | "offers" | "pricing" | "testimonials";

type AdminImageValue = { url: string; publicId?: string; alt?: string } | null;
type AdminUpdateValue = string | number | boolean | AdminImageValue;

const richFields: Record<AdminContentType, string[]> = {
  blog: ["content"],
  faq: ["answer"],
  gallery: ["description"],
  locations: ["description"],
  offers: ["description", "termsAndConditions"],
  pricing: [],
  testimonials: ["quote"],
};

const safeHtmlOptions: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "h2", "h3", "h4", "blockquote", "a"],
  allowedAttributes: { a: ["href", "target", "rel"] },
  allowedSchemes: ["http", "https", "mailto"],
};

const imageFields = ["image", "coverImage", "cardImage", "heroImage", "ogImage"];

const registry: Record<AdminContentType, { model: Model<any>; editable: string[]; route: string }> = {
  blog: { model: Blog, editable: ["title", "slug", "excerpt", "content", "coverImage", "ogImage", "author", "category", "featured", "published", "displayOrder"], route: "/admin/blog" },
  faq: { model: FAQ, editable: ["question", "slug", "answer", "image", "category", "featured", "published", "displayOrder"], route: "/admin/faq" },
  gallery: { model: Gallery, editable: ["title", "slug", "shortDescription", "description", "coverImage", "ogImage", "featured", "published", "displayOrder"], route: "/admin/gallery" },
  locations: { model: Location, editable: ["name", "slug", "shortDescription", "description", "image", "ogImage", "city", "state", "country", "featured", "published", "displayOrder"], route: "/admin/locations" },
  offers: { model: Offer, editable: ["title", "slug", "shortDescription", "description", "termsAndConditions", "cardImage", "heroImage", "ogImage", "offerPrice", "discountLabel", "featured", "published", "displayOrder"], route: "/admin/offers" },
  pricing: { model: PricingPlan, editable: ["name", "slug", "shortDescription", "image", "price", "isFeatured", "isPublished", "displayOrder"], route: "/admin/pricing" },
  testimonials: { model: Testimonial, editable: ["name", "slug", "quote", "image", "ogImage", "role", "company", "location", "rating", "featured", "published", "displayOrder"], route: "/admin/testimonials" },
};

async function assertAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") throw new Error("Unauthorized");
}

export async function getAdminContentItems(type: AdminContentType) {
  await assertAdmin();
  const config = registry[type];
  if (!config) throw new Error("Unknown content type");
  await connectDB();
  const items = await config.model.find({}).sort({ displayOrder: 1, createdAt: -1 }).limit(250).lean();
  const sanitized = items.map((item: Record<string, any>) => {
    const record = { ...item };
    for (const field of richFields[type]) {
      if (typeof record[field] === "string") record[field] = sanitizeHtml(record[field], safeHtmlOptions);
    }
    return record;
  });
  return JSON.parse(JSON.stringify(sanitized));
}

export async function updateAdminContentItem(type: AdminContentType, id: string, input: Record<string, AdminUpdateValue>) {
  await assertAdmin();
  const config = registry[type];
  if (!config || !Types.ObjectId.isValid(id)) return { success: false, error: "Invalid content record." };

  const updates: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (!config.editable.includes(key)) continue;

    if (value === null && imageFields.includes(key)) {
      updates[key] = null;
      continue;
    }

    if (typeof value === "string") {
      if (value.length > 50000) return { success: false, error: "A field is too long." };
      updates[key] = sanitizeHtml(value.trim(), safeHtmlOptions);
      continue;
    }

    if (typeof value === "number") {
      if (!Number.isFinite(value) || value < 0) return { success: false, error: "Please enter a valid non-negative number." };
      updates[key] = value;
      continue;
    }

    if (typeof value === "boolean") {
      updates[key] = value;
      continue;
    }

    if (value && typeof value === "object" && imageFields.includes(key)) {
      const image = value as Record<string, unknown>;
      if (Object.keys(image).some((field) => !["url", "publicId", "alt"].includes(field))) {
        return { success: false, error: "Invalid image data." };
      }
      if (typeof image.url !== "string" || image.url.length > 2048) {
        return { success: false, error: "Please upload a valid image." };
      }
      try {
        const parsed = new URL(image.url);
        if (parsed.protocol !== "https:") throw new Error("Invalid protocol");
      } catch {
        return { success: false, error: "Image URLs must use HTTPS." };
      }
      if (image.publicId !== undefined && (typeof image.publicId !== "string" || image.publicId.length > 500)) {
        return { success: false, error: "Invalid Cloudinary image identifier." };
      }
      if (image.alt !== undefined && (typeof image.alt !== "string" || image.alt.length > 180)) {
        return { success: false, error: "Image alt text must be under 180 characters." };
      }
      updates[key] = {
        url: image.url,
        ...(typeof image.publicId === "string" ? { publicId: image.publicId } : {}),
        ...(typeof image.alt === "string" ? { alt: image.alt.trim() } : {}),
      };
    }
  }

  if (!Object.keys(updates).length) return { success: false, error: "No editable fields were supplied." };
  await connectDB();
  try {
    const updated = await config.model.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });
    if (!updated) return { success: false, error: "Record not found." };
  } catch (error) {
    console.error("ADMIN_CONTENT_UPDATE_ERROR", error);
    return { success: false, error: "Update failed. Check required fields and unique slugs." };
  }
  revalidatePath(config.route);
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  return { success: true };
}

export async function deleteAdminContentItem(type: AdminContentType, id: string) {
  await assertAdmin();
  const config = registry[type];
  if (!config || !Types.ObjectId.isValid(id)) return { success: false, error: "Invalid content record." };
  await connectDB();
  const result = await config.model.deleteOne({ _id: new Types.ObjectId(id) });
  if (!result.deletedCount) return { success: false, error: "Record not found." };
  revalidatePath(config.route);
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  return { success: true };
}
