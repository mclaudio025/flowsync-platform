import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de Privacidade (LGPD) | FlowSyncApps",
  description:
    "Política de Privacidade e Proteção de Dados (LGPD — Lei 13.709/2018 e Marco Civil) do FlowSyncApps.",
};

export default function PrivacyPage() {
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
          <Link href="/termos" style={{ color: "#94A3B8", textDecoration: "underline", fontSize: "13px" }}>
            Ver Termos de Uso
          </Link>
        </div>

        <header style={{ borderBottom: "1px solid rgba(148,163,184,0.18)", paddingBottom: "16px" }}>
          <h1 style={{ margin: "0 0 6px", fontSize: "30px", color: "#FFFFFF" }}>
            Política de Privacidade (LGPD) — FlowSyncApps
          </h1>
          <p style={{ margin: 0, fontSize: "13px", color: "#94A3B8" }}>
            Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018) e o Marco Civil da Internet (Lei nº 12.965/2014). Atualizada em 13/12/2026.
          </p>
        </header>

        <section>
          <h2 style={{ color: "#FFFFFF", fontSize: "19px" }}>1. Quais dados coletamos e por quê (Finalidade e Base Legal)</h2>
          <ul>
            <li>
              <strong>Profissionais cadastrados (Execução de Contrato / Consentimento):</strong> Nome de exibição, categoria, WhatsApp comercial, bairros atendidos, fotos enviadas voluntariamente e localização escolhida no mapa para divulgação pública do serviço.
            </li>
            <li>
              <strong>Modo &ldquo;Atendo em domicílio&rdquo; (Privacy by Design):</strong> Profissionais sem ponto comercial físico podem ativar a opção de ocultar o endereço exato. Nesses casos, a API remove o nome da rua dos dados públicos e o mapa exibe apenas um <strong>raio aproximado de ~650 metros no bairro</strong>.
            </li>
            <li>
              <strong>Moradores usando &ldquo;📍 Perto de mim&rdquo; (Consentimento):</strong> A coordenada de GPS é usada exclusivamente no navegador do usuário para ordenar profissionais por distância. Não armazenamos nem rastreamos o histórico de localização do morador.
            </li>
            <li>
              <strong>Indicações de Vizinhos (Legítimo Interesse / Prevenção à Fraude):</strong> O nome informado e o bairro opcional são exibidos junto à avaliação. O número de WhatsApp solicitado na avaliação é convertido imediatamente em um <strong>código criptográfico irreversível (hash SHA-256)</strong> apenas para impedir votos duplicados (1 por número/profissional). <strong>Nunca exibimos o número nem enviamos spam.</strong>
            </li>
            <li>
              <strong>Registros de acesso (Obrigação Legal — Marco Civil Art. 15):</strong> O hash do endereço IP (<code>ip_hash</code>) e a data/hora do envio de indicações podem ser mantidos por no mínimo <strong>6 (seis) meses</strong> exclusivamente para segurança, prevenção a fraudes e cumprimento de ordem judicial.
            </li>
          </ul>
        </section>

        <section>
          <h2 style={{ color: "#FFFFFF", fontSize: "19px" }}>2. Compartilhamento de Dados</h2>
          <p>
            Não vendemos nem alugamos dados pessoais a terceiros. Utilizamos infraestrutura de nuvem segura (Supabase Cloud e servidor dedicado com criptografia HTTPS/TLS) estritamente para operar o serviço.
          </p>
        </section>

        <section>
          <h2 style={{ color: "#FFFFFF", fontSize: "19px" }}>3. Direitos do Titular (LGPD Art. 18) e Canal de Contato (DPO)</h2>
          <p>
            Você pode solicitar a qualquer momento a confirmação, acesso, correção, anonimização ou exclusão definitiva da sua conta, fotos ou dados cadastrados. Profissionais podem editar ou ocultar seu perfil diretamente no <strong>Painel Admin (/admin)</strong> ou solicitar exclusão completa pelo canal de suporte oficial via WhatsApp disponível em <strong>flowsyncapps.com.br</strong>.
          </p>
        </section>
      </main>
    </div>
  );
}
