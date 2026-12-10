import { NextResponse } from "next/server";
import { formatBrl, resolveStorefrontLive } from "@/lib/tenant";

export async function GET(request: Request) {
  const host = request.headers.get("host") ?? "localhost:3000";
  const proto = request.headers.get("x-forwarded-proto") ?? "http";
  const origin = `${proto}://${host}`;
  const tenant = await resolveStorefrontLive(host);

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
