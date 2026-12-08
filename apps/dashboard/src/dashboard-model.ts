import {
  type AdminSession,
  type CreateTenantPayload,
  type TenantAgentConfigRecord,
  type TenantApiKeyRecord,
  type TenantAnalyticsReport,
  type TenantAuditLogRecord,
  type TenantConfigRecord,
  type TenantConversationDetailRecord,
  type TenantConversationRecord,
  type TenantSessionRecord,
  type PlanRecord,
  type TenantRoleRecord,
  type PlatformHealthRecord,
  type TenantSystemLogRecord,
  type TenantUserRecord,
  type TenantRecord,
} from "./api.js";

// ponytail: UI hint only, read from the access token's claims; the API enforces platform:admin itself.
export const hasPlatformAdmin = (accessToken: string): boolean => {
  try {
    const payload = (accessToken.split(".")[1] ?? "").replace(/-/g, "+").replace(/_/g, "/");
    const permissions = (JSON.parse(atob(payload)) as { permissions?: unknown }).permissions;
    return Array.isArray(permissions) && permissions.includes("platform:admin");
  } catch {
    return false;
  }
};

export const STORAGE_KEY = "faqchatbot.dashboard.session.v1";
export const AUTH_EXPIRED_FLASH_KEY = "faqchatbot.dashboard.auth-expired";
export const AUTH_EXPIRED_MESSAGE = "Sessao expirada. Entre novamente.";

export type LoginState = Readonly<{
  email: string;
  password: string;
}>;

export type TenantFormState = Readonly<{
  publicId: string;
  name: string;
  planId: CreateTenantPayload["planId"];
  defaultLocale: string;
}>;

export type TenantEditState = Readonly<{
  publicId: string;
  name: string;
  planId: string;
  defaultLocale: string;
  status: TenantRecord["status"];
}>;

export type TenantWidgetConfigState = Readonly<{
  theme: TenantConfigRecord["theme"];
  primaryColor: string;
  iconUrl: string;
  initialMessage: string;
  placeholder: string;
}>;

export type TenantAgentConfigState = Readonly<{
  provider: TenantAgentConfigRecord["provider"];
  model: string;
  webhookEndpointId: string;
  encryptedCredentialsRef: string;
  routingRules: string;
  timeoutMs: string;
  retryPolicy: string;
  isActive: boolean;
}>;

export type TenantAccessState = Readonly<{
  users: TenantUserRecord[];
  roles: TenantRoleRecord[];
  apiKeys: TenantApiKeyRecord[];
  pendingSecret: string | null;
}>;

export type TenantConversationState = Readonly<{
  conversations: TenantConversationRecord[];
  selectedConversationId: string | null;
  selectedConversation: TenantConversationDetailRecord | null;
}>;

export type TenantAnalyticsState = Readonly<{
  analytics: TenantAnalyticsReport | null;
  auditLogs: TenantAuditLogRecord[];
  systemLogs: TenantSystemLogRecord[];
}>;

export type TenantStatusFilter = "" | TenantRecord["status"];

export type TenantListFiltersState = Readonly<{
  search: string;
  status: TenantStatusFilter;
  planId: string;
}>;

export type ViewState = Readonly<{
  loading: boolean;
  error: string | null;
  notice: string | null;
}>;

export type DashboardSection = "overview" | "settings" | "plans" | "tenants" | "operations" | "access";
export type TenantWorkspace = "list" | "create" | "details" | "widget" | "security" | "agent";
export type OperationsWorkspace = "sessions" | "analytics" | "logs" | "conversations";
export type AccessWorkspace = "users" | "roles" | "api-keys";

export const defaultLoginState = (): LoginState => ({
  email: "",
  password: "",
});

export const getDefaultPlanId = (plans: PlanRecord[]): TenantFormState["planId"] => {
  const starter = plans.find((plan) => plan.slug === "starter" && plan.isActive);
  if (starter) {
    return starter.id;
  }

  const activePlan = plans.find((plan) => plan.isActive);
  if (activePlan) {
    return activePlan.id;
  }

  return (plans[0]?.id ?? "");
};

