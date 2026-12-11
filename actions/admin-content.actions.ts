"use server";

import { getServerSession } from "next-auth";
import { Types, type Model } from "mongoose";\nimport sanitizeHtml from "sanitize-html";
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

const registry: Record<AdminContentType, { model: Model<any>; editable: string[]; route: string }> = {
  blog: { model: Blog, editable: ["title","slug","excerpt","content","author","category","featured","published","displayOrder"], route: "/admin/blog" },
  faq: { model: FAQ, editable: ["question","slug","answer","category","featured","published","displayOrder"], route: "/admin/faq" },
  gallery: { model: Gallery, editable: ["title","slug","shortDescription","description","featured","published","displayOrder"], route: "/admin/gallery" },
  locations: { model: Location, editable: ["name","slug","shortDescription","description","city","state","country","featured","published","displayOrder"], route: "/admin/locations" },
  offers: { model: Offer, editable: ["title","slug","shortDescription","description","offerPrice","discountLabel","featured","published","displayOrder"], route: "/admin/offers" },
  pricing: { model: PricingPlan, editable: ["name","slug","shortDescription","price","isFeatured","isPublished","displayOrder"], route: "/admin/pricing" },
  testimonials: { model: Testimonial, editable: ["name","slug","quote","role","company","location","rating","featured","published","displayOrder"], route: "/admin/testimonials" },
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
  return JSON.parse(JSON.stringify(items));
}

export async function updateAdminContentItem(type: AdminContentType, id: string, input: Record<string, string | number | boolean>) {
  await assertAdmin();
  const config = registry[type];
  if (!config || !Types.ObjectId.isValid(id)) return { success: false, error: "Invalid content record." };
  const updates: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(input)) {
    if (!config.editable.includes(key)) continue;
    if (typeof value === "string") {
      if (value.length > 20000) return { success: false, error: "A field is too long." };
      updates[key] = sanitizeHtml(value.trim(), {\n        allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "h2", "h3", "h4", "blockquote", "a"],\n        allowedAttributes: { a: ["href", "target", "rel"] },\n        allowedSchemes: ["http", "https", "mailto"],\n      });
    } else if (typeof value === "number") {
      if (!Number.isFinite(value) || value < 0) return { success: false, error: "Please enter a valid non-negative number." };
      updates[key] = value;
    } else if (typeof value === "boolean") {
      updates[key] = value;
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
