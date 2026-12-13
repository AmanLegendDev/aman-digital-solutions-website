import { getAdminCrmData } from "@/actions/admin-crm.actions";
import CrmManager from "@/components/admin/crm/CrmManager";

export const dynamic = "force-dynamic";

export default async function InquiriesPage() {
  const data = await getAdminCrmData();
  return <CrmManager kind="inquiry" records={data.inquiries} counts={data.inquiryCounts}/>;
}