export const defaultTenantFormState = (plans: PlanRecord[] = []): TenantFormState => ({
  publicId: "",
  name: "",
  planId: getDefaultPlanId(plans),
  defaultLocale: "pt-BR",
});

export const defaultTenantEditState = (tenant?: TenantRecord | null): TenantEditState => ({
  publicId: tenant?.publicId ?? "",
  name: tenant?.name ?? "",
  planId: tenant?.planId ?? "",
  defaultLocale: tenant?.defaultLocale ?? "pt-BR",
  status: tenant?.status ?? "active",
});

export const defaultTenantWidgetConfigState = (
  config?: TenantConfigRecord | null,
): TenantWidgetConfigState => ({
  theme: config?.theme ?? "auto",
  primaryColor: config?.primaryColor ?? "#2563eb",
  iconUrl: config?.iconUrl ?? "",
  initialMessage: config?.initialMessage ?? "Ola! Como posso ajudar?",
  placeholder: config?.placeholder ?? "Digite sua mensagem",
});

export const stringifyJson = (value: unknown) => JSON.stringify(value ?? {}, null, 2);

export const defaultTenantAgentConfigState = (
  config?: TenantAgentConfigRecord | null,
): TenantAgentConfigState => ({
  provider: config?.provider ?? "n8n",
  model: config?.model ?? "",
  webhookEndpointId: config?.webhookEndpointId ?? "",
  encryptedCredentialsRef: config?.encryptedCredentialsRef ?? "",
  routingRules: stringifyJson(config?.routingRules),
  timeoutMs: String(config?.timeoutMs ?? 15000),
  retryPolicy: stringifyJson(config?.retryPolicy),
  isActive: config?.isActive ?? true,
});

export const defaultTenantListFiltersState = (): TenantListFiltersState => ({
  search: "",
  status: "",
  planId: "",
});

export const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export const accessPermissionCatalog = [
  "Visualizar conversas",
  "Responder conversas",
  "Invitar usuarios",
  "Gerenciar roles",
  "Criar api keys",
  "Revogar api keys",
];

export const dashboardSections: ReadonlyArray<{
  id: DashboardSection;
  label: string;
  description: string;
}> = [
  {
    id: "overview",
    label: "Visao geral",
    description: "Resumo operacional e saude da plataforma",
  },
  {
    id: "settings",
    label: "Configuracoes",
    description: "Dominio, ambiente e parametros operacionais",
  },
  {
    id: "plans",
    label: "Planos",
    description: "Catalogo de planos cadastrados",
  },
  {
    id: "tenants",
    label: "Tenants",
    description: "Clientes, widgets e configuracoes do tenant",
  },
  {
    id: "operations",
    label: "Operacao",
    description: "Sessoes, analytics, logs e conversas",
  },
  {
    id: "access",
    label: "Acesso",
    description: "Usuarios, roles e API keys",
  },
] as const;

export const tenantWorkspaces: ReadonlyArray<{
  id: TenantWorkspace;
  label: string;
  description: string;
}> = [
  {
    id: "list",
    label: "Lista",
    description: "Pesquisar e selecionar tenants",
  },
  {
    id: "create",
    label: "Criar",
    description: "Cadastrar um novo tenant",
  },
  {
    id: "details",
    label: "Detalhes",
    description: "Editar o tenant selecionado",
  },
  {
    id: "widget",
    label: "Widget",
    description: "Snippet e configuração pública",
  },
  {
    id: "security",
    label: "Segurança",
    description: "Domínios autorizados",
  },
  {
    id: "agent",
    label: "Agente",
    description: "Provider, webhook e regras",
  },
] as const;

export const operationsWorkspaces: ReadonlyArray<{
  id: OperationsWorkspace;
  label: string;
  description: string;
}> = [
  {
    id: "sessions",
    label: "Sessões",
    description: "Sessões do widget",
  },
  {
    id: "analytics",
    label: "Analytics",
    description: "Eventos e métricas",
  },
  {
    id: "logs",
    label: "Logs",
    description: "Auditoria e system logs",
  },
  {
    id: "conversations",
    label: "Conversas",
    description: "Histórico do atendimento",
  },
] as const;

