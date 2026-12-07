import type { Dashboard } from "../useDashboard.js";

export const PageHeader = ({ d }: { d: Dashboard }) => {
  const {
    viewState,
    handleLogout,
  } = d;

  return (
    <>
      <header className="page-header">
        <div>
          <p>Plataforma</p>
          <h1>Embeddable AI Platform</h1>
          <span>Operacao multi-tenant, dashboard administrativo e widget embutivel.</span>
        </div>

        <div className="header-actions">
          <button type="button" className="secondary danger" onClick={handleLogout}>
            Sair
          </button>
        </div>
      </header>

      {viewState.error ? <div className="banner error">{viewState.error}</div> : null}
      {viewState.notice ? <div className="banner success">{viewState.notice}</div> : null}
    </>
  );
};
