import type { Dashboard } from "../useDashboard.js";
import {
  accessWorkspaces,
} from "../dashboard-model.js";

export const AccessTabs = ({ d }: { d: Dashboard }) => {
  const {
    session,
    activeSection,
    accessWorkspace,
    setAccessWorkspace,
  } = d;

  return (
    <>
      {session && activeSection === "access" ? (
        <div className="workspace-tabs" aria-label="Navegação de acesso">
          {accessWorkspaces.map((workspace) => (
            <button
              key={workspace.id}
              type="button"
              className={accessWorkspace === workspace.id ? "tab-link is-active" : "tab-link"}
              onClick={() => setAccessWorkspace(workspace.id)}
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
