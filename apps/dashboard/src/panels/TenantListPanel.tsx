import type { Dashboard } from "../useDashboard.js";
import {
  type TenantStatusFilter,
  defaultTenantListFiltersState,
  formatTenantStatus,
  getPlanLabel,
} from "../dashboard-model.js";

export const TenantListPanel = ({ d }: { d: Dashboard }) => {
  const {
    tenants,
    plans,
    tenantFilters,
    setTenantFilters,
    setTenantPage,
    viewState,
    loadTenants,
    handleSelectTenant,
    filteredTenants,
    tenantPageSize,
    tenantPageCount,
    tenantPageIndex,
    paginatedTenants,
    tenantPageStart,
    tenantPageEnd,
    hasTenantFilters,
  } = d;

  return (
    <>
      <article
        className="surface panel-section panel-tenants"
        id="tenants"
        data-tenant-panel="list"
      >
        <div className="section-heading">
          <div>
            <p className="eyebrow">Clientes</p>
            <h2>Lista de tenants</h2>
            <p className="section-subtitle">
              {filteredTenants.length === tenants.length
                ? `${tenants.length} tenant(s) no total.`
                : `${filteredTenants.length} de ${tenants.length} tenant(s) visiveis.`}
              {filteredTenants.length > 0
                ? ` Mostrando ${tenantPageStart}-${tenantPageEnd} de ${filteredTenants.length}.`
                : ""}
            </p>
          </div>
          <button
            type="button"
            className="secondary"
            onClick={() => void loadTenants()}
            disabled={viewState.loading}
          >
            Recarregar
          </button>
        </div>

        <div className="filter-panel">
          <label>
            <span>Buscar</span>
            <input
              value={tenantFilters.search}
              onChange={(event) =>
                setTenantFilters((current) => ({ ...current, search: event.target.value }))
              }
              placeholder="Public ID ou nome"
            />
          </label>
          <label>
            <span>Status</span>
            <select
              value={tenantFilters.status}
              onChange={(event) =>
                setTenantFilters((current) => ({
                  ...current,
                  status: event.target.value as TenantStatusFilter,
                }))
              }
            >
              <option value="">Todos</option>
              <option value="active">Ativo</option>
              <option value="inactive">Inativo</option>
              <option value="suspended">Suspenso</option>
            </select>
          </label>
          <label>
            <span>Plano</span>
            <select
              value={tenantFilters.planId}
              onChange={(event) =>
                setTenantFilters((current) => ({
                  ...current,
                  planId: event.target.value ,
                }))
              }
            >
              <option value="">Todos</option>
              {plans.map((plan) => (
                <option key={`filter-plan-${plan.id}`} value={plan.id}>
                  {plan.name}
                </option>
              ))}
            </select>
          </label>
          <div className="filter-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => setTenantFilters(defaultTenantListFiltersState())}
              disabled={!hasTenantFilters}
            >
              Limpar filtros
            </button>
          </div>
        </div>

        <div className="table">
          <div className="table-row table-head">
            <span>Public ID</span>
            <span>Nome</span>
            <span>Plano</span>
            <span>Status</span>
          </div>

          {filteredTenants.length === 0 ? (
            <div className="empty-state">
              <strong>
                {tenants.length === 0
                  ? "Nenhum tenant encontrado."
                  : "Nenhum tenant corresponde aos filtros."}
              </strong>
              <p>
                {tenants.length === 0
                  ? "Crie o primeiro cliente para liberar o widget e os fluxos administrativos."
                  : "Ajuste a busca, o status ou o plano para localizar o cliente desejado."}
              </p>
            </div>
          ) : (
            paginatedTenants.map((tenant) => (
              <div className="table-row" key={tenant.id}>
                <span className="mono">{tenant.publicId}</span>
                <span>{tenant.name}</span>
                <span>{getPlanLabel(plans, tenant.planId)}</span>
                <span>{formatTenantStatus(tenant.status)}</span>
                <span>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => handleSelectTenant(tenant)}
                  >
                    Editar
                  </button>
                </span>
              </div>
            ))
          )}
        </div>

        {filteredTenants.length > tenantPageSize ? (
          <div className="pagination-bar" aria-label="Paginação de tenants">
            <span>
              Página {tenantPageIndex + 1} de {tenantPageCount}
            </span>
            <div className="pagination-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setTenantPage((current) => Math.max(0, current - 1))}
                disabled={tenantPageIndex === 0}
              >
                Anterior
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  setTenantPage((current) => Math.min(tenantPageCount - 1, current + 1))
                }
                disabled={tenantPageIndex >= tenantPageCount - 1}
              >
                Próximo
              </button>
            </div>
          </div>
        ) : null}
      </article>
    </>
  );
};
