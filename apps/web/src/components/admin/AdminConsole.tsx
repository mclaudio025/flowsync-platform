"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type {
  AuditLogEntry,
  AuthUser,
  BookingRecord,
  BusinessIndication,
  CreateBookingRequest,
  Customer,
  FiscalInvoice,
  FiscalProviderName,
  FiscalReductionCategory,
  IndicationsSummary,
  MemberRole,
  OrganizationDetail,
  OrganizationDomain,
  OrganizationFiscalProfile,
  OrganizationMember,
  Professional,
  ReceiptPaymentMethod,
  ServiceItem,
  ServiceMode,
  ServiceReceipt,
  StorefrontThemePreset,
  TaxRegime,
} from "@flowsync/shared-types";
import { Button, EmptyState, StatusBadge } from "@flowsync/design-system";
import {
  BadgeCheck,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Globe,
  Lock,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageCircle,
  Palette,
  Plus,
  ReceiptText,
  Scissors,
  Shield,
  Star,
  User,
  Users,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { CalendarBoard } from "@/components/admin/CalendarBoard";
import "@/components/admin/admin.css";
import { LocationPinPicker } from "@/components/directory/LocationPinPicker";
import { PhotoGalleryUploader } from "@/components/directory/PhotoGalleryUploader";
import { WhatsAppSupportButton } from "@/components/WhatsAppSupportButton";
import { ApiClientError, platformApi } from "@/lib/api-client";

const SESSION_STORAGE_KEY = "flowsync_admin_token";

type AdminSection =
  | "calendar"
  | "receipts"
  | "services"
  | "professionals"
  | "customers"
  | "fiscal"
  | "brand"
  | "profile"
  | "members"
  | "domains"
  | "audit";

const cardStyle: React.CSSProperties = {
  backgroundColor: "#FFFFFF",
  border: "1px solid #E4E1D8",
  borderRadius: "16px",
  padding: "24px",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: "10px",
  border: "1px solid #D3CEC2",
  fontSize: "14px",
  backgroundColor: "#F7F6F2",
  color: "#161614",
};

const labelStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  fontSize: "13px",
  fontWeight: 600,
  color: "#161614",
};

function todayIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function formatBrl(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

const ONBOARDING_TEMPLATES: Array<{
  key: string;
  label: string;
  category: string;
  placeholder: string;
}> = [
  { key: "barbearia", label: "Barbearia", category: "HairSalon", placeholder: "Ex.: Barbearia Ouro" },
  { key: "petshop", label: "Pet Shop / Banho & Tosa", category: "PetStore", placeholder: "Ex.: PetCare Banho & Tosa" },
  { key: "salao", label: "Cabeleireiro / Salão", category: "HairSalon", placeholder: "Ex.: Studio Ana Cabelos" },
  { key: "eletronica", label: "Eletrônica / Assistência", category: "ElectronicsRepair", placeholder: "Ex.: Eletrônica Central" },
  { key: "pedreiro", label: "Pedreiro / Reformas", category: "HomeAndConstructionBusiness", placeholder: "Ex.: José Pedreiro & Reformas" },
  { key: "marceneiro", label: "Marceneiro / Móveis", category: "HomeAndConstructionBusiness", placeholder: "Ex.: Marcenaria Silva" },
  { key: "diarista", label: "Diarista / Faxina", category: "ProfessionalService", placeholder: "Ex.: Maria Lima Diarista" },
  { key: "eletricista", label: "Eletricista / Técnico", category: "ProfessionalService", placeholder: "Ex.: Carlos Eletricista" },
  { key: "ar_condicionado", label: "Ar-Condicionado", category: "HVACBusiness", placeholder: "Ex.: FrioTech Climatização" },
  { key: "pintor", label: "Pintor Residencial", category: "HousePainter", placeholder: "Ex.: Pinturas do Paulo" },
  { key: "manicure", label: "Manicure / Estética", category: "BeautySalon", placeholder: "Ex.: Studio Nails Julia" },
  { key: "psicologo", label: "Psicólogo / Saúde", category: "MedicalBusiness", placeholder: "Ex.: Dra. Camila Psicologia" },
  { key: "advogado", label: "Advogado / Consultoria", category: "LegalService", placeholder: "Ex.: Dr. Marcos Advocacia" },
  { key: "autonomo", label: "Outro Profissional", category: "ProfessionalService", placeholder: "Ex.: Serviços do João" },
];

export function AdminConsole({
  supportWhatsapp,
}: {
  supportWhatsapp?: string;
} = {}) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [orgs, setOrgs] = useState<OrganizationDetail[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>("");
  const [activeSection, setActiveSection] = useState<AdminSection>("calendar");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{
    tone: "success" | "danger";
    text: string;
  } | null>(null);

  // Auth
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("demo@flowsync.local");
  const [authPassword, setAuthPassword] = useState("FlowSync123!");
  const [authFullName, setAuthFullName] = useState("");

  // Onboarding
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showAdvancedNav, setShowAdvancedNav] = useState(false);
  const [commissionPct, setCommissionPct] = useState<number>(50);
  const [newOrgTemplate, setNewOrgTemplate] = useState("barbearia");
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgSlug, setNewOrgSlug] = useState("");
  const [newOrgCategory, setNewOrgCategory] = useState("HairSalon");
  const [newOrgCity, setNewOrgCity] = useState("");
  const [newOrgState, setNewOrgState] = useState("");
  const [newOrgPhone, setNewOrgPhone] = useState("");

  // Business Core state
  const [calendarDate, setCalendarDate] = useState<string>(todayIsoDate());
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);

  // New service / professional / customer forms
  const [svcName, setSvcName] = useState("");
  const [svcCategory, setSvcCategory] = useState("Corte");
  const [svcDuration, setSvcDuration] = useState("40");
  const [svcPriceReais, setSvcPriceReais] = useState("55");
  const [svcDeposit, setSvcDeposit] = useState(false);

  const [proName, setProName] = useState("");
  const [proSpecialty, setProSpecialty] = useState("Barbeiro Especialista");
  const [proColor, setProColor] = useState("#C99746");

  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");

  // Platform Core sub-resources
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [domains, setDomains] = useState<OrganizationDomain[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Fiscal Core (NFS-e Padrão Nacional 2027)
  const [fiscalProfile, setFiscalProfile] =
    useState<OrganizationFiscalProfile | null>(null);
  const [fiscalInvoices, setFiscalInvoices] = useState<FiscalInvoice[]>([]);
  const [receipts, setReceipts] = useState<ServiceReceipt[]>([]);
  const [orgIndications, setOrgIndications] = useState<BusinessIndication[]>([]);
  const [orgIndSummary, setOrgIndSummary] = useState<IndicationsSummary | null>(null);
  const [recCustomerName, setRecCustomerName] = useState("");
  const [recCustomerPhone, setRecCustomerPhone] = useState("");
  const [recServiceDesc, setRecServiceDesc] = useState("");
  const [recAmountReais, setRecAmountReais] = useState("");
  const [recPaymentMethod, setRecPaymentMethod] = useState<ReceiptPaymentMethod>("pix");
  const [recIssuerDoc, setRecIssuerDoc] = useState("");
  const [recNotes, setRecNotes] = useState("");
  const [lastCreatedReceipt, setLastCreatedReceipt] = useState<ServiceReceipt | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [taxRegime, setTaxRegime] = useState<TaxRegime>("mei");
  const [fiscalCnpj, setFiscalCnpj] = useState("");
  const [municipalReg, setMunicipalReg] = useState("");
  const [cityIbge, setCityIbge] = useState("2304400");
  const [defaultNbs, setDefaultNbs] = useState("1.2201.11.00");
  const [reductionCat, setReductionCat] =
    useState<FiscalReductionCategory>("none");
  const [fiscalProvider, setFiscalProvider] =
    useState<FiscalProviderName>("sandbox_nacional");

  // Profile & Brand forms
  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("HairSalon");
  const [phone, setPhone] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [serviceNeighborhoodsText, setServiceNeighborhoodsText] = useState("");
  const [city, setCity] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [hideExactAddress, setHideExactAddress] = useState(false);
  const [visitFeeLabel, setVisitFeeLabel] = useState("");
  const [availableThisWeek, setAvailableThisWeek] = useState(true);
  const [isolateStorefront, setIsolateStorefront] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [galleryPhotos, setGalleryPhotos] = useState<string[]>([]);
  const [photoRightsConfirmed, setPhotoRightsConfirmed] = useState(false);
  const [serviceMode, setServiceMode] = useState<ServiceMode>("both");
  const [publicStatus, setPublicStatus] = useState(true);

  const [brandPrimary, setBrandPrimary] = useState("#C99746");
  const [brandSecondary, setBrandSecondary] = useState("#15A6A0");
  const [themePreset, setThemePreset] =
    useState<StorefrontThemePreset>("dark_luxury");
  const [pwaEnabled, setPwaEnabled] = useState(true);

  // Member & Domain forms
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<MemberRole>("member");
  const [customDomain, setCustomDomain] = useState("");

  const activeOrg = orgs.find((o) => o.id === selectedOrgId) ?? orgs[0];
  const isOrgAdmin =
    activeOrg?.role === "owner" || activeOrg?.role === "admin";
  const accentColor = activeOrg?.settings.brand_primary ?? "#157F56";

  const showMessage = (tone: "success" | "danger", text: string) => {
    setBanner({ tone, text });
  };

  const syncOrgForms = useCallback((org: OrganizationDetail | undefined) => {
    if (!org) return;
    setDisplayName(org.profile.display_name);
    setDescription(org.profile.description ?? "");
    setCategory(org.profile.business_category);
    setPhone(org.profile.phone ?? "");
    setAddressLine(org.profile.address_line ?? "");
    setNeighborhood(org.profile.neighborhood ?? "");
    setServiceNeighborhoodsText(
      (org.profile.service_neighborhoods ?? []).join(", "),
    );
    setCity(org.profile.city ?? "");
    setStateCode(org.profile.state ?? "");
    setLatitude(org.profile.latitude ?? null);
    setLongitude(org.profile.longitude ?? null);
    setHideExactAddress(Boolean(org.profile.hide_exact_address));
    setVisitFeeLabel(org.profile.visit_fee_label ?? "");
    setAvailableThisWeek(org.profile.available_this_week ?? true);
    setIsolateStorefront(Boolean(org.profile.isolate_storefront));
    setLogoUrl(org.profile.logo_url ?? null);
    setGalleryPhotos(org.profile.gallery_photos ?? []);
    setPhotoRightsConfirmed(Boolean(org.profile.photo_rights_confirmed_at));
    setServiceMode(org.profile.service_mode ?? "both");
    setPublicStatus(org.profile.public_status);
    setBrandPrimary(org.settings.brand_primary);
    setBrandSecondary(org.settings.brand_secondary);
    setPwaEnabled(org.settings.pwa_enabled);
    const savedPreset = org.settings.settings?.theme_preset;
    setThemePreset(
      savedPreset === "classic_light" || savedPreset === "modern_blue"
        ? savedPreset
        : "dark_luxury",
    );
  }, []);

  const loadSession = useCallback(async (sessionToken: string) => {
    setLoading(true);
    try {
      const me = await platformApi.me(sessionToken);
      setUser(me.user);
      setOrgs(me.organizations);
      setSelectedOrgId((prev) => {
        const exists = me.organizations.some((o) => o.id === prev);
        return exists ? prev : (me.organizations[0]?.id ?? "");
      });
    } catch {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      setToken(null);
      setUser(null);
      setOrgs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOrgData = useCallback(
    async (sessionToken: string, org: OrganizationDetail, date: string) => {
      try {
        const [
          svcRes,
          proRes,
          custRes,
          bookRes,
          membersRes,
          domainsRes,
        ] = await Promise.all([
          platformApi.listServices(sessionToken, org.id),
          platformApi.listProfessionals(sessionToken, org.id),
          platformApi.listCustomers(sessionToken, org.id),
          platformApi.listBookings(sessionToken, org.id, date),
          platformApi.listMembers(sessionToken, org.id),
          platformApi.listDomains(sessionToken, org.id),
        ]);
        setServices(svcRes.services);
        setProfessionals(proRes.professionals);
        setCustomers(custRes.customers);
        setBookings(bookRes.bookings);
        setMembers(membersRes.members);
        setDomains(domainsRes.domains);

        // Load Digital Receipts & Neighbor Indications resiliently
        const [recRes, indRes] = await Promise.all([
          platformApi.listReceipts(sessionToken, org.id, 30).catch(() => ({ receipts: [] })),
          platformApi
            .listOrganizationIndications(sessionToken, org.id, 50)
            .catch(() => ({ indications: [], summary: null })),
        ]);
        setReceipts(recRes.receipts);
        setOrgIndications(indRes.indications);
        setOrgIndSummary(indRes.summary);

        if (org.role === "owner" || org.role === "admin" || org.role === "manager") {
          const [fpRes, invRes] = await Promise.all([
            platformApi.getFiscalProfile(sessionToken, org.id),
            platformApi.listFiscalInvoices(sessionToken, org.id),
          ]);
          setFiscalProfile(fpRes.profile);
          setFiscalInvoices(invRes.invoices);
          setTaxRegime(fpRes.profile.tax_regime);
          setFiscalCnpj(fpRes.profile.cnpj_or_technical_cnpj ?? "");
          setMunicipalReg(fpRes.profile.municipal_registration ?? "");
          setCityIbge(fpRes.profile.city_ibge_code ?? "2304400");
          setDefaultNbs(fpRes.profile.default_nbs_code ?? "1.2201.11.00");
          setReductionCat(fpRes.profile.reduction_category);
          setFiscalProvider(fpRes.profile.provider);
        } else {
          setFiscalProfile(null);
          setFiscalInvoices([]);
        }

        if (org.role === "owner" || org.role === "admin") {
          const auditRes = await platformApi.listAuditLogs(
            sessionToken,
            org.id,
          );
          setAuditLogs(auditRes.logs);
        } else {
          setAuditLogs([]);
        }
      } catch (err) {
        showMessage(
          "danger",
          err instanceof Error ? err.message : "Erro ao carregar dados.",
        );
      }
    },
    [],
  );

  useEffect(() => {
    const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (saved) {
      setToken(saved);
      void loadSession(saved);
    }
  }, [loadSession]);

  useEffect(() => {
    syncOrgForms(activeOrg);
    if (token && activeOrg) {
      void loadOrgData(token, activeOrg, calendarDate);
    }
  }, [activeOrg, calendarDate, token, syncOrgForms, loadOrgData]);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    setLoading(true);
    try {
      const res =
        authMode === "login"
          ? await platformApi.login({
              email: authEmail,
              password: authPassword,
            })
          : await platformApi.register({
              email: authEmail,
              password: authPassword,
              full_name: authFullName,
            });
      sessionStorage.setItem(SESSION_STORAGE_KEY, res.access_token);
      setToken(res.access_token);
      await loadSession(res.access_token);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Não foi possível conectar ao servidor agora. Tente novamente em instantes.";
      showMessage("danger", msg);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setOrgs([]);
    setSelectedOrgId("");
    setBanner(null);
  }

  async function handleCreateOrg(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await platformApi.createOrganization(token, {
        name: newOrgName,
        slug: newOrgSlug || slugify(newOrgName),
        business_category: newOrgCategory,
        timezone: "America/Fortaleza",
        template_key: newOrgTemplate,
        auto_seed_starter: true,
        ...(newOrgCity.trim() ? { city: newOrgCity.trim() } : {}),
        ...(newOrgState.trim() ? { state: newOrgState.trim().toUpperCase() } : {}),
        ...(newOrgPhone.trim() ? { phone: newOrgPhone.trim() } : {}),
      });
      await loadSession(token);
      setSelectedOrgId(res.organization.id);
      setShowOnboarding(false);
      setActiveSection("profile");
      setNewOrgName("");
      setNewOrgSlug("");
      setNewOrgCity("");
      setNewOrgState("");
      setNewOrgPhone("");
      showMessage(
        "success",
        `Pronto! "${res.organization.name}" já nasceu com 3 serviços prontos e sua página pública no ar. Compartilhe no WhatsApp ou ajuste os preços em Serviços!`,
      );
    } catch (err) {
      showMessage("danger", err instanceof Error ? err.message : "Erro ao criar.");
    }
  }

  async function handleCreateBooking(input: CreateBookingRequest) {
    if (!token || !activeOrg) return;
    try {
      await platformApi.createAdminBooking(token, activeOrg.id, input);
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage("success", "Agendamento confirmado na agenda.");
    } catch (err) {
      showMessage(
        "danger",
        err instanceof Error ? err.message : "Erro ao agendar.",
      );
      throw err;
    }
  }

  async function handleCancelBooking(bookingId: string) {
    if (!token || !activeOrg) return;
    try {
      await platformApi.cancelBooking(token, activeOrg.id, bookingId);
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage("success", "Agendamento cancelado e horário liberado.");
    } catch (err) {
      showMessage(
        "danger",
        err instanceof Error ? err.message : "Erro ao cancelar.",
      );
    }
  }

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !activeOrg) return;
    try {
      const priceCents = Math.round(Number(svcPriceReais.replace(",", ".")) * 100);
      await platformApi.createService(token, activeOrg.id, {
        name: svcName,
        category: svcCategory,
        duration_minutes: Number(svcDuration) || 40,
        price_cents: Number.isFinite(priceCents) ? priceCents : 5000,
        requires_deposit: svcDeposit,
        deposit_cents: svcDeposit ? Math.round(priceCents * 0.3) : null,
      });
      setSvcName("");
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage("success", "Serviço cadastrado e publicado no App PWA / Meta Muse.");
    } catch (err) {
      showMessage("danger", err instanceof Error ? err.message : "Erro ao salvar serviço.");
    }
  }

  async function handleCreateProfessional(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !activeOrg) return;
    try {
      await platformApi.createProfessional(token, activeOrg.id, {
        name: proName,
        specialty: proSpecialty,
        avatar_color: proColor,
        work_start_hour: 8,
        work_end_hour: 19,
      });
      setProName("");
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage("success", "Profissional adicionado à grade de agenda.");
    } catch (err) {
      showMessage("danger", err instanceof Error ? err.message : "Erro ao adicionar profissional.");
    }
  }

  async function handleCreateCustomer(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !activeOrg) return;
    try {
      await platformApi.createCustomer(token, activeOrg.id, {
        full_name: custName,
        phone: custPhone,
      });
      setCustName("");
      setCustPhone("");
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage("success", "Cliente cadastrado.");
    } catch (err) {
      showMessage("danger", err instanceof Error ? err.message : "Erro ao cadastrar cliente.");
    }
  }

  async function handleSaveBrand(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !activeOrg) return;
    try {
      await platformApi.updateSettings(token, activeOrg.id, {
        brand_primary: brandPrimary,
        brand_secondary: brandSecondary,
        pwa_enabled: pwaEnabled,
        settings: { theme_preset: themePreset },
      });
      await loadSession(token);
      showMessage("success", "Tema White-Label e PWA atualizados ao vivo!");
    } catch (err) {
      showMessage("danger", err instanceof Error ? err.message : "Erro ao salvar.");
    }
  }

  async function handleCreateReceipt(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !activeOrg) return;
    const normalized = recAmountReais.replace(/\./g, "").replace(",", ".").trim();
    const numeric = Number(normalized);
    if (!Number.isFinite(numeric) || numeric < 0) {
      showMessage("danger", "Informe um valor válido em reais (ex.: 150,00).");
      return;
    }
    try {
      const res = await platformApi.createReceipt(token, activeOrg.id, {
        customer_name: recCustomerName.trim(),
        customer_phone: recCustomerPhone.trim() || null,
        service_description: recServiceDesc.trim(),
        amount_cents: Math.round(numeric * 100),
        payment_method: recPaymentMethod,
        issuer_document: recIssuerDoc.trim() || null,
        notes: recNotes.trim() || null,
      });
      setLastCreatedReceipt(res.receipt);
      setRecCustomerName("");
      setRecCustomerPhone("");
      setRecServiceDesc("");
      setRecAmountReais("");
      setRecNotes("");
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage(
        "success",
        `Recibo ${res.receipt.receipt_code} emitido! Envie no WhatsApp do cliente para ganhar uma avaliação verificada.`,
      );
    } catch (err) {
      showMessage(
        "danger",
        err instanceof Error ? err.message : "Erro ao emitir recibo.",
      );
    }
  }

  async function handleReplyIndication(indicationId: string) {
    if (!token || !activeOrg) return;
    const text = (replyDrafts[indicationId] ?? "").trim();
    if (text.length < 2) return;
    try {
      await platformApi.replyToIndication(token, activeOrg.id, indicationId, {
        owner_reply: text,
      });
      setReplyDrafts((prev) => ({ ...prev, [indicationId]: "" }));
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage("success", "Resposta publicada na avaliação do cliente!");
    } catch (err) {
      showMessage(
        "danger",
        err instanceof Error ? err.message : "Erro ao responder avaliação.",
      );
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !activeOrg) return;
    const hasPhotos = Boolean(logoUrl) || galleryPhotos.length > 0;
    if (hasPhotos && !photoRightsConfirmed) {
      showMessage(
        "danger",
        "Marque a declaração de autoria e autorização de imagem antes de salvar suas fotos.",
      );
      return;
    }
    const parsedNeighborhoods = serviceNeighborhoodsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await platformApi.updateProfile(token, activeOrg.id, {
        display_name: displayName,
        description: description || null,
        business_category: category,
        phone: phone || null,
        address_line: addressLine || null,
        neighborhood: neighborhood || null,
        service_neighborhoods: parsedNeighborhoods,
        city: city || null,
        state: stateCode || null,
        latitude,
        longitude,
        hide_exact_address: hideExactAddress,
        visit_fee_label: visitFeeLabel.trim() || null,
        available_this_week: availableThisWeek,
        isolate_storefront: isolateStorefront,
        logo_url: logoUrl,
        gallery_photos: galleryPhotos,
        photo_rights_confirmed: hasPhotos ? photoRightsConfirmed : undefined,
        service_mode: serviceMode,
        public_status: publicStatus,
      });
      await loadSession(token);
      showMessage("success", "Perfil comercial, fotos e posição no mapa salvos!");
    } catch (err) {
      showMessage("danger", err instanceof Error ? err.message : "Erro ao salvar.");
    }
  }

  async function handleInviteMember(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !activeOrg) return;
    try {
      await platformApi.inviteMember(token, activeOrg.id, {
        email: inviteEmail,
        full_name: inviteName || undefined,
        role: inviteRole,
      });
      setInviteEmail("");
      setInviteName("");
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage("success", "Membro adicionado à equipe.");
    } catch (err) {
      showMessage("danger", err instanceof Error ? err.message : "Erro ao convidar.");
    }
  }

  async function handleChangeMemberRole(userId: string, role: MemberRole) {
    if (!token || !activeOrg) return;
    try {
      await platformApi.updateMember(token, activeOrg.id, userId, { role });
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage("success", "Papel atualizado.");
    } catch (err) {
      showMessage("danger", err instanceof Error ? err.message : "Erro ao atualizar papel.");
    }
  }

  async function handleAddDomain(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !activeOrg) return;
    try {
      await platformApi.addDomain(token, activeOrg.id, {
        domain: customDomain,
        is_primary: false,
      });
      setCustomDomain("");
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage("success", "Domínio registrado. Aponte o DNS e verifique.");
    } catch (err) {
      showMessage("danger", err instanceof Error ? err.message : "Erro ao adicionar domínio.");
    }
  }

  async function handleVerifyDomain(domainId: string) {
    if (!token || !activeOrg) return;
    try {
      await platformApi.verifyDomain(token, activeOrg.id, domainId);
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage("success", "Domínio verificado para Caddy On-Demand TLS!");
    } catch (err) {
      showMessage("danger", err instanceof Error ? err.message : "Erro ao verificar domínio.");
    }
  }

  async function handleSaveFiscalProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !activeOrg) return;
    try {
      await platformApi.updateFiscalProfile(token, activeOrg.id, {
        tax_regime: taxRegime,
        cnpj_or_technical_cnpj: fiscalCnpj || null,
        municipal_registration: municipalReg || null,
        city_ibge_code: cityIbge || null,
        default_nbs_code: defaultNbs || null,
        reduction_category: reductionCat,
        provider: fiscalProvider,
      });
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage(
        "success",
        "Perfil Fiscal (Reforma 2027 / NBS / IBS-CBS) salvo com sucesso!",
      );
    } catch (err) {
      showMessage(
        "danger",
        err instanceof Error ? err.message : "Erro ao salvar perfil fiscal.",
      );
    }
  }

  async function handleIssueInvoiceForBooking(bookingId: string) {
    if (!token || !activeOrg) return;
    try {
      const res = await platformApi.issueFiscalInvoice(token, activeOrg.id, {
        booking_id: bookingId,
      });
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage(
        "success",
        res.idempotent_replay
          ? `NFS-e #${res.invoice.nfse_number} já estava emitida para este agendamento.`
          : `NFS-e Padrão Nacional #${res.invoice.nfse_number} autorizada (NBS ${res.invoice.nbs_code})!`,
      );
    } catch (err) {
      showMessage(
        "danger",
        err instanceof Error ? err.message : "Erro ao emitir NFS-e.",
      );
    }
  }

  async function handleCancelInvoice(invoiceId: string) {
    if (!token || !activeOrg) return;
    try {
      await platformApi.cancelFiscalInvoice(token, activeOrg.id, invoiceId);
      await loadOrgData(token, activeOrg, calendarDate);
      showMessage("success", "NFS-e cancelada e registrada na auditoria.");
    } catch (err) {
      showMessage(
        "danger",
        err instanceof Error ? err.message : "Erro ao cancelar nota.",
      );
    }
  }

  // Unauthenticated View — Claro Cartográfico
  if (!token || !user) {
    return (
      <div
        style={{
          minHeight: "100vh",
          backgroundColor: "#F7F6F2",
          padding: "48px 20px 72px",
        }}
      >
        <main style={{ maxWidth: "430px", margin: "0 auto" }}>
          <div style={{ marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <BrandMark href="/" size={28} />
            <Link
              href="/profissionais"
              style={{ fontSize: "13px", color: "#5B584F", textDecoration: "none", fontWeight: 500 }}
            >
              Mapa do bairro
            </Link>
          </div>

          <div style={cardStyle}>
            <div style={{ marginBottom: "20px" }}>
              <h1
                style={{
                  margin: "0 0 4px",
                  fontFamily: "var(--fs-font-display)",
                  fontSize: "22px",
                  fontWeight: 600,
                  color: "#161614",
                }}
              >
                {authMode === "login" ? "Entrar no painel" : "Criar conta grátis"}
              </h1>
              <p style={{ margin: 0, fontSize: "13px", color: "#5B584F" }}>
                Perfil no mapa, recibos digitais e app próprio de agenda
              </p>
            </div>

            {banner ? (
              <div
                role="alert"
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  marginBottom: "14px",
                  fontSize: "13px",
                  backgroundColor: banner.tone === "success" ? "#EAF5F0" : "#FEF2F2",
                  border: `1px solid ${banner.tone === "success" ? "#C7E5D8" : "#FECACA"}`,
                  color: banner.tone === "success" ? "#0F5E40" : "#B91C1C",
                }}
              >
                {banner.text}
              </div>
            ) : null}

            <form
              onSubmit={handleAuthSubmit}
              style={{ display: "flex", flexDirection: "column", gap: "14px" }}
            >
              {authMode === "register" ? (
                <label style={labelStyle}>
                  Nome completo
                  <input
                    type="text"
                    required
                    value={authFullName}
                    onChange={(e) => setAuthFullName(e.target.value)}
                    style={inputStyle}
                  />
                </label>
              ) : null}
              <label style={labelStyle}>
                E-mail
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  style={inputStyle}
                />
              </label>
              <label style={labelStyle}>
                Senha
                <input
                  type="password"
                  required
                  minLength={8}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  style={inputStyle}
                />
              </label>
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
                style={{ backgroundColor: "#157F56", borderColor: "#157F56" }}
              >
                {loading
                  ? "Entrando..."
                  : authMode === "login"
                    ? "Entrar no painel"
                    : "Criar conta"}
              </Button>
            </form>

            <div
              style={{
                marginTop: "20px",
                paddingTop: "16px",
                borderTop: "1px solid #E4E1D8",
                display: "flex",
                justifyContent: "space-between",
                fontSize: "13px",
              }}
            >
              <button
                type="button"
                onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#157F56",
                  fontWeight: 600,
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                {authMode === "login" ? "Criar conta grátis" : "Voltar ao login"}
              </button>
              <Link href="/demo" style={{ color: "#5B584F", textDecoration: "none" }}>
                Ver app demo
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const primaryNavItems: Array<{
    key: AdminSection;
    label: string;
    Icon: typeof Calendar;
  }> = [
    { key: "calendar", label: "Agenda", Icon: Calendar },
    { key: "receipts", label: "Recibos e avaliações", Icon: ReceiptText },
    { key: "services", label: "Serviços e preços", Icon: Scissors },
    { key: "customers", label: "Clientes", Icon: Users },
    { key: "profile", label: "Perfil e mapa", Icon: MapPin },
    { key: "brand", label: "Visual e cores", Icon: Palette },
    { key: "fiscal", label: "Nota fiscal (Fase 2)", Icon: FileText },
  ];

  const advancedNavItems: Array<{
    key: AdminSection;
    label: string;
    Icon: typeof Calendar;
  }> = [
    { key: "professionals", label: "Profissionais", Icon: User },
    { key: "members", label: "Equipe e acessos", Icon: Shield },
    { key: "domains", label: "Domínio próprio", Icon: Globe },
    { key: "audit", label: "Auditoria", Icon: Shield },
  ];

  const invoicedByBookingId: Record<string, FiscalInvoice> = {};
  for (const inv of fiscalInvoices) {
    if (inv.booking_id && inv.status !== "cancelled" && inv.status !== "rejected") {
      invoicedByBookingId[inv.booking_id] = inv;
    }
  }

  return (
    <div className="fs-admin-shell">
      {/* Mobile Header Bar */}
      <div className="fs-admin-mobile-bar">
        <strong
          style={{
            fontFamily: "var(--fs-font-display)",
            fontSize: "15px",
            fontWeight: 600,
          }}
        >
          {activeOrg?.profile.display_name ?? "FlowSyncApps"}
        </strong>
        <button
          type="button"
          aria-label="Abrir menu"
          onClick={() => setMobileMenuOpen((v) => !v)}
          style={{
            background: "#F7F6F2",
            border: "1px solid #D3CEC2",
            borderRadius: "8px",
            color: "#161614",
            padding: "6px 8px",
            display: "inline-flex",
            cursor: "pointer",
          }}
        >
          <Menu size={18} strokeWidth={1.75} />
        </button>
      </div>

      {/* Light Cartographic Sidebar */}
      <aside className="fs-admin-sidebar" data-mobile-open={mobileMenuOpen}>
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ padding: "2px 4px" }}>
            <BrandMark href="/" size={26} />

            {orgs.length > 0 ? (
              <select
                aria-label="Selecionar estabelecimento"
                value={activeOrg?.id ?? ""}
                onChange={(e) => setSelectedOrgId(e.target.value)}
                style={{
                  marginTop: "14px",
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  border: "1px solid #D3CEC2",
                  backgroundColor: "#F7F6F2",
                  color: "#161614",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            {primaryNavItems.map(({ key, label, Icon }) => {
              const active = activeSection === key;
              return (
                <button
                  key={key}
                  type="button"
                  data-active={active}
                  className="fs-admin-nav-btn"
                  onClick={() => {
                    setActiveSection(key);
                    setMobileMenuOpen(false);
                  }}
                >
                  <Icon size={16} strokeWidth={1.75} />
                  <span>{label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowAdvancedNav((v) => !v)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginTop: "10px",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #E4E1D8",
                backgroundColor: "#F7F6F2",
                color: "#5B584F",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <span>Avançado (equipe, domínio)</span>
              {showAdvancedNav ? (
                <ChevronUp size={14} strokeWidth={1.75} />
              ) : (
                <ChevronDown size={14} strokeWidth={1.75} />
              )}
            </button>

            {showAdvancedNav
              ? advancedNavItems.map(({ key, label, Icon }) => {
                  const active = activeSection === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      data-active={active}
                      className="fs-admin-nav-btn"
                      style={{ fontSize: "12px", padding: "8px 12px" }}
                      onClick={() => {
                        setActiveSection(key);
                        setMobileMenuOpen(false);
                      }}
                    >
                      <Icon size={15} strokeWidth={1.75} />
                      <span>{label}</span>
                    </button>
                  );
                })
              : null}
          </nav>
        </div>

        <div
          style={{
            paddingTop: "16px",
            borderTop: "1px solid #E4E1D8",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <button
            type="button"
            onClick={() => setShowOnboarding((v) => !v)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              padding: "9px 12px",
              borderRadius: "8px",
              border: "1px solid #D3CEC2",
              backgroundColor: "#F7F6F2",
              color: "#161614",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Plus size={14} strokeWidth={1.85} />
            Novo estabelecimento
          </button>

          <Link
            href={activeOrg ? `/p/${activeOrg.slug}` : "/demo"}
            target="_blank"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              padding: "9px 12px",
              borderRadius: "8px",
              backgroundColor: "#161614",
              color: "#FFFFFF",
              textDecoration: "none",
              fontSize: "12px",
              fontWeight: 600,
              textAlign: "center",
            }}
          >
            Abrir página pública
            <ExternalLink size={13} strokeWidth={1.75} />
          </Link>

          <WhatsAppSupportButton
            variant="sidebar"
            whatsappNumber={supportWhatsapp}
            contextMessage={`Olá, preciso de ajuda no painel do meu negócio "${activeOrg?.name ?? "FlowSyncApps"}".`}
          />

          <button
            type="button"
            onClick={handleLogout}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 12px",
              background: "none",
              border: "none",
              color: "#858075",
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            <LogOut size={15} strokeWidth={1.75} />
            Sair ({user.full_name.split(" ")[0]})
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="fs-admin-main">
        <div style={{ padding: "24px 28px 48px", maxWidth: "1280px", width: "100%" }}>
          {banner ? (
            <div
              role="status"
              style={{
                padding: "12px 16px",
                borderRadius: "10px",
                marginBottom: "18px",
                fontSize: "13px",
                fontWeight: 600,
                backgroundColor: banner.tone === "success" ? "#E7F6EF" : "#FDECEC",
                color: banner.tone === "success" ? "#16865B" : "#D64545",
              }}
            >
              {banner.text}
            </div>
          ) : null}

          {showOnboarding || orgs.length === 0 ? (
            <section style={{ ...cardStyle, marginBottom: "22px" }}>
              <h2 style={{ margin: "0 0 6px", fontSize: "20px", fontWeight: 700 }}>
                Crie seu Aplicativo em 1 Minuto
              </h2>
              <p style={{ margin: "0 0 16px", fontSize: "14px", color: "#667085", lineHeight: 1.5 }}>
                Escolha sua área de atuação e preencha os dados abaixo. Nós já
                montamos sua página pública, seu perfil profissional e 3
                serviços prontos para você editar depois.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "18px" }}>
                {ONBOARDING_TEMPLATES.map((tpl) => {
                  const selected = newOrgTemplate === tpl.key;
                  return (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => {
                        setNewOrgTemplate(tpl.key);
                        setNewOrgCategory(tpl.category);
                      }}
                      style={{
                        padding: "8px 13px",
                        borderRadius: "8px",
                        border: selected
                          ? "1px solid #157F56"
                          : "1px solid #D3CEC2",
                        backgroundColor: selected ? "#EAF5F0" : "#FFFFFF",
                        color: selected ? "#0F5E40" : "#5B584F",
                        fontSize: "13px",
                        fontWeight: selected ? 600 : 500,
                        cursor: "pointer",
                      }}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={handleCreateOrg}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "12px",
                  alignItems: "end",
                }}
              >
                <label style={labelStyle}>
                  Nome do seu negócio ou seu nome
                  <input
                    type="text"
                    required
                    value={newOrgName}
                    onChange={(e) => {
                      setNewOrgName(e.target.value);
                      setNewOrgSlug(slugify(e.target.value));
                    }}
                    placeholder={
                      ONBOARDING_TEMPLATES.find((t) => t.key === newOrgTemplate)
                        ?.placeholder ?? "Ex.: Maria Lima Diarista"
                    }
                    style={inputStyle}
                  />
                </label>
                <label style={labelStyle}>
                  Seu WhatsApp (para clientes)
                  <input
                    type="tel"
                    value={newOrgPhone}
                    onChange={(e) => setNewOrgPhone(e.target.value)}
                    placeholder="(85) 99999-0000"
                    style={inputStyle}
                  />
                </label>
                <label style={labelStyle}>
                  Cidade
                  <input
                    type="text"
                    value={newOrgCity}
                    onChange={(e) => setNewOrgCity(e.target.value)}
                    placeholder="Ex.: Fortaleza"
                    style={inputStyle}
                  />
                </label>
                <label style={labelStyle}>
                  UF
                  <input
                    type="text"
                    maxLength={2}
                    value={newOrgState}
                    onChange={(e) => setNewOrgState(e.target.value.toUpperCase())}
                    placeholder="CE"
                    style={inputStyle}
                  />
                </label>
                <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", paddingTop: "6px" }}>
                  <div style={{ fontSize: "13px", color: "#667085" }}>
                    Link do seu app:{" "}
                    <strong style={{ color: "#172033" }}>
                      flowsyncapps.com.br/p/{newOrgSlug || "seu-nome"}
                    </strong>
                  </div>
                  <Button type="submit" variant="primary">
                    Criar Meu App Pronto Agora
                  </Button>
                </div>
              </form>
            </section>
          ) : null}

          {!activeOrg ? (
            <EmptyState
              title="Crie seu primeiro estabelecimento"
              description="Cadastre acima para liberar a Agenda Visual, App PWA white-label e descoberta para o Meta Muse."
            />
          ) : (
            <>
              {/* CALENDAR SECTION */}
              {activeSection === "calendar" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                  <CalendarBoard
                    date={calendarDate}
                    onChangeDate={setCalendarDate}
                    professionals={professionals}
                    services={services}
                    bookings={bookings}
                    invoicedByBookingId={invoicedByBookingId}
                    accentColor={accentColor}
                    onCreateBooking={handleCreateBooking}
                    onCancelBooking={handleCancelBooking}
                    onIssueInvoice={
                      fiscalProfile ? handleIssueInvoiceForBooking : undefined
                    }
                  />

                  {/* Daily Revenue & Barber/Staff Commission Summary */}
                  {(() => {
                    const activeBookings = bookings.filter(
                      (b) => b.status !== "cancelled",
                    );
                    const totalGrossCents = activeBookings.reduce(
                      (acc, b) => acc + b.price_cents,
                      0,
                    );
                    const totalCommCents = Math.round(
                      (totalGrossCents * commissionPct) / 100,
                    );
                    const houseNetCents = totalGrossCents - totalCommCents;

                    const byPro = professionals.map((p) => {
                      const items = activeBookings.filter(
                        (b) => b.professional_id === p.id,
                      );
                      const gross = items.reduce((acc, b) => acc + b.price_cents, 0);
                      const comm = Math.round((gross * commissionPct) / 100);
                      return {
                        id: p.id,
                        name: p.name,
                        count: items.length,
                        gross,
                        comm,
                        house: gross - comm,
                      };
                    });

                    return (
                      <section style={cardStyle}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: "12px",
                            marginBottom: "16px",
                          }}
                        >
                          <div>
                            <h3 style={{ margin: "0 0 4px", fontSize: "17px", fontWeight: 700, color: "#172033" }}>
                              Resumo de Caixa & Comissões ({calendarDate})
                            </h3>
                            <p style={{ margin: 0, fontSize: "12px", color: "#667085" }}>
                              Calculado automaticamente sobre agendamentos ativos do dia. Relatório operacional sem valor fiscal.
                            </p>
                          </div>
                          <label
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "8px",
                              fontSize: "13px",
                              fontWeight: 600,
                              color: "#172033",
                            }}
                          >
                            Comissão (%)
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={commissionPct}
                              onChange={(e) => {
                                const val = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                                setCommissionPct(val);
                              }}
                              style={{ ...inputStyle, width: "76px", padding: "6px 10px", textAlign: "center" }}
                            />
                          </label>
                        </div>

                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                            gap: "12px",
                            marginBottom: "16px",
                          }}
                        >
                          <div style={{ padding: "12px 14px", borderRadius: "10px", backgroundColor: "#F7F6F2", border: "1px solid #E4E1D8" }}>
                            <div style={{ fontSize: "12px", color: "#5B584F" }}>Faturamento bruto</div>
                            <strong style={{ fontSize: "20px", fontFamily: "var(--fs-font-mono)", fontWeight: 500, color: "#161614", fontVariantNumeric: "tabular-nums" }}>
                              {formatBrl(totalGrossCents)}
                            </strong>
                          </div>
                          <div style={{ padding: "12px 14px", borderRadius: "10px", backgroundColor: "#F7F6F2", border: "1px solid #E4E1D8" }}>
                            <div style={{ fontSize: "12px", color: "#5B584F" }}>Comissões ({commissionPct}%)</div>
                            <strong style={{ fontSize: "20px", fontFamily: "var(--fs-font-mono)", fontWeight: 500, color: "#5B584F", fontVariantNumeric: "tabular-nums" }}>
                              {formatBrl(totalCommCents)}
                            </strong>
                          </div>
                          <div style={{ padding: "12px 14px", borderRadius: "10px", backgroundColor: "#EAF5F0", border: "1px solid #C7E5D8" }}>
                            <div style={{ fontSize: "12px", color: "#0F5E40" }}>Saldo da casa</div>
                            <strong style={{ fontSize: "20px", fontFamily: "var(--fs-font-mono)", fontWeight: 500, color: "#0F5E40", fontVariantNumeric: "tabular-nums" }}>
                              {formatBrl(houseNetCents)}
                            </strong>
                          </div>
                        </div>

                        {byPro.length > 0 ? (
                          <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                              <thead>
                                <tr style={{ textAlign: "left", borderBottom: "1px solid #E4E8F0", color: "#667085" }}>
                                  <th style={{ padding: "8px" }}>Profissional</th>
                                  <th style={{ padding: "8px" }}>Atendimentos</th>
                                  <th style={{ padding: "8px" }}>Bruto</th>
                                  <th style={{ padding: "8px" }}>Comissão ({commissionPct}%)</th>
                                  <th style={{ padding: "8px" }}>Casa</th>
                                </tr>
                              </thead>
                              <tbody>
                                {byPro.map((row) => (
                                  <tr key={row.id} style={{ borderBottom: "1px solid #EEF2F6" }}>
                                    <td style={{ padding: "9px 8px", fontWeight: 600 }}>{row.name}</td>
                                    <td style={{ padding: "9px 8px", fontVariantNumeric: "tabular-nums" }}>{row.count}</td>
                                    <td style={{ padding: "9px 8px", fontVariantNumeric: "tabular-nums" }}>{formatBrl(row.gross)}</td>
                                    <td style={{ padding: "9px 8px", fontWeight: 500, fontFamily: "var(--fs-font-mono)", color: "#5B584F", fontVariantNumeric: "tabular-nums" }}>
                                      {formatBrl(row.comm)}
                                    </td>
                                    <td style={{ padding: "9px 8px", fontWeight: 600, fontFamily: "var(--fs-font-mono)", color: "#157F56", fontVariantNumeric: "tabular-nums" }}>
                                      {formatBrl(row.house)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : null}
                      </section>
                    );
                  })()}
                </div>
              ) : null}

              {/* SERVICES SECTION */}
              {activeSection === "services" ? (
                <section style={cardStyle}>
                  <h2 style={{ margin: "0 0 16px", fontSize: "20px", fontWeight: 700 }}>
                    Serviços & Preços
                  </h2>
                  <form
                    onSubmit={handleCreateService}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                      gap: "12px",
                      alignItems: "end",
                      marginBottom: "22px",
                      paddingBottom: "18px",
                      borderBottom: "1px solid #E4E8F0",
                    }}
                  >
                    <label style={labelStyle}>
                      Nome do Serviço
                      <input
                        type="text"
                        required
                        value={svcName}
                        onChange={(e) => setSvcName(e.target.value)}
                        placeholder="Ex.: Corte Social"
                        style={inputStyle}
                      />
                    </label>
                    <label style={labelStyle}>
                      Categoria
                      <input
                        type="text"
                        value={svcCategory}
                        onChange={(e) => setSvcCategory(e.target.value)}
                        style={inputStyle}
                      />
                    </label>
                    <label style={labelStyle}>
                      Duração (min)
                      <input
                        type="number"
                        min={10}
                        max={240}
                        value={svcDuration}
                        onChange={(e) => setSvcDuration(e.target.value)}
                        style={inputStyle}
                      />
                    </label>
                    <label style={labelStyle}>
                      Preço (R$)
                      <input
                        type="text"
                        value={svcPriceReais}
                        onChange={(e) => setSvcPriceReais(e.target.value)}
                        style={inputStyle}
                      />
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={svcDeposit}
                        onChange={(e) => setSvcDeposit(e.target.checked)}
                      />
                      Exigir sinal (30%)
                    </label>
                    <Button type="submit" variant="primary" style={{ backgroundColor: accentColor }}>
                      Adicionar Serviço
                    </Button>
                  </form>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" }}>
                    {services.map((s) => (
                      <div
                        key={s.id}
                        style={{
                          border: "1px solid #E4E8F0",
                          borderRadius: "12px",
                          padding: "16px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "15px" }}>{s.name}</div>
                          <div style={{ fontSize: "12px", color: "#667085", marginTop: "3px" }}>
                            {s.category} • {s.duration_minutes} min
                            {s.requires_deposit ? " • Sinal ativo" : ""}
                          </div>
                        </div>
                        <strong style={{ fontSize: "16px", fontVariantNumeric: "tabular-nums" }}>
                          {formatBrl(s.price_cents)}
                        </strong>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* PROFESSIONALS SECTION */}
              {activeSection === "professionals" ? (
                <section style={cardStyle}>
                  <h2 style={{ margin: "0 0 16px", fontSize: "20px", fontWeight: 700 }}>
                    Profissionais & Colunas da Agenda
                  </h2>
                  <form
                    onSubmit={handleCreateProfessional}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: "12px",
                      alignItems: "end",
                      marginBottom: "22px",
                      paddingBottom: "18px",
                      borderBottom: "1px solid #E4E8F0",
                    }}
                  >
                    <label style={labelStyle}>
                      Nome
                      <input
                        type="text"
                        required
                        value={proName}
                        onChange={(e) => setProName(e.target.value)}
                        placeholder="Ex.: Marcos Silva"
                        style={inputStyle}
                      />
                    </label>
                    <label style={labelStyle}>
                      Especialidade
                      <input
                        type="text"
                        required
                        value={proSpecialty}
                        onChange={(e) => setProSpecialty(e.target.value)}
                        style={inputStyle}
                      />
                    </label>
                    <label style={labelStyle}>
                      Cor do Avatar
                      <input
                        type="color"
                        value={proColor}
                        onChange={(e) => setProColor(e.target.value)}
                        style={{ width: "60px", height: "40px", border: "none" }}
                      />
                    </label>
                    <Button type="submit" variant="primary" style={{ backgroundColor: accentColor }}>
                      Adicionar Profissional
                    </Button>
                  </form>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}>
                    {professionals.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          border: "1px solid #E4E8F0",
                          borderRadius: "12px",
                          padding: "16px",
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        <div
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "999px",
                            backgroundColor: p.avatar_color,
                            color: "#FFFFFF",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                          }}
                        >
                          {p.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700 }}>{p.name}</div>
                          <div style={{ fontSize: "12px", color: "#667085" }}>
                            {p.specialty} • {p.work_start_hour}h–{p.work_end_hour}h
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* CUSTOMERS SECTION */}
              {activeSection === "customers" ? (
                <section style={cardStyle}>
                  <h2 style={{ margin: "0 0 16px", fontSize: "20px", fontWeight: 700 }}>
                    Clientes ({customers.length})
                  </h2>
                  <form
                    onSubmit={handleCreateCustomer}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: "12px",
                      alignItems: "end",
                      marginBottom: "20px",
                    }}
                  >
                    <label style={labelStyle}>
                      Nome
                      <input
                        type="text"
                        required
                        value={custName}
                        onChange={(e) => setCustName(e.target.value)}
                        style={inputStyle}
                      />
                    </label>
                    <label style={labelStyle}>
                      WhatsApp
                      <input
                        type="tel"
                        required
                        value={custPhone}
                        onChange={(e) => setCustPhone(e.target.value)}
                        style={inputStyle}
                      />
                    </label>
                    <Button type="submit" variant="primary" style={{ backgroundColor: accentColor }}>
                      Cadastrar Cliente
                    </Button>
                  </form>

                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                    <thead>
                      <tr style={{ textAlign: "left", borderBottom: "1px solid #E4E8F0" }}>
                        <th style={{ padding: "10px 8px" }}>Cliente</th>
                        <th style={{ padding: "10px 8px" }}>WhatsApp</th>
                        <th style={{ padding: "10px 8px" }}>Agendamentos</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.map((c) => (
                        <tr key={c.id} style={{ borderBottom: "1px solid #EEF2F6" }}>
                          <td style={{ padding: "12px 8px", fontWeight: 600 }}>{c.full_name}</td>
                          <td style={{ padding: "12px 8px", color: "#667085" }}>{c.phone}</td>
                          <td style={{ padding: "12px 8px", fontVariantNumeric: "tabular-nums" }}>
                            {c.total_bookings}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              ) : null}

              {/* FISCAL / NFS-e SECTION (Reforma Tributária 2027) */}
              {activeSection === "receipts" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                  {/* 1. Emit Digital Receipt in 1 click */}
                  <section style={cardStyle}>
                    <div style={{ marginBottom: "16px" }}>
                      <h2
                        style={{
                          margin: "0 0 4px",
                          fontFamily: "var(--fs-font-display)",
                          fontSize: "20px",
                          fontWeight: 600,
                          color: "#161614",
                        }}
                      >
                        Emitir recibo digital e pedir avaliação verificada
                      </h2>
                      <p style={{ margin: 0, fontSize: "13px", color: "#5B584F", lineHeight: 1.55 }}>
                        Envie um recibo limpo no WhatsApp do cliente. No rodapé do recibo há um convite direto para avaliar com o selo <strong style={{ color: "#161614" }}>Serviço verificado</strong>.
                      </p>
                    </div>

                    <form
                      onSubmit={handleCreateReceipt}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                        gap: "12px",
                      }}
                    >
                      <label style={labelStyle}>
                        Nome do Cliente
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={recCustomerName}
                          onChange={(e) => setRecCustomerName(e.target.value)}
                          placeholder="Ex.: Maria Clara"
                          style={inputStyle}
                        />
                      </label>
                      <label style={labelStyle}>
                        WhatsApp do Cliente (opcional)
                        <input
                          type="tel"
                          value={recCustomerPhone}
                          onChange={(e) => setRecCustomerPhone(e.target.value)}
                          placeholder="Ex.: (85) 99999-0000"
                          style={inputStyle}
                        />
                      </label>
                      <label style={labelStyle}>
                        Serviço Realizado
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={recServiceDesc}
                          onChange={(e) => setRecServiceDesc(e.target.value)}
                          placeholder="Ex.: Conserto TV 50'' / Faxina 8h / Corte + Barba"
                          style={inputStyle}
                        />
                      </label>
                      <label style={labelStyle}>
                        Valor Recebido (R$)
                        <input
                          type="text"
                          required
                          value={recAmountReais}
                          onChange={(e) => setRecAmountReais(e.target.value)}
                          placeholder="Ex.: 150,00"
                          style={inputStyle}
                        />
                      </label>
                      <label style={labelStyle}>
                        Forma de Pagamento
                        <select
                          value={recPaymentMethod}
                          onChange={(e) => setRecPaymentMethod(e.target.value as ReceiptPaymentMethod)}
                          style={inputStyle}
                        >
                          <option value="pix">Pix</option>
                          <option value="dinheiro">Dinheiro</option>
                          <option value="cartao_credito">Cartão de Crédito</option>
                          <option value="cartao_debito">Cartão de Débito</option>
                          <option value="transferencia">Transferência</option>
                        </select>
                      </label>
                      <label style={labelStyle}>
                        Seu CPF / CNPJ no recibo (opcional)
                        <input
                          type="text"
                          value={recIssuerDoc}
                          onChange={(e) => setRecIssuerDoc(e.target.value)}
                          placeholder="Ex.: 00.000.000/0001-00"
                          style={inputStyle}
                        />
                      </label>
                      <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
                        Observações / Garantia (opcional)
                        <input
                          type="text"
                          value={recNotes}
                          onChange={(e) => setRecNotes(e.target.value)}
                          placeholder="Ex.: Garantia de 90 dias na peça trocada."
                          style={inputStyle}
                        />
                      </label>
                      <div style={{ gridColumn: "1 / -1" }}>
                        <Button type="submit" variant="primary" style={{ backgroundColor: accentColor }}>
                          Emitir Recibo Digital
                        </Button>
                      </div>
                    </form>

                    {lastCreatedReceipt ? (() => {
                      const origin =
                        typeof window !== "undefined"
                          ? window.location.origin
                          : "https://flowsyncapps.com.br";
                      const receiptUrl = `${origin}/recibo/${lastCreatedReceipt.receipt_code}`;
                      const digits = (lastCreatedReceipt.customer_phone ?? "").replace(/\D/g, "");
                      const waPhone = digits ? (digits.startsWith("55") ? digits : `55${digits}`) : "";
                      const waText = `Olá, ${lastCreatedReceipt.customer_name}! Segue o seu Recibo Digital (${lastCreatedReceipt.receipt_code}) do serviço realizado pela ${activeOrg.profile.display_name}.\n\nSe gostou do atendimento, você pode deixar sua avaliação verificada direto pelo link do recibo (leva 15 segundos): ${receiptUrl}`;
                      const waHref = waPhone
                        ? `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}`
                        : `https://wa.me/?text=${encodeURIComponent(waText)}`;
                      return (
                        <div
                          style={{
                            marginTop: "16px",
                            padding: "16px",
                            borderRadius: "12px",
                            backgroundColor: "#EAF5F0",
                            border: "1px solid #C7E5D8",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "12px",
                            flexWrap: "wrap",
                          }}
                        >
                          <div>
                            <strong
                              className="fs-tabular"
                              style={{ color: "#0F5E40", display: "block", fontSize: "14px", fontWeight: 600 }}
                            >
                              Recibo {lastCreatedReceipt.receipt_code} pronto ({formatBrl(lastCreatedReceipt.amount_cents)})
                            </strong>
                            <span style={{ fontSize: "12px", color: "#157F56" }}>
                              Envie no WhatsApp de {lastCreatedReceipt.customer_name} para receber uma avaliação verificada.
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                padding: "9px 14px",
                                borderRadius: "8px",
                                backgroundColor: "#157F56",
                                color: "#FFFFFF",
                                fontWeight: 600,
                                fontSize: "13px",
                                textDecoration: "none",
                              }}
                            >
                              <MessageCircle size={14} strokeWidth={1.75} />
                              Enviar no WhatsApp
                            </a>
                            <a
                              href={receiptUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                padding: "9px 14px",
                                borderRadius: "8px",
                                border: "1px solid #C7E5D8",
                                backgroundColor: "#FFFFFF",
                                color: "#0F5E40",
                                fontWeight: 600,
                                fontSize: "13px",
                                textDecoration: "none",
                              }}
                            >
                              <ReceiptText size={14} strokeWidth={1.75} />
                              Abrir ou imprimir
                            </a>
                          </div>
                        </div>
                      );
                    })() : null}
                  </section>

                  {/* 2. Recent Receipts List */}
                  <section style={cardStyle}>
                    <h3 style={{ margin: "0 0 12px", fontSize: "17px", fontWeight: 700 }}>
                      Recibos Emitidos ({receipts.length})
                    </h3>
                    {receipts.length === 0 ? (
                      <p style={{ margin: 0, fontSize: "13px", color: "#64748B" }}>
                        Nenhum recibo emitido ainda. Emita o primeiro acima para testar o envio no WhatsApp!
                      </p>
                    ) : (
                      <div style={{ display: "grid", gap: "10px" }}>
                        {receipts.map((rec) => {
                          const origin =
                            typeof window !== "undefined"
                              ? window.location.origin
                              : "https://flowsyncapps.com.br";
                          const recUrl = `${origin}/recibo/${rec.receipt_code}`;
                          const digits = (rec.customer_phone ?? "").replace(/\D/g, "");
                          const waPhone = digits ? (digits.startsWith("55") ? digits : `55${digits}`) : "";
                          const waText = `Olá, ${rec.customer_name}! Segue o Recibo Digital (${rec.receipt_code}) da ${activeOrg.profile.display_name}. Você também pode deixar sua avaliação verificada por aqui: ${recUrl}`;
                          const waHref = waPhone
                            ? `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}`
                            : `https://wa.me/?text=${encodeURIComponent(waText)}`;
                          return (
                            <div
                              key={rec.id}
                              style={{
                                padding: "12px 14px",
                                borderRadius: "10px",
                                border: "1px solid #E2E8F0",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: "12px",
                                flexWrap: "wrap",
                              }}
                            >
                              <div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                                  <strong style={{ fontSize: "14px" }}>{rec.customer_name}</strong>
                                  <code style={{ fontSize: "11px", color: "#475569", backgroundColor: "#F1F5F9", padding: "2px 6px", borderRadius: "5px" }}>
                                    {rec.receipt_code}
                                  </code>
                                  <StatusBadge tone={rec.reviewed_at ? "success" : "neutral"}>
                                    {rec.reviewed_at ? "Avaliado" : "Aguardando avaliação"}
                                  </StatusBadge>
                                </div>
                                <div className="fs-tabular" style={{ fontSize: "12px", color: "#5B584F", marginTop: "3px" }}>
                                  {rec.service_description} · <strong style={{ color: "#161614", fontFamily: "var(--fs-font-mono)" }}>{formatBrl(rec.amount_cents)}</strong>
                                </div>
                              </div>
                              <div style={{ display: "flex", gap: "8px" }}>
                                <a
                                  href={waHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    padding: "7px 11px",
                                    borderRadius: "8px",
                                    backgroundColor: "#157F56",
                                    color: "#FFFFFF",
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    textDecoration: "none",
                                  }}
                                >
                                  <MessageCircle size={13} strokeWidth={1.75} />
                                  WhatsApp
                                </a>
                                <a
                                  href={recUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    padding: "7px 11px",
                                    borderRadius: "8px",
                                    border: "1px solid #D3CEC2",
                                    backgroundColor: "#FFFFFF",
                                    color: "#161614",
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    textDecoration: "none",
                                  }}
                                >
                                  Ver recibo
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* 3. Customer Reviews & Right of Reply */}
                  <section style={cardStyle}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "14px" }}>
                      <div>
                        <h3
                          style={{
                            margin: "0 0 4px",
                            fontFamily: "var(--fs-font-display)",
                            fontSize: "18px",
                            fontWeight: 600,
                            color: "#161614",
                          }}
                        >
                          Avaliações e indicações recebidas
                        </h3>
                        <p style={{ margin: 0, fontSize: "13px", color: "#5B584F" }}>
                          Responda publicamente às avaliações dos seus clientes para fortalecer a confiança no bairro.
                        </p>
                      </div>
                      {orgIndSummary && orgIndSummary.total > 0 ? (
                        <div
                          className="fs-tabular"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            fontSize: "14px",
                            fontWeight: 600,
                            fontFamily: "var(--fs-font-mono)",
                            color: "#161614",
                          }}
                        >
                          <Star size={14} fill="#B45309" color="#B45309" strokeWidth={1.5} />
                          {orgIndSummary.rating_avg.toFixed(1)} ({orgIndSummary.total} · {orgIndSummary.verified_count} verificadas)
                        </div>
                      ) : null}
                    </div>

                    {orgIndications.length === 0 ? (
                      <p style={{ margin: 0, fontSize: "13px", color: "#64748B" }}>
                        Ainda não há avaliações recebidas. Emita um Recibo Digital acima e envie no WhatsApp do cliente!
                      </p>
                    ) : (
                      <div style={{ display: "grid", gap: "12px" }}>
                        {orgIndications.map((ind) => (
                          <div
                            key={ind.id}
                            style={{
                              padding: "14px",
                              borderRadius: "12px",
                              border: "1px solid #E2E8F0",
                              backgroundColor: "#F8FAFC",
                              display: "grid",
                              gap: "8px",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                                <strong style={{ fontSize: "14px" }}>{ind.author_name}</strong>
                                {ind.author_neighborhood ? (
                                  <span style={{ fontSize: "12px", color: "#64748B" }}>• {ind.author_neighborhood}</span>
                                ) : null}
                                {ind.verified_service ? (
                                  <span
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      fontSize: "11px",
                                      fontWeight: 600,
                                      padding: "2px 8px",
                                      borderRadius: "6px",
                                      backgroundColor: "#EAF5F0",
                                      border: "1px solid #C7E5D8",
                                      color: "#0F5E40",
                                    }}
                                  >
                                    <BadgeCheck size={12} strokeWidth={1.85} />
                                    Serviço verificado
                                  </span>
                                ) : null}
                              </div>
                              <span style={{ display: "inline-flex", gap: "2px" }}>
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    size={13}
                                    fill={s <= ind.rating ? "#B45309" : "transparent"}
                                    color={s <= ind.rating ? "#B45309" : "#D3CEC2"}
                                    strokeWidth={1.5}
                                  />
                                ))}
                              </span>
                            </div>

                            {(ind.tags?.length ?? 0) > 0 ? (
                              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                {ind.tags.map((t) => (
                                  <span
                                    key={t}
                                    style={{
                                      fontSize: "11px",
                                      padding: "2px 8px",
                                      borderRadius: "999px",
                                      backgroundColor: "#E2E8F0",
                                      color: "#334155",
                                      fontWeight: 600,
                                    }}
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            ) : null}

                            {ind.comment ? (
                              <p style={{ margin: 0, fontSize: "13px", color: "#0F172A" }}>
                                &ldquo;{ind.comment}&rdquo;
                              </p>
                            ) : null}

                            {ind.owner_reply ? (
                              <div
                                style={{
                                  padding: "9px 12px",
                                  borderRadius: "8px",
                                  backgroundColor: "#FFFFFF",
                                  borderLeft: `3px solid ${accentColor}`,
                                  fontSize: "12px",
                                  color: "#334155",
                                }}
                              >
                                <strong>Sua resposta:</strong> {ind.owner_reply}
                              </div>
                            ) : (
                              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                <input
                                  type="text"
                                  value={replyDrafts[ind.id] ?? ""}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({
                                      ...prev,
                                      [ind.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Escreva um agradecimento ou resposta pública..."
                                  style={{ ...inputStyle, flex: "1 1 220px" }}
                                />
                                <Button
                                  type="button"
                                  variant="secondary"
                                  onClick={() => handleReplyIndication(ind.id)}
                                >
                                  Responder
                                </Button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              ) : null}

              {activeSection === "fiscal" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                  <div
                    role="note"
                    style={{
                      padding: "14px 16px",
                      borderRadius: "12px",
                      backgroundColor: "#FEF7E6",
                      border: "1px solid #F5D08A",
                      color: "#7C4A03",
                      fontSize: "13px",
                      lineHeight: 1.55,
                    }}
                  >
                    <strong>Modo Prévia / Sandbox (Fase 2):</strong> Os registros gerados aqui funcionam como{" "}
                    <strong>comprovante de atendimento e simulação de impostos (sem valor fiscal)</strong> enquanto concluímos a homologação com emissor nacional oficial (Nuvem Fiscal / Focus NFe). Este módulo não substitui contador nem o Receita Saúde.
                  </div>
                  <section style={cardStyle}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "10px",
                        marginBottom: "14px",
                      }}
                    >
                      <div>
                        <h2 style={{ margin: "0 0 4px", fontSize: "20px", fontWeight: 700 }}>
                          Configuração Fiscal — NFS-e Padrão Nacional (Reforma 2027)
                        </h2>
                        <p style={{ margin: 0, fontSize: "13px", color: "#667085" }}>
                          Suporte a MEI, Simples Nacional, Simples Híbrido, CNPJ Técnico (PF), código NBS e reduções setoriais de IBS/CBS (LC 214/2025).
                        </p>
                      </div>
                      <StatusBadge tone="primary">
                        Provedor: {fiscalProvider}
                      </StatusBadge>
                    </div>

                    <form
                      onSubmit={handleSaveFiscalProfile}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                        gap: "14px",
                      }}
                    >
                      <label style={labelStyle}>
                        Regime Tributário
                        <select
                          value={taxRegime}
                          onChange={(e) => setTaxRegime(e.target.value as TaxRegime)}
                          disabled={!isOrgAdmin}
                          style={inputStyle}
                        >
                          <option value="mei">MEI (Emissor Nacional)</option>
                          <option value="simples_nacional">Simples Nacional (DAS)</option>
                          <option value="simples_hibrido">Simples Híbrido (IBS/CBS fora do DAS)</option>
                          <option value="lucro_presumido">Lucro Presumido / Real</option>
                          <option value="pf_cnpj_tecnico">Profissional Liberal PF (CNPJ Técnico)</option>
                        </select>
                      </label>

                      <label style={labelStyle}>
                        CNPJ ou CNPJ Técnico
                        <input
                          type="text"
                          value={fiscalCnpj}
                          onChange={(e) => setFiscalCnpj(e.target.value)}
                          disabled={!isOrgAdmin}
                          placeholder="00.000.000/0001-00"
                          style={inputStyle}
                        />
                      </label>

                      <label style={labelStyle}>
                        Inscrição Municipal
                        <input
                          type="text"
                          value={municipalReg}
                          onChange={(e) => setMunicipalReg(e.target.value)}
                          disabled={!isOrgAdmin}
                          placeholder="448210-9"
                          style={inputStyle}
                        />
                      </label>

                      <label style={labelStyle}>
                        Código IBGE do Município
                        <input
                          type="text"
                          value={cityIbge}
                          onChange={(e) => setCityIbge(e.target.value)}
                          disabled={!isOrgAdmin}
                          placeholder="2304400"
                          style={inputStyle}
                        />
                      </label>

                      <label style={labelStyle}>
                        Código NBS Padrão (Obrigatório 2027)
                        <input
                          type="text"
                          value={defaultNbs}
                          onChange={(e) => setDefaultNbs(e.target.value)}
                          disabled={!isOrgAdmin}
                          placeholder="1.2201.11.00"
                          style={inputStyle}
                        />
                      </label>

                      <label style={labelStyle}>
                        Redução Setorial IBS/CBS (LC 214/2025)
                        <select
                          value={reductionCat}
                          onChange={(e) =>
                            setReductionCat(e.target.value as FiscalReductionCategory)
                          }
                          disabled={!isOrgAdmin}
                          style={inputStyle}
                        >
                          <option value="none">Sem redução setorial (Padrão)</option>
                          <option value="health_60">
                            Saúde — Redução 60% (Psicólogo, Dentista, Nutri, Clínica)
                          </option>
                          <option value="regulated_profession_30">
                            Profissão Regulamentada — Redução 30% (Advogado, Arq., Cont.)
                          </option>
                        </select>
                      </label>

                      <label style={labelStyle}>
                        Provedor de Emissão (API)
                        <select
                          value={fiscalProvider}
                          onChange={(e) =>
                            setFiscalProvider(e.target.value as FiscalProviderName)
                          }
                          disabled={!isOrgAdmin}
                          style={inputStyle}
                        >
                          <option value="sandbox_nacional">Sandbox NFS-e Nacional (Homologação)</option>
                          <option value="nuvem_fiscal">Nuvem Fiscal (API Produção)</option>
                          <option value="focus_nfe">Focus NFe (API Produção)</option>
                          <option value="adn_nacional">ADN Emissor Nacional (Certificado A1)</option>
                        </select>
                      </label>

                      {isOrgAdmin ? (
                        <div style={{ display: "flex", alignItems: "flex-end" }}>
                          <Button
                            type="submit"
                            variant="primary"
                            style={{ backgroundColor: accentColor }}
                          >
                            Salvar Perfil Fiscal
                          </Button>
                        </div>
                      ) : null}
                    </form>
                  </section>

                  <section style={cardStyle}>
                    <h3 style={{ margin: "0 0 12px", fontSize: "18px", fontWeight: 700 }}>
                      Notas Fiscais Emitidas ({fiscalInvoices.length})
                    </h3>
                    {fiscalInvoices.length === 0 ? (
                      <EmptyState
                        title="Nenhuma NFS-e emitida ainda"
                        description='Vá até a aba Agenda e clique em "Emitir NFS-e" em qualquer agendamento para gerar sua primeira nota no Padrão Nacional.'
                      />
                    ) : (
                      <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                          <thead>
                            <tr style={{ textAlign: "left", borderBottom: "1px solid #E4E8F0" }}>
                              <th style={{ padding: "10px 8px" }}>NFS-e</th>
                              <th style={{ padding: "10px 8px" }}>Cliente / Serviço</th>
                              <th style={{ padding: "10px 8px" }}>NBS</th>
                              <th style={{ padding: "10px 8px" }}>Valor</th>
                              <th style={{ padding: "10px 8px" }}>IBS / CBS (2027)</th>
                              <th style={{ padding: "10px 8px" }}>Status</th>
                              <th style={{ padding: "10px 8px" }}>Ação</th>
                            </tr>
                          </thead>
                          <tbody>
                            {fiscalInvoices.map((inv) => (
                              <tr key={inv.id} style={{ borderBottom: "1px solid #EEF2F6" }}>
                                <td style={{ padding: "10px 8px", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                                  #{inv.nfse_number}
                                </td>
                                <td style={{ padding: "10px 8px" }}>
                                  <div style={{ fontWeight: 600 }}>{inv.customer_name}</div>
                                  <div style={{ fontSize: "12px", color: "#667085" }}>
                                    {inv.service_description}
                                  </div>
                                </td>
                                <td style={{ padding: "10px 8px", fontVariantNumeric: "tabular-nums" }}>
                                  <code>{inv.nbs_code}</code>
                                </td>
                                <td style={{ padding: "10px 8px", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                                  {formatBrl(inv.amount_cents)}
                                </td>
                                <td style={{ padding: "10px 8px", fontSize: "12px", color: "#475467" }}>
                                  <div>
                                    CBS {inv.ibs_cbs_summary.cbs_rate_percent}% ({formatBrl(inv.ibs_cbs_summary.estimated_cbs_cents)}) • IBS {inv.ibs_cbs_summary.ibs_rate_percent}% ({formatBrl(inv.ibs_cbs_summary.estimated_ibs_cents)})
                                  </div>
                                  <div style={{ color: "#667085" }}>
                                    {inv.ibs_cbs_summary.note}
                                  </div>
                                </td>
                                <td style={{ padding: "10px 8px" }}>
                                  <StatusBadge
                                    tone={inv.status === "authorized" ? "success" : "danger"}
                                  >
                                    {inv.status === "authorized" ? "Autorizada" : "Cancelada"}
                                  </StatusBadge>
                                </td>
                                <td style={{ padding: "10px 8px" }}>
                                  {isOrgAdmin && inv.status === "authorized" ? (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      style={{ padding: "6px 10px", fontSize: "12px" }}
                                      onClick={() => void handleCancelInvoice(inv.id)}
                                    >
                                      Cancelar
                                    </Button>
                                  ) : (
                                    "—"
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                </div>
              ) : null}

              {/* BRAND & PWA SECTION */}
              {activeSection === "brand" ? (
                <section style={cardStyle}>
                  <h2 style={{ margin: "0 0 16px", fontSize: "20px", fontWeight: 700 }}>
                    Tema White-Label & Aplicativo PWA
                  </h2>
                  <form
                    onSubmit={handleSaveBrand}
                    style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "20px" }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                      <label style={labelStyle}>
                        Estilo Visual do App do Cliente
                        <select
                          value={themePreset}
                          onChange={(e) =>
                            setThemePreset(e.target.value as StorefrontThemePreset)
                          }
                          disabled={!isOrgAdmin}
                          style={inputStyle}
                        >
                          <option value="classic_light">Claro Cartográfico (Papel quente — Padrão)</option>
                          <option value="modern_blue">Claro Editorial (Limpo)</option>
                          <option value="dark_luxury">Grafite Calmo (Escuro — Barbearia)</option>
                        </select>
                      </label>

                      <label style={labelStyle}>
                        Cor de Destaque (Brand Primary)
                        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                          <input
                            type="color"
                            value={brandPrimary}
                            onChange={(e) => setBrandPrimary(e.target.value)}
                            disabled={!isOrgAdmin}
                            style={{ width: "48px", height: "40px", border: "none" }}
                          />
                          <input
                            type="text"
                            value={brandPrimary}
                            onChange={(e) => setBrandPrimary(e.target.value)}
                            disabled={!isOrgAdmin}
                            style={inputStyle}
                          />
                        </div>
                      </label>

                      <label style={labelStyle}>
                        Cor Secundária
                        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                          <input
                            type="color"
                            value={brandSecondary}
                            onChange={(e) => setBrandSecondary(e.target.value)}
                            disabled={!isOrgAdmin}
                            style={{ width: "48px", height: "40px", border: "none" }}
                          />
                          <input
                            type="text"
                            value={brandSecondary}
                            onChange={(e) => setBrandSecondary(e.target.value)}
                            disabled={!isOrgAdmin}
                            style={inputStyle}
                          />
                        </div>
                      </label>

                      <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", fontWeight: 600 }}>
                        <input
                          type="checkbox"
                          checked={pwaEnabled}
                          onChange={(e) => setPwaEnabled(e.target.checked)}
                          disabled={!isOrgAdmin}
                        />
                        Habilitar aplicativo instalável (PWA White-Label)
                      </label>

                      {isOrgAdmin ? (
                        <div>
                          <Button type="submit" variant="primary" style={{ backgroundColor: brandPrimary }}>
                            Salvar Identidade & PWA
                          </Button>
                        </div>
                      ) : null}
                    </div>

                    <div
                      style={{
                        borderRadius: "16px",
                        padding: "24px",
                        backgroundColor:
                          themePreset === "dark_luxury" ? "#121210" : "#F7F6F2",
                        color: themePreset === "dark_luxury" ? "#F4F3EE" : "#161614",
                        border: `1px solid ${themePreset === "dark_luxury" ? "#2E2E2A" : "#E4E1D8"}`,
                      }}
                    >
                      <div style={{ fontSize: "12px", opacity: 0.72, marginBottom: "8px" }}>
                        Pré-visualização da página pública
                      </div>
                      <h3 style={{ margin: "0 0 8px", fontFamily: "var(--fs-font-display)", fontSize: "20px", fontWeight: 600 }}>
                        {displayName || activeOrg.name}
                      </h3>
                      <p style={{ margin: "0 0 18px", fontSize: "13px", opacity: 0.75, lineHeight: 1.5 }}>
                        {pwaEnabled
                          ? "Página pública e aplicativo instalável ativos com a cor da sua marca."
                          : "Apenas página web pública (instalação como app desativada)."}
                      </p>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "10px 18px",
                          borderRadius: "10px",
                          backgroundColor: brandPrimary,
                          color: themePreset === "dark_luxury" ? "#12100C" : "#FFFFFF",
                          fontWeight: 700,
                          fontSize: "13px",
                        }}
                      >
                        Agendar Horário
                      </span>
                    </div>
                  </form>
                </section>
              ) : null}

              {/* PROFILE & MUSE SECTION */}
              {activeSection === "profile" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                  {/* Indica+ Inspired Map Visibility & Social Proof Summary */}
                  <section
                    style={{
                      ...cardStyle,
                      backgroundColor: "#161614",
                      color: "#FFFFFF",
                      border: "1px solid #161614",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                        flexWrap: "wrap",
                        marginBottom: "16px",
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontSize: "12px",
                            fontWeight: 500,
                            color: "#6EE7B7",
                          }}
                        >
                          Visibilidade no mapa e indicações
                        </span>
                        <h2
                          style={{
                            margin: "4px 0 0",
                            fontFamily: "var(--fs-font-display)",
                            fontSize: "19px",
                            fontWeight: 600,
                            color: "#FFFFFF",
                          }}
                        >
                          Desempenho de {activeOrg.profile.display_name} no bairro
                        </h2>
                      </div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `Olá, gostou do atendimento da ${activeOrg.profile.display_name}? Se puder, deixe sua indicação rapidinho para ajudar outros vizinhos a nos encontrarem: ${
                              typeof window !== "undefined"
                                ? window.location.origin
                                : "https://flowsyncapps.com.br"
                            }/p/${activeOrg.slug}`,
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "8px 14px",
                            borderRadius: "8px",
                            backgroundColor: "rgba(255, 255, 255, 0.08)",
                            border: "1px solid rgba(255, 255, 255, 0.16)",
                            color: "#F7F6F2",
                            fontWeight: 600,
                            fontSize: "13px",
                            textDecoration: "none",
                          }}
                        >
                          <MessageCircle size={14} strokeWidth={1.75} />
                          Pedir indicação no WhatsApp
                        </a>
                        <Link
                          href="/profissionais"
                          target="_blank"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "8px 14px",
                            borderRadius: "8px",
                            backgroundColor: "#157F56",
                            color: "#FFFFFF",
                            fontWeight: 600,
                            fontSize: "13px",
                            textDecoration: "none",
                          }}
                        >
                          <MapIcon size={14} strokeWidth={1.75} />
                          Ver no mapa ao vivo
                        </Link>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                        gap: "12px",
                      }}
                    >
                      <div style={{ padding: "12px 14px", borderRadius: "10px", backgroundColor: "rgba(255,255,255,0.06)" }}>
                        <div style={{ fontSize: "12px", color: "#B8B5AA" }}>Indicações de vizinhos</div>
                        <div className="fs-tabular" style={{ fontSize: "22px", fontWeight: 500, fontFamily: "var(--fs-font-mono)", color: "#FFFFFF", marginTop: "4px" }}>
                          {activeOrg.profile.indications_count ?? 0}
                        </div>
                      </div>
                      <div style={{ padding: "12px 14px", borderRadius: "10px", backgroundColor: "rgba(255,255,255,0.06)" }}>
                        <div style={{ fontSize: "12px", color: "#B8B5AA" }}>Nota média</div>
                        <div className="fs-tabular" style={{ fontSize: "22px", fontWeight: 500, fontFamily: "var(--fs-font-mono)", color: "#FFFFFF", marginTop: "4px" }}>
                          {(activeOrg.profile.rating_avg ?? 0) > 0
                            ? (activeOrg.profile.rating_avg ?? 0).toFixed(1)
                            : "—"}
                        </div>
                      </div>
                      <div style={{ padding: "12px 14px", borderRadius: "10px", backgroundColor: "rgba(255,255,255,0.06)" }}>
                        <div style={{ fontSize: "12px", color: "#B8B5AA" }}>Cliques no WhatsApp</div>
                        <div className="fs-tabular" style={{ fontSize: "22px", fontWeight: 500, fontFamily: "var(--fs-font-mono)", color: "#FFFFFF", marginTop: "4px" }}>
                          {activeOrg.profile.whatsapp_clicks_count ?? 0}
                        </div>
                      </div>
                      <div style={{ padding: "12px 14px", borderRadius: "10px", backgroundColor: "rgba(255,255,255,0.06)" }}>
                        <div style={{ fontSize: "12px", color: "#B8B5AA" }}>Selo no mapa</div>
                        <div style={{ fontSize: "14px", fontWeight: 600, marginTop: "8px", color: activeOrg.profile.featured_tier === "featured" || activeOrg.profile.featured_tier === "indicated" ? "#FCD34D" : "#E4E1D8" }}>
                          {activeOrg.profile.featured_tier === "featured" || activeOrg.profile.featured_tier === "indicated"
                            ? "Patrocinado"
                            : "Vitrine grátis"}
                        </div>
                      </div>
                    </div>
                  </section>

                  <section style={cardStyle}>
                    <h2 style={{ margin: "0 0 16px", fontSize: "20px", fontWeight: 700 }}>
                      Perfil Público, Mapa & Descoberta Meta Muse
                    </h2>
                    <form
                      onSubmit={handleSaveProfile}
                      style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}
                    >
                      <label style={labelStyle}>
                        Nome de Exibição
                        <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} disabled={!isOrgAdmin} style={inputStyle} />
                      </label>
                      <label style={labelStyle}>
                        Tipo de Negócio / Profissão
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          disabled={!isOrgAdmin}
                          style={inputStyle}
                        >
                          <option value="ElectronicsRepair">Eletrônica / Assistência Técnica</option>
                          <option value="HairSalon">Barbearia / Cabeleireiro / Salão</option>
                          <option value="HomeAndConstructionBusiness">Pedreiro / Marceneiro / Reformas</option>
                          <option value="ProfessionalService">Diarista / Eletricista / Técnico / Autônomo</option>
                          <option value="HVACBusiness">Ar-Condicionado / Refrigeração</option>
                          <option value="HousePainter">Pintor Residencial / Comercial</option>
                          <option value="PetStore">Pet Shop / Banho & Tosa</option>
                          <option value="BeautySalon">Manicure / Estética</option>
                          <option value="MedicalBusiness">Psicólogo / Saúde / Clínica</option>
                          <option value="LegalService">Advogado / Consultoria</option>
                          <option value="LocalBusiness">Outro Negócio Local</option>
                        </select>
                      </label>
                      <label style={labelStyle}>
                        Como clientes contratam você?
                        <select
                          value={serviceMode}
                          onChange={(e) => setServiceMode(e.target.value as ServiceMode)}
                          disabled={!isOrgAdmin}
                          style={inputStyle}
                        >
                          <option value="both">Agendamento + Orçamento no WhatsApp</option>
                          <option value="booking">Somente Agendamento de Horário</option>
                          <option value="quote">Somente Orçamento Rápido no WhatsApp</option>
                        </select>
                      </label>
                      <label style={labelStyle}>
                        Telefone / WhatsApp
                        <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={!isOrgAdmin} placeholder="Ex.: (85) 99999-0000" style={inputStyle} />
                      </label>
                      <label style={labelStyle}>
                        Bairro Principal
                        <input type="text" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} disabled={!isOrgAdmin} placeholder="Ex.: Aldeota" style={inputStyle} />
                      </label>
                      <label style={labelStyle}>
                        Endereço (Rua e Número)
                        <input type="text" value={addressLine} onChange={(e) => setAddressLine(e.target.value)} disabled={!isOrgAdmin} placeholder="Ex.: Rua das Flores, 120" style={inputStyle} />
                      </label>
                      <label style={labelStyle}>
                        Cidade
                        <input type="text" value={city} onChange={(e) => setCity(e.target.value)} disabled={!isOrgAdmin} placeholder="Ex.: Fortaleza" style={inputStyle} />
                      </label>
                      <label style={labelStyle}>
                        UF
                        <input type="text" value={stateCode} onChange={(e) => setStateCode(e.target.value)} disabled={!isOrgAdmin} placeholder="Ex.: CE" style={inputStyle} />
                      </label>
                      <label style={labelStyle}>
                        Orçamento / Taxa de Visita (opcional)
                        <input
                          type="text"
                          value={visitFeeLabel}
                          onChange={(e) => setVisitFeeLabel(e.target.value)}
                          disabled={!isOrgAdmin}
                          placeholder="Ex.: Orçamento grátis ou Visita R$ 50"
                          style={inputStyle}
                        />
                      </label>
                      <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
                        Bairros que você atende (separe por vírgula — ótimo para quem atende em domicílio)
                        <input
                          type="text"
                          value={serviceNeighborhoodsText}
                          onChange={(e) => setServiceNeighborhoodsText(e.target.value)}
                          disabled={!isOrgAdmin}
                          placeholder="Ex.: Aldeota, Meireles, Cocó, Dionísio Torres"
                          style={inputStyle}
                        />
                      </label>
                      <div
                        style={{
                          gridColumn: "1 / -1",
                          display: "grid",
                          gap: "12px",
                          padding: "14px 16px",
                          borderRadius: "12px",
                          backgroundColor: "#F7F6F2",
                          border: "1px solid #E4E1D8",
                        }}
                      >
                        <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 500, color: "#161614" }}>
                          <input
                            type="checkbox"
                            checked={hideExactAddress}
                            onChange={(e) => setHideExactAddress(e.target.checked)}
                            disabled={!isOrgAdmin}
                          />
                          <Shield size={15} color="#157F56" strokeWidth={1.75} style={{ flexShrink: 0 }} />
                          <span>Atendo em domicílio (ocultar minha rua exata e mostrar apenas raio aproximado de 650 m no mapa)</span>
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 500, color: "#161614" }}>
                          <input
                            type="checkbox"
                            checked={availableThisWeek}
                            onChange={(e) => setAvailableThisWeek(e.target.checked)}
                            disabled={!isOrgAdmin}
                          />
                          <Check size={15} color="#157F56" strokeWidth={2} style={{ flexShrink: 0 }} />
                          <span>Disponível para atendimentos esta semana (exibe selo no card do mapa)</span>
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 500, color: "#161614" }}>
                          <input
                            type="checkbox"
                            checked={isolateStorefront}
                            onChange={(e) => setIsolateStorefront(e.target.checked)}
                            disabled={!isOrgAdmin}
                          />
                          <Lock size={15} color="#157F56" strokeWidth={1.75} style={{ flexShrink: 0 }} />
                          <span>Blindar minha página própria (ocultar botão Ver no mapa para não levar clientes a concorrentes)</span>
                        </label>
                      </div>
                      <div style={{ gridColumn: "1 / -1" }}>
                        <PhotoGalleryUploader
                          logoUrl={logoUrl}
                          galleryPhotos={galleryPhotos}
                          rightsConfirmed={photoRightsConfirmed}
                          disabled={!isOrgAdmin}
                          onChangeLogo={setLogoUrl}
                          onChangeGallery={setGalleryPhotos}
                          onChangeRightsConfirmed={setPhotoRightsConfirmed}
                        />
                      </div>
                      <div style={{ gridColumn: "1 / -1" }}>
                        <LocationPinPicker
                          latitude={latitude}
                          longitude={longitude}
                          addressQuery={[addressLine, neighborhood, city, stateCode]
                            .filter(Boolean)
                            .join(", ")}
                          onChange={({ latitude: lat, longitude: lng }) => {
                            setLatitude(lat);
                            setLongitude(lng);
                          }}
                        />
                      </div>
                      <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
                        Descrição Pública (incluir bairro e especialidades ajuda no Mapa, Google e Meta Muse)
                        <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} disabled={!isOrgAdmin} style={{ ...inputStyle, fontFamily: "inherit" }} />
                      </label>
                      <label style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 600 }}>
                        <input type="checkbox" checked={publicStatus} onChange={(e) => setPublicStatus(e.target.checked)} disabled={!isOrgAdmin} />
                        Estabelecimento visível no Mapa FlowSyncApps, Google e Meta Muse
                      </label>
                      {isOrgAdmin ? (
                        <div style={{ gridColumn: "1 / -1" }}>
                          <Button type="submit" variant="primary" style={{ backgroundColor: accentColor }}>
                            Salvar Perfil e Posição no Mapa
                          </Button>
                        </div>
                      ) : null}
                    </form>
                  </section>

                  {/* MAP & META MUSE ACTIVATION GUIDE */}
                  {(() => {
                    const siteOrigin =
                      typeof window !== "undefined"
                        ? window.location.origin
                        : "https://flowsyncapps.com.br";
                    const publicProfileUrl = `${siteOrigin}/p/${activeOrg.slug}`;
                    const hasLocation = Boolean(city.trim() && addressLine.trim());
                    const hasServices = services.length > 0;
                    const isPublished = activeOrg.profile.public_status;

                    return (
                      <section style={cardStyle}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap", marginBottom: "16px" }}>
                          <div>
                            <h3 style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: 700, color: "#172033" }}>
                              Ativar no Mapa e no Meta Muse (Guia em 3 Minutos)
                            </h3>
                            <p style={{ margin: 0, fontSize: "13px", color: "#667085", lineHeight: 1.55 }}>
                              Sua página já está pronta com Schema.org, Sitemap XML e <code>/llms.txt</code> liberados para o <code>Meta-ExternalAgent</code>. Conecte seu link nos 3 mapas abaixo para aparecer nas buscas locais.
                            </p>
                          </div>
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <StatusBadge tone={isPublished ? "success" : "warning"}>
                              {isPublished ? "Perfil Público Ativo" : "Perfil Oculto"}
                            </StatusBadge>
                            <StatusBadge tone={hasLocation ? "success" : "warning"}>
                              {hasLocation ? "Cidade & Bairro OK" : "Preencha Cidade/Bairro"}
                            </StatusBadge>
                            <StatusBadge tone={hasServices ? "success" : "warning"}>
                              {hasServices ? `${services.length} serviço(s)` : "Cadastre 1 serviço"}
                            </StatusBadge>
                          </div>
                        </div>

                        {/* Shareable Public Link */}
                        <div
                          style={{
                            padding: "14px 16px",
                            borderRadius: "12px",
                            backgroundColor: "#F7F6F2",
                            border: "1px solid #E4E1D8",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "12px",
                            flexWrap: "wrap",
                            marginBottom: "18px",
                          }}
                        >
                          <div style={{ minWidth: "200px", flex: 1 }}>
                            <div style={{ fontSize: "12px", fontWeight: 500, color: "#5B584F", marginBottom: "4px" }}>
                              Seu link público para compartilhar
                            </div>
                            <code style={{ fontSize: "13px", fontWeight: 500, fontFamily: "var(--fs-font-mono)", color: "#161614", wordBreak: "break-all" }}>
                              {publicProfileUrl}
                            </code>
                          </div>
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <Button
                              type="button"
                              variant="primary"
                              style={{ backgroundColor: accentColor }}
                              onClick={() => {
                                if (typeof navigator !== "undefined" && navigator.clipboard) {
                                  void navigator.clipboard.writeText(publicProfileUrl);
                                  showMessage("success", "Link público copiado! Agora cole no Instagram, Google ou envie no WhatsApp.");
                                }
                              }}
                            >
                              Copiar Link
                            </Button>
                            <a
                              href={`https://wa.me/?text=${encodeURIComponent(`Olá! Agora você pode ver meus serviços, preços e agendar horário direto pelo meu app: ${publicProfileUrl}`)}`}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                padding: "9px 14px",
                                borderRadius: "8px",
                                backgroundColor: "#16865B",
                                color: "#FFFFFF",
                                fontSize: "13px",
                                fontWeight: 700,
                                textDecoration: "none",
                              }}
                            >
                              Enviar no WhatsApp
                            </a>
                            <Link
                              href={`/p/${activeOrg.slug}`}
                              target="_blank"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                padding: "9px 14px",
                                borderRadius: "8px",
                                border: "1px solid #D0D5DD",
                                backgroundColor: "#FFFFFF",
                                color: "#172033",
                                fontSize: "13px",
                                fontWeight: 600,
                                textDecoration: "none",
                              }}
                            >
                              Abrir Página
                            </Link>
                            <Link
                              href="/profissionais"
                              target="_blank"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                padding: "9px 14px",
                                borderRadius: "8px",
                                border: "1px solid #D0D5DD",
                                backgroundColor: "#FFFFFF",
                                color: "#172033",
                                fontSize: "13px",
                                fontWeight: 600,
                                textDecoration: "none",
                              }}
                            >
                              Ver Diretório
                            </Link>
                          </div>
                        </div>

                        {/* 3-Step Map Checklist */}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}>
                          <div style={{ padding: "16px", borderRadius: "10px", border: "1px solid #E4E8F0", backgroundColor: "#FFFFFF" }}>
                            <div style={{ fontSize: "12px", fontWeight: 700, color: "#3157D5", marginBottom: "6px" }}>
                              Passo 1 • Ecossistema Meta (Prioridade)
                            </div>
                            <strong style={{ display: "block", fontSize: "14px", marginBottom: "6px" }}>
                              Instagram Profissional & Página Facebook
                            </strong>
                            <p style={{ margin: "0 0 12px", fontSize: "13px", color: "#667085", lineHeight: 1.5 }}>
                              Coloque seu endereço/cidade e cole seu link público no campo <strong>Site</strong> e no botão <strong>Agendar</strong>. O Muse usa dados da própria Meta.
                            </p>
                            <a
                              href="https://business.facebook.com/"
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontSize: "13px", fontWeight: 600, color: "#3157D5", textDecoration: "none" }}
                            >
                              Abrir Meta Business Suite →
                            </a>
                          </div>

                          <div style={{ padding: "16px", borderRadius: "10px", border: "1px solid #E4E8F0", backgroundColor: "#FFFFFF" }}>
                            <div style={{ fontSize: "12px", fontWeight: 700, color: "#15A6A0", marginBottom: "6px" }}>
                              Passo 2 • Busca Local e Mapas
                            </div>
                            <strong style={{ display: "block", fontSize: "14px", marginBottom: "6px" }}>
                              Google Perfil da Empresa
                            </strong>
                            <p style={{ margin: "0 0 12px", fontSize: "13px", color: "#667085", lineHeight: 1.5 }}>
                              Crie ou atualize sua ficha gratuita no Google Maps colando o link público em <strong>Site</strong> e em <strong>Link de agendamento</strong>.
                            </p>
                            <a
                              href="https://business.google.com/create"
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontSize: "13px", fontWeight: 600, color: "#15A6A0", textDecoration: "none" }}
                            >
                              Ativar no Google Maps →
                            </a>
                          </div>

                          <div style={{ padding: "16px", borderRadius: "10px", border: "1px solid #E4E8F0", backgroundColor: "#FFFFFF" }}>
                            <div style={{ fontSize: "12px", fontWeight: 700, color: "#172033", marginBottom: "6px" }}>
                              Passo 3 • Mapas Abertos para IAs
                            </div>
                            <strong style={{ display: "block", fontSize: "14px", marginBottom: "6px" }}>
                              OpenStreetMap (OSM)
                            </strong>
                            <p style={{ margin: "0 0 12px", fontSize: "13px", color: "#667085", lineHeight: 1.5 }}>
                              Marque seu ponto no mapa aberto adicionando a tag <code>website</code> com seu link público para ser lido por aplicativos e assistentes de IA.
                            </p>
                            <a
                              href="https://www.openstreetmap.org/"
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontSize: "13px", fontWeight: 600, color: "#172033", textDecoration: "none" }}
                            >
                              Abrir OpenStreetMap →
                            </a>
                          </div>
                        </div>
                      </section>
                    );
                  })()}
                </div>
              ) : null}

              {/* MEMBERS & RBAC */}
              {activeSection === "members" ? (
                <section style={cardStyle}>
                  <h2 style={{ margin: "0 0 16px", fontSize: "20px", fontWeight: 700 }}>
                    Equipe & RBAC
                  </h2>
                  {isOrgAdmin ? (
                    <form
                      onSubmit={handleInviteMember}
                      style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginBottom: "20px", alignItems: "end" }}
                    >
                      <label style={labelStyle}>
                        E-mail
                        <input type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} style={inputStyle} />
                      </label>
                      <label style={labelStyle}>
                        Nome
                        <input type="text" value={inviteName} onChange={(e) => setInviteName(e.target.value)} style={inputStyle} />
                      </label>
                      <label style={labelStyle}>
                        Papel
                        <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as MemberRole)} style={inputStyle}>
                          <option value="member">member</option>
                          <option value="manager">manager</option>
                          <option value="admin">admin</option>
                          {activeOrg.role === "owner" ? <option value="owner">owner</option> : null}
                        </select>
                      </label>
                      <Button type="submit" variant="primary" style={{ backgroundColor: accentColor }}>
                        Adicionar
                      </Button>
                    </form>
                  ) : null}
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                    <thead>
                      <tr style={{ textAlign: "left", borderBottom: "1px solid #E4E8F0" }}>
                        <th style={{ padding: "10px 8px" }}>Nome</th>
                        <th style={{ padding: "10px 8px" }}>E-mail</th>
                        <th style={{ padding: "10px 8px" }}>Papel</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((m) => (
                        <tr key={m.user_id} style={{ borderBottom: "1px solid #EEF2F6" }}>
                          <td style={{ padding: "10px 8px", fontWeight: 600 }}>{m.full_name}</td>
                          <td style={{ padding: "10px 8px", color: "#667085" }}>{m.email}</td>
                          <td style={{ padding: "10px 8px" }}>
                            {isOrgAdmin ? (
                              <select
                                value={m.role}
                                onChange={(e) => void handleChangeMemberRole(m.user_id, e.target.value as MemberRole)}
                                style={{ ...inputStyle, width: "auto", padding: "6px 10px" }}
                              >
                                <option value="member">member</option>
                                <option value="manager">manager</option>
                                <option value="admin">admin</option>
                                <option value="owner">owner</option>
                              </select>
                            ) : (
                              <StatusBadge tone="neutral">{m.role}</StatusBadge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              ) : null}

              {/* DOMAINS */}
              {activeSection === "domains" ? (
                <section style={cardStyle}>
                  <h2 style={{ margin: "0 0 14px", fontSize: "20px", fontWeight: 700 }}>
                    Domínio Próprio (seunegocio.com.br)
                  </h2>
                  {isOrgAdmin ? (
                    <form onSubmit={handleAddDomain} style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "18px" }}>
                      <input
                        type="text"
                        required
                        value={customDomain}
                        onChange={(e) => setCustomDomain(e.target.value)}
                        placeholder="www.suabarbearia.com.br"
                        style={{ ...inputStyle, maxWidth: "320px" }}
                      />
                      <Button type="submit" variant="primary" style={{ backgroundColor: accentColor }}>
                        Adicionar Domínio
                      </Button>
                    </form>
                  ) : null}
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {domains.map((d) => (
                      <div
                        key={d.id}
                        style={{
                          border: "1px solid #E4E8F0",
                          borderRadius: "10px",
                          padding: "14px 16px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "10px",
                        }}
                      >
                        <div>
                          <strong>{d.domain}</strong>{" "}
                          <StatusBadge tone={d.verification_status === "verified" ? "success" : "warning"}>
                            {d.verification_status}
                          </StatusBadge>
                          {d.verification_status !== "verified" ? (
                            <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>
                              TXT <code>_flowsync.{d.domain}</code> = <code>{d.verification_token}</code>
                            </div>
                          ) : null}
                        </div>
                        {isOrgAdmin && d.verification_status !== "verified" ? (
                          <Button type="button" variant="secondary" onClick={() => void handleVerifyDomain(d.id)}>
                            Verificar
                          </Button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* AUDIT LOGS */}
              {activeSection === "audit" ? (
                <section style={cardStyle}>
                  <h2 style={{ margin: "0 0 14px", fontSize: "20px", fontWeight: 700 }}>
                    Trilha de Auditoria
                  </h2>
                  {!isOrgAdmin ? (
                    <EmptyState
                      title="Restrito a administradores"
                      description="Apenas owner ou admin podem consultar os logs de auditoria."
                    />
                  ) : (
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                        <thead>
                          <tr style={{ textAlign: "left", borderBottom: "1px solid #E4E8F0" }}>
                            <th style={{ padding: "10px 8px" }}>Data</th>
                            <th style={{ padding: "10px 8px" }}>Ação</th>
                            <th style={{ padding: "10px 8px" }}>Ator</th>
                            <th style={{ padding: "10px 8px" }}>Detalhes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditLogs.map((log) => (
                            <tr key={log.id} style={{ borderBottom: "1px solid #EEF2F6" }}>
                              <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                                {new Date(log.created_at).toLocaleString("pt-BR")}
                              </td>
                              <td style={{ padding: "10px 8px" }}>
                                <StatusBadge tone="primary">{log.action}</StatusBadge>
                              </td>
                              <td style={{ padding: "10px 8px" }}>{log.actor_type}</td>
                              <td style={{ padding: "10px 8px", color: "#667085" }}>
                                <code>{JSON.stringify(log.metadata)}</code>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              ) : null}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
