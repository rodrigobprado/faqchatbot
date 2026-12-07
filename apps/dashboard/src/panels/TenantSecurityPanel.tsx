import type { Dashboard } from "../useDashboard.js";
import {
  buildDomainVerificationRecordName,
} from "../api.js";
import {
  type TenantWidgetConfigState,
} from "../dashboard-model.js";

export const TenantSecurityPanel = ({ d }: { d: Dashboard }) => {
  const {
    domainForm,
    setDomainForm,
    widgetConfig,
    setWidgetConfig,
    viewState,
    handleCreateDomainSubmit,
    handleDeleteDomain,
    handleVerifyDomain,
    handleSaveWidgetConfigSubmit,
    selectedTenant,
    canSubmitDomain,
    safeTenantDomains,
    domainLabel,
  } = d;

  return (
    <>
      {selectedTenant ? (
        <section
          className="two-column panel-section panel-tenants"
          data-tenant-panel-group="security widget"
        >
          <article
            className="surface domain-card panel-section panel-tenants"
            id="domains"
            data-tenant-panel="security"
          >
            <div className="section-heading">
              <div>
                <p className="eyebrow">Seguranca</p>
                <h2>Dominios autorizados</h2>
              </div>
              <strong>{domainLabel}</strong>
            </div>

            <form className="stack" onSubmit={handleCreateDomainSubmit}>
              <label>
                <span>Novo dominio</span>
                <input
                  value={domainForm}
                  onChange={(event) => setDomainForm(event.target.value)}
                  placeholder="exemplo.com"
                  required
                />
              </label>

              <button
                type="submit"
                className="primary"
                disabled={viewState.loading || !canSubmitDomain}
              >
                {viewState.loading ? "Salvando..." : "Adicionar dominio"}
              </button>
            </form>

            <div className="list-card">
              {safeTenantDomains.length === 0 ? (
                <p>Nenhum dominio autorizado ainda.</p>
              ) : (
                safeTenantDomains.map((domain) => (
                  <div className="list-row domain-row" key={domain.id}>
                    <div>
                      <strong className="mono">{domain.domain}</strong>
                      <p>{domain.isVerified ? "Verificado" : "Pendente"}</p>
                      {!domain.isVerified ? (
                        <div className="domain-verification-hint">
                          <p>
                            Para verificar, adicione um registro <strong>TXT</strong> no DNS
                            do domínio:
                          </p>
                          <dl>
                            <div>
                              <dt>Nome</dt>
                              <dd className="mono">
                                {buildDomainVerificationRecordName(domain.domain)}
                              </dd>
                            </div>
                            <div>
                              <dt>Valor</dt>
                              <dd className="mono">{domain.verificationToken}</dd>
                            </div>
                          </dl>
                        </div>
                      ) : null}
                    </div>
                    <div className="domain-row-actions">
                      {!domain.isVerified ? (
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => void handleVerifyDomain(domain.id)}
                          disabled={viewState.loading}
                        >
                          Verificar agora
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="secondary danger"
                        onClick={() => void handleDeleteDomain(domain.id, domain.domain)}
                        disabled={viewState.loading}
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </article>

          <article
            className="surface widget-config-card panel-section panel-tenants"
            id="widget-config"
            data-tenant-panel="widget"
          >
            <div className="section-heading">
              <div>
                <p className="eyebrow">Widget</p>
                <h2>Configuracao publica</h2>
              </div>
            </div>

            <form className="stack" onSubmit={handleSaveWidgetConfigSubmit}>
              <label>
                <span>Tema</span>
                <select
                  value={widgetConfig.theme}
                  onChange={(event) =>
                    setWidgetConfig((current) => ({
                      ...current,
                      theme: event.target.value as TenantWidgetConfigState["theme"],
                    }))
                  }
                >
                  <option value="auto">Auto</option>
                  <option value="light">Claro</option>
                  <option value="dark">Escuro</option>
                </select>
              </label>

              <label>
                <span>Cor primaria</span>
                <input
                  value={widgetConfig.primaryColor}
                  onChange={(event) =>
                    setWidgetConfig((current) => ({
                      ...current,
                      primaryColor: event.target.value,
                    }))
                  }
                  placeholder="#2563eb"
                  required
                />
              </label>

              <label>
                <span>URL do icone</span>
                <input
                  value={widgetConfig.iconUrl}
                  onChange={(event) =>
                    setWidgetConfig((current) => ({
                      ...current,
                      iconUrl: event.target.value,
                    }))
                  }
                  placeholder="https://cdn.exemplo.com/icon.png"
                />
              </label>

              <label>
                <span>Mensagem inicial</span>
                <input
                  value={widgetConfig.initialMessage}
                  onChange={(event) =>
                    setWidgetConfig((current) => ({
                      ...current,
                      initialMessage: event.target.value,
                    }))
                  }
                  placeholder="Ola! Como posso ajudar?"
                  required
                />
              </label>

              <label>
                <span>Placeholder</span>
                <input
                  value={widgetConfig.placeholder}
                  onChange={(event) =>
                    setWidgetConfig((current) => ({
                      ...current,
                      placeholder: event.target.value,
                    }))
                  }
                  placeholder="Digite sua mensagem"
                  required
                />
              </label>

              <button type="submit" className="primary" disabled={viewState.loading}>
                {viewState.loading ? "Salvando..." : "Salvar widget"}
              </button>
            </form>
          </article>
        </section>
      ) : null}
    </>
  );
};
