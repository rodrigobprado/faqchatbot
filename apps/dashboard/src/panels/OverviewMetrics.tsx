import type { Dashboard } from "../useDashboard.js";
import {
  platformStatusLabel,
} from "../dashboard-model.js";

export const OverviewMetrics = ({ d }: { d: Dashboard }) => {
  const {
    tenants,
    platformHealthStatus,
    totalActiveTenants,
    totalSuspendedTenants,
    activePlanCount,
    selectedTenantDomainCount,
    selectedTenantUserCount,
    selectedTenantApiKeyCount,
    selectedTenantSessionCount,
  } = d;

  return (
    <>
      <section className="metric-grid panel-section panel-overview" id="overview">
          <article className="surface metric-card">
            <span>Status da plataforma</span>
            <strong>{platformStatusLabel(platformHealthStatus, "...")}</strong>
          </article>
        <article className="surface metric-card">
          <span>Tenants ativos</span>
          <strong>{totalActiveTenants}</strong>
        </article>
        <article className="surface metric-card">
          <span>Tenants suspensos</span>
          <strong>{totalSuspendedTenants}</strong>
        </article>
        <article className="surface metric-card">
          <span>Tenants totais</span>
          <strong>{tenants.length}</strong>
        </article>
        <article className="surface metric-card">
          <span>Planos ativos</span>
          <strong>{activePlanCount}</strong>
        </article>
        <article className="surface metric-card">
          <span>Dominios do tenant</span>
          <strong>{selectedTenantDomainCount}</strong>
        </article>
        <article className="surface metric-card">
          <span>Usuarios do tenant</span>
          <strong>{selectedTenantUserCount}</strong>
        </article>
        <article className="surface metric-card">
          <span>API keys do tenant</span>
          <strong>{selectedTenantApiKeyCount}</strong>
        </article>
        <article className="surface metric-card">
          <span>Sessoes do tenant</span>
          <strong>{selectedTenantSessionCount}</strong>
        </article>
      </section>
    </>
  );
};
