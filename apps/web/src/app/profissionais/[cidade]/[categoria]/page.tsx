import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import {
  IconArrowRight,
  IconCalendar,
  IconMapPin,
  IconSparkles,
} from "@/components/icons";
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

  const title = `${catLabel} em ${cityLabel} — Agende Online pelo Celular ou Meta Muse | FlowSyncApps`;
  const description = `Veja horários disponíveis, serviços e preços de ${catLabel.toLowerCase()} em ${cityLabel}. Agendamento online 24h direto pelo celular ou assistentes de IA como o Meta Muse.`;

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

  const pageTitle = `${catLabel} em ${cityLabel} com Agendamento Online`;
  const jsonLd = buildDirectoryItemListJsonLd(businesses, origin, pageTitle);

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top right, rgba(21,166,160,0.16), transparent 45%), #060B18",
        color: "#F8FAFC",
        fontFamily: "var(--font-inter, Inter, system-ui, sans-serif)",
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header
        style={{
          borderBottom: "1px solid rgba(148, 163, 184, 0.14)",
          backgroundColor: "rgba(6, 11, 24, 0.9)",
        }}
      >
        <div
          style={{
            maxWidth: "1080px",
            margin: "0 auto",
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              color: "#FFFFFF",
              textDecoration: "none",
              fontWeight: 700,
              fontSize: "17px",
            }}
          >
            <span
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: "linear-gradient(135deg, #3157D5, #15A6A0)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconSparkles size={15} color="#FFFFFF" />
            </span>
            FlowSyncApps
          </Link>

          <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: "14px" }}>
            <Link
              href="/profissionais"
              style={{ color: "#CBD5E1", textDecoration: "none" }}
            >
              Todos os Profissionais
            </Link>
            <Link
              href="/admin"
              style={{
                backgroundColor: "#3157D5",
                color: "#FFFFFF",
                padding: "9px 16px",
                borderRadius: "8px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Cadastrar Meu Perfil
            </Link>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: "1080px", margin: "0 auto", padding: "48px 20px 80px" }}>
        <nav
          aria-label="Breadcrumb"
          style={{ marginBottom: "18px", fontSize: "13px", color: "#94A3B8" }}
        >
          <Link href="/" style={{ color: "#94A3B8", textDecoration: "none" }}>
            FlowSyncApps
          </Link>{" "}
          /{" "}
          <Link
            href="/profissionais"
            style={{ color: "#94A3B8", textDecoration: "none" }}
          >
            Profissionais
          </Link>{" "}
          / <span style={{ color: "#F8FAFC" }}>{cityLabel}</span> /{" "}
          <span style={{ color: "#5EEAD4" }}>{catLabel}</span>
        </nav>

        <h1
          style={{
            margin: "0 0 12px",
            fontSize: "clamp(28px, 4.5vw, 42px)",
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
          }}
        >
          {catLabel} em {cityLabel}
        </h1>
        <p
          style={{
            margin: "0 0 34px",
            maxWidth: "740px",
            fontSize: "16px",
            lineHeight: 1.6,
            color: "#94A3B8",
          }}
        >
          Escolha um profissional ou estabelecimento abaixo para consultar
          horários ao vivo, preços e confirmar seu agendamento online em
          segundos — sem precisar trocar dezenas de mensagens.
        </p>

        {businesses.length === 0 ? (
          <div
            style={{
              padding: "36px 24px",
              borderRadius: "16px",
              border: "1px solid rgba(148, 163, 184, 0.18)",
              backgroundColor: "rgba(15, 23, 42, 0.78)",
            }}
          >
            <h2 style={{ margin: "0 0 10px", fontSize: "21px" }}>
              Seja o primeiro profissional de {catLabel.toLowerCase()} em{" "}
              {cityLabel} conectado ao Meta Muse
            </h2>
            <p
              style={{
                margin: "0 0 22px",
                color: "#94A3B8",
                fontSize: "15px",
                lineHeight: 1.6,
              }}
            >
              Ainda não há profissionais desta categoria publicados em{" "}
              {cityLabel}. Cadastre-se agora pelo celular em 5 minutos, ative
              sua página pública e comece a receber agendamentos e emitir Nota
              Fiscal (NFS-e 2027) com 14 dias grátis.
            </p>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <Link
                href="/admin"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "12px 20px",
                  borderRadius: "10px",
                  backgroundColor: "#3157D5",
                  color: "#FFFFFF",
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Cadastrar em {cityLabel} (14 dias grátis)
                <IconArrowRight size={16} />
              </Link>
              {categoria === "diarista" && (
                <Link
                  href="/demo/diarista"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "12px 20px",
                    borderRadius: "10px",
                    border: "1px solid rgba(148, 163, 184, 0.25)",
                    color: "#F8FAFC",
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  Ver Exemplo de App para Diarista
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))",
              gap: "20px",
            }}
          >
            {businesses.map((biz) => (
              <article
                key={biz.slug}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  padding: "22px",
                  borderRadius: "16px",
                  backgroundColor: "rgba(15, 23, 42, 0.88)",
                  border: "1px solid rgba(148, 163, 184, 0.16)",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "12px",
                      color: "#5EEAD4",
                      marginBottom: "10px",
                    }}
                  >
                    <IconMapPin size={13} />
                    {[biz.city, biz.state].filter(Boolean).join(", ") || cityLabel}
                  </div>
                  <h2 style={{ margin: "0 0 8px", fontSize: "20px" }}>
                    {biz.display_name}
                  </h2>
                  <p
                    style={{
                      margin: "0 0 14px",
                      fontSize: "14px",
                      lineHeight: 1.55,
                      color: "#94A3B8",
                    }}
                  >
                    {biz.description ??
                      "Atendimento com agendamento online pelo celular ou Meta Muse."}
                  </p>
                  {biz.address_line && (
                    <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748B" }}>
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
                    padding: "11px 16px",
                    borderRadius: "9px",
                    backgroundColor: biz.brand_primary || "#3157D5",
                    color: "#FFFFFF",
                    fontWeight: 600,
                    fontSize: "14px",
                    textDecoration: "none",
                  }}
                >
                  <IconCalendar size={15} />
                  Ver Horários e Agendar Online
                </Link>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
