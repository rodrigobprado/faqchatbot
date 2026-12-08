import { AccessPanel } from "./panels/AccessPanel.js";
import { AccessTabs } from "./panels/AccessTabs.js";
import { AgentConfigPanel } from "./panels/AgentConfigPanel.js";
import { AnalyticsPanel } from "./panels/AnalyticsPanel.js";
import { ConversationsPanel } from "./panels/ConversationsPanel.js";
import { LoginScreen } from "./panels/LoginScreen.js";
import { LogsPanel } from "./panels/LogsPanel.js";
import { OperationsTabs } from "./panels/OperationsTabs.js";
import { OverviewMetrics } from "./panels/OverviewMetrics.js";
import { PageHeader } from "./panels/PageHeader.js";
import { PlansPanel } from "./panels/PlansPanel.js";
import { SessionCard } from "./panels/SessionCard.js";
import { SessionsPanel } from "./panels/SessionsPanel.js";
import { SettingsPanel } from "./panels/SettingsPanel.js";
import { Sidebar } from "./panels/Sidebar.js";
import { TenantCreatePanel } from "./panels/TenantCreatePanel.js";
import { TenantDetailPanel } from "./panels/TenantDetailPanel.js";
import { TenantListPanel } from "./panels/TenantListPanel.js";
import { TenantRail } from "./panels/TenantRail.js";
import { TenantSecurityPanel } from "./panels/TenantSecurityPanel.js";
import { WidgetSnippetPanel } from "./panels/WidgetSnippetPanel.js";
import { useDashboard } from "./useDashboard.js";

// Every panel is always rendered; CSS shows the active one via the data-* attributes below.
export const App = () => {
  const d = useDashboard();

  if (!d.session) {
    return <LoginScreen d={d} />;
  }

  return (
    <main className="app-shell">
      <Sidebar d={d} />

      <section
        className="content"
        data-active-section={d.activeSection}
        data-tenant-workspace={d.tenantWorkspace}
        data-operations-workspace={d.operationsWorkspace}
        data-access-workspace={d.accessWorkspace}
      >
        <PageHeader d={d} />
        <TenantRail d={d} />
        <OperationsTabs d={d} />
        <AccessTabs d={d} />

        <OverviewMetrics d={d} />
        <SettingsPanel d={d} />
        {d.isPlatformAdmin ? <PlansPanel d={d} /> : null}

        <div className="panel-section panel-tenants tenant-panels-stack">
          <section
            className="two-column panel-section panel-tenants"
            data-tenant-panel-group="list create"
          >
            <TenantListPanel d={d} />
            {d.isPlatformAdmin ? <TenantCreatePanel d={d} /> : null}
          </section>

          <TenantDetailPanel d={d} />
          <WidgetSnippetPanel d={d} />
          <TenantSecurityPanel d={d} />
          <AgentConfigPanel d={d} />
        </div>

        <SessionsPanel d={d} />
        <AnalyticsPanel d={d} />
        <LogsPanel d={d} />
        <ConversationsPanel d={d} />
        <AccessPanel d={d} />
        <SessionCard d={d} />
      </section>
    </main>
  );
};
