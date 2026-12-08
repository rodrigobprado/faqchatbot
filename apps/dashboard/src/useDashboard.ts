import { useEffect, useState } from "react";
import {
  ApiError,
  buildWidgetSnippet,
  createPlan,
  updatePlan as updatePlanRequest,
  deletePlan,
  createTenantApiKey,
  deleteTenant,
  deleteTenantDomain,
  createTenantDomain,
  verifyTenantDomain,
  createTenant,
  getPlatformHealth,
  getTenantAgentConfig,
  getTenantConfig,
  getTenantConversation,
  inviteTenantUser,
  listPlans,
  listTenants,
  listTenantAnalytics,
  listTenantAuditLogs,
  listTenantConversations,
  listTenantApiKeys,
  listTenantSessions,
  listTenantRoles,
  listTenantUsers,
  listTenantDomains,
  listTenantSystemLogs,
  loginAdmin,
  logoutAdmin,
  refreshAdmin,
  revokeTenantApiKey,
  updateTenant,
  updateTenantUserStatus,
  updateTenantUserRoles,
  upsertTenantAgentConfig,
  upsertTenantConfig,
  type AdminSession,
  type TenantAgentConfigPayload,
  type TenantConfigPayload,
  type TenantDomainRecord,
  type TenantSessionRecord,
  type PlanRecord,
  type PlatformHealthRecord,
  type UpdateTenantPayload,
  type TenantRecord,
} from "./api.js";
import {
  STORAGE_KEY,
  AUTH_EXPIRED_FLASH_KEY,
  AUTH_EXPIRED_MESSAGE,
  type LoginState,
  type TenantFormState,
  type TenantEditState,
  type TenantWidgetConfigState,
  type TenantAgentConfigState,
  type TenantAccessState,
  type TenantConversationState,
  type TenantAnalyticsState,
  type TenantListFiltersState,
  type ViewState,
  type DashboardSection,
  type TenantWorkspace,
  type OperationsWorkspace,
  type AccessWorkspace,
  defaultLoginState,
  getDefaultPlanId,
  defaultTenantFormState,
  defaultTenantEditState,
  defaultTenantWidgetConfigState,
  defaultTenantAgentConfigState,
  defaultTenantListFiltersState,
  emptyTenantAccessState,
  emptyTenantConversationState,
  emptyTenantAnalyticsState,
  parseJsonObject,
  readStoredSession,
  buildPlanLimits,
  normalizeTenantUser,
  copyTextToClipboard,
  listOrEmpty,
  paginateTenants,
  hasPlatformAdmin,
} from "./dashboard-model.js";

