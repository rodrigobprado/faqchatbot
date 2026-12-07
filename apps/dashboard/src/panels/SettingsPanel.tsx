import type { Dashboard } from "../useDashboard.js";
import {
  STORAGE_KEY,
  platformStatusLabel,
} from "../dashboard-model.js";

export const SettingsPanel = ({ d }: { d: Dashboard }) => {
  const {
    platformHealth,
    platformHealthStatus,
    platformOrigin,
    platformHostname,
    platformEnvironment,
    widgetScriptUrl,
    tenantPageSize,
  } = d;

  return (
    <>
      <section
        className="surface settings-section panel-section panel-settings"
        id="settings"
      >
        <div className="section-heading">
          <div>
            <p className="eyebrow">Plataforma</p>
            <h2>Configuracoes gerais</h2>
            <p className="section-subtitle">
              Dominio publico, ambiente de execucao e parametros operacionais atuais.
            </p>
          </div>
          <strong>{platformEnvironment}</strong>
        </div>

        <div className="settings-grid">
          <article className="surface settings-card">
            <span>Dominio da plataforma</span>
            <strong>{platformHostname}</strong>
            <p>Origem atual: {platformOrigin}</p>
          </article>

          <article className="surface settings-card">
            <span>Ambiente</span>
            <strong>{platformEnvironment}</strong>
            <p>Build e rotas do dashboard seguem o ambiente configurado no Vite.</p>
          </article>

          <article className="surface settings-card">
            <span>Widget publico</span>
            <strong className="mono">{widgetScriptUrl}</strong>
            <p>Endpoint principal para publicar o script embutivel.</p>
          </article>

          <article className="surface settings-card">
            <span>Parametros operacionais</span>
            <strong>{tenantPageSize} tenants por pagina</strong>
            <p>Paginação do painel, sessão local e health checks do backend.</p>
          </article>
        </div>

        <div className="two-column compact">
          <article className="surface settings-card">
            <span>Estado da API</span>
            <strong>{platformStatusLabel(platformHealthStatus, "Carregando")}</strong>
            <p>
              {platformHealth?.checks?.database === "ok"
                ? `Banco online desde ${new Date(platformHealth.timestamp).toLocaleString("pt-BR")}.`
                : "Sem resposta detalhada do health check."}
            </p>
          </article>

          <article className="surface settings-card">
            <span>Persistencia do login</span>
            <strong className="mono">{STORAGE_KEY}</strong>
            <p>Token da sessao administrativa salvo localmente no navegador.</p>
          </article>
        </div>
      </section>
    </>
  );
};
