import { getBillingCenterData } from "@/actions/billing.actions";
import BillingCenter from "@/components/admin/billing/BillingCenter";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const data = await getBillingCenterData();
  return <BillingCenter initialData={JSON.parse(JSON.stringify(data))} />;
}
