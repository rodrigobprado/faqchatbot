import type { Dashboard } from "../useDashboard.js";
import {
  operationsWorkspaces,
} from "../dashboard-model.js";

export const OperationsTabs = ({ d }: { d: Dashboard }) => {
  const {
    session,
    activeSection,
    operationsWorkspace,
    setOperationsWorkspace,
  } = d;

  return (
    <>
      {session && activeSection === "operations" ? (
        <div className="workspace-tabs" aria-label="Navegação de operações">
          {operationsWorkspaces.map((workspace) => (
            <button
              key={workspace.id}
              type="button"
              className={operationsWorkspace === workspace.id ? "tab-link is-active" : "tab-link"}
              onClick={() => setOperationsWorkspace(workspace.id)}
              title={workspace.description}
            >
              {workspace.label}
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
};
