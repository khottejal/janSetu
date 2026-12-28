import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { PortalHubPage } from "./pages/PortalHubPage";

// Department Portal (Exact Stitch 1–9)
import { DeptLoginPage } from "./pages/dept/DeptLoginPage";
import { DeptDashboardPage } from "./pages/dept/DeptDashboardPage";
import { DeptOfficesPage } from "./pages/dept/DeptOfficesPage";
import { DeptAddOfficePage } from "./pages/dept/DeptAddOfficePage";
import { DeptOfficeDetailPage } from "./pages/dept/DeptOfficeDetailPage";
import { DeptEscalationsPage } from "./pages/dept/DeptEscalationsPage";
import { DeptTerritoryMapPage } from "./pages/dept/DeptTerritoryMapPage";
import { DeptReportsPage } from "./pages/dept/DeptReportsPage";
import { DeptSettingsPage } from "./pages/dept/DeptSettingsPage";

// Office Ops Portal (Exact Stitch 1–10)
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

// Admin Portal (Exact Stitch A1–A7)
import { AdminLoginPage } from "./pages/admin/AdminLoginPage";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { AdminDepartmentsPage } from "./pages/admin/AdminDepartmentsPage";
import { AdminAddDepartmentPage } from "./pages/admin/AdminAddDepartmentPage";
import { AdminDepartmentDetailPage } from "./pages/admin/AdminDepartmentDetailPage";
import { AdminAIOversightPage } from "./pages/admin/AdminAIOversightPage";
import { AdminReportsSettingsPage } from "./pages/admin/AdminReportsSettingsPage";

// JE Mobile Companion (Exact Stitch 11–16)
import {
  JELoginPage,
  JEHomePage,
  JETaskDetailPage,
  JECameraCapturePage,
  JEAiCheckPage,
  JEHistoryProfilePage,
} from "./pages/je/JEMobilePages";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PortalHubPage />} />

        {/* Department Portal (Standalone Stitch layout — no cross-portal nav) */}
        <Route path="/dept/login" element={<DeptLoginPage />} />
        <Route path="/dept/dashboard" element={<DeptDashboardPage />} />
        <Route path="/dept/offices" element={<DeptOfficesPage />} />
        <Route path="/dept/offices/new" element={<DeptAddOfficePage />} />
        <Route path="/dept/offices/:officeId" element={<DeptOfficeDetailPage />} />
        <Route path="/dept/escalations" element={<DeptEscalationsPage />} />
        <Route path="/dept/map" element={<DeptTerritoryMapPage />} />
        <Route path="/dept/reports" element={<DeptReportsPage />} />
        <Route path="/dept/settings" element={<DeptSettingsPage />} />

        {/* Office Ops Portal (Standalone Stitch layout — no cross-portal nav) */}
        <Route path="/office/dashboard" element={<OfficeDashboardPage />} />
        <Route path="/office/issues" element={<OfficeIssuesQueuePage />} />
        <Route path="/office/issues/:issueId" element={<OfficeIssueDetailPage />} />
        <Route path="/office/officers" element={<OfficeOfficersPage />} />
        <Route path="/office/officers/new" element={<OfficeAddOfficerPage />} />
        <Route path="/office/officers/:officerId" element={<OfficeOfficerDetailPage />} />
        <Route path="/office/reports" element={<OfficeReportsPage />} />
        <Route path="/office/map" element={<OfficeTerritoryMapPage />} />
        <Route path="/office/transfers" element={<OfficeTransfersPage />} />
        <Route path="/office/settings" element={<OfficeSettingsPage />} />

        {/* Admin Portal (Standalone Stitch layout — no cross-portal nav) */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/departments" element={<AdminDepartmentsPage />} />
        <Route path="/admin/departments/new" element={<AdminAddDepartmentPage />} />
        <Route path="/admin/departments/:deptId" element={<AdminDepartmentDetailPage />} />
        <Route path="/admin/ai-oversight" element={<AdminAIOversightPage />} />
        <Route path="/admin/reports" element={<AdminReportsSettingsPage />} />

        {/* JE Mobile Companion (Standalone Stitch layout) */}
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