export const useDashboard = () => {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [tenants, setTenants] = useState<TenantRecord[]>([]);
  const [plans, setPlans] = useState<PlanRecord[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [tenantDomains, setTenantDomains] = useState<TenantDomainRecord[]>([]);
  const [loginState, setLoginState] = useState<LoginState>(defaultLoginState);
  const [planForm, setPlanForm] = useState({
    slug: "",
    name: "",
    priceCents: "",
    messagesPerMinute: "",
    conversationsPerDay: "",
  });
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planEdit, setPlanEdit] = useState({
    name: "",
    priceCents: "",
    isActive: true,
    messagesPerMinute: "",
    conversationsPerDay: "",
  });
  const [tenantForm, setTenantForm] = useState<TenantFormState>(defaultTenantFormState());
  const [tenantEdit, setTenantEdit] = useState<TenantEditState>(
    defaultTenantEditState(),
  );
  const [tenantFilters, setTenantFilters] = useState<TenantListFiltersState>(
    defaultTenantListFiltersState,
  );
  const [tenantPage, setTenantPage] = useState(0);
  const [domainForm, setDomainForm] = useState("");
  const [widgetConfig, setWidgetConfig] = useState<TenantWidgetConfigState>(
    defaultTenantWidgetConfigState(),
  );
  const [tenantAgentConfig, setTenantAgentConfig] = useState<TenantAgentConfigState>(
    defaultTenantAgentConfigState(),
  );
  const [tenantAccessById, setTenantAccessById] = useState<Record<string, TenantAccessState>>({});
  const [tenantConversationsById, setTenantConversationsById] = useState<
    Record<string, TenantConversationState>
  >({});
  const [tenantSessionsById, setTenantSessionsById] = useState<
    Record<string, TenantSessionRecord[]>
  >({});
  const [tenantInsightsById, setTenantInsightsById] = useState<
    Record<string, TenantAnalyticsState>
  >({});
  const [userInviteForm, setUserInviteForm] = useState({ email: "", roleSlug: "viewer" });
  const [keyForm, setKeyForm] = useState({ name: "" });
  const [platformHealth, setPlatformHealth] = useState<PlatformHealthRecord | null>(null);
  const [platformHealthStatus, setPlatformHealthStatus] = useState<"loading" | "ok" | "error">(
    "loading",
  );
  const [activeSection, setActiveSection] = useState<DashboardSection>("overview");
  const [tenantWorkspace, setTenantWorkspace] = useState<TenantWorkspace>("list");
  const [operationsWorkspace, setOperationsWorkspace] = useState<OperationsWorkspace>("sessions");
  const [accessWorkspace, setAccessWorkspace] = useState<AccessWorkspace>("users");
  const [viewState, setViewState] = useState<ViewState>({
    loading: false,
    error: null,
    notice: null,
  });

  useEffect(() => {
    setSession(readStoredSession());

    try {
      const authExpiredFlash = window.sessionStorage.getItem(AUTH_EXPIRED_FLASH_KEY);
      if (authExpiredFlash) {
        window.sessionStorage.removeItem(AUTH_EXPIRED_FLASH_KEY);
        setViewState((current) => ({ ...current, error: authExpiredFlash, notice: null }));
      }
    } catch {
      // sessionStorage indisponivel: segue sem mensagem flash.
    }
  }, []);

  useEffect(() => {
    if (!viewState.notice) {
      return;
    }

    const timer = window.setTimeout(() => {
      setViewState((current) => ({ ...current, notice: null }));
    }, 4000);

    return () => window.clearTimeout(timer);
  }, [viewState.notice]);

  useEffect(() => {
    let alive = true;

    const loadPlatformHealth = async () => {
      try {
        const health = await getPlatformHealth();
        if (!alive) {
          return;
        }

        setPlatformHealth(health);
        setPlatformHealthStatus("ok");
      } catch {
        if (!alive) {
          return;
        }

        setPlatformHealth(null);
        setPlatformHealthStatus("error");
      }
    };

    void loadPlatformHealth();

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (session) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      return;
    }

    window.localStorage.removeItem(STORAGE_KEY);
  }, [session]);

  useEffect(() => {
    if (!session) {
      setTenants([]);
      setPlans([]);
      setSelectedTenantId(null);
      setActiveSection("overview");
      setTenantWorkspace("list");
      setOperationsWorkspace("sessions");
      setAccessWorkspace("users");
      setTenantFilters(defaultTenantListFiltersState());
      setTenantPage(0);
      setTenantDomains([]);
      setDomainForm("");
      setWidgetConfig(defaultTenantWidgetConfigState());
      setTenantAgentConfig(defaultTenantAgentConfigState());
      setTenantAccessById({});
      setTenantConversationsById({});
      setTenantSessionsById({});
      setTenantInsightsById({});
      setUserInviteForm({ email: "", roleSlug: "viewer" });
      setKeyForm({ name: "" });
      return;
    }

    void loadTenants(session);
  }, [session]);

  useEffect(() => {
    if (tenants.length === 0) {
      setSelectedTenantId(null);
      setTenantEdit(defaultTenantEditState());
      return;
    }

    setSelectedTenantId((current) => {
      if (current && tenants.some((tenant) => tenant.id === current)) {
        return current;
      }

      return tenants[0]?.id ?? null;
    });
  }, [tenants, plans]);

  useEffect(() => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId) ?? null;
      setTenantEdit(defaultTenantEditState(selectedTenant));
  }, [selectedTenantId, tenants, plans]);

  useEffect(() => {
    if (plans.length === 0) {
      return;
    }

    setTenantForm((current) => {
      const hasSelectedPlan = plans.some((plan) => plan.id === current.planId);
      return hasSelectedPlan ? current : { ...current, planId: getDefaultPlanId(plans) };
    });
  }, [plans]);

  useEffect(() => {
    setTenantPage(0);
  }, [tenantFilters.search, tenantFilters.status, tenantFilters.planId]);

  useEffect(() => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId) ?? null;

    if (!session || !selectedTenant) {
      if (tenantWorkspace !== "list" && tenantWorkspace !== "create") {
        setTenantWorkspace("list");
      }
      setTenantDomains([]);
      setDomainForm("");
      setWidgetConfig(defaultTenantWidgetConfigState());
      setTenantAgentConfig(defaultTenantAgentConfigState());
      setTenantAccessById({});
      setTenantSessionsById({});
      setTenantInsightsById({});
      setUserInviteForm({ email: "", roleSlug: "viewer" });
      setKeyForm({ name: "" });
      return;
    }

    void loadTenantDetails(selectedTenant.id);
  }, [selectedTenantId, tenants, session, tenantWorkspace]);

  useEffect(() => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId) ?? null;
    if (!session || !selectedTenant) {
      return;
    }

    setTenantAccessById((current) => {
      if (current[selectedTenant.id]) {
        return current;
      }

      return {
        ...current,
        [selectedTenant.id]: emptyTenantAccessState(),
      };
    });
  }, [selectedTenantId, tenants, session]);

  useEffect(() => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId) ?? null;
    if (!session || !selectedTenant) {
      return;
    }

    setTenantConversationsById((current) => {
      if (current[selectedTenant.id]) {
        return current;
      }

      return {
        ...current,
        [selectedTenant.id]: emptyTenantConversationState(),
      };
    });
  }, [selectedTenantId, tenants, session]);

  useEffect(() => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId) ?? null;
    if (!session || !selectedTenant) {
      return;
    }

    setTenantInsightsById((current) => {
      if (current[selectedTenant.id]) {
        return current;
      }

      return {
        ...current,
        [selectedTenant.id]: emptyTenantAnalyticsState(),
      };
    });
  }, [selectedTenantId, tenants, session]);

  useEffect(() => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId) ?? null;
    if (!session || !selectedTenant) {
      return;
    }

    const currentState = tenantConversationsById[selectedTenant.id];
    if (!currentState) {
      return;
    }

    const selectedConversationId =
      currentState.selectedConversationId ?? currentState.conversations[0]?.id ?? null;
    if (
      !selectedConversationId ||
      currentState.selectedConversation?.id === selectedConversationId
    ) {
      return;
    }

    void loadTenantConversationDetails(selectedTenant.id, selectedConversationId);
  }, [selectedTenantId, tenants, session, tenantConversationsById]);

  const updateNotice = (notice: string | null) => {
    setViewState((current) => ({
      ...current,
      notice,
      error: null,
    }));
  };

  const updateError = (error: string | null) => {
    setViewState((current) => ({
      ...current,
      error,
      notice: null,
    }));
  };

  const isAuthError = (error: unknown): error is ApiError =>
    error instanceof ApiError && error.status === 401;

  const handleAuthFailure = () => {
    setSession(null);
    updateError(AUTH_EXPIRED_MESSAGE);

    const isJsdom =
      typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent);

    if (isJsdom) {
      // jsdom nao suporta navegacao: a troca de view por estado cobre o caso.
      return;
    }

    try {
      window.sessionStorage.setItem(AUTH_EXPIRED_FLASH_KEY, AUTH_EXPIRED_MESSAGE);
      // Reload garante boot limpo mesmo com bundle/state obsoleto na aba.
      // Apos recarregar nao ha sessao, logo nenhuma chamada dispara novo 401.
      window.location.reload();
    } catch {
      // Sem navegacao real: mantem apenas a troca de view por estado.
    }
  };

  const withSessionRetry = async <T,>(action: (accessToken: string) => Promise<T>): Promise<T> => {
    if (!session) {
      throw new ApiError("Sessao administrativa ausente", 401);
    }

    try {
      return await action(session.accessToken);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) {
        throw error;
      }

      try {
        const refreshed = await refreshAdmin(session.refreshToken);
        setSession((current) => (current ? { ...current, ...refreshed } : current));
        return action(refreshed.accessToken);
      } catch {
        throw new ApiError("Sessao expirada. Entre novamente.", 401);
      }
    }
  };

  const loadTenants = async (currentSession = session) => {
    if (!currentSession) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null }));

    try {
      const shouldRefreshPlans = plans.length === 0;
      const [items, nextPlans] = await withSessionRetry(async (accessToken) =>
        Promise.all([
          listTenants(accessToken),
          shouldRefreshPlans ? listPlans(accessToken) : Promise.resolve(plans),
        ]),
      );
      setTenants(items);
      if (shouldRefreshPlans) {
        setPlans(nextPlans);
      }
      setViewState((current) => ({
        ...current,
        loading: false,
        notice: `${items.length} tenant(s) carregado(s).`,
      }));
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao carregar tenants");
    }
  };

  const loadPlans = async () => {
    if (!session) {
      return;
    }

    try {
      const nextPlans = await withSessionRetry((accessToken) => listPlans(accessToken));
      setPlans(nextPlans);
    } catch (error) {
      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao carregar planos");
    }
  };

  const loadTenantDetails = async (tenantId: string) => {
    if (!session) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null }));

    try {
      const [
        domains,
        config,
        agentConfig,
        users,
        roles,
        apiKeys,
        sessions,
        conversations,
        analytics,
        auditLogs,
        systemLogs,
      ] = await withSessionRetry(async (accessToken) => {
        const [nextDomains, nextConfig, nextAgentConfig] = await Promise.all([
          listTenantDomains(accessToken, tenantId),
          getTenantConfig(accessToken, tenantId),
          getTenantAgentConfig(accessToken, tenantId),
        ]);

        const [nextUsers, nextRoles, nextApiKeys] = await Promise.all([
          listTenantUsers(accessToken, tenantId),
          listTenantRoles(accessToken, tenantId),
          listTenantApiKeys(accessToken, tenantId),
        ]);

        const nextSessions = await listTenantSessions(accessToken, tenantId);
        const nextConversations = await listTenantConversations(accessToken, tenantId);
        const [nextAnalytics, nextAuditLogs, nextSystemLogs] = await Promise.all([
          listTenantAnalytics(accessToken, tenantId),
          listTenantAuditLogs(accessToken, tenantId),
          listTenantSystemLogs(accessToken, tenantId),
        ]);

        return [
          nextDomains,
          nextConfig,
          nextAgentConfig,
          nextUsers,
          nextRoles,
          nextApiKeys,
          nextSessions,
          nextConversations,
          nextAnalytics,
          nextAuditLogs,
          nextSystemLogs,
        ] as const;
      });

      setTenantDomains(domains);
      setDomainForm("");
      setWidgetConfig(defaultTenantWidgetConfigState(config));
      setTenantAgentConfig(defaultTenantAgentConfigState(agentConfig));
      setTenantAccessById((current) => ({
        ...current,
        [tenantId]: {
          users: Array.isArray(users) ? users.map(normalizeTenantUser) : [],
          roles: Array.isArray(roles) ? roles : [],
          apiKeys: Array.isArray(apiKeys) ? apiKeys : [],
          pendingSecret: null,
        },
      }));
      setTenantSessionsById((current) => ({
        ...current,
        [tenantId]: Array.isArray(sessions) ? sessions : [],
      }));
      setTenantInsightsById((current) => ({
        ...current,
        [tenantId]: {
          analytics: analytics ?? null,
          auditLogs: Array.isArray(auditLogs) ? auditLogs : [],
          systemLogs: Array.isArray(systemLogs) ? systemLogs : [],
        },
      }));
      setTenantConversationsById((current) => {
        const previous = current[tenantId] ?? emptyTenantConversationState();
        const nextConversations = Array.isArray(conversations) ? conversations : [];
        const selectedConversationId = nextConversations.some(
          (conversation) => conversation.id === previous.selectedConversationId,
        )
          ? previous.selectedConversationId
          : (nextConversations[0]?.id ?? null);

        return {
          ...current,
          [tenantId]: {
            conversations: nextConversations,
            selectedConversationId,
            selectedConversation: previous.selectedConversation ?? null,
          },
        };
      });
      setViewState((current) => ({
        ...current,
        loading: false,
      }));
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao carregar detalhes do tenant");
    }
  };

  const loadTenantConversationDetails = async (tenantId: string, conversationId: string) => {
    if (!session) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null }));

    try {
      const conversation = await withSessionRetry((accessToken) =>
        getTenantConversation(accessToken, tenantId, conversationId),
      );

      setTenantConversationsById((current) => ({
        ...current,
        [tenantId]: {
          ...(current[tenantId] ?? emptyTenantConversationState()),
          selectedConversationId: conversation.id,
          selectedConversation: conversation,
        },
      }));
      setViewState((current) => ({ ...current, loading: false }));
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao carregar conversa");
    }
  };

  const handleLoginSubmit = async (event: { preventDefault(): void }) => {
    event.preventDefault();
    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      const result = await loginAdmin(loginState);
      setSession(result);
      setActiveSection("overview");
      setTenantWorkspace("list");
      setOperationsWorkspace("sessions");
      setAccessWorkspace("users");
      setLoginState(defaultLoginState);
      setViewState((current) => ({
        ...current,
        loading: false,
        notice: `Bem-vindo, ${result.user.email}.`,
      }));
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));
      updateError(error instanceof Error ? error.message : "Falha ao autenticar");
    }
  };

  const handleCreatePlanSubmit = async (event: { preventDefault(): void }) => {
    event.preventDefault();
    try {
      await withSessionRetry((t) =>
        createPlan(t, {
          slug: planForm.slug.trim(),
          name: planForm.name.trim(),
          priceCents: Number(planForm.priceCents || 0),
          limits: buildPlanLimits(planForm.messagesPerMinute, planForm.conversationsPerDay),
        }),
      );
      setPlanForm({ slug: "", name: "", priceCents: "", messagesPerMinute: "", conversationsPerDay: "" });
      await loadPlans();
      updateNotice("Plano criado com sucesso.");
    } catch (error) {
      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }
      updateError(error instanceof Error ? error.message : "Falha ao criar plano");
    }
  };

  const handleUpdatePlanSubmit = async (planId: string) => {
    try {
      await withSessionRetry((t) =>
        updatePlanRequest(t, planId, {
          name: planEdit.name.trim(),
          priceCents: Number(planEdit.priceCents || 0),
          isActive: planEdit.isActive,
          limits: buildPlanLimits(planEdit.messagesPerMinute, planEdit.conversationsPerDay),
        }),
      );
      setEditingPlanId(null);
      await loadPlans();
      updateNotice("Plano atualizado com sucesso.");
    } catch (error) {
      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }
      updateError(error instanceof Error ? error.message : "Falha ao atualizar plano");
    }
  };

  const handleDeletePlan = async (planId: string) => {
    if (!window.confirm("Apagar este plano?")) {
      return;
    }

    try {
      await withSessionRetry((t) => deletePlan(t, planId));
      await loadPlans();
      updateNotice("Plano apagado.");
    } catch (error) {
      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }
      updateError(error instanceof Error ? error.message : "Falha ao apagar plano");
    }
  };

  const handleUnlinkTenantPlan = async (tenantId: string) => {
    try {
      await withSessionRetry((t) => updateTenant(t, tenantId, { planId: null }));
      await loadTenants();
      updateNotice("Plano desvinculado do tenant.");
    } catch (error) {
      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }
      updateError(error instanceof Error ? error.message : "Falha ao desvincular plano");
    }
  };

  const handleLogout = () => {
    if (session) {
      void logoutAdmin(session.refreshToken);
    }
    setSession(null);
    setTenants([]);
    setPlans([]);
    setActiveSection("overview");
    setTenantWorkspace("list");
    setOperationsWorkspace("sessions");
    setAccessWorkspace("users");
    setLoginState(defaultLoginState);
    setTenantForm(defaultTenantFormState());
    setTenantEdit(defaultTenantEditState());
    setTenantAgentConfig(defaultTenantAgentConfigState());
    setTenantAccessById({});
    setTenantConversationsById({});
    setTenantSessionsById({});
    setTenantInsightsById({});
    setActiveSection("overview");
    setViewState({
      loading: false,
      error: null,
      notice: "Sessao encerrada.",
    });
  };

  const handleCreateTenantSubmit = async (event: { preventDefault(): void }) => {
    event.preventDefault();

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      const createdTenant = await withSessionRetry((accessToken) =>
        createTenant(accessToken, {
          publicId: tenantForm.publicId,
          name: tenantForm.name,
          planId: tenantForm.planId,
          defaultLocale: tenantForm.defaultLocale,
        }),
      );

      setSelectedTenantId(createdTenant.id);
      setTenantForm(defaultTenantFormState(plans));
      setActiveSection("tenants");
      setTenantWorkspace("details");
      await loadTenants();
      updateNotice("Tenant criado com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao criar tenant");
    }
  };

  const handleSelectTenant = (tenant: TenantRecord) => {
    setSelectedTenantId(tenant.id);
    setActiveSection("tenants");
    setTenantWorkspace("details");
  };

  const handleCreateDomainSubmit = async (event: { preventDefault(): void }) => {
    event.preventDefault();

    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      await withSessionRetry((accessToken) =>
        createTenantDomain(accessToken, selectedTenant.id, domainForm.trim()),
      );
      await loadTenantDetails(selectedTenant.id);
      updateNotice("Dominio autorizado com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao cadastrar dominio");
    }
  };

  const handleDeleteDomain = async (domainId: string, domainName: string) => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    if (
      typeof window !== "undefined" &&
      !window.confirm(`Remover dominio ${domainName}? Esta acao nao pode ser desfeita.`)
    ) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      await withSessionRetry((accessToken) =>
        deleteTenantDomain(accessToken, selectedTenant.id, domainId),
      );
      await loadTenantDetails(selectedTenant.id);
      updateNotice("Dominio removido com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao remover dominio");
    }
  };

  const handleVerifyDomain = async (domainId: string) => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      await withSessionRetry((accessToken) =>
        verifyTenantDomain(accessToken, selectedTenant.id, domainId),
      );
      await loadTenantDetails(selectedTenant.id);
      updateNotice("Dominio verificado com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao verificar dominio");
    }
  };

  const handleSaveWidgetConfigSubmit = async (event: { preventDefault(): void }) => {
    event.preventDefault();

    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      const payload: TenantConfigPayload = {
        theme: widgetConfig.theme,
        primaryColor: widgetConfig.primaryColor,
        iconUrl: widgetConfig.iconUrl.trim() || null,
        initialMessage: widgetConfig.initialMessage,
        placeholder: widgetConfig.placeholder,
      };

      await withSessionRetry((accessToken) =>
        upsertTenantConfig(accessToken, selectedTenant.id, payload),
      );
      await loadTenantDetails(selectedTenant.id);
      updateNotice("Configuracao do widget salva com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(
        error instanceof Error ? error.message : "Falha ao salvar configuracao do widget",
      );
    }
  };

  const handleSaveAgentConfigSubmit = async (event: { preventDefault(): void }) => {
    event.preventDefault();

    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      const timeoutMs = Number.parseInt(tenantAgentConfig.timeoutMs, 10);
      if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
        throw new Error("Timeout deve ser um numero inteiro positivo.");
      }

      const payload: TenantAgentConfigPayload = {
        provider: tenantAgentConfig.provider,
        model: tenantAgentConfig.model.trim() || null,
        webhookEndpointId: tenantAgentConfig.webhookEndpointId.trim() || null,
        encryptedCredentialsRef: tenantAgentConfig.encryptedCredentialsRef.trim() || null,
        routingRules: parseJsonObject(tenantAgentConfig.routingRules, "Routing rules"),
        timeoutMs,
        retryPolicy: parseJsonObject(tenantAgentConfig.retryPolicy, "Retry policy"),
        isActive: tenantAgentConfig.isActive,
      };

      await withSessionRetry((accessToken) =>
        upsertTenantAgentConfig(accessToken, selectedTenant.id, payload),
      );
      await loadTenantDetails(selectedTenant.id);
      updateNotice("Configuracao de agente salva com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(
        error instanceof Error ? error.message : "Falha ao salvar configuracao de agente",
      );
    }
  };

  const handleInviteUserSubmit = async (event: { preventDefault(): void }) => {
    event.preventDefault();

    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    const email = userInviteForm.email.trim();
    if (!email) {
      updateError("E-mail do usuario e obrigatorio.");
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      await withSessionRetry((accessToken) =>
        inviteTenantUser(accessToken, selectedTenant.id, {
          email,
          roleSlug: userInviteForm.roleSlug,
        }),
      );
      await loadTenantDetails(selectedTenant.id);
      setUserInviteForm({ email: "", roleSlug: "viewer" });
      updateNotice("Convite de usuario enviado com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao convidar usuario");
    }
  };

  const handleUpdateUserRoles = async (userId: string, roleSlug: string) => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      await withSessionRetry((accessToken) =>
        updateTenantUserRoles(accessToken, selectedTenant.id, userId, {
          roleSlugs: [roleSlug],
        }),
      );
      await loadTenantDetails(selectedTenant.id);
      updateNotice("Roles do usuario atualizados com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao atualizar roles do usuario");
    }
  };

  const handleUpdateUserStatus = async (
    userId: string,
    status: "active" | "invited" | "suspended",
  ) => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      await withSessionRetry((accessToken) =>
        updateTenantUserStatus(accessToken, selectedTenant.id, userId, { status }),
      );
      await loadTenantDetails(selectedTenant.id);
      updateNotice("Status do usuario atualizado com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao atualizar status do usuario");
    }
  };

  const handleCreateApiKeySubmit = async (event: { preventDefault(): void }) => {
    event.preventDefault();

    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    const name = keyForm.name.trim();
    if (!name) {
      updateError("Nome da chave e obrigatorio.");
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      const created = await withSessionRetry((accessToken) =>
        createTenantApiKey(accessToken, selectedTenant.id, { name }),
      );
      await loadTenantDetails(selectedTenant.id);
      setTenantAccessById((current) => ({
        ...current,
        [selectedTenant.id]: {
          ...(current[selectedTenant.id] ?? emptyTenantAccessState()),
          pendingSecret: created.secret,
        },
      }));
      setKeyForm({ name: "" });
      updateNotice("Chave criada. O segredo fica visivel apenas agora.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao criar chave");
    }
  };

  const handleRevokeApiKey = async (keyId: string) => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      await withSessionRetry((accessToken) =>
        revokeTenantApiKey(accessToken, selectedTenant.id, keyId),
      );
      await loadTenantDetails(selectedTenant.id);
      updateNotice("Chave revogada com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao revogar chave");
    }
  };

  const handleUpdateTenantSubmit = async (event: { preventDefault(): void }) => {
    event.preventDefault();

    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));

    try {
      const payload: UpdateTenantPayload = {
        publicId: tenantEdit.publicId,
        name: tenantEdit.name,
        defaultLocale: tenantEdit.defaultLocale,
        status: tenantEdit.status,
      };

      if (tenantEdit.planId === "__none__") {
        payload.planId = null;
      } else if (tenantEdit.planId) {
        payload.planId = tenantEdit.planId;
      }

      await withSessionRetry((accessToken) =>
        updateTenant(accessToken, selectedTenant.id, payload),
      );
      await loadTenants();
      updateNotice("Tenant atualizado com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao atualizar tenant");
    }
  };

  const handleSuspendTenant = async () => {
    const selectedTenant = tenants.find((tenant) => tenant.id === selectedTenantId);
    if (!session || !selectedTenant) {
      return;
    }

    try {
      if (typeof window.confirm === "function") {
        try {
          if (!window.confirm(`Excluir ${selectedTenant.name}? Esta acao nao pode ser desfeita.`)) {
            return;
          }
        } catch {
          // Fallback for test environments that do not implement confirm.
        }
      }

      setViewState((current) => ({ ...current, loading: true, error: null, notice: null }));
      await withSessionRetry((accessToken) => deleteTenant(accessToken, selectedTenant.id));
      setSelectedTenantId(null);
      setTenantWorkspace("list");
      await loadTenants();
      updateNotice("Tenant excluido com sucesso.");
    } catch (error) {
      setViewState((current) => ({ ...current, loading: false }));

      if (isAuthError(error)) {
        handleAuthFailure();
        return;
      }

      updateError(error instanceof Error ? error.message : "Falha ao excluir tenant");
    }
  };

  const canSubmitTenant = Boolean(tenantForm.publicId.trim() && tenantForm.name.trim());
  const selectedTenant =
    tenants.find((tenant) => tenant.id === selectedTenantId) ?? tenants[0] ?? null;
  const selectedTenantPlan = selectedTenant
    ? (plans.find((plan) => plan.id === selectedTenant.planId) ?? null)
    : null;
  const totalActiveTenants = tenants.filter((tenant) => tenant.status === "active").length;
  const totalSuspendedTenants = tenants.filter((tenant) => tenant.status === "suspended").length;
  const activePlanCount = plans.filter((plan) => plan.isActive).length;
  const platformOrigin =
    typeof window !== "undefined" ? window.location.origin : "https://faqchatbot.rigbie.com.br";
  const platformHostname =
    typeof window !== "undefined" ? window.location.hostname : "faqchatbot.rigbie.com.br";
  const platformEnvironment = import.meta.env.MODE;
  const widgetScriptUrl = `${platformOrigin}/widget.js`;
  const selectedTenantSnippet = selectedTenant?.publicId
    ? buildWidgetSnippet(platformOrigin, selectedTenant.id)
    : null;
  const canSubmitDomain = Boolean(session && selectedTenant && domainForm.trim());
  const safeTenantDomains = Array.isArray(tenantDomains) ? tenantDomains : [];
  const domainLabel =
    safeTenantDomains.length === 0
      ? "Nenhum dominio cadastrado"
      : `${safeTenantDomains.length} dominio(s)`;
  const {
    filteredTenants,
    tenantPageSize,
    tenantPageCount,
    tenantPageIndex,
    paginatedTenants,
    tenantPageStart,
    tenantPageEnd,
    hasTenantFilters,
  } = paginateTenants(tenants, tenantFilters, tenantPage);
  const selectedTenantAccess = selectedTenant
    ? (tenantAccessById[selectedTenant.id] ?? emptyTenantAccessState())
    : null;
  const selectedTenantAccessUsers = listOrEmpty(selectedTenantAccess?.users);
  const selectedTenantAccessRoles = listOrEmpty(selectedTenantAccess?.roles);
  const selectedTenantAccessApiKeys = listOrEmpty(selectedTenantAccess?.apiKeys);
  const selectedTenantSessions = selectedTenant
    ? (tenantSessionsById[selectedTenant.id] ?? [])
    : [];
  const selectedTenantConversations = selectedTenant
    ? (tenantConversationsById[selectedTenant.id] ?? emptyTenantConversationState())
    : null;
  const selectedTenantConversationList = selectedTenantConversations?.conversations ?? [];
  const selectedConversationDetail = selectedTenantConversations?.selectedConversation ?? null;
  const selectedConversationId = selectedTenantConversations?.selectedConversationId ?? null;
  const selectedConversationMessages = listOrEmpty(selectedConversationDetail?.messages);
  const selectedTenantDomainCount = safeTenantDomains.length;
  const selectedTenantUserCount = selectedTenantAccessUsers.length;
  const selectedTenantRoleCount = selectedTenantAccessRoles.length;
  const selectedTenantApiKeyCount = selectedTenantAccessApiKeys.length;
  const selectedTenantSessionCount = selectedTenantSessions.length;
  const selectedTenantInsights = selectedTenant
    ? (tenantInsightsById[selectedTenant.id] ?? emptyTenantAnalyticsState())
    : emptyTenantAnalyticsState();
  const selectedTenantAnalytics = selectedTenantInsights.analytics;
  const selectedTenantAuditLogs = listOrEmpty(selectedTenantInsights.auditLogs);
  const selectedTenantSystemLogs = listOrEmpty(selectedTenantInsights.systemLogs);

  const handleSelectConversation = (conversationId: string) => {
    if (!selectedTenant) {
      return;
    }

    setTenantConversationsById((current) => {
      const currentState = current[selectedTenant.id] ?? emptyTenantConversationState();
      return {
        ...current,
        [selectedTenant.id]: {
          ...currentState,
          selectedConversationId: conversationId,
          selectedConversation:
            currentState.selectedConversation?.id === conversationId
              ? currentState.selectedConversation
              : null,
        },
      };
    });
  };

  const handleCopyWidgetSnippet = async () => {
    if (!selectedTenantSnippet) {
      return;
    }

    try {
      await copyTextToClipboard(selectedTenantSnippet);
      updateNotice("Snippet copiado para a area de transferencia.");
    } catch (error) {
      updateError(error instanceof Error ? error.message : "Falha ao copiar snippet");
    }
  };

  const handleCopyApiKeySecret = async () => {
    const secret = selectedTenantAccess?.pendingSecret;
    if (!secret) {
      return;
    }

    try {
      await copyTextToClipboard(secret);
      updateNotice("Segredo da chave copiado para a area de transferencia.");
    } catch (error) {
      updateError(error instanceof Error ? error.message : "Falha ao copiar segredo");
    }
  };

  const isPlatformAdmin = session ? hasPlatformAdmin(session.accessToken) : false;

  return {
    session,
    setSession,
    isPlatformAdmin,
    tenants,
    setTenants,
    plans,
    setPlans,
    selectedTenantId,
    setSelectedTenantId,
    tenantDomains,
    setTenantDomains,
    loginState,
    setLoginState,
    planForm,
    setPlanForm,
    editingPlanId,
    setEditingPlanId,
    planEdit,
    setPlanEdit,
    tenantForm,
    setTenantForm,
    tenantEdit,
    setTenantEdit,
    tenantFilters,
    setTenantFilters,
    tenantPage,
    setTenantPage,
    domainForm,
    setDomainForm,
    widgetConfig,
    setWidgetConfig,
    tenantAgentConfig,
    setTenantAgentConfig,
    tenantAccessById,
    setTenantAccessById,
    tenantConversationsById,
    setTenantConversationsById,
    tenantSessionsById,
    setTenantSessionsById,
    tenantInsightsById,
    setTenantInsightsById,
    userInviteForm,
    setUserInviteForm,
    keyForm,
    setKeyForm,
    platformHealth,
    setPlatformHealth,
    platformHealthStatus,
    setPlatformHealthStatus,
    activeSection,
    setActiveSection,
    tenantWorkspace,
    setTenantWorkspace,
    operationsWorkspace,
    setOperationsWorkspace,
    accessWorkspace,
    setAccessWorkspace,
    viewState,
    setViewState,
    updateNotice,
    updateError,
    isAuthError,
    handleAuthFailure,
    withSessionRetry,
    loadTenants,
    loadPlans,
    loadTenantDetails,
    loadTenantConversationDetails,
    handleLoginSubmit,
    handleCreatePlanSubmit,
    handleUpdatePlanSubmit,
    handleDeletePlan,
    handleUnlinkTenantPlan,
    handleLogout,
    handleCreateTenantSubmit,
    handleSelectTenant,
    handleCreateDomainSubmit,
    handleDeleteDomain,
    handleVerifyDomain,
    handleSaveWidgetConfigSubmit,
    handleSaveAgentConfigSubmit,
    handleInviteUserSubmit,
    handleUpdateUserRoles,
    handleUpdateUserStatus,
    handleCreateApiKeySubmit,
    handleRevokeApiKey,
    handleUpdateTenantSubmit,
    handleSuspendTenant,
    canSubmitTenant,
    selectedTenant,
    selectedTenantPlan,
    totalActiveTenants,
    totalSuspendedTenants,
    activePlanCount,
    platformOrigin,
    platformHostname,
    platformEnvironment,
    widgetScriptUrl,
    selectedTenantSnippet,
    canSubmitDomain,
    safeTenantDomains,
    domainLabel,
    filteredTenants,
    tenantPageSize,
    tenantPageCount,
    tenantPageIndex,
    paginatedTenants,
    tenantPageStart,
    tenantPageEnd,
    hasTenantFilters,
    selectedTenantAccess,
    selectedTenantAccessUsers,
    selectedTenantAccessRoles,
    selectedTenantAccessApiKeys,
    selectedTenantSessions,
    selectedTenantConversations,
    selectedTenantConversationList,
    selectedConversationDetail,
    selectedConversationId,
    selectedConversationMessages,
    selectedTenantDomainCount,
    selectedTenantUserCount,
    selectedTenantRoleCount,
    selectedTenantApiKeyCount,
    selectedTenantSessionCount,
    selectedTenantInsights,
    selectedTenantAnalytics,
    selectedTenantAuditLogs,
    selectedTenantSystemLogs,
    handleSelectConversation,
    handleCopyWidgetSnippet,
    handleCopyApiKeySecret,
  };
};

export type Dashboard = ReturnType<typeof useDashboard>;
