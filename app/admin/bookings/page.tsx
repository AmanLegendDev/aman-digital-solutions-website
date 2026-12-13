import { getAdminCrmData } from "@/actions/admin-crm.actions";
import CrmManager from "@/components/admin/crm/CrmManager";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const data = await getAdminCrmData();
  return <CrmManager kind="booking" records={data.bookings} counts={data.bookingCounts}/>;
}
