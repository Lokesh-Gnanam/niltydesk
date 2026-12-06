# NiltyDesk — Invite-Only Multi-Tenant Company Operations SaaS

Built for **Nilty Technologies** (`desk.nilty.vercel.app`) and architected with strict multi-tenant `/organizations/{orgId}/...` Firestore isolation and closed administrator-provisioned authentication.

## Key Modules
- **Closed Invite-Only Authentication:** Login-only Email/Password portal (zero public registration). Accounts are created in **Firebase Console → Authentication → Users** and provisioned by the CEO/Head in **Team & Roles** (`/user_directory/{email}`). On first login, `VITE_HEAD_ADMIN_EMAIL` auto-bootstraps `organizations/nilty_hq` with `CEO` + `isSuperAdmin: true`. Unprovisioned logins are immediately signed out with an Access Denied alert.
- **Automatic Login Time & 5-Minute Heartbeat Tracker:** Records `firstLoginAt`, `lastLoginAt`, `lastHeartbeatAt`, `totalMinutes`, and `sessions` (`loginTime` / `logoutTime`) in `/organizations/{orgId}/time_logs/{uid}_{YYYY-MM-DD}`. Includes a live top-header session pill and date/month-filterable **Attendance & Login Hours** monitor.
- **Role-Locked Kanban Board:** `@hello-pangea/dnd` 3-column board (`TODO` → `IN_WORKING` → `COMPLETED`) where only assigned members (`task.assignedTo`) or `CEO` can advance tasks, enforced in UI and `firestore.rules`.
- **Quotation & Invoice Engine:** Live split-screen A4 PDF preview (`@media print`) with company GSTIN/bank/UPI auto-fill and 1-click **Convert to Invoice**.
- **Client Management & Payment Ledger:** Ongoing vs. Settled client ledger with automated balance updates and **Record Payment** modal.

## Setup & Deployment
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env`, set `VITE_FIREBASE_*` keys and `VITE_HEAD_ADMIN_EMAIL`.
3. Deploy Firestore rules:
   ```bash
   firebase deploy --only firestore:rules
   ```
4. Run locally (`npm run dev`) or deploy to Vercel (`vercel.json` handles SPA routing).
