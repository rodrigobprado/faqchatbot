import type { Dashboard } from "../useDashboard.js";
import { tenantWorkspaces } from "../dashboard-model.js";

export const TenantRail = ({ d }: { d: Dashboard }) => {
  const {
    tenants,
    selectedTenantId,
    setSelectedTenantId,
    activeSection,
    tenantWorkspace,
    setTenantWorkspace,
    selectedTenant,
    isPlatformAdmin,
  } = d;

  return (
    <>
      {activeSection === "tenants" ? (
        <div className="workspace-tabs tenant-rail" aria-label="Navegação de tenants">
          <div className="surface tenant-rail-active">
            <span>Tenant selecionado</span>
            {tenants.length > 0 ? (
              <select
                aria-label="Selecionar tenant"
                value={selectedTenantId ?? ""}
                onChange={(event) => setSelectedTenantId(event.target.value)}
              >
                {tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.name}
                  </option>
                ))}
              </select>
            ) : (
              <strong>Nenhum</strong>
            )}
            <small>
              {selectedTenant
                ? selectedTenant.publicId
                : "Escolha um tenant na aba Lista para liberar Detalhes, Widget, Segurança e Agente."}
            </small>
          </div>
          {tenantWorkspaces
            .filter((workspace) => isPlatformAdmin || workspace.id !== "create")
            .map((workspace) => (
              <button
                key={workspace.id}
                type="button"
                className={tenantWorkspace === workspace.id ? "tab-link is-active" : "tab-link"}
                onClick={() => setTenantWorkspace(workspace.id)}
                title={workspace.description}
                disabled={
                  !selectedTenant &&
                  (workspace.id === "details" ||
                    workspace.id === "widget" ||
                    workspace.id === "security" ||
                    workspace.id === "agent")
                }
              >
                <span>{workspace.label}</span>
                <small>{workspace.description}</small>
              </button>
            ))}
        </div>
      ) : null}
    </>
  );
};
