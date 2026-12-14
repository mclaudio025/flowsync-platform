import type { Metadata } from "next";
import Link from "next/link";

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
        backgroundColor: "#0B1014",
        color: "#E2E8F0",
        fontFamily: "var(--font-inter, Inter, system-ui, sans-serif)",
        padding: "32px 20px 72px",
      }}
    >
      <main style={{ maxWidth: "780px", margin: "0 auto", display: "grid", gap: "20px", lineHeight: 1.65 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <Link href="/profissionais" style={{ color: "#4ADE80", textDecoration: "none", fontWeight: 700, fontSize: "14px" }}>
            ← Voltar para o Mapa de Profissionais
          </Link>
          <Link href="/privacidade" style={{ color: "#94A3B8", textDecoration: "underline", fontSize: "13px" }}>
            Ver Política de Privacidade (LGPD)
          </Link>
        </div>

        <header style={{ borderBottom: "1px solid rgba(148,163,184,0.18)", paddingBottom: "16px" }}>
          <h1 style={{ margin: "0 0 6px", fontSize: "30px", color: "#FFFFFF" }}>
            Termos de Uso — FlowSyncApps
          </h1>
          <p style={{ margin: 0, fontSize: "13px", color: "#94A3B8" }}>
            Última atualização: 13 de Dezembro de 2026
          </p>
        </header>

        <section>
          <h2 style={{ color: "#FFFFFF", fontSize: "19px" }}>1. Natureza da Plataforma e Isenção de Responsabilidade</h2>
          <p>
            O <strong>FlowSyncApps</strong> atua exclusivamente como uma plataforma tecnológica de descoberta local (guia e mapa de profissionais), página de agendamento e ponte de contato via WhatsApp entre moradores/clientes e prestadores de serviços independentes.
          </p>
          <p>
            O FlowSyncApps <strong>não executa serviços</strong>, <strong>não emprega os profissionais cadastrados</strong> e <strong>não intermedia pagamentos de obras ou atendimentos</strong>. Toda negociação de orçamento, garantia, execução, segurança no local e pagamento ocorre diretamente entre o cliente e o prestador escolhido.
          </p>
        </section>

        <section>
          <h2 style={{ color: "#FFFFFF", fontSize: "19px" }}>2. Transparência Publicitária (CDC Art. 36)</h2>
          <p>
            Perfis exibidos com a etiqueta <strong>DESTAQUE • PATROCINADO</strong> representam espaços de visibilidade pagos contratados pelo estabelecimento para aparecer nas primeiras posições do bairro.
          </p>
          <p>
            O selo <strong>INDICADO POR VIZINHOS</strong> nunca é vendido: ele reflete exclusivamente avaliações orgânicas enviadas por clientes com verificação antifraude por número de telefone.
          </p>
        </section>

        <section>
          <h2 style={{ color: "#FFFFFF", fontSize: "19px" }}>3. Avaliações, Indicações e Moderação</h2>
          <p>
            Cada número de WhatsApp/telefone pode registrar apenas <strong>1 (uma) indicação por profissional</strong>. É estritamente proibida a criação de avaliações falsas, auto-indicação fraudulenta ou ataques coordenados de concorrentes.
          </p>
          <p>
            Críticas legítimas sobre atendimento não são ocultadas. Reservamo-nos o direito de remover apenas conteúdos que contenham ofensas pessoais, calúnia, difamação, dados sensíveis de terceiros ou fraude comprovada, assegurando direito de resposta ao profissional. Qualquer usuário pode acionar o botão <strong>Denunciar (🚩)</strong> para análise ágil e eventual suspensão do perfil.
          </p>
        </section>

        <section>
          <h2 style={{ color: "#FFFFFF", fontSize: "19px" }}>4. Fotos e Direito de Imagem</h2>
          <p>
            Ao enviar fotos de perfil, fachada ou trabalhos realizados, o profissional declara possuir autoria das imagens e autorização expressa de clientes ou terceiros eventualmente retratados, assumindo integral responsabilidade perante terceiros.
          </p>
        </section>

        <section>
          <h2 style={{ color: "#FFFFFF", fontSize: "19px" }}>5. Planos Pagos, Pausa e Cancelamento (CDC Art. 49)</h2>
          <p>
            A Vitrine Básica no Mapa é gratuita. Planos pagos (<em>Destaque no Bairro</em> e <em>Pro App Blindado</em>) não possuem fidelidade contratual: podem ser pausados ou cancelados a qualquer momento antes do próximo ciclo mensal via suporte no WhatsApp.
          </p>
          <p>
            Nos termos do <strong>Art. 49 do Código de Defesa do Consumidor</strong>, o contratante tem direito ao arrependimento e reembolso integral em até <strong>7 (sete) dias corridos</strong> após a primeira contratação.
          </p>
          <p>
            <strong>Nota Fiscal (NFS-e):</strong> A emissão oficial de NFS-e não está inclusa nos planos atuais (encontra-se em desenvolvimento/prévia para fase futura e não compõe a oferta vigente).
          </p>
        </section>

        <section>
          <h2 style={{ color: "#FFFFFF", fontSize: "19px" }}>6. Contato e Remoção de Conteúdo</h2>
          <p>
            Para suporte, denúncias, cancelamentos ou solicitações legais, utilize o botão de atendimento no WhatsApp disponível na plataforma ou o canal oficial em <strong>flowsyncapps.com.br</strong>.
          </p>
        </section>
      </main>
    </div>
  );
}
