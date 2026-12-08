import type { Dashboard } from "../useDashboard.js";
import { dashboardSections } from "../dashboard-model.js";

export const Sidebar = ({ d }: { d: Dashboard }) => {
  const { session, activeSection, setActiveSection, isPlatformAdmin } = d;

  return (
    <>
      <aside className="sidebar" aria-label="Navegacao principal">
        <div className="brand-lockup">
          <span className="brand-mark">FAQ</span>
          <div>
            <strong>faqchatbot</strong>
            <p>Admin console</p>
          </div>
        </div>

        <nav aria-label="Seções do dashboard" className="sidebar-nav">
          {dashboardSections
            .filter((section) => isPlatformAdmin || section.id !== "plans")
            .map((section) => (
              <button
                key={section.id}
                type="button"
                className={activeSection === section.id ? "nav-link is-active" : "nav-link"}
                onClick={() => setActiveSection(section.id)}
                aria-pressed={activeSection === section.id}
                title={section.description}
              >
                <span>{section.label}</span>
                <small>{section.description}</small>
              </button>
            ))}
        </nav>

        <section className="sidebar-panel">
          <span>Status</span>
          <strong>{session ? "Autenticado" : "Desconectado"}</strong>
          <p>{session?.user?.email ?? "Entre para carregar os dados administrativos."}</p>
          {session ? (
            <small>{session.user.roles.join(", ") || "Sem papeis atribuidos"}</small>
          ) : null}
        </section>
      </aside>
    </>
  );
};
