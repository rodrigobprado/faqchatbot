import type { Dashboard } from "../useDashboard.js";
import {
  describeAnalyticsEventSource,
} from "../dashboard-model.js";

export const AnalyticsPanel = ({ d }: { d: Dashboard }) => {
  const {
    selectedTenant,
    selectedTenantAnalytics,
  } = d;

  return (
    <>
      {selectedTenant ? (
        <section
          className="surface panel-section panel-operations"
          id="analytics"
          data-operations-panel="analytics"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">Medição</p>
              <h2>Analytics</h2>
              <p className="section-subtitle">
                {selectedTenantAnalytics
                  ? `${selectedTenantAnalytics.totalEvents} evento(s) carregado(s).`
                  : "Nenhum evento analytics encontrado para este tenant."}
              </p>
            </div>
          </div>

          <dl className="session-grid tenant-summary">
            <div>
              <dt>Total de eventos</dt>
              <dd>{selectedTenantAnalytics?.totalEvents ?? 0}</dd>
            </div>
            <div>
              <dt>Tipos</dt>
              <dd>{selectedTenantAnalytics?.eventTypeCounts?.length ?? 0}</dd>
            </div>
            <div>
              <dt>Origens</dt>
              <dd>{selectedTenantAnalytics?.originCounts?.length ?? 0}</dd>
            </div>
            <div>
              <dt>Dominios</dt>
              <dd>{selectedTenantAnalytics?.domainCounts?.length ?? 0}</dd>
            </div>
          </dl>

          <div className="two-column compact">
            <div className="list-card">
              <strong>Eventos por tipo</strong>
              {selectedTenantAnalytics?.eventTypeCounts?.length ? (
                selectedTenantAnalytics.eventTypeCounts.map((item) => (
                  <div className="list-row" key={`event-type-${item.value}`}>
                    <span>{item.value}</span>
                    <span>{item.count}</span>
                  </div>
                ))
              ) : (
                <p>Sem agregacoes disponiveis.</p>
              )}
            </div>

            <div className="list-card">
              <strong>Eventos recentes</strong>
              {selectedTenantAnalytics?.events?.length ? (
                selectedTenantAnalytics.events.slice(0, 8).map((event) => (
                  <div className="list-row" key={event.id}>
                    <div>
                      <strong>{event.eventType}</strong>
                      <p className="mono">
                        {describeAnalyticsEventSource(event.payload, event.conversationId)}
                      </p>
                    </div>
                    <span>{new Date(event.createdAt).toLocaleString("pt-BR")}</span>
                  </div>
                ))
              ) : (
                <p>Sem eventos registrados.</p>
              )}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
};