export const accessWorkspaces: ReadonlyArray<{
  id: AccessWorkspace;
  label: string;
  description: string;
}> = [
  {
    id: "users",
    label: "Usuários",
    description: "Convites e permissões",
  },
  {
    id: "roles",
    label: "Roles",
    description: "Catálogo de acessos",
  },
  {
    id: "api-keys",
    label: "API keys",
    description: "Credenciais do tenant",
  },
] as const;

export const emptyTenantAccessState = (): TenantAccessState => ({
  users: [],
  roles: [],
  apiKeys: [],
  pendingSecret: null,
});

export const emptyTenantConversationState = (): TenantConversationState => ({
  conversations: [],
  selectedConversationId: null,
  selectedConversation: null,
});

export const emptyTenantAnalyticsState = (): TenantAnalyticsState => ({
  analytics: null,
  auditLogs: [],
  systemLogs: [],
});

export const parseJsonObject = (input: string, label: string): Record<string, unknown> => {
  if (!input.trim()) {
    return {};
  }

  try {
    const parsed = JSON.parse(input);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("Invalid JSON object");
    }

    return parsed as Record<string, unknown>;
  } catch {
    throw new Error(`${label} deve conter um JSON valido.`);
  }
};

export const readStoredSession = (): AdminSession | null => {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<AdminSession> | null;
    if (
      !parsed ||
      typeof parsed.accessToken !== "string" ||
      parsed.accessToken.length === 0 ||
      typeof parsed.refreshToken !== "string" ||
      parsed.refreshToken.length === 0 ||
      !parsed.user ||
      typeof parsed.user.email !== "string" ||
      !Array.isArray(parsed.user.roles)
    ) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return parsed as AdminSession;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
};

export const formatTenantStatus = (status: TenantRecord["status"]) => {
  switch (status) {
    case "active":
      return "Ativo";
    case "inactive":
      return "Inativo";
    case "suspended":
      return "Suspenso";
    default:
      return status;
  }
};

export const getPlanDisplayName = (plans: PlanRecord[], planId: string) =>
  plans.find((plan) => plan.id === planId)?.name ?? planId;

export const getPlanLabel = (plans: PlanRecord[], planId: string) => getPlanDisplayName(plans, planId);

export const formatPlanPrice = (priceCents: number) =>
  priceCents <= 0 ? "Gratuito" : currencyFormatter.format(priceCents / 100);

export const formatPlanLimits = (limits: PlanRecord["limits"]) => {
  const record = limits && typeof limits === "object" ? limits : {};
  const messagesPerMinute =
    typeof record.messagesPerMinute === "number" ? record.messagesPerMinute : null;
  const conversationsPerDay =
    typeof record.conversationsPerDay === "number" ? record.conversationsPerDay : null;

  return { messagesPerMinute, conversationsPerDay };
};

export const buildPlanLimits = (
  messagesPerMinute: string,
  conversationsPerDay: string,
): Record<string, number> | undefined => {
  const limits: Record<string, number> = {};

  if (messagesPerMinute.trim()) {
    limits.messagesPerMinute = Number(messagesPerMinute);
  }

  if (conversationsPerDay.trim()) {
    limits.conversationsPerDay = Number(conversationsPerDay);
  }

  return Object.keys(limits).length > 0 ? limits : undefined;
};

export const normalizeTenantUser = (user: TenantUserRecord): TenantUserRecord =>
  ({
    ...user,
    invitedAt: user.invitedAt ?? user.createdAt ?? user.updatedAt ?? new Date().toISOString(),
  }) as TenantUserRecord;

export const copyTextToClipboard = async (text: string) => {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    throw new Error("Clipboard indisponivel");
  }

  await navigator.clipboard.writeText(text);
};

