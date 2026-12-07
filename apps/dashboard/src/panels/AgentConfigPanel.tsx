import type { Dashboard } from "../useDashboard.js";
import {
  type TenantAgentConfigState,
  agentProviderOptions,
} from "../dashboard-model.js";

export const AgentConfigPanel = ({ d }: { d: Dashboard }) => {
  const {
    tenantAgentConfig,
    setTenantAgentConfig,
    viewState,
    handleSaveAgentConfigSubmit,
    selectedTenant,
  } = d;

  return (
    <>
      {selectedTenant ? (
        <section
          className="surface agent-config-card panel-section panel-tenants"
          id="agent-config"
          data-tenant-panel="agent"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">Agente</p>
              <h2>Configuracao de agente</h2>
            </div>
          </div>

          <dl className="session-grid agent-summary">
            <div>
              <dt>Provider</dt>
              <dd>{tenantAgentConfig.provider}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{tenantAgentConfig.isActive ? "Ativo" : "Inativo"}</dd>
            </div>
            <div>
              <dt>Timeout</dt>
              <dd>{tenantAgentConfig.timeoutMs} ms</dd>
            </div>
          </dl>

          <form className="stack" onSubmit={handleSaveAgentConfigSubmit}>
            <div className="two-column compact">
              <label>
                <span>Provider</span>
                <select
                  value={tenantAgentConfig.provider}
                  onChange={(event) =>
                    setTenantAgentConfig((current) => ({
                      ...current,
                      provider: event.target.value as TenantAgentConfigState["provider"],
                    }))
                  }
                >
                  {agentProviderOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Modelo</span>
                <input
                  value={tenantAgentConfig.model}
                  onChange={(event) =>
                    setTenantAgentConfig((current) => ({
                      ...current,
                      model: event.target.value,
                    }))
                  }
                  placeholder="gpt-4.1-mini"
                />
              </label>
            </div>

            <div className="two-column compact">
              <label>
                <span>Webhook endpoint ID</span>
                <input
                  value={tenantAgentConfig.webhookEndpointId}
                  onChange={(event) =>
                    setTenantAgentConfig((current) => ({
                      ...current,
                      webhookEndpointId: event.target.value,
                    }))
                  }
                  placeholder="UUID do webhook"
                />
              </label>

              <label>
                <span>Credenciais referenciadas</span>
                <input
                  value={tenantAgentConfig.encryptedCredentialsRef}
                  onChange={(event) =>
                    setTenantAgentConfig((current) => ({
                      ...current,
                      encryptedCredentialsRef: event.target.value,
                    }))
                  }
                  placeholder="vault://tenant-agent-secret"
                />
              </label>
            </div>

            <div className="two-column compact">
              <label>
                <span>Timeout em ms</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={tenantAgentConfig.timeoutMs}
                  onChange={(event) =>
                    setTenantAgentConfig((current) => ({
                      ...current,
                      timeoutMs: event.target.value,
                    }))
                  }
                  placeholder="15000"
                  required
                />
              </label>

              <label className="checkbox-field">
                <span>Ativo</span>
                <input
                  type="checkbox"
                  checked={tenantAgentConfig.isActive}
                  onChange={(event) =>
                    setTenantAgentConfig((current) => ({
                      ...current,
                      isActive: event.target.checked,
                    }))
                  }
                />
              </label>
            </div>

            <label>
              <span>Routing rules (JSON)</span>
              <textarea
                rows={5}
                value={tenantAgentConfig.routingRules}
                onChange={(event) =>
                  setTenantAgentConfig((current) => ({
                    ...current,
                    routingRules: event.target.value,
                  }))
                }
                placeholder='{"fallback":"n8n"}'
              />
            </label>

            <label>
              <span>Retry policy (JSON)</span>
              <textarea
                rows={5}
                value={tenantAgentConfig.retryPolicy}
                onChange={(event) =>
                  setTenantAgentConfig((current) => ({
                    ...current,
                    retryPolicy: event.target.value,
                  }))
                }
                placeholder='{"attempts":2}'
              />
            </label>

            <button type="submit" className="primary" disabled={viewState.loading}>
              {viewState.loading ? "Salvando..." : "Salvar agente"}
            </button>
          </form>
        </section>
      ) : null}
    </>
  );
};
