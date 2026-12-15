import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowRight, Calendar, MapPin } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import {
  buildDirectoryItemListJsonLd,
  fetchPublicDirectory,
  findCategoryMetaBySlug,
  getPublicSiteOrigin,
  titleCaseFromSlug,
} from "@/lib/directory";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ cidade: string; categoria: string }>;
}): Promise<Metadata> {
  const { cidade, categoria } = await params;
  const headerStore = await headers();
  const origin = getPublicSiteOrigin(
    headerStore.get("host"),
    headerStore.get("x-forwarded-proto"),
  );
  const cityLabel = titleCaseFromSlug(cidade);
  const catMeta = findCategoryMetaBySlug(categoria);
  const catLabel = catMeta?.pluralLabel ?? titleCaseFromSlug(categoria);

  const title = `${catLabel} em ${cityLabel} — Mapa e Agendamento Online | FlowSyncApps`;
  const description = `Veja profissionais de ${catLabel.toLowerCase()} em ${cityLabel} no mapa do bairro, com avaliações de vizinhos, orçamento no WhatsApp e agendamento online.`;

  return {
    title,
    description,
    alternates: {
      canonical: `${origin}/profissionais/${cidade}/${categoria}`,
    },
    robots: { index: true, follow: true },
  };
}

export default async function LocalCategoryDirectoryPage({
  params,
}: {
  params: Promise<{ cidade: string; categoria: string }>;
}) {
  const { cidade, categoria } = await params;
  const headerStore = await headers();
  const origin = getPublicSiteOrigin(
    headerStore.get("host"),
    headerStore.get("x-forwarded-proto"),
  );

  const cityLabel = titleCaseFromSlug(cidade);
  const catMeta = findCategoryMetaBySlug(categoria);
  const catLabel = catMeta?.pluralLabel ?? titleCaseFromSlug(categoria);

  const { businesses } = await fetchPublicDirectory({
    city: cityLabel,
    categorySlug: categoria,
    limit: 60,
  });

  const pageTitle = `${catLabel} em ${cityLabel}`;
  const jsonLd = buildDirectoryItemListJsonLd(businesses, origin, pageTitle);

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#F7F6F2",
        color: "#161614",
        fontFamily: "var(--fs-font-sans)",
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header
        style={{
          borderBottom: "1px solid #E4E1D8",
          backgroundColor: "rgba(247, 246, 242, 0.94)",
          backdropFilter: "blur(10px)",
          position: "sticky",
          top: 0,
          zIndex: 40,
        }}
      >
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

          <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "13px" }}>
            <Link
              href="/profissionais"
              style={{ color: "#5B584F", textDecoration: "none", fontWeight: 500 }}
            >
              Mapa completo
            </Link>
            <Link
              href="/admin"
              style={{
                backgroundColor: "#157F56",
                color: "#FFFFFF",
                padding: "8px 14px",
                borderRadius: "8px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Cadastrar negócio
            </Link>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: "1120px", margin: "0 auto", padding: "40px 20px 80px" }}>
        <nav
          aria-label="Breadcrumb"
          style={{ marginBottom: "16px", fontSize: "13px", color: "#858075" }}
        >
          <Link href="/" style={{ color: "#5B584F", textDecoration: "none" }}>
            FlowSyncApps
          </Link>{" "}
          /{" "}
          <Link
            href="/profissionais"
            style={{ color: "#5B584F", textDecoration: "none" }}
          >
            Profissionais
          </Link>{" "}
          / <span style={{ color: "#161614" }}>{cityLabel}</span> /{" "}
          <span style={{ color: "#157F56", fontWeight: 500 }}>{catLabel}</span>
        </nav>

        <h1
          style={{
            margin: "0 0 10px",
            fontFamily: "var(--fs-font-display)",
            fontSize: "clamp(28px, 4vw, 40px)",
            fontWeight: 600,
            lineHeight: 1.12,
            letterSpacing: "-0.03em",
            color: "#161614",
          }}
        >
          {catLabel} em {cityLabel}
        </h1>
        <p
          style={{
            margin: "0 0 32px",
            maxWidth: "660px",
            fontSize: "15px",
            lineHeight: 1.6,
            color: "#5B584F",
          }}
        >
          Consulte perfis verificados no bairro, fotos reais e contato direto
          pelo WhatsApp ou agendamento online.
        </p>

        {businesses.length === 0 ? (
          <div
            style={{
              padding: "32px 24px",
              borderRadius: "16px",
              border: "1px solid #E4E1D8",
              backgroundColor: "#FFFFFF",
            }}
          >
            <h2
              style={{
                margin: "0 0 8px",
                fontFamily: "var(--fs-font-display)",
                fontSize: "20px",
                fontWeight: 600,
                color: "#161614",
              }}
            >
              Seja o primeiro profissional de {catLabel.toLowerCase()} em {cityLabel}
            </h2>
            <p
              style={{
                margin: "0 0 20px",
                color: "#5B584F",
                fontSize: "14px",
                lineHeight: 1.6,
                maxWidth: "56ch",
              }}
            >
              Ainda não há profissionais desta categoria publicados em {cityLabel}.
              Cadastre seu perfil gratuitamente pelo celular e apareça no mapa do
              seu bairro.
            </p>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <Link
                href="/admin"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "11px 18px",
                  borderRadius: "10px",
                  backgroundColor: "#157F56",
                  color: "#FFFFFF",
                  fontWeight: 600,
                  fontSize: "14px",
                  textDecoration: "none",
                }}
              >
                Cadastrar grátis em {cityLabel}
                <ArrowRight size={16} strokeWidth={1.75} />
              </Link>
              <Link
                href="/profissionais"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "11px 18px",
                  borderRadius: "10px",
                  border: "1px solid #D3CEC2",
                  backgroundColor: "#FFFFFF",
                  color: "#161614",
                  fontWeight: 600,
                  fontSize: "14px",
                  textDecoration: "none",
                }}
              >
                Ver todo o mapa
              </Link>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 310px), 1fr))",
              gap: "16px",
            }}
          >
            {businesses.map((biz) => (
              <article
                key={biz.slug}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  padding: "20px",
                  borderRadius: "16px",
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E4E1D8",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "12px",
                      color: "#157F56",
                      fontWeight: 500,
                      marginBottom: "8px",
                    }}
                  >
                    <MapPin size={13} strokeWidth={1.75} />
                    {[biz.neighborhood, biz.city, biz.state].filter(Boolean).join(" · ") ||
                      cityLabel}
                  </div>
                  <h2
                    style={{
                      margin: "0 0 8px",
                      fontFamily: "var(--fs-font-display)",
                      fontSize: "19px",
                      fontWeight: 600,
                      color: "#161614",
                    }}
                  >
                    {biz.display_name}
                  </h2>
                  <p
                    style={{
                      margin: "0 0 14px",
                      fontSize: "14px",
                      lineHeight: 1.55,
                      color: "#5B584F",
                    }}
                  >
                    {biz.description ??
                      "Atendimento no bairro com contato direto e agendamento online."}
                  </p>
                  {biz.address_line && !biz.hide_exact_address && (
                    <p style={{ margin: "0 0 16px", fontSize: "12px", color: "#858075" }}>
                      {biz.address_line}
                    </p>
                  )}
                </div>

                <Link
                  href={`/p/${biz.slug}`}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "10px 16px",
                    borderRadius: "8px",
                    backgroundColor: "#157F56",
                    color: "#FFFFFF",
                    fontWeight: 600,
                    fontSize: "13px",
                    textDecoration: "none",
                  }}
                >
                  <Calendar size={15} strokeWidth={1.75} />
                  Ver perfil e horários
                </Link>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
