import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  PlusSquare,
  AlertTriangle,
  Map,
  BarChart3,
  Settings,
  ClipboardList,
  Users,
  ArrowLeftRight,
  Cpu,
} from "lucide-react";
import { PortalShell, NavItem } from "./components/layout/PortalShell";
import { PortalHubPage } from "./pages/PortalHubPage";

// Department Portal (1-9)
import { DeptLoginPage } from "./pages/dept/DeptLoginPage";
import { DeptDashboardPage } from "./pages/dept/DeptDashboardPage";
import { DeptOfficesPage } from "./pages/dept/DeptOfficesPage";
import { DeptAddOfficePage } from "./pages/dept/DeptAddOfficePage";
import { DeptOfficeDetailPage } from "./pages/dept/DeptOfficeDetailPage";
import { DeptEscalationsPage } from "./pages/dept/DeptEscalationsPage";
import { DeptTerritoryMapPage } from "./pages/dept/DeptTerritoryMapPage";
import { DeptReportsPage } from "./pages/dept/DeptReportsPage";
import { DeptSettingsPage } from "./pages/dept/DeptSettingsPage";

// Office Portal (1-10)
import { OfficeDashboardPage } from "./pages/office/OfficeDashboardPage";
import { OfficeIssuesQueuePage } from "./pages/office/OfficeIssuesQueuePage";
import { OfficeIssueDetailPage } from "./pages/office/OfficeIssueDetailPage";
import { OfficeOfficersPage } from "./pages/office/OfficeOfficersPage";
import { OfficeAddOfficerPage } from "./pages/office/OfficeAddOfficerPage";
import { OfficeOfficerDetailPage } from "./pages/office/OfficeOfficerDetailPage";
import { OfficeReportsPage } from "./pages/office/OfficeReportsPage";
import { OfficeTerritoryMapPage } from "./pages/office/OfficeTerritoryMapPage";
import { OfficeTransfersPage } from "./pages/office/OfficeTransfersPage";
import { OfficeSettingsPage } from "./pages/office/OfficeSettingsPage";

// Admin Portal (A1-A7)
import { AdminLoginPage } from "./pages/admin/AdminLoginPage";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { AdminDepartmentsPage } from "./pages/admin/AdminDepartmentsPage";
import { AdminAddDepartmentPage } from "./pages/admin/AdminAddDepartmentPage";
import { AdminDepartmentDetailPage } from "./pages/admin/AdminDepartmentDetailPage";
import { AdminAIOversightPage } from "./pages/admin/AdminAIOversightPage";
import { AdminReportsSettingsPage } from "./pages/admin/AdminReportsSettingsPage";

// JE Mobile Companion (11-16)
import {
  JELoginPage,
  JEHomePage,
  JETaskDetailPage,
  JECameraCapturePage,
  JEAiCheckPage,
  JEHistoryProfilePage,
} from "./pages/je/JEMobilePages";

const DEPT_NAV: NavItem[] = [
  { label: "Dashboard", to: "/dept/dashboard", icon: LayoutDashboard },
  { label: "Offices Directory", to: "/dept/offices", icon: Building2 },
  { label: "Add New Office", to: "/dept/offices/new", icon: PlusSquare },
  { label: "Escalations & SLA", to: "/dept/escalations", icon: AlertTriangle, badge: 2 },
  { label: "Territory Map", to: "/dept/map", icon: Map },
  { label: "Reports & SLA", to: "/dept/reports", icon: BarChart3 },
  { label: "Profile & Settings", to: "/dept/settings", icon: Settings },
];

const OFFICE_NAV: NavItem[] = [
  { label: "Overview", to: "/office/dashboard", icon: LayoutDashboard },
  { label: "Issues Queue", to: "/office/issues", icon: ClipboardList, badge: 6 },
  { label: "Field Officers", to: "/office/officers", icon: Users },
  { label: "Add Field JE", to: "/office/officers/new", icon: PlusSquare },
  { label: "Reports & SLA", to: "/office/reports", icon: BarChart3 },
  { label: "Live Field Map", to: "/office/map", icon: Map },
  { label: "Transfers", to: "/office/transfers", icon: ArrowLeftRight, badge: 2 },
  { label: "Office Settings", to: "/office/settings", icon: Settings },
];

const ADMIN_NAV: NavItem[] = [
  { label: "Command Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Departments", to: "/admin/departments", icon: Building2 },
  { label: "Add Department", to: "/admin/departments/new", icon: PlusSquare },
  { label: "AI Oversight & Audit", to: "/admin/ai-oversight", icon: Cpu },
  { label: "Reports & Kill-Switch", to: "/admin/reports", icon: BarChart3 },
];

const DeptLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <PortalShell
    portal="dept"
    portalLabel="Department Portal"
    userName="Rajeshwar Kulkarni"
    userRole="Head · PWD Roads"
    navItems={DEPT_NAV}
    loginPath="/dept/login"
  >
    {children}
  </PortalShell>
);

const OfficeLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <PortalShell
    portal="office"
    portalLabel="Office Ops (MUM_KW)"
    userName="Priya Sharma"
    userRole="Office Head · Andheri KW"
    navItems={OFFICE_NAV}
    loginPath="/dept/login"
  >
    {children}
  </PortalShell>
);

const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <PortalShell
    portal="admin"
    portalLabel="Super Admin Suite"
    userName="Admin Command"
    userRole="District Governance"
    navItems={ADMIN_NAV}
    loginPath="/admin/login"
  >
    {children}
  </PortalShell>
);

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PortalHubPage />} />

        {/* Department Portal (1–9) */}
        <Route path="/dept/login" element={<DeptLoginPage />} />
        <Route path="/dept/dashboard" element={<DeptLayout><DeptDashboardPage /></DeptLayout>} />
        <Route path="/dept/offices" element={<DeptLayout><DeptOfficesPage /></DeptLayout>} />
        <Route path="/dept/offices/new" element={<DeptLayout><DeptAddOfficePage /></DeptLayout>} />
        <Route path="/dept/offices/:officeId" element={<DeptLayout><DeptOfficeDetailPage /></DeptLayout>} />
        <Route path="/dept/escalations" element={<DeptLayout><DeptEscalationsPage /></DeptLayout>} />
        <Route path="/dept/map" element={<DeptLayout><DeptTerritoryMapPage /></DeptLayout>} />
        <Route path="/dept/reports" element={<DeptLayout><DeptReportsPage /></DeptLayout>} />
        <Route path="/dept/settings" element={<DeptLayout><DeptSettingsPage /></DeptLayout>} />

        {/* Office Ops Portal (1–10) */}
        <Route path="/office/dashboard" element={<OfficeLayout><OfficeDashboardPage /></OfficeLayout>} />
        <Route path="/office/issues" element={<OfficeLayout><OfficeIssuesQueuePage /></OfficeLayout>} />
        <Route path="/office/issues/:issueId" element={<OfficeLayout><OfficeIssueDetailPage /></OfficeLayout>} />
        <Route path="/office/officers" element={<OfficeLayout><OfficeOfficersPage /></OfficeLayout>} />
        <Route path="/office/officers/new" element={<OfficeLayout><OfficeAddOfficerPage /></OfficeLayout>} />
        <Route path="/office/officers/:officerId" element={<OfficeLayout><OfficeOfficerDetailPage /></OfficeLayout>} />
        <Route path="/office/reports" element={<OfficeLayout><OfficeReportsPage /></OfficeLayout>} />
        <Route path="/office/map" element={<OfficeLayout><OfficeTerritoryMapPage /></OfficeLayout>} />
        <Route path="/office/transfers" element={<OfficeLayout><OfficeTransfersPage /></OfficeLayout>} />
        <Route path="/office/settings" element={<OfficeLayout><OfficeSettingsPage /></OfficeLayout>} />

        {/* Admin Portal (A1–A7) */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/dashboard" element={<AdminLayout><AdminDashboardPage /></AdminLayout>} />
        <Route path="/admin/departments" element={<AdminLayout><AdminDepartmentsPage /></AdminLayout>} />
        <Route path="/admin/departments/new" element={<AdminLayout><AdminAddDepartmentPage /></AdminLayout>} />
        <Route path="/admin/departments/:deptId" element={<AdminLayout><AdminDepartmentDetailPage /></AdminLayout>} />
        <Route path="/admin/ai-oversight" element={<AdminLayout><AdminAIOversightPage /></AdminLayout>} />
        <Route path="/admin/reports" element={<AdminLayout><AdminReportsSettingsPage /></AdminLayout>} />

        {/* JE Mobile Companion (11–16) */}
        <Route path="/je/login" element={<JELoginPage />} />
        <Route path="/je/home" element={<JEHomePage />} />
        <Route path="/je/task" element={<JETaskDetailPage />} />
        <Route path="/je/camera" element={<JECameraCapturePage />} />
        <Route path="/je/ai-check" element={<JEAiCheckPage />} />
        <Route path="/je/profile" element={<JEHistoryProfilePage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
