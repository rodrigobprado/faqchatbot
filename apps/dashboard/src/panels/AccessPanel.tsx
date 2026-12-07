import type { Dashboard } from "../useDashboard.js";
import {
  accessPermissionCatalog,
  tenantUserStatusLabel,
} from "../dashboard-model.js";

export const AccessPanel = ({ d }: { d: Dashboard }) => {
  const {
    userInviteForm,
    setUserInviteForm,
    keyForm,
    setKeyForm,
    viewState,
    handleInviteUserSubmit,
    handleUpdateUserRoles,
    handleUpdateUserStatus,
    handleCreateApiKeySubmit,
    handleRevokeApiKey,
    selectedTenant,
    selectedTenantAccess,
    selectedTenantAccessUsers,
    selectedTenantAccessRoles,
    selectedTenantAccessApiKeys,
    handleCopyApiKeySecret,
  } = d;

  return (
    <>
      {selectedTenant && selectedTenantAccess ? (
        <section className="three-column access-grid panel-section panel-access">
          <article
            className="surface access-card panel-section panel-access"
            id="users"
            data-access-panel="users"
          >
            <div className="section-heading">
              <div>
                <p className="eyebrow">Equipe</p>
                <h2>Usuarios do tenant</h2>
              </div>
            </div>

            <form className="stack" onSubmit={(event) => void handleInviteUserSubmit(event)}>
              <label>
                <span>E-mail</span>
                <input
                  value={userInviteForm.email}
                  onChange={(event) =>
                    setUserInviteForm((current) => ({
                      ...current,
                      email: event.target.value,
                    }))
                  }
                  placeholder="usuario@empresa.com"
                  required
                />
              </label>

              <label>
                <span>Role inicial</span>
                <select
                  value={userInviteForm.roleSlug}
                  onChange={(event) =>
                    setUserInviteForm((current) => ({
                      ...current,
                      roleSlug: event.target.value,
                    }))
                  }
                >
                  {selectedTenantAccessRoles.map((role) => (
                    <option key={`invite-role-${role.slug}`} value={role.slug}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </label>

              <button type="submit" className="primary">
                Preparar convite
              </button>
            </form>

            <div className="list-card">
              {selectedTenantAccessUsers.map((user) => {
                const userRoles = Array.isArray(user.roles) ? user.roles : [];

                return (
                  <div className="user-row" key={user.id}>
                    <div>
                      <strong>{user.email}</strong>
                      <p>
                        {tenantUserStatusLabel(user.status)}
                      </p>
                      <small>
                        Convidado em{" "}
                        {new Date(
                          user.invitedAt ?? user.createdAt ?? user.updatedAt ?? Date.now(),
                        ).toLocaleDateString("pt-BR")}
                      </small>
                    </div>
                    <div className="user-actions">
                      <select
                        value={userRoles[0] ?? "viewer"}
                        onChange={(event) =>
                          void handleUpdateUserRoles(user.id, event.target.value)
                        }
                      >
                        {selectedTenantAccessRoles.map((role) => (
                          <option key={`user-role-${user.id}-${role.slug}`} value={role.slug}>
                            {role.name}
                          </option>
                        ))}
                      </select>
                      <div className="chip-row">
                        {userRoles.map((roleSlug, index) => (
                          <span className="chip" key={`${user.id}-${roleSlug}-${index}`}>
                            {roleSlug}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() =>
                          void handleUpdateUserStatus(
                            user.id,
                            user.status === "suspended" ? "active" : "suspended",
                          )
                        }
                        disabled={viewState.loading}
                      >
                        {user.status === "suspended" ? "Reativar" : "Suspender"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>

          <article
            className="surface access-card panel-section panel-access"
            id="roles"
            data-access-panel="roles"
          >
            <div className="section-heading">
              <div>
                <p className="eyebrow">Acesso</p>
                <h2>Roles e permissoes</h2>
              </div>
            </div>

            <div className="list-card">
              {selectedTenantAccessRoles.map((role) => {
                const rolePermissions = Array.isArray(role.permissions)
                  ? role.permissions
                  : [];

                return (
                  <div className="role-row" key={role.id}>
                    <div>
                      <strong>{role.name}</strong>
                      <p className="mono">{role.slug}</p>
                      <small>{role.description}</small>
                    </div>
                    <div className="chip-grid">
                      {rolePermissions.map((permission, index) => (
                        <span className="chip" key={`${role.id}-${permission}-${index}`}>
                          {permission}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="list-card permission-card">
              <strong>Catálogo principal</strong>
              <div className="chip-grid">
                {accessPermissionCatalog.map((permission, index) => (
                  <span className="chip" key={`${permission}-${index}`}>
                    {permission}
                  </span>
                ))}
              </div>
            </div>
          </article>

          <article
            className="surface access-card panel-section panel-access"
            id="api-keys"
            data-access-panel="api-keys"
          >
            <div className="section-heading">
              <div>
                <p className="eyebrow">Credenciais</p>
                <h2>API keys</h2>
              </div>
            </div>

            {selectedTenantAccess.pendingSecret ? (
              <div className="banner success secret-banner">
                <div className="secret-banner-copy">
                  <strong>Segredo gerado uma unica vez</strong>
                  <code>{selectedTenantAccess.pendingSecret}</code>
                </div>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => void handleCopyApiKeySecret()}
                >
                  Copiar segredo
                </button>
              </div>
            ) : null}

            <form
              className="stack"
              onSubmit={(event) => void handleCreateApiKeySubmit(event)}
            >
              <label>
                <span>Nome da chave</span>
                <input
                  value={keyForm.name}
                  onChange={(event) =>
                    setKeyForm((current) => ({ ...current, name: event.target.value }))
                  }
                  placeholder="Key do painel"
                  required
                />
              </label>

              <button type="submit" className="primary">
                Criar chave
              </button>
            </form>

            <div className="list-card">
              {selectedTenantAccessApiKeys.map((key) => (
                <div className="api-key-row" key={key.id}>
                  <div>
                    <strong>{key.name}</strong>
                    <p>
                      {key.prefix}...{key.last4}
                    </p>
                    <small>
                      {key.revokedAt
                        ? `Revogada em ${new Date(key.revokedAt).toLocaleDateString("pt-BR")}`
                        : "Ativa"}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="secondary danger"
                    onClick={() => void handleRevokeApiKey(key.id)}
                    disabled={Boolean(key.revokedAt)}
                  >
                    Revogar
                  </button>
                </div>
              ))}
            </div>
          </article>
        </section>
      ) : null}
    </>
  );
};
