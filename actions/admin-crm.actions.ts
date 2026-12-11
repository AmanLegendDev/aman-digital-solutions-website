"use server";

import { getServerSession } from "next-auth";
import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth/auth";
import { connectDB } from "@/lib/db/connect";
import ProjectRequest from "@/models/ProjectRequest";
import Contact from "@/models/Contact";

const BOOKING_STATUSES = ["NEW", "REVIEWING", "CONTACTED", "IN_PROGRESS", "CONVERTED", "CLOSED", "REJECTED"] as const;
const INQUIRY_STATUSES = ["new", "contacted", "in-progress", "completed", "archived"] as const;

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") throw new Error("Unauthorized");
}

function serialize<T extends Record<string, any>>(doc: T) {
  return JSON.parse(JSON.stringify(doc));
}

export async function getAdminCrmData() {
  await requireAdmin();
  await connectDB();
  const [bookings, inquiries, bookingCounts, inquiryCounts] = await Promise.all([
    ProjectRequest.find({}).sort({ createdAt: -1 }).limit(250).lean(),
    Contact.find({}).sort({ createdAt: -1 }).limit(250).lean(),
    ProjectRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Contact.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);
  return {
    bookings: serialize(bookings),
    inquiries: serialize(inquiries),
    bookingCounts: serialize(bookingCounts),
    inquiryCounts: serialize(inquiryCounts),
  };
}

export async function updateProjectBooking(input: { id: string; status: string; adminNotes: string; followUpAt?: string }) {
  await requireAdmin();
  if (!Types.ObjectId.isValid(input.id)) return { success: false, error: "Invalid booking." };
  if (!BOOKING_STATUSES.includes(input.status as (typeof BOOKING_STATUSES)[number])) return { success: false, error: "Invalid booking status." };
  if (input.adminNotes.length > 5000) return { success: false, error: "Notes are too long." };
  await connectDB();
  const result = await ProjectRequest.updateOne(
    { _id: new Types.ObjectId(input.id) },
    { $set: { status: input.status, adminNotes: input.adminNotes.trim(), followUpAt: input.followUpAt ? new Date(input.followUpAt) : null } },
    { runValidators: true }
  );
  if (!result.matchedCount) return { success: false, error: "Booking not found." };
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/dashboard");
  return { success: true };
}

export async function deleteProjectBooking(id: string) {
  await requireAdmin();
  if (!Types.ObjectId.isValid(id)) return { success: false, error: "Invalid booking." };
  await connectDB();
  const result = await ProjectRequest.deleteOne({ _id: new Types.ObjectId(id) });
  if (!result.deletedCount) return { success: false, error: "Booking not found." };
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/dashboard");
  return { success: true };
}

export async function updateContactInquiry(input: { id: string; status: string; adminNotes: string; followUpAt?: string }) {
  await requireAdmin();
  if (!Types.ObjectId.isValid(input.id)) return { success: false, error: "Invalid inquiry." };
  if (!INQUIRY_STATUSES.includes(input.status as (typeof INQUIRY_STATUSES)[number])) return { success: false, error: "Invalid inquiry status." };
  if (input.adminNotes.length > 5000) return { success: false, error: "Notes are too long." };
  await connectDB();
  const result = await Contact.updateOne(
    { _id: new Types.ObjectId(input.id) },
    { $set: { status: input.status, adminNotes: input.adminNotes.trim(), followUpAt: input.followUpAt ? new Date(input.followUpAt) : null } },
    { runValidators: true }
  );
  if (!result.matchedCount) return { success: false, error: "Inquiry not found." };
  revalidatePath("/admin/inquiries");
  revalidatePath("/admin/dashboard");
  return { success: true };
}

export async function deleteContactInquiry(id: string) {
  await requireAdmin();
  if (!Types.ObjectId.isValid(id)) return { success: false, error: "Invalid inquiry." };
  await connectDB();
  const result = await Contact.deleteOne({ _id: new Types.ObjectId(id) });
  if (!result.deletedCount) return { success: false, error: "Inquiry not found." };
  revalidatePath("/admin/inquiries");
  revalidatePath("/admin/dashboard");
  return { success: true };
}
