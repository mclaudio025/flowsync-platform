import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export const metadata: Metadata = {
  title: "Termos de Uso | FlowSyncApps",
  description:
    "Termos de Uso, transparência de anúncios patrocinados (CDC), regras de avaliações, cancelamento e isenção de responsabilidade do FlowSyncApps.",
};

export default function TermsPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#F7F6F2",
        color: "#161614",
        fontFamily: "var(--fs-font-sans)",
      }}
    >
      <header
        style={{
          borderBottom: "1px solid #E4E1D8",
          backgroundColor: "rgba(247, 246, 242, 0.94)",
          backdropFilter: "blur(10px)",
        }}
      >
        <div
          style={{
            maxWidth: "760px",
            margin: "0 auto",
            padding: "12px 20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <BrandMark href="/" size={26} />
          <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: "13px" }}>
            <Link
              href="/profissionais"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                color: "#157F56",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              <ArrowLeft size={14} strokeWidth={1.75} />
              Mapa de profissionais
            </Link>
            <Link href="/privacidade" style={{ color: "#5B584F", textDecoration: "underline" }}>
              Privacidade (LGPD)
            </Link>
          </div>
        </div>
      </header>

      <main
        style={{
          maxWidth: "760px",
          margin: "0 auto",
          padding: "36px 20px 72px",
        }}
      >
        <article
          style={{
            backgroundColor: "#FFFFFF",
            border: "1px solid #E4E1D8",
            borderRadius: "16px",
            padding: "32px 28px",
            display: "grid",
            gap: "24px",
            lineHeight: 1.65,
            color: "#3E3C36",
          }}
        >
          <header style={{ borderBottom: "1px solid #E4E1D8", paddingBottom: "16px" }}>
            <h1
              style={{
                margin: "0 0 6px",
                fontFamily: "var(--fs-font-display)",
                fontSize: "28px",
                fontWeight: 600,
                color: "#161614",
              }}
            >
              Termos de uso
            </h1>
            <p style={{ margin: 0, fontSize: "13px", color: "#858075" }}>
              Última atualização: 15 de dezembro de 2026
            </p>
          </header>

          <section>
            <h2 style={{ margin: "0 0 8px", fontFamily: "var(--fs-font-display)", color: "#161614", fontSize: "18px", fontWeight: 600 }}>
              1. Natureza da plataforma e isenção de responsabilidade
            </h2>
            <p style={{ margin: "0 0 10px" }}>
              O <strong>FlowSyncApps</strong> atua exclusivamente como plataforma tecnológica de descoberta local (guia e mapa de profissionais), página de agendamento, emissão de recibo digital simples e ponte de contato via WhatsApp entre moradores e prestadores de serviços independentes.
            </p>
            <p style={{ margin: 0 }}>
              O FlowSyncApps <strong>não executa serviços</strong>, <strong>não emprega os profissionais cadastrados</strong> e <strong>não intermedia pagamentos de obras ou atendimentos</strong>. Toda negociação de orçamento, garantia, execução, segurança no local e pagamento ocorre diretamente entre cliente e prestador.
            </p>
          </section>

          <section>
            <h2 style={{ margin: "0 0 8px", fontFamily: "var(--fs-font-display)", color: "#161614", fontSize: "18px", fontWeight: 600 }}>
              2. Transparência publicitária (CDC Art. 36)
            </h2>
            <p style={{ margin: "0 0 10px" }}>
              Perfis exibidos com a etiqueta <strong>Patrocinado</strong> representam espaços de visibilidade pagos contratados pelo estabelecimento para aparecer nas primeiras posições do bairro.
            </p>
            <p style={{ margin: 0 }}>
              O selo <strong>Indicado por vizinhos</strong> e o selo <strong>Serviço verificado</strong> nunca são vendidos: refletem avaliações enviadas por clientes com verificação antifraude por telefone ou vinculadas a um recibo digital emitido.
            </p>
          </section>

          <section>
            <h2 style={{ margin: "0 0 8px", fontFamily: "var(--fs-font-display)", color: "#161614", fontSize: "18px", fontWeight: 600 }}>
              3. Avaliações, indicações e moderação
            </h2>
            <p style={{ margin: "0 0 10px" }}>
              Cada número de telefone pode registrar apenas <strong>1 indicação por profissional</strong>. É proibida a criação de avaliações falsas, autoindicação fraudulenta ou ataques coordenados de concorrentes.
            </p>
            <p style={{ margin: 0 }}>
              Críticas legítimas sobre atendimento não são ocultadas. Reservamo-nos o direito de remover conteúdos com ofensas pessoais, calúnia, difamação, dados sensíveis de terceiros ou fraude comprovada, assegurando direito de resposta ao profissional. Qualquer usuário pode acionar o botão <strong>Denunciar</strong> para análise e eventual suspensão do perfil.
            </p>
          </section>

          <section>
            <h2 style={{ margin: "0 0 8px", fontFamily: "var(--fs-font-display)", color: "#161614", fontSize: "18px", fontWeight: 600 }}>
              4. Fotos e direito de imagem
            </h2>
            <p style={{ margin: 0 }}>
              Ao enviar fotos de perfil, fachada ou trabalhos realizados, o profissional declara possuir autoria das imagens e autorização expressa de clientes ou terceiros eventualmente retratados, assumindo integral responsabilidade perante terceiros.
            </p>
          </section>

          <section>
            <h2 style={{ margin: "0 0 8px", fontFamily: "var(--fs-font-display)", color: "#161614", fontSize: "18px", fontWeight: 600 }}>
              5. Planos pagos, pausa e cancelamento (CDC Art. 49)
            </h2>
            <p style={{ margin: "0 0 10px" }}>
              O cadastro no Mapa é gratuito. Planos pagos (Destaque + Recibo Digital e Pro Completo) não possuem fidelidade contratual: podem ser pausados ou cancelados antes do próximo ciclo mensal via suporte no WhatsApp.
            </p>
            <p style={{ margin: "0 0 10px" }}>
              Nos termos do <strong>Art. 49 do Código de Defesa do Consumidor</strong>, o contratante tem direito ao arrependimento e reembolso integral em até <strong>7 dias corridos</strong> após a primeira contratação.
            </p>
            <p style={{ margin: 0 }}>
              <strong>Nota Fiscal (NFS-e):</strong> A emissão oficial de NFS-e não está inclusa na Fase 1 (os recibos digitais atuais são comprovantes simples sem valor fiscal e não substituem contador).
            </p>
          </section>

          <section>
            <h2 style={{ margin: "0 0 8px", fontFamily: "var(--fs-font-display)", color: "#161614", fontSize: "18px", fontWeight: 600 }}>
              6. Contato e remoção de conteúdo
            </h2>
            <p style={{ margin: 0 }}>
              Para suporte, denúncias, cancelamentos ou solicitações legais, utilize o botão de atendimento no WhatsApp disponível na plataforma ou o canal oficial em <strong>flowsyncapps.com.br</strong>.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
