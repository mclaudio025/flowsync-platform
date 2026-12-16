import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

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
            <Link href="/termos" style={{ color: "#5B584F", textDecoration: "underline" }}>
              Termos de uso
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
              Política de privacidade (LGPD)
            </h1>
            <p style={{ margin: 0, fontSize: "13px", color: "#858075" }}>
              Em conformidade com a LGPD (Lei nº 13.709/2018) e o Marco Civil da Internet (Lei nº 12.965/2014). Atualizada em 15/12/2026.
            </p>
          </header>

          <section>
            <h2 style={{ margin: "0 0 10px", fontFamily: "var(--fs-font-display)", color: "#161614", fontSize: "18px", fontWeight: 600 }}>
              1. Dados coletados e finalidade
            </h2>
            <ul style={{ margin: 0, paddingLeft: "20px", display: "grid", gap: "10px" }}>
              <li>
                <strong>Profissionais cadastrados:</strong> nome de exibição, categoria, WhatsApp comercial, bairros atendidos, fotos enviadas voluntariamente e localização escolhida no mapa para divulgação pública do serviço.
              </li>
              <li>
                <strong>Modo domicílio (Privacy by Design):</strong> profissionais sem ponto comercial físico podem ocultar o endereço exato. A API remove o nome da rua dos dados públicos e o mapa exibe apenas um <strong>raio aproximado de 650 metros no bairro</strong>.
              </li>
              <li>
                <strong>Moradores usando Perto de mim:</strong> a coordenada de GPS é usada exclusivamente no navegador para ordenar profissionais por distância. Não armazenamos histórico de localização do morador.
              </li>
              <li>
                <strong>Indicações e avaliações verificadas:</strong> o nome informado e o bairro opcional aparecem junto à avaliação. O número de WhatsApp é convertido imediatamente em um <strong>hash criptográfico SHA-256 irreversível</strong> apenas para impedir votos duplicados. Nunca exibimos o número nem enviamos spam.
              </li>
              <li>
                <strong>Registros de acesso (Marco Civil Art. 15):</strong> o hash do IP (<code>ip_hash</code>) e a data/hora do envio de indicações podem ser mantidos por no mínimo 6 meses exclusivamente para segurança, prevenção a fraudes e cumprimento de ordem judicial.
              </li>
            </ul>
          </section>

          <section>
            <h2 style={{ margin: "0 0 8px", fontFamily: "var(--fs-font-display)", color: "#161614", fontSize: "18px", fontWeight: 600 }}>
              2. Compartilhamento de dados
            </h2>
            <p style={{ margin: 0 }}>
              Não vendemos nem alugamos dados pessoais a terceiros. Utilizamos infraestrutura de nuvem segura (Supabase Cloud e servidor dedicado com criptografia HTTPS/TLS) estritamente para operar o serviço.
            </p>
          </section>

          <section>
            <h2 style={{ margin: "0 0 8px", fontFamily: "var(--fs-font-display)", color: "#161614", fontSize: "18px", fontWeight: 600 }}>
              3. Direitos do titular (LGPD Art. 18) e contato
            </h2>
            <p style={{ margin: 0 }}>
              Você pode solicitar confirmação, acesso, correção, anonimização ou exclusão definitiva da sua conta, fotos ou dados cadastrados. Profissionais podem editar ou ocultar seu perfil diretamente no <strong>Painel (/admin)</strong> ou solicitar exclusão completa pelo suporte oficial em <strong>flowsyncapps.com.br</strong>.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
