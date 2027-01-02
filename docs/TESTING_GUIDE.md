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

1. **Citizen Report:** Open the Citizen Hub, sign in (`9876543210` / OTP `482910`), tap **Report Issue**, capture a live civic photo, and submit -> AI classifies and routes it to the matching Sangli/Pune office.
2. **Office Head Assign:** Sign in on **Office Head** (`pravin.shinde@maharashtra.gov.in` / OTP `482910`), open **Issues Queue**, **Acknowledge**, and assign to Field JE (`MH-SAN-JE-042`).
3. **Field JE Resolve:** Sign in on **Field JE** (`MH-SAN-JE-042` / PIN `1234`), open the task, capture a `<=30m` live After photo (or test **Report Spam / Fake Issue**), and tap **Verify with AI & Submit**.
4. **Citizen & Admin Check:** View the updated Before/After photos & 48h **Approve / Reopen** options on Citizen `Issue Details`, and audit logs on **Admin** (`ankita.mehta@jansetu.in` / OTP `482910`).
