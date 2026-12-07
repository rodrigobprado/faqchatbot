import type { Dashboard } from "../useDashboard.js";

export const WidgetSnippetPanel = ({ d }: { d: Dashboard }) => {
  const {
    selectedTenantSnippet,
    handleCopyWidgetSnippet,
  } = d;

  return (
    <>
      <section
        className="surface widget-card panel-section panel-tenants"
        id="widget"
        data-tenant-panel="widget"
      >
        <div className="section-heading">
          <div>
            <p className="eyebrow">Widget</p>
            <h2>Snippet de instalacao</h2>
          </div>
          {selectedTenantSnippet ? (
            <div className="header-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => void handleCopyWidgetSnippet()}
              >
                Copiar snippet
              </button>
            </div>
          ) : null}
        </div>

        {selectedTenantSnippet ? (
          <>
            <p>Snippet gerado para o tenant selecionado.</p>
            <pre>{selectedTenantSnippet}</pre>
          </>
        ) : (
          <p>Crie um tenant para gerar o snippet do widget.</p>
        )}
      </section>
    </>
  );
};
