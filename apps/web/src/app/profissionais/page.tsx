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
  DIRECTORY_CATEGORIES,
  buildDirectoryItemListJsonLd,
  fetchPublicDirectory,
  formatCategoryLabel,
  getPublicSiteOrigin,
  inferCategorySlugForBusiness,
  slugifyPath,
} from "@/lib/directory";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title:
    "Diretório de Profissionais e Negócios Locais com Agendamento Online | FlowSyncApps",
  description:
    "Encontre diaristas, barbearias, salões, pet shops, manicures e profissionais liberais conectados para agendamento online 24h pelo celular e pelo Meta Muse.",
  robots: { index: true, follow: true },
};

export default async function PublicDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ cidade?: string; categoria?: string; q?: string }>;
}) {
  const { cidade, categoria, q } = await searchParams;
  const headerStore = await headers();
  const origin = getPublicSiteOrigin(
    headerStore.get("host"),
    headerStore.get("x-forwarded-proto"),
  );

  const { businesses } = await fetchPublicDirectory({
    city: cidade,
    categorySlug: categoria,
    q,
    limit: 60,
  });

  const pageTitle =
    "Profissionais e Negócios Conectados para Agendamento Online — FlowSyncApps";
  const jsonLd = buildDirectoryItemListJsonLd(businesses, origin, pageTitle);

  const uniqueCities = Array.from(
    new Set(
      businesses
        .map((b) => b.city?.trim())
        .filter((c): c is string => Boolean(c)),
    ),
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top right, rgba(49,87,213,0.18), transparent 45%), #060B18",
        color: "#F8FAFC",
        fontFamily: "var(--font-inter, Inter, system-ui, sans-serif)",
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Top Navigation */}
      <header
        style={{
          borderBottom: "1px solid rgba(148, 163, 184, 0.14)",
          backgroundColor: "rgba(6, 11, 24, 0.88)",
          backdropFilter: "blur(12px)",
          position: "sticky",
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            maxWidth: "1120px",
            margin: "0 auto",
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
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

          <nav
            aria-label="Navegação do diretório"
            style={{ display: "flex", alignItems: "center", gap: "18px", fontSize: "14px" }}
          >
            <Link href="/" style={{ color: "#CBD5E1", textDecoration: "none" }}>
              Início
            </Link>
            <Link
              href="/profissionais"
              style={{ color: "#FFFFFF", fontWeight: 600, textDecoration: "none" }}
            >
              Diretório Público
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
              Cadastrar Meu Negócio
            </Link>
          </nav>
        </div>
      </header>

      <main style={{ maxWidth: "1120px", margin: "0 auto", padding: "48px 20px 80px" }}>
        <section style={{ maxWidth: "780px", marginBottom: "36px" }}>
          <h1
            style={{
              margin: "0 0 14px",
              fontSize: "clamp(28px, 4.5vw, 44px)",
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
            }}
          >
            Profissionais e negócios prontos para agendamento online e Meta Muse
          </h1>
          <p style={{ margin: 0, fontSize: "17px", lineHeight: 1.6, color: "#94A3B8" }}>
            Todos os estabelecimentos abaixo mantêm agenda atualizada, tabela de
            serviços e página estruturada para clientes e assistentes de IA
            agendarem direto pelo celular.
          </p>
        </section>

        {/* Search & Filter Form (SSR-friendly GET form) */}
        <form
          method="get"
          action="/profissionais"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "12px",
            padding: "18px",
            borderRadius: "14px",
            backgroundColor: "rgba(15, 23, 42, 0.85)",
            border: "1px solid rgba(148, 163, 184, 0.16)",
            marginBottom: "28px",
          }}
        >
          <input
            type="text"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Buscar por nome ou serviço (ex.: diarista, corte)..."
            aria-label="Buscar por nome ou serviço"
            style={{
              padding: "11px 14px",
              borderRadius: "8px",
              border: "1px solid rgba(148, 163, 184, 0.25)",
              backgroundColor: "#0B1224",
              color: "#F8FAFC",
              fontSize: "14px",
            }}
          />
          <input
            type="text"
            name="cidade"
            defaultValue={cidade ?? ""}
            placeholder="Cidade (ex.: Fortaleza, São Paulo)"
            aria-label="Filtrar por cidade"
            style={{
              padding: "11px 14px",
              borderRadius: "8px",
              border: "1px solid rgba(148, 163, 184, 0.25)",
              backgroundColor: "#0B1224",
              color: "#F8FAFC",
              fontSize: "14px",
            }}
          />
          <select
            name="categoria"
            defaultValue={categoria ?? ""}
            aria-label="Filtrar por categoria"
            style={{
              padding: "11px 14px",
              borderRadius: "8px",
              border: "1px solid rgba(148, 163, 184, 0.25)",
              backgroundColor: "#0B1224",
              color: "#F8FAFC",
              fontSize: "14px",
            }}
          >
            <option value="">Todas as categorias</option>
            {DIRECTORY_CATEGORIES.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            style={{
              padding: "11px 18px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "#3157D5",
              color: "#FFFFFF",
              fontWeight: 600,
              fontSize: "14px",
              cursor: "pointer",
            }}
          >
            Filtrar Profissionais
          </button>
        </form>

        {/* Quick Category Links for SEO & Bots */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "32px",
          }}
        >
          {DIRECTORY_CATEGORIES.map((cat) => {
            const targetCity = slugifyPath(cidade || uniqueCities[0] || "fortaleza");
            return (
              <Link
                key={cat.slug}
                href={`/profissionais/${targetCity}/${cat.slug}`}
                style={{
                  padding: "7px 13px",
                  borderRadius: "999px",
                  border: "1px solid rgba(148, 163, 184, 0.2)",
                  backgroundColor: "rgba(15, 23, 42, 0.65)",
                  color: "#CBD5E1",
                  textDecoration: "none",
                  fontSize: "13px",
                  fontWeight: 500,
                }}
              >
                {cat.label} em {cidade || uniqueCities[0] || "Fortaleza"}
              </Link>
            );
          })}
        </div>

        {/* Results Grid */}
        {businesses.length === 0 ? (
          <div
            style={{
              padding: "40px 24px",
              borderRadius: "16px",
              border: "1px solid rgba(148, 163, 184, 0.18)",
              backgroundColor: "rgba(15, 23, 42, 0.7)",
              textAlign: "center",
            }}
          >
            <h2 style={{ margin: "0 0 10px", fontSize: "20px" }}>
              Ainda não encontramos profissionais com esse filtro
            </h2>
            <p style={{ margin: "0 0 20px", color: "#94A3B8", fontSize: "15px" }}>
              Você trabalha nessa região? Seja o primeiro a aparecer aqui e no
              Meta Muse com 14 dias grátis.
            </p>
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
              Cadastrar meu perfil agora
              <IconArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))",
              gap: "20px",
            }}
          >
            {businesses.map((biz) => {
              const catLabel = formatCategoryLabel(biz);
              const catSlug = inferCategorySlugForBusiness(biz);
              const citySlug = slugifyPath(biz.city || "brasil");
              const location = [biz.city, biz.state].filter(Boolean).join(", ");

              return (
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
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        marginBottom: "12px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#5EEAD4",
                          backgroundColor: "rgba(21, 166, 160, 0.16)",
                          padding: "4px 10px",
                          borderRadius: "999px",
                        }}
                      >
                        {catLabel}
                      </span>
                      {location && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            fontSize: "12px",
                            color: "#94A3B8",
                          }}
                        >
                          <IconMapPin size={13} />
                          {location}
                        </span>
                      )}
                    </div>

                    <h2 style={{ margin: "0 0 8px", fontSize: "20px", color: "#FFFFFF" }}>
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
                        "Agendamento online 24h pelo celular com confirmação imediata."}
                    </p>
                    {biz.address_line && (
                      <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748B" }}>
                        {biz.address_line}
                      </p>
                    )}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      paddingTop: "14px",
                      borderTop: "1px solid rgba(148, 163, 184, 0.12)",
                    }}
                  >
                    <Link
                      href={`/p/${biz.slug}`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "10px 15px",
                        borderRadius: "9px",
                        backgroundColor: biz.brand_primary || "#3157D5",
                        color: "#FFFFFF",
                        fontWeight: 600,
                        fontSize: "13px",
                        textDecoration: "none",
                      }}
                    >
                      <IconCalendar size={14} />
                      Ver Horários e Agendar
                    </Link>

                    {biz.city && (
                      <Link
                        href={`/profissionais/${citySlug}/${catSlug}`}
                        style={{
                          fontSize: "12px",
                          color: "#94A3B8",
                          textDecoration: "none",
                        }}
                      >
                        Mais em {biz.city}
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Acquisition Banner */}
        <section
          style={{
            marginTop: "56px",
            padding: "28px 24px",
            borderRadius: "16px",
            border: "1px solid rgba(49, 87, 213, 0.35)",
            background:
              "linear-gradient(135deg, rgba(49, 87, 213, 0.2), rgba(21, 166, 160, 0.14))",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "20px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ maxWidth: "620px" }}>
            <h2 style={{ margin: "0 0 8px", fontSize: "22px" }}>
              Quer aparecer neste diretório e ser encontrado pelo Meta Muse?
            </h2>
            <p style={{ margin: 0, color: "#CBD5E1", fontSize: "15px", lineHeight: 1.55 }}>
              Crie sua página e agenda sozinho pelo celular em 5 minutos — já
              preparada para emitir Nota Fiscal (NFS-e 2027) em 1 clique. 14 dias
              grátis, sem taxa de adesão.
            </p>
          </div>
          <Link
            href="/admin"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "13px 22px",
              borderRadius: "10px",
              backgroundColor: "#FFFFFF",
              color: "#0F172A",
              fontWeight: 700,
              fontSize: "14px",
              textDecoration: "none",
            }}
          >
            Começar 14 Dias Grátis
            <IconArrowRight size={16} />
          </Link>
        </section>
      </main>
    </div>
  );
}
