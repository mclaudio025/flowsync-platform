import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { CategoryIcon } from "@/components/CategoryIcon";
import { DirectoryExplorer } from "@/components/directory/DirectoryExplorer";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";
import {
  DIRECTORY_CATEGORIES,
  buildDirectoryItemListJsonLd,
  fetchPublicDirectory,
  getPublicSiteOrigin,
  slugifyPath,
} from "@/lib/directory";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title:
    "Mapa de Profissionais e Estabelecimentos Indicados no seu Bairro | FlowSyncApps",
  description:
    "Encontre no mapa eletrônicas, cabeleireiros, pedreiros, diaristas, marceneiros, barbearias e pet shops indicados no seu bairro com agendamento online e orçamento no WhatsApp.",
  robots: { index: true, follow: true },
};

export default async function PublicDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ cidade?: string; categoria?: string; q?: string }>;
}) {
  const { cidade, categoria, q } = await searchParams;
  const headerStore = await headers();
  const host = headerStore.get("host");
  const origin = getPublicSiteOrigin(host, headerStore.get("x-forwarded-proto"));

  const { businesses } = await fetchPublicDirectory({
    limit: 100,
    rawHost: host,
  });

  const pageTitle =
    "Mapa de Profissionais e Estabelecimentos Indicados — FlowSyncApps";
  const jsonLd = buildDirectoryItemListJsonLd(businesses, origin, pageTitle);

  const uniqueCities = Array.from(
    new Set(
      businesses
        .map((b) => b.city?.trim())
        .filter((c): c is string => Boolean(c)),
    ),
  );

  return (
    <div className="fs-dir-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Top Navigation */}
      <header className="fs-dir-header">
        <div
          style={{
            maxWidth: "1120px",
            margin: "0 auto",
            padding: "12px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <BrandMark href="/" size={28} />

          <nav
            aria-label="Navegação do mapa de profissionais"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "13px",
              flexShrink: 0,
            }}
          >
            <PwaInstallPrompt
              appName="FlowSyncApps"
              enabled={true}
              accentColor="#157F56"
              accentText="#FFFFFF"
            />
            <Link
              href="/admin"
              style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #D3CEC2",
                color: "#161614",
                padding: "8px 12px",
                borderRadius: "8px",
                fontWeight: 600,
                textDecoration: "none",
                whiteSpace: "nowrap",
              }}
            >
              Anunciar
            </Link>
          </nav>
        </div>
      </header>

      <main
        style={{
          maxWidth: "1120px",
          margin: "0 auto",
          padding: "28px 20px 104px",
        }}
      >
        <section style={{ maxWidth: "680px", marginBottom: "24px" }}>
          <h1
            style={{
              margin: "0 0 8px",
              fontFamily: "var(--fs-font-display)",
              fontSize: "clamp(26px, 3.8vw, 38px)",
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              fontWeight: 600,
              color: "#161614",
            }}
          >
            Profissionais indicados no mapa do seu bairro
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: "15px",
              lineHeight: 1.55,
              color: "#5B584F",
            }}
          >
            Eletrônicas, cabeleireiros, barbearias, pedreiros, diaristas,
            marceneiros e pet shops perto de você — com orçamento direto no
            WhatsApp ou agendamento online.
          </p>
        </section>

        {/* Interactive Map + Discovery Explorer */}
        <DirectoryExplorer
          initialBusinesses={businesses}
          initialCity={cidade ?? ""}
          initialCategory={categoria ?? ""}
          initialQuery={q ?? ""}
        />

        {/* SEO / Meta Muse Quick Regional Links */}
        <section style={{ marginTop: "40px" }}>
          <p
            style={{
              margin: "0 0 10px",
              fontSize: "13px",
              fontWeight: 600,
              color: "#5B584F",
            }}
          >
            Buscas rápidas por categoria
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {DIRECTORY_CATEGORIES.map((cat) => {
              const targetCity = slugifyPath(
                cidade || uniqueCities[0] || "fortaleza",
              );
              return (
                <Link
                  key={cat.slug}
                  href={`/profissionais/${targetCity}/${cat.slug}`}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "6px 12px",
                    borderRadius: "8px",
                    border: "1px solid #E4E1D8",
                    backgroundColor: "#FFFFFF",
                    color: "#3E3C36",
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: 500,
                  }}
                >
                  <CategoryIcon slug={cat.slug} size={13} color={cat.pinColor} strokeWidth={1.75} />
                  <span>
                    {cat.label} em {cidade || uniqueCities[0] || "Fortaleza"}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Acquisition Banner — Clean charcoal card matching Claro Cartográfico */}
        <section
          style={{
            marginTop: "40px",
            padding: "28px 24px",
            borderRadius: "16px",
            backgroundColor: "#161614",
            color: "#F7F6F2",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "20px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ maxWidth: "600px" }}>
            <h2
              style={{
                margin: "0 0 8px",
                fontFamily: "var(--fs-font-display)",
                fontSize: "22px",
                fontWeight: 600,
                color: "#FFFFFF",
              }}
            >
              Quer seu trabalho visível e indicado no mapa do bairro?
            </h2>
            <p
              style={{
                margin: 0,
                color: "#B8B5AA",
                fontSize: "14px",
                lineHeight: 1.6,
              }}
            >
              Cadastre seu perfil grátis pelo celular, marque sua área no mapa e
              envie recibos digitais que trazem avaliações verificadas de
              clientes reais.
            </p>
          </div>
          <Link
            href="/admin"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "12px 20px",
              borderRadius: "10px",
              backgroundColor: "#157F56",
              color: "#FFFFFF",
              fontWeight: 600,
              fontSize: "14px",
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            Cadastrar meu negócio
            <ArrowRight size={16} strokeWidth={1.75} />
          </Link>
        </section>
      </main>
    </div>
  );
}
