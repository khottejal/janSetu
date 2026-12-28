import React from "react";
import { LoginScreen } from "../../components/shared/LoginScreen";

export const DeptLoginPage: React.FC = () => (
  <LoginScreen
    portalTitle="Department Command & Office Oversight"
    portalSubtitle="Monitor ward offices, resolve SLA escalations, inspect AI routing confidence, and govern district-wide civic infrastructure."
    roleLabel="Department Head Portal · Screen 1"
    demoEmail="r.kulkarni@jansetu.gov.in"
    redirectTo="/dept/dashboard"
    accentColor="blue"
    highlights={[
      "Real-time visibility across 14 PWD Ward & Divisional offices",
      "Automated SLA breach alerts & Tier-4 social escalation guard",
      "Non-uniform territory mapping for NHAI, PWD & municipal assets",
    ]}
  />
);
