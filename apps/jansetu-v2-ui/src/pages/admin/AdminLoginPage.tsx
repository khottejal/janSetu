import React from "react";
import { LoginScreen } from "../../components/shared/LoginScreen";

export const AdminLoginPage: React.FC = () => (
  <LoginScreen
    portalTitle="Global Governance & Agentic AI Command"
    portalSubtitle="Supervise every municipal department, audit AI routing failovers, enforce fraud kill-switches, and configure district SLAs."
    roleLabel="Super Admin Portal · Screen A1"
    demoEmail="admin.ops@jansetu.gov.in"
    redirectTo="/admin/dashboard"
    accentColor="indigo"
    highlights={[
      "Cross-department oversight across 5 civic departments & 56 offices",
      "Real-time Bedrock Claude ↔ Gemini 2.0 Flash failover telemetry",
      "Admin fraud discard queue & Tier-4 social media kill-switch",
    ]}
  />
);
