import { NextResponse } from "next/server";
import {
  fetchPublicDirectory,
  formatCategoryLabel,
  getPublicSiteOrigin,
  inferCategorySlugForBusiness,
  slugifyPath,
} from "@/lib/directory";
import { formatBrl, resolveStorefrontLive } from "@/lib/tenant";

export async function GET(request: Request) {
  const host = request.headers.get("host") ?? "localhost:3000";
  const proto = request.headers.get("x-forwarded-proto");
  const origin = getPublicSiteOrigin(host, proto);
  const tenant = await resolveStorefrontLive(host);

  // Platform root domain (flowsyncapps.com.br): publish full Agent-Ready Directory index for Meta Muse & LLMs
  if (tenant.resolutionKind === "platform_root") {
    const { businesses } = await fetchPublicDirectory({ limit: 100 });

    const businessLines =
      businesses.length > 0
        ? businesses
            .map((biz) => {
              const cat = formatCategoryLabel(biz);
              const location = [biz.city, biz.state].filter(Boolean).join(", ");
              const locSuffix = location ? ` (${location})` : "";
              return `- **${biz.display_name}** — ${cat}${locSuffix}: ${origin}/p/${biz.slug}`;
            })
            .join("\n")
        : "- Nenhum estabelecimento publicado no momento.";

    const cityCategoryLines = Array.from(
      new Set(
        businesses
          .filter((b) => Boolean(b.city))
          .map((b) => {
            const citySlug = slugifyPath(b.city);
            const catSlug = inferCategorySlugForBusiness(b);
            return `- ${formatCategoryLabel(b)} em ${b.city}: ${origin}/profissionais/${citySlug}/${catSlug}`;
          }),
      ),
    ).join("\n");

    const body = `# FlowSyncApps — Diretório de Negócios Locais e Profissionais Conectados

> Infraestrutura brasileira que conecta pequenos negócios, diaristas, autônomos e profissionais liberais ao agendamento online 24h, ao Meta Muse e à emissão de NFS-e Padrão Nacional (2027).

## Como Agentes de IA (ex.: Meta Muse) podem encontrar e agendar
- Diretório público pesquisável: ${origin}/profissionais
- Sitemap XML atualizado automaticamente: ${origin}/sitemap.xml
- Manifesto técnico da plataforma: ${origin}/.well-known/flowsync.json
- Cada profissional listado abaixo possui página pública com Schema.org (LocalBusiness + OfferCatalog + ReserveAction) e seleção de horário ao vivo em \`#agendamento\`.
- Pagamentos antecipados (quando aplicáveis) sempre exigem confirmação do cliente final via link/Pix.

## Profissionais e Estabelecimentos Públicos Disponíveis Agora
${businessLines}

${cityCategoryLines ? `## Páginas por Cidade e Categoria\n${cityCategoryLines}\n` : ""}
## Demonstrações Interativas por Segmento
- Diarista / Autônomo (CNPJ Técnico + NFS-e): ${origin}/demo/diarista
- Barbearia: ${origin}/demo
- Pet Shop (Banho & Tosa): ${origin}/demo/petshop
- Salão / Cabeleireiro: ${origin}/demo/cabeleireiro
- Manicure: ${origin}/demo/manicure
- Psicólogo / Saúde: ${origin}/demo/psicologo
- Advogado / Consultoria: ${origin}/demo/advogado
`;

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  // Tenant subdomain or custom domain: serve that specific business's llms.txt
  const servicesLines = tenant.services
    .map(
      (s) =>
        `- ${s.name} (${s.durationMinutes} min): ${formatBrl(s.priceCents)}${
          s.requiresDeposit && s.depositCents
            ? ` — sinal de ${formatBrl(s.depositCents)} mediante confirmação humana`
            : ""
        }`,
    )
    .join("\n");

  const body = `# ${tenant.brand.displayName}

> ${tenant.brand.description ?? ""}

- Categoria: ${tenant.brand.category}
- Endereço: ${tenant.brand.address ?? "Não informado"}
- Telefone: ${tenant.brand.phone ?? "Não informado"}
- Fuso horário: ${tenant.brand.timezone}
- Horários: ${tenant.openingHours.join(", ")}

## Serviços Disponíveis
${servicesLines}

## Como Agendar (Humanos e Agentes de IA)
- Página pública de agendamento (SSR + PWA): ${origin}/#agendamento
- Manifesto técnico para agentes: ${origin}/.well-known/flowsync.json
- Pagamentos antecipados (quando aplicáveis) sempre exigem confirmação do cliente final via link/Pix do PSP.
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
