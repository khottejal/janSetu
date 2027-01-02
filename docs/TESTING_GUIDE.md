# JanSetu — Demo & Testing Credentials

> All credentials below are **synthetic demo accounts** for testing and evaluation.

## Live Portals

- **Citizen & Unified Hub:** https://main.dezz54qem2gxz.amplifyapp.com/
- **Operations Portal (Admin / Dept / Office / Field JE):** https://main.dezz54qem2gxz.amplifyapp.com/ops/login

---

## Citizen & State / Department Head

| Role | Login Identifier | OTP |
| :--- | :--- | :--- |
| **Citizen** | Any 10-digit Indian mobile number (e.g. `9876543210`) | `482910` |
| **State Admin** | `ankita.mehta@jansetu.in` | `482910` |
| **Department Head (Roads — `RD`)** | `rajesh.deshmukh@maharashtra.gov.in` | `482910` |
| **Department Head (Water — `WS`)** | `priya.kulkarni@maharashtra.gov.in` | `482910` |
| **Department Head (Solid Waste — `SW`)** | `vikram.shinde@maharashtra.gov.in` | `482910` |

---

## Sangli (Miraj) Credentials

| Role | Department / Office | Login Identifier | OTP / PIN |
| :--- | :--- | :--- | :--- |
| **Office Head** | Roads (`RD_SAN_MIR`) | `pravin.shinde@maharashtra.gov.in` | OTP: `482910` |
| **Office Head** | Water (`WS_SAN_MIR`) | `sunita.patil@maharashtra.gov.in` | OTP: `482910` |
| **Office Head** | Solid Waste (`SW_SAN_MIR`) | `mahesh.chavan@maharashtra.gov.in` | OTP: `482910` |
| **Field JE** | Roads (`RD_SAN_MIR`) | `MH-SAN-JE-042` (`amit.kulkarni@maharashtra.gov.in`) | PIN: `1234` |
| **Field JE** | Water (`WS_SAN_MIR`) | `MH-SAN-WS-012` (`v.jadhav@maharashtra.gov.in`) | PIN: `1234` |
| **Field JE** | Solid Waste (`SW_SAN_MIR`) | `MH-SAN-JE-907` (`tejas.ghorpade@maharashtra.gov.in`) | PIN: `1234` |

---

## Pune Credentials

| Role | Department / Office | Login Identifier | OTP / PIN |
| :--- | :--- | :--- | :--- |
| **Office Head** | Roads (`RD_PUN_HAV`) | `pooja.mane@maharashtra.gov.in` | OTP: `482910` |
| **Office Head** | Water (`WS_PUN_PNC`) | `anil.shelar@maharashtra.gov.in` | OTP: `482910` |
| **Office Head** | Solid Waste (`SW_PUN_PNC`) | `prakash.nimbalkar@maharashtra.gov.in` | OTP: `482910` |
| **Field JE** | Roads (`RD_PUN_HAV`) | `MH-PUN-JE-910` (`sagar.yadav@maharashtra.gov.in`) | PIN: `1234` |
| **Field JE** | Water (`WS_PUN_PNC`) | `MH-PUN-JE-801` (`aditya.rane@maharashtra.gov.in`) | PIN: `1234` |
| **Field JE** | Solid Waste (`SW_PUN_PNC`) | `MH-PUN-JE-805` (`eknath.borude@maharashtra.gov.in`) | PIN: `1234` |

---

## Quick Test Flow

> **End-to-End Flow:** `Citizen Report` → `Office Head Assign` → `Field JE Resolve` → `Citizen Verify & Admin Audit`
>
> Use **any 10-digit mobile number** for Citizen, and **any matching Sangli (Miraj) or Pune credential from the tables above** for Office Head / Field JE / Dept Head (example shown below for Roads).

| Step | Portal | Login | Action | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **1. Report Issue** | [Citizen Hub](https://main.dezz54qem2gxz.amplifyapp.com/) | Any 10-digit mobile / OTP `482910` | Tap **Report Issue**, capture a live civic photo, and submit | AI classifies defect & routes it to the matching Sangli/Pune office |
| **2. Assign JE** | [Ops Portal](https://main.dezz54qem2gxz.amplifyapp.com/ops/login) (**Office Head**) | Matching Office Head above (e.g. `pravin.shinde@maharashtra.gov.in`) / OTP `482910` | Open **Issues Queue**, click **Acknowledge**, and assign to a Field JE | Issue moves to `WORK_ASSIGNED` under Field JE |
| **3. Resolve / Flag** | [Ops Portal](https://main.dezz54qem2gxz.amplifyapp.com/ops/login) (**Field JE**) | Assigned Field JE ID above (e.g. `MH-SAN-JE-042`) / PIN `1234` | Open task, capture `<=30m` live After photo (or **Report Spam**), and tap **Verify with AI & Submit** | AI verifies repair (`CLOSED_AI_VERIFIED`) or flags spam (`RED_FLAGGED`) |
| **4. Verify & Audit** | Citizen Hub & **Admin** | Citizen / `ankita.mehta@jansetu.in` (`482910`) | Check **Issue Details** (Before/After + 48h **Approve / Reopen**) and **Admin → AI Monitor** | Live timeline, Before/After photos, and AI audit log update |
