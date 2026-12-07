import type { Dashboard } from "../useDashboard.js";
import {
  formatSessionTimestamp,
} from "../dashboard-model.js";

export const SessionsPanel = ({ d }: { d: Dashboard }) => {
  const {
    selectedTenant,
    selectedTenantSessions,
    handleSelectConversation,
  } = d;

  return (
    <>
      {selectedTenant ? (
        <section
          className="surface panel-section panel-operations"
          id="sessions"
          data-operations-panel="sessions"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">Visibilidade</p>
              <h2>Sessões do widget</h2>
              <p className="section-subtitle">
                {selectedTenantSessions.length === 0
                  ? "Nenhuma sessão encontrada para este tenant."
                  : `${selectedTenantSessions.length} sessão(ões) carregada(s).`}
              </p>
            </div>
          </div>

          <div className="list-card">
            {selectedTenantSessions.length === 0 ? (
              <p>Sem sessões registradas.</p>
            ) : (
              selectedTenantSessions.map((sessionRecord) => (
                <button
                  key={sessionRecord.id}
                  type="button"
                  className="list-row"
                  onClick={() => {
                    if (sessionRecord.conversationId) {
                      handleSelectConversation(sessionRecord.conversationId);
                    }
                  }}
                  disabled={!sessionRecord.conversationId}
                >
                  <div>
                    <strong>{sessionRecord.visitorId}</strong>
                    <p className="mono">
                      {sessionRecord.currentPage ??
                        sessionRecord.pageUrl ??
                        "Pagina nao informada"}
                    </p>
                    <small>
                      {sessionRecord.conversationId
                        ? `Conversa ${sessionRecord.conversationId}`
                        : "Sem conversa associada"}
                    </small>
                  </div>
                  <div>
                    <small>{formatSessionTimestamp(sessionRecord)}</small>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      ) : null}
    </>
  );
};
