import type { Dashboard } from "../useDashboard.js";

export const LogsPanel = ({ d }: { d: Dashboard }) => {
  const {
    selectedTenant,
    selectedTenantAuditLogs,
    selectedTenantSystemLogs,
  } = d;

  return (
    <>
      {selectedTenant ? (
        <section
          className="surface panel-section panel-operations"
          id="logs"
          data-operations-panel="logs"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">Confiabilidade</p>
              <h2>Logs e auditoria</h2>
              <p className="section-subtitle">
                {selectedTenantAuditLogs.length + selectedTenantSystemLogs.length === 0
                  ? "Nenhum log encontrado para este tenant."
                  : `${selectedTenantAuditLogs.length} audit log(s) e ${selectedTenantSystemLogs.length} system log(s) carregado(s).`}
              </p>
            </div>
          </div>

          <div className="two-column compact">
            <div className="list-card">
              <strong>Auditoria</strong>
              {selectedTenantAuditLogs.length ? (
                selectedTenantAuditLogs.map((log) => (
                  <div className="list-row" key={log.id}>
                    <div>
                      <strong>{log.action}</strong>
                      <p className="mono">
                        {log.targetType} {log.targetId}
                      </p>
                      <small>
                        {log.actorUserEmail ?? log.actorUserId ?? "Sistema"}
                        {log.correlationId ? ` · ${log.correlationId}` : ""}
                      </small>
                    </div>
                    <span>{new Date(log.createdAt).toLocaleString("pt-BR")}</span>
                  </div>
                ))
              ) : (
                <p>Sem auditoria registrada.</p>
              )}
            </div>

            <div className="list-card">
              <strong>System logs</strong>
              {selectedTenantSystemLogs.length ? (
                selectedTenantSystemLogs.map((log) => (
                  <div className="list-row" key={log.id}>
                    <div>
                      <strong>{log.level.toUpperCase()}</strong>
                      <p>{log.message}</p>
                      <small>{log.correlationId ?? "Sem correlation id"}</small>
                    </div>
                    <span>{new Date(log.createdAt).toLocaleString("pt-BR")}</span>
                  </div>
                ))
              ) : (
                <p>Sem system logs registrados.</p>
              )}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
};
