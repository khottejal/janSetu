# JanSetu — End-to-End Testing Guide & Synthetic Credentials

> **Disclaimer:** All accounts, employee IDs, emails, and OTP/PINs listed below are **clearly labelled synthetic demo records** for hackathon evaluation and testing. No real personal data, real government credentials, or live paid SMS/payment gateways are used.

---

## 1. Live Deployed Links

| Portal | URL |
| :--- | :--- |
| **Unified Citizen & Ops Hub** | https://main.dezz54qem2gxz.amplifyapp.com/ |
| **Operations Portal (Admin / Dept / Office / Field JE)** | https://main.dezz54qem2gxz.amplifyapp.com/ops/login |
| **API Gateway Base URL** | `https://d5zyw0k8ti.execute-api.ap-south-1.amazonaws.com` |

---

## 2. Synthetic Test Credentials

### Citizen Portal
- **Mobile Number:** Any 10-digit Indian mobile number (e.g., `9876543210`)
- **Sandbox OTP:** `482910` (or `123456`)

### Sangli / Miraj (Primary Test District)

| Role | Office / Scope | Login Identifier | OTP / PIN |
| :--- | :--- | :--- | :--- |
| **State Admin** | All Districts | `ankita.mehta@jansetu.in` | OTP: `482910` |
| **Department Head** | Roads & Bridges (`RD`) | `rajesh.deshmukh@maharashtra.gov.in` | OTP: `482910` |
| **Department Head** | Water Supply (`WS`) | `priya.kulkarni@maharashtra.gov.in` | OTP: `482910` |
| **Department Head** | Solid Waste (`SW`) | `vikram.shinde@maharashtra.gov.in` | OTP: `482910` |
| **Office Head** | Roads (`RD_SAN_MIR`) | `pravin.shinde@maharashtra.gov.in` | OTP: `482910` |
| **Office Head** | Water (`WS_SAN_MIR`) | `sunita.patil@maharashtra.gov.in` | OTP: `482910` |
| **Office Head** | Solid Waste (`SW_SAN_MIR`) | `mahesh.chavan@maharashtra.gov.in` | OTP: `482910` |
| **Field JE** | Roads (`RD_SAN_MIR`) | `MH-SAN-JE-042` (`amit.kulkarni@maharashtra.gov.in`) | PIN: `1234` |
| **Field JE** | Water (`WS_SAN_MIR`) | `MH-SAN-WS-012` (`v.jadhav@maharashtra.gov.in`) | PIN: `1234` |
| **Field JE** | Solid Waste (`SW_SAN_MIR`) | `MH-SAN-JE-907` (`tejas.ghorpade@maharashtra.gov.in`) | PIN: `1234` |

### Mumbai (Urban Test Districts)

| Role | District / Office | Login Identifier | OTP / PIN |
| :--- | :--- | :--- | :--- |
| **Office Head** | Mumbai Suburban Roads (`RD_MUS_KW`) | `sneha.kulkarni@mcgm.gov.in` | OTP: `482910` |
| **Office Head** | Mumbai City Roads (`RD_MUC_FS`) | `kavita.more@maharashtra.gov.in` | OTP: `482910` |
| **Field JE** | Mumbai Suburban Roads (`RD_MUS_KW`) | `MH-MUS-JE-105` (`santosh.jadhav@mcgm.gov.in`) | PIN: `1234` |
| **Field JE** | Mumbai City Roads (`RD_MUC_FS`) | `MH-MUC-JE-902` (`sneha.pol@maharashtra.gov.in`) | PIN: `1234` |

> **Tip:** All 4 ops portals store independent role-scoped sessions (`ADMIN`, `DEPT_HEAD`, `OFFICE_HEAD`, `FIELD_JE`), so you can test them in parallel tabs without overwriting tokens.

---

## 3. End-to-End Testing Flows

### Flow 1: Citizen Live Report -> AI Classification -> GIS Routing
1. Open https://main.dezz54qem2gxz.amplifyapp.com/ and sign in as a Citizen (`9876543210`, OTP `482910`).
2. Tap **Report Issue**, allow GPS location, and capture a **live** photo of a civic defect (e.g., pothole, garbage, water leak).
3. **Expected:**
   - Selfies / indoor objects / blank frames are rejected in real time by `/v1/ai/civic-check`.
   - Valid civic photos are classified by AI (`departmentCode`, `subcategory`, `severity`, `aiEstimatedHours`), checked for nearby duplicates, and routed via Polygon GIS (`/v1/gis/resolve-jurisdiction`) to the matching office (e.g., `RD_SAN_MIR`).
   - The newly created issue appears on the Citizen Live Map and **My Activity** timeline.

### Flow 2: Department Head & Office Head Triage
1. Open https://main.dezz54qem2gxz.amplifyapp.com/ops/login -> **Department Head** tab (`rajesh.deshmukh@maharashtra.gov.in`, OTP `482910`).
   - Inspect **Territory Map** (district-locked spotlight mask + live pins), **Offices & Heads**, and **Escalations**.
2. Switch to **Office Head** tab (`pravin.shinde@maharashtra.gov.in`, OTP `482910`).
   - Open **Issues Queue**, select the newly reported issue, click **Acknowledge**, and assign it to Field JE **`MH-SAN-JE-042` (Amit Kulkarni)**.
   - Check **Reports & SLA** (live KPIs, CSV export, Field Officer SLA leaderboard) and **Blocked Dependencies**.

### Flow 3: Field JE Resolution + 3-Gate AI Verification
1. Sign in on **Field JE** tab (`MH-SAN-JE-042`, PIN `1234`).
2. Open the assigned task -> verify the **Citizen Before Photo** and GPS coordinates load cleanly.
3. Tap **Capture Live After Photo** (`<=30m` geofence).
   - Rear camera opens with **Ghost ON/OFF** overlay and live **AI Angle Match** background landmark guidance.
4. Capture a repaired-site photo and tap **Verify with AI & Submit**.
   - **Gate 1:** Checks `<=30m` GPS geofence, perceptual hash anti-cheat, and image clarity.
   - **Gate 2:** Multimodal AI compares Before vs. After photos (`sceneMatchScore`, `fixConfidenceScore`).
   - **Gate 3:** Transitions issue to `CLOSED_AI_VERIFIED` (with 48h citizen dispute window) or `PENDING_CITIZEN_VOTE` / `REJECTED_RETRY`.
5. Re-open the issue on both **Office Head** (`Before & After Evidence`) and **Citizen** (`Issue Details`) to confirm both photos and the updated timeline appear.

### Flow 4: Field JE Spam / Fake Issue Reporting
1. On an assigned JE task, tap **Report Spam / Fake Issue**.
2. Capture a live site proof photo within `30m`, select a reason (e.g., `No Defect Found at Site`), and submit.
3. **Expected:**
   - AI compares the Citizen Before Photo vs. JE Proof Photo.
   - If the defect is genuinely missing/fake, status becomes `RED_FLAGGED` and notifies the Office Head.
   - If AI detects the defect is still present, it returns `REJECTED_SPAM_CLAIM` and prompts the JE to resolve and upload repair proof.

### Flow 5: Citizen 48h Approve / Reopen & Admin AI Oversight
1. On the Citizen `Issue Details` page for a `CLOSED_AI_VERIFIED` issue:
   - Tap **Approve Fix** to finalize closure, or **Disagree (Reopen Photo)** within `30m` to run AI Reopen verification.
2. Sign in on **Admin** tab (`ankita.mehta@jansetu.in`, OTP `482910`):
   - Filter **Departments** by district, inspect **AI Monitor** audit logs & confidence scores, and check **Reports & SLA**.
