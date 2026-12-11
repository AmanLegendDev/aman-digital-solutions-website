import { getAdminContentItems, type AdminContentType } from "@/actions/admin-content.actions";
import ContentManager from "@/components/admin/ContentManager";

export const dynamic = "force-dynamic";

export default async function Page() {
  const records = await getAdminContentItems("faq" as AdminContentType);
  return <ContentManager type="faq" records={records}/>;
}
