# NiltyDesk — Multi-Tenant Agency & Company Operations SaaS

Built for **Nilty Technologies** (`desk.nilty.vercel.app`) and architected with strict multi-tenant `/organizations/{orgId}/...` Firestore isolation for onboarding additional companies.

## Key Modules
- **Authentication & Multi-Tenant Onboarding:** Email/Password + Google Sign-In, one-click Nilty Technologies HQ (`nilty_hq`) bootstrap, new SaaS tenant creation, or join-by-Org-ID.
- **Spark-Optimized Automatic Hour Tracker:** Client-side 5-minute heartbeat sync (`time_logs/{uid}_{YYYY-MM-DD}`) with live navbar session pill and CEO Attendance Monitor.
- **Role-Locked Kanban Board:** `@hello-pangea/dnd` 3-column board (`TODO` / `IN_WORKING` / `COMPLETED`) enforcing strict assignee-only drag-and-drop in both UI and `firestore.rules`.
- **Quotation & Invoice Engine:** Live split-screen A4 PDF preview (`@media print`) with company GSTIN/bank/UPI auto-fill and 1-click Quotation-to-Invoice conversion.
- **Client Management & Payment Ledger:** Ongoing vs. Settled client tracking with automated balance updates and payment logging.

## Local Setup & Interactive Demo Mode
1. Install dependencies:
   ```bash
   npm install
   ```
2. Run locally (boots automatically in **Interactive Demo Mode** if `.env` is not configured):
   ```bash
   npm run dev
   ```
3. To connect Firebase:
   - Copy `.env.example` to `.env` and fill in your `VITE_FIREBASE_*` keys.
   - Deploy `firestore.rules` to your Firebase project (`firebase deploy --only firestore:rules`).
4. Deploy to Vercel:
   - `vercel.json` is pre-configured with SPA fallback rewrites (`/(.*) -> /index.html`).
