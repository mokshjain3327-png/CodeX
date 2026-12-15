import { CaseDetailModal } from "@/components/CaseDetailModal";
import { OfficerProvider, useOfficerWorkspace } from "@/context/OfficerContext";
import { OfficerLayout } from "@/layouts/OfficerLayout";
import { ApplicationsPage } from "@/pages/ApplicationsPage";
import { AuditHistoryPage } from "@/pages/AuditHistoryPage";
import { EscalationsPage } from "@/pages/EscalationsPage";
import { InstituteNoticesPage } from "@/pages/InstituteNoticesPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { RootCausePage } from "@/pages/RootCausePage";

function ActivePageRouter() {
  const { activeSection } = useOfficerWorkspace();

  switch (activeSection) {
    case "Overview":
      return <OverviewPage />;
    case "Applications":
      return <ApplicationsPage />;
    case "Root Cause Analysis":
      return <RootCausePage />;
    case "Escalations":
      return <EscalationsPage />;
    case "Institute Notices":
      return <InstituteNoticesPage />;
    case "Audit History":
      return <AuditHistoryPage />;
    default:
      return <OverviewPage />;
  }
}

export default function App() {
  return (
    <OfficerProvider>
      <OfficerLayout>
        <ActivePageRouter />
      </OfficerLayout>
      <CaseDetailModal />
    </OfficerProvider>
  );
}
