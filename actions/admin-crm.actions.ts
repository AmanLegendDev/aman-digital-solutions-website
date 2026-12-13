"use server";

import { getServerSession } from "next-auth";
import { Types } from "mongoose";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth/auth";
import { connectDB } from "@/lib/db/connect";
import ProjectRequest from "@/models/ProjectRequest";
import Contact from "@/models/Contact";
import { isContactInquiryStatus, isProjectBookingStatus } from "@/lib/admin/crm-status";

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") throw new Error("Unauthorized");
}

function validFollowUp(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function getAdminCrmData() {
  await requireAdmin();
  await connectDB();
  const [bookings, inquiries, bookingCounts, inquiryCounts] = await Promise.all([
    ProjectRequest.find({}).select("requestId fullName companyName email phone location currentWebsite preferredContactMethod projectType projectDescription requiredPages requiredFeatures timeline budgetRange leadSource status adminNotes followUpAt createdAt updatedAt").sort({ createdAt: -1 }).limit(250).lean(),
    Contact.find({}).select("name email phone company service budget message status adminNotes followUpAt createdAt updatedAt").sort({ createdAt: -1 }).limit(250).lean(),
    ProjectRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Contact.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);
  return {
    bookings: JSON.parse(JSON.stringify(bookings)),
    inquiries: JSON.parse(JSON.stringify(inquiries)),
    bookingCounts: JSON.parse(JSON.stringify(bookingCounts)),
    inquiryCounts: JSON.parse(JSON.stringify(inquiryCounts)),
  };
}

export async function updateProjectBooking(input: { id: string; status: string; adminNotes: string; followUpAt?: string }) {
  await requireAdmin();
  if (!Types.ObjectId.isValid(input.id)) return { success: false, error: "Invalid booking." };
  if (!isProjectBookingStatus(input.status)) return { success: false, error: "Invalid booking status." };
  if (typeof input.adminNotes !== "string" || input.adminNotes.length > 5000) return { success: false, error: "Notes are too long." };
  const followUpAt = validFollowUp(input.followUpAt);
  if (followUpAt === undefined) return { success: false, error: "Invalid follow-up date." };
  await connectDB();
  const result = await ProjectRequest.updateOne({ _id: new Types.ObjectId(input.id) }, { $set: { status: input.status, adminNotes: input.adminNotes.trim(), followUpAt } }, { runValidators: true });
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
  if (!isContactInquiryStatus(input.status)) return { success: false, error: "Invalid inquiry status." };
  if (typeof input.adminNotes !== "string" || input.adminNotes.length > 5000) return { success: false, error: "Notes are too long." };
  const followUpAt = validFollowUp(input.followUpAt);
  if (followUpAt === undefined) return { success: false, error: "Invalid follow-up date." };
  await connectDB();
  const result = await Contact.updateOne({ _id: new Types.ObjectId(input.id) }, { $set: { status: input.status, adminNotes: input.adminNotes.trim(), followUpAt } }, { runValidators: true });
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
