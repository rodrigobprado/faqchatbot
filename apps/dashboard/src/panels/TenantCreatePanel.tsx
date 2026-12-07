import type { Dashboard } from "../useDashboard.js";

export const TenantCreatePanel = ({ d }: { d: Dashboard }) => {
  const {
    plans,
    tenantForm,
    setTenantForm,
    viewState,
    handleCreateTenantSubmit,
    canSubmitTenant,
  } = d;

  return (
    <>
      <article
        className="surface panel-section panel-tenants"
        id="config"
        data-tenant-panel="create"
      >
        <div className="section-heading">
          <div>
            <p className="eyebrow">Operacao inicial</p>
            <h2>Criar tenant</h2>
          </div>
        </div>

        <form className="stack" onSubmit={handleCreateTenantSubmit}>
          <label>
            <span>Public ID</span>
            <input
              value={tenantForm.publicId}
              onChange={(event) =>
                setTenantForm((current) => ({ ...current, publicId: event.target.value }))
              }
              placeholder="acme"
              required
            />
          </label>

          <label>
            <span>Nome</span>
            <input
              value={tenantForm.name}
              onChange={(event) =>
                setTenantForm((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Acme Ltda"
              required
            />
          </label>

          <label>
            <span>Plano</span>
            <select
              value={tenantForm.planId}
              onChange={(event) =>
                setTenantForm((current) => ({
                  ...current,
                  planId: event.target.value,
                }))
              }
            >
              {plans.map((plan) => (
                <option key={`create-plan-${plan.slug}`} value={plan.id}>
                  {plan.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Locale padrao</span>
            <input
              value={tenantForm.defaultLocale}
              onChange={(event) =>
                setTenantForm((current) => ({
                  ...current,
                  defaultLocale: event.target.value,
                }))
              }
              placeholder="pt-BR"
              required
            />
          </label>

          <button
            type="submit"
            className="primary"
            disabled={viewState.loading || !canSubmitTenant}
          >
            {viewState.loading ? "Salvando..." : "Criar tenant"}
          </button>
        </form>
      </article>
    </>
  );
};
