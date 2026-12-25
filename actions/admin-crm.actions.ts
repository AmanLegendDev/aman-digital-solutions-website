"use server";

import { getServerSession } from "next-auth";
import mongoose, { Types } from "mongoose";
import Offer from "@/models/Offer";
import { offerConfirmationFilter } from "@/lib/offers/capacity";
import { notificationRetryFilter, notificationReminderKey } from "@/lib/admin/lead-notifications";
import { ADMIN_EMAIL, EMAIL_FROM, sendEmail } from "@/lib/email/resend";
import { SITE_URL } from "@/lib/seo/site-url";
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
    ProjectRequest.find({}).select("requestId fullName companyName email phone location currentWebsite preferredContactMethod projectType projectDescription requiredPages requiredFeatures timeline budgetRange leadSource offerId offerTitle offerClaimedAt offerConfirmedAt notificationStatus notificationUpdatedAt status adminNotes followUpAt createdAt updatedAt").sort({ createdAt: -1 }).limit(250).lean(),
    Contact.find({}).select("name email phone company service budget message notificationStatus notificationUpdatedAt status adminNotes followUpAt createdAt updatedAt").sort({ createdAt: -1 }).limit(250).lean(),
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
  const result = await ProjectRequest.deleteOne({ _id: new Types.ObjectId(id), offerClaimedAt: null, offerConfirmedAt: null });
  if (!result.deletedCount) return { success: false, error: "Booking not found or capacity is reserved. Release it first if eligible." };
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

/**
 * Explicit payment/approval decision, independent of workflow status.
 * Existing offerClaimedAt records were counted under the legacy system and
 * require reconciliation by the owner; never increment or release them blindly.
 */
export async function setOfferBookingConfirmation(id: string, confirmed: boolean) {
  await requireAdmin();
  if (!Types.ObjectId.isValid(id) || typeof confirmed !== "boolean") {
    return { success: false, error: "Invalid booking decision." };
  }
  await connectDB();
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const booking = await ProjectRequest.findById(id).session(session);
      if (!booking?.offerId) throw new Error("NO_OFFER");
      if (booking.offerClaimedAt && !booking.offerConfirmedAt) throw new Error("LEGACY");
      if (Boolean(booking.offerConfirmedAt) === confirmed) return;

      if (confirmed) {
        // Capture the time during the transaction (including a retry).
        const now = new Date();
        const result = await Offer.updateOne(
          offerConfirmationFilter(booking.offerId, now),
          { $inc: { claimedCount: 1 } },
          { session },
        );
        if (!result.matchedCount) throw new Error("UNAVAILABLE");
        booking.offerConfirmedAt = now;
      } else {
        const result = await Offer.updateOne(
          { _id: booking.offerId, claimedCount: { $gt: 0 } },
          { $inc: { claimedCount: -1 } },
          { session },
        );
        if (!result.matchedCount) throw new Error("RECONCILE");
        booking.offerConfirmedAt = undefined;
      }
      await booking.save({ session });
    });
    revalidatePath("/admin/bookings");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/offers");
    revalidatePath("/offers");
    revalidatePath("/offers/[slug]", "page");
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const messages: Record<string, string> = {
      NO_OFFER: "This request has no linked offer.",
      LEGACY: "This reservation predates the new confirmation flow. Reconcile its existing count before changing it.",
      UNAVAILABLE: "The offer is expired, unpublished, scheduled or has no remaining slots.",
      RECONCILE: "The stored offer count needs review before a slot can be released.",
    };
    return { success: false, error: messages[message] ?? "Unable to update the confirmation. Please retry." };
  } finally {
    await session.endSession();
  }
}


/**
 * An explicit admin reminder for a saved record — never create another lead
 * or send to the customer. Keep personal information inside the CRM.
 */
export async function retryLeadNotification(kind: "booking" | "inquiry", id: string) {
  await requireAdmin();
  if ((kind !== "booking" && kind !== "inquiry") || !Types.ObjectId.isValid(id)) {
    return { success: false, error: "Invalid enquiry." };
  }
  await connectDB();
  const objectId = new Types.ObjectId(id);
  const now = new Date();
  const filter = notificationRetryFilter(objectId, now);
  const claim = { $set: { notificationStatus: "pending", notificationUpdatedAt: now } };
  const result = kind === "booking"
    ? await ProjectRequest.updateOne(filter, claim)
    : await Contact.updateOne(filter, claim);
  if (!result.matchedCount) {
    return { success: false, error: "Already accepted, another attempt is pending, or the retry cooldown has not elapsed." };
  }
  const path = kind === "booking" ? "/admin/bookings" : "/admin/inquiries";
  let accepted = false;
  try {
    const { error, data } = await sendEmail({
      from: EMAIL_FROM,
      to: [ADMIN_EMAIL],
      subject: "ADS: saved enquiry needs review",
      text: `A saved ${kind === "booking" ? "project request" : "contact enquiry"} needs attention. Sign in to the CRM: ${SITE_URL}${path}\nRecord ID: ${id}\nThis is an admin reminder, not a new enquiry.`,
    }, { idempotencyKey: notificationReminderKey(kind, id) });
    accepted = !error && Boolean(data);
  } catch {
    accepted = false;
  }
  // Do not overwrite a newer retry attempt if this request finishes late.
  const lease = { _id: objectId, notificationStatus: "pending" as const, notificationUpdatedAt: now };
  const outcome = { $set: { notificationStatus: accepted ? "accepted" : "failed", notificationUpdatedAt: new Date() } };
  try {
    if (kind === "booking") await ProjectRequest.updateOne(lease, outcome);
    else await Contact.updateOne(lease, outcome);
  } catch {
    return { success: false, error: "Notification outcome could not be recorded. Check the email inbox and CRM before retrying." };
  }
  revalidatePath(path);
  revalidatePath("/admin/dashboard");
  return accepted ? { success: true } : { success: false, error: "The reminder was not accepted by the email provider. The enquiry is still saved." };
}
