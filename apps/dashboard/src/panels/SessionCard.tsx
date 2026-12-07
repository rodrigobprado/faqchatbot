import type { Dashboard } from "../useDashboard.js";

export const SessionCard = ({ d }: { d: Dashboard }) => {
  const {
    session,
  } = d;

  return (
    <>
      <section className="surface session-card panel-section panel-overview">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Sessao</p>
            <h2>Usuario autenticado</h2>
          </div>
        </div>

        <dl className="session-grid">
          <div>
            <dt>Email</dt>
            <dd>{session?.user?.email ?? "-"}</dd>
          </div>
          <div>
            <dt>Tenant</dt>
            <dd className="mono">{session?.user?.tenantId ?? "-"}</dd>
          </div>
          <div>
            <dt>Roles</dt>
            <dd>{session?.user?.roles?.join(", ") ?? "-"}</dd>
          </div>
        </dl>
      </section>
    </>
  );
};
