import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { ServiceReceipt } from "@flowsync/shared-types";
import { ReceiptViewer } from "@/components/receipt/ReceiptViewer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Recibo Digital de Serviço | FlowSyncApps",
  robots: { index: false, follow: false },
};

async function fetchReceiptServer(code: string, rawHost?: string | null) {
  const candidates: string[] = [];
  const add = (val?: string) => {
    const clean = val?.trim().replace(/\/$/, "");
    if (
      clean &&
      /^https?:\/\//i.test(clean) &&
      !clean.includes(",") &&
      !clean.includes("SEU-DOMINIO") &&
      !candidates.includes(clean)
    ) {
      candidates.push(clean);
    }
  };

  add(process.env.INTERNAL_API_URL);
  add(process.env.NEXT_PUBLIC_API_URL);
  const host = (rawHost ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  if (host.includes("flowsyncapps.com.br") || process.env.NODE_ENV === "production") {
    add("https://api.flowsyncapps.com.br");
  }
  add("http://localhost:4000");

  for (let i = 0; i < candidates.length; i += 1) {
    const base = candidates[i]!;
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      i === 0 && base.startsWith("http://flowsync") ? 2500 : 6000,
    );
    try {
      const res = await fetch(
        `${base}/api/v1/public/receipts/${encodeURIComponent(code)}`,
        { cache: "no-store", signal: controller.signal },
      );
      clearTimeout(timeout);
      if (res.status === 404) return null;
      if (res.ok) {
        const json = (await res.json()) as {
          success?: boolean;
          data?: {
            receipt: ServiceReceipt;
            business: {
              slug: string;
              display_name: string;
              business_category: string;
              phone: string | null;
              neighborhood: string | null;
              city: string | null;
              state: string | null;
              logo_url: string | null;
              brand_primary: string;
            };
          };
        };
        if (json.success && json.data?.receipt) {
          return json.data;
        }
      }
    } catch {
      clearTimeout(timeout);
    }
  }
  return null;
}

export default async function PublicReceiptPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const headerStore = await headers();
  const data = await fetchReceiptServer(code, headerStore.get("host"));
  if (!data) {
    notFound();
  }
  return <ReceiptViewer receipt={data.receipt} business={data.business} />;
}
