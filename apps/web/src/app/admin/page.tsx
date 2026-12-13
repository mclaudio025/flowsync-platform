import { AdminConsole } from "@/components/admin/AdminConsole";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  const supportWhatsapp =
    process.env.SUPPORT_WHATSAPP ?? process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP;
  return <AdminConsole supportWhatsapp={supportWhatsapp} />;
}