export const agentProviderOptions = [
  { value: "n8n", label: "n8n" },
  { value: "openai_responses", label: "OpenAI Responses" },
  { value: "langgraph", label: "LangGraph" },
  { value: "flowise", label: "Flowise" },
  { value: "dify", label: "Dify" },
  { value: "crewai", label: "CrewAI" },
  { value: "mcp", label: "MCP" },
  { value: "custom", label: "Custom" },
] as const;

export type PlatformHealthStatus = "loading" | "ok" | "error";

export const platformStatusLabel = (status: PlatformHealthStatus, loadingLabel: string): string => {
  if (status === "loading") {
    return loadingLabel;
  }
  return status === "ok" ? "Operacional" : "Indisponivel";
};

export const describePlatformHealth = (
  status: PlatformHealthStatus,
  health: PlatformHealthRecord | null,
): string => {
  if (status === "loading") {
    return "Carregando status da API...";
  }

  if (status === "ok" && health) {
    return `API ${health.service} operacional em ${new Date(health.timestamp).toLocaleString("pt-BR")}.`;
  }

  return "API indisponivel no momento.";
};

export const describeDatabaseHealthCheck = (
  status: PlatformHealthStatus,
  health: PlatformHealthRecord | null,
): string => {
  if (health?.checks?.database === "ok") {
    return "Banco de dados respondendo normalmente.";
  }

  return status === "ok" ? "Banco de dados sem detalhe." : "Sem verificacao de banco disponivel.";
};

export const formatSessionTimestamp = (record: TenantSessionRecord): string => {
  if (record.lastSeenAt) {
    return new Date(record.lastSeenAt).toLocaleString("pt-BR");
  }

  if (record.startedAt) {
    return new Date(record.startedAt).toLocaleString("pt-BR");
  }

  return "-";
};

export const tenantUserStatusLabel = (status: TenantUserRecord["status"]): string => {
  if (status === "active") {
    return "Ativo";
  }

  return status === "invited" ? "Convidado" : "Suspenso";
};

export const describeAnalyticsEventSource = (
  payload: Record<string, unknown>,
  conversationId: string | null,
): string => {
  const url = payload.url;
  if (typeof url === "string" && url.length > 0) {
    return url;
  }

  return conversationId ?? "Sem contexto";
};

export const listOrEmpty = <T,>(value: T[] | null | undefined): T[] =>
  Array.isArray(value) ? value : [];

export const TENANT_PAGE_SIZE = 5;

const matchesTenantFilters = (tenant: TenantRecord, filters: TenantListFiltersState): boolean => {
  const search = filters.search.trim().toLowerCase();
  const matchesSearch =
    search.length === 0 ||
    tenant.publicId.toLowerCase().includes(search) ||
    tenant.name.toLowerCase().includes(search);
  const matchesStatus = filters.status === "" || tenant.status === filters.status;
  const matchesPlan = filters.planId === "" || tenant.planId === filters.planId;

  return matchesSearch && matchesStatus && matchesPlan;
};

export const paginateTenants = (
  tenants: TenantRecord[],
  filters: TenantListFiltersState,
  page: number,
) => {
  const tenantPageSize = TENANT_PAGE_SIZE;
  const filteredTenants = tenants.filter((tenant) => matchesTenantFilters(tenant, filters));
  const tenantPageCount = Math.max(1, Math.ceil(filteredTenants.length / tenantPageSize));
  const tenantPageIndex = Math.min(page, tenantPageCount - 1);
  const pageOffset = tenantPageIndex * tenantPageSize;
  const isEmpty = filteredTenants.length === 0;

  return {
    filteredTenants,
    tenantPageSize,
    tenantPageCount,
    tenantPageIndex,
    paginatedTenants: filteredTenants.slice(pageOffset, pageOffset + tenantPageSize),
    tenantPageStart: isEmpty ? 0 : pageOffset + 1,
    tenantPageEnd: isEmpty ? 0 : Math.min(filteredTenants.length, pageOffset + tenantPageSize),
    hasTenantFilters:
      filters.search.trim().length > 0 || filters.status !== "" || filters.planId !== "",
  };
};
