import type { Dashboard } from "../useDashboard.js";
import { type TenantRecord } from "../api.js";
import { formatTenantStatus } from "../dashboard-model.js";

export const TenantDetailPanel = ({ d }: { d: Dashboard }) => {
  const {
    plans,
    tenantEdit,
    setTenantEdit,
    viewState,
    handleUpdateTenantSubmit,
    handleSuspendTenant,
    selectedTenant,
    selectedTenantPlan,
    selectedTenantDomainCount,
    selectedTenantUserCount,
    selectedTenantRoleCount,
    isPlatformAdmin,
  } = d;

  return (
    <>
      {selectedTenant ? (
        <section
          className="surface tenant-detail panel-section panel-tenants"
          id="tenant-detail"
          data-tenant-panel="details"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">Tenant selecionado</p>
              <h2>{selectedTenant.name}</h2>
            </div>
            {isPlatformAdmin ? (
              <div className="header-actions">
                <button type="button" className="secondary danger" onClick={handleSuspendTenant}>
                  Excluir tenant
                </button>
              </div>
            ) : null}
          </div>

          <dl className="session-grid tenant-summary">
            <div>
              <dt>Public ID</dt>
              <dd className="mono">{selectedTenant.publicId}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{formatTenantStatus(selectedTenant.status)}</dd>
            </div>
            <div>
              <dt>Plano</dt>
              <dd>
                {selectedTenantPlan
                  ? `${selectedTenantPlan.name} (${selectedTenantPlan.slug})`
                  : selectedTenant.planId}
              </dd>
            </div>
            <div>
              <dt>Dominios</dt>
              <dd>{selectedTenantDomainCount}</dd>
            </div>
            <div>
              <dt>Usuarios</dt>
              <dd>{selectedTenantUserCount}</dd>
            </div>
            <div>
              <dt>Roles</dt>
              <dd>{selectedTenantRoleCount}</dd>
            </div>
          </dl>

          {isPlatformAdmin ? (
            <form className="stack" onSubmit={handleUpdateTenantSubmit}>
              <div className="two-column compact">
                <label>
                  <span>Public ID</span>
                  <input
                    value={tenantEdit.publicId}
                    onChange={(event) =>
                      setTenantEdit((current) => ({ ...current, publicId: event.target.value }))
                    }
                    placeholder="acme"
                    required
                  />
                </label>

                <label>
                  <span>Nome</span>
                  <input
                    value={tenantEdit.name}
                    onChange={(event) =>
                      setTenantEdit((current) => ({ ...current, name: event.target.value }))
                    }
                    placeholder="Acme Ltda"
                    required
                  />
                </label>
              </div>

              <div className="two-column compact">
                <label>
                  <span>Plano</span>
                  <select
                    value={tenantEdit.planId}
                    onChange={(event) =>
                      setTenantEdit((current) => ({
                        ...current,
                        planId: event.target.value,
                      }))
                    }
                  >
                    <option value="">Manter plano atual</option>
                    <option value="__none__">Sem plano</option>
                    {plans.map((plan) => (
                      <option key={`edit-plan-${plan.slug}`} value={plan.id}>
                        {plan.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Status</span>
                  <select
                    value={tenantEdit.status}
                    onChange={(event) =>
                      setTenantEdit((current) => ({
                        ...current,
                        status: event.target.value as TenantRecord["status"],
                      }))
                    }
                  >
                    <option value="active">Ativo</option>
                    <option value="inactive">Inativo</option>
                    <option value="suspended">Suspenso</option>
                  </select>
                </label>
              </div>

              <label>
                <span>Locale padrao</span>
                <input
                  value={tenantEdit.defaultLocale}
                  onChange={(event) =>
                    setTenantEdit((current) => ({
                      ...current,
                      defaultLocale: event.target.value,
                    }))
                  }
                  placeholder="pt-BR"
                  required
                />
              </label>

              <button type="submit" className="primary" disabled={viewState.loading}>
                {viewState.loading ? "Salvando..." : "Salvar alteracoes"}
              </button>
            </form>
          ) : null}
        </section>
      ) : null}
    </>
  );
};
