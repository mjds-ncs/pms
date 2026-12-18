# PROPERTY MANAGEMENT SYSTEM

Digital Property and Inventory Records. A read-only Next.js dashboard that reads inventory from a Google Spreadsheet through a Google Apps Script Web App. Hosted on Vercel, source on GitHub.

- **Read-only.** The app never writes, updates, or deletes spreadsheet data.
- **Secure.** The spreadsheet ID and API secret stay on the server. The browser only calls this app's `/api` routes.
- **Dynamic.** Worksheets are discovered automatically, so new department sheets appear without code changes.

---

## Project structure

```
app/                       Pages (dashboard, department) and API route handlers
  api/departments|dashboard|inventory|inventory/details|search/route.js
components/                UI components (table, details modal, stats, cards, states)
lib/
  googleSheets.js          SERVER-ONLY client that calls the Apps Script API
  api.js                   Browser helper that calls this app's /api routes
  formatters.js            Peso, number, percent, and date formatting
  constants.js             App name and option lists
google-apps-script/Code.gs Apps Script backend (paste into the Apps Script editor)
.env.example               Environment variable template
```

---

## Part A: Google Spreadsheet and Apps Script

### STEP 1: Identify the spreadsheet
Open **DEPARTMENTS - FFE** in Google Sheets (upload the `.xlsx` via File > Import if you have only the Excel file, then keep the Google Sheets copy as your live database).

### STEP 2: Copy the Spreadsheet ID
From the URL `https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`, copy the long string between `/d/` and `/edit`.

### STEP 3: Open Apps Script
In the spreadsheet choose **Extensions > Apps Script**.

### STEP 4: Paste the backend code
Delete the default `Code.gs` content and paste the full contents of `google-apps-script/Code.gs`. Save the project.

### STEP 5: Configure Script Properties
Go to **Project Settings** (gear icon) > **Script Properties** > **Add script property**:

| Property | Value |
|---|---|
| `SPREADSHEET_ID` | The ID from Step 2 |
| `API_SECRET` | A long random string, for example 40+ characters. Generate one with `openssl rand -hex 32`. |
| `EXCLUDED_SHEETS` | Optional. Worksheet names to skip, comma-separated, for example `UPDATED` if that tab is a summary, not a department. |

### STEP 6: Deploy as a Web App
1. Click **Deploy** > **New deployment**.
2. Click the gear icon and choose **Web app**.
3. Description: `PMS API v1`.
4. **Execute as:** `Me`.
5. **Who has access:** `Anyone`.
6. Click **Deploy** and authorize the script when prompted.

### STEP 7: Access settings
"Anyone" is required so the Next.js server can call the API without a Google login. Every request must include the correct `API_SECRET` or it is rejected. The spreadsheet itself does **not** need to be public: the script reads it as you, and only the Web App is exposed.

Whenever you change `Code.gs`, use **Deploy > Manage deployments > Edit > New version > Deploy**. A new deployment creates a new URL, so update `.env.local` if that happens.

### STEP 8: Copy the Web App URL
Copy the URL that ends in `/exec`.

---

## Part B: Local setup

### STEP 9: Configure environment variables
```bash
cp .env.example .env.local
```
Edit `.env.local`:
```
GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/XXXX/exec
API_SECRET=the-same-secret-as-in-script-properties
NEXT_PUBLIC_APP_NAME=PROPERTY MANAGEMENT SYSTEM
```

### STEP 10: Install dependencies
Requires Node.js 18.18 or newer.
```bash
npm install
```

### STEP 11: Test locally
```bash
npm run dev
```
Open http://localhost:3000. Confirm that:
- Statistics and department cards load.
- Clicking a department opens its records.
- Search returns results across departments.
- The eye icon opens the details popup.

Test the Apps Script directly in a browser (replace the values):
```
https://script.google.com/macros/s/XXXX/exec?action=getDepartments&secret=YOUR_SECRET
```
You should see `"success": true`.

---

## Part C: GitHub and Vercel

### STEP 12: Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: property management system"
git branch -M main
git remote add origin https://github.com/YOUR_USER/property-management-system.git
git push -u origin main
```
`.env.local` is in `.gitignore`, so your secret is not committed. Double-check with `git status` before pushing.

### STEP 13: Import into Vercel
1. Go to https://vercel.com/new and choose **Import Git Repository**.
2. Select the GitHub repository.
3. Framework preset: **Next.js** (detected automatically). Leave build settings as default.

### STEP 14: Add environment variables in Vercel
In the import screen, or later under **Project > Settings > Environment Variables**, add:

| Name | Value | Environments |
|---|---|---|
| `GOOGLE_APPS_SCRIPT_URL` | Web App URL | Production, Preview, Development |
| `API_SECRET` | The secret | Production, Preview, Development |
| `NEXT_PUBLIC_APP_NAME` | `PROPERTY MANAGEMENT SYSTEM` | Production, Preview, Development |

Do **not** add the `NEXT_PUBLIC_` prefix to `API_SECRET` or `GOOGLE_APPS_SCRIPT_URL`. Anything with that prefix is sent to the browser.

### STEP 15: Deploy
Click **Deploy**. Vercel runs `npm run build` and publishes the site. After any environment variable change, redeploy from **Deployments** so the new values take effect.

---

## Caching and refresh

- Server responses are cached for 5 minutes to keep the app fast with large workbooks.
- The **Refresh data** button forces a fresh read from the spreadsheet.
- The spreadsheet is never modified, so refreshing has no side effects.

## Security notes

- The API secret and Web App URL exist only in server-side environment variables.
- All spreadsheet access goes through Next.js route handlers, and parameters are validated.
- Error responses return generic messages. Internal details are logged, not shown.
- The Apps Script Web App requires the secret on every request.
- The `/api` routes return inventory data to anyone who can reach the site. To restrict the whole site, enable **Vercel Deployment Protection** or put the app behind your organization's SSO.

---

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| "Server configuration is incomplete" | `GOOGLE_APPS_SCRIPT_URL` or `API_SECRET` is missing. Add it to `.env.local` (local) or Vercel environment variables, then redeploy. |
| "rejected the API secret" | `API_SECRET` in Vercel/`.env.local` does not match Script Properties exactly. Check for spaces or a trailing newline. |
| "unexpected response" / HTML returned | Web App access is not "Anyone", or the script was not deployed as a Web App. Redeploy and check the URL ends in `/exec`. |
| "SPREADSHEET_ID is not configured" | Add `SPREADSHEET_ID` in Apps Script Script Properties. |
| Department shows "No inventory header detected" | The header row has fewer than three recognized column names. Rename headers to match the names in the Column Mapping section below, or confirm the sheet is a data sheet. |
| Totals look wrong | Check that quantity cells are numbers, not text. Check that subtotal or total rows are not inside the data range. |
| Changes in the sheet don't appear | Click **Refresh data**, or wait up to 5 minutes. |
| Timeouts | Large workbooks can take several seconds. Retry, or use `EXCLUDED_SHEETS` to skip non-data tabs. |
| Build fails on Vercel | Run `npm run build` locally first and read the first error. Confirm Node.js version is 18.18+. |

## Column mapping

The parser finds the header row (the first row within the top 10 that matches at least three known headers). It maps each column by its header text, so column order can differ between worksheets. If a header is not recognized, that field falls back to the reference position (A to Y). Recognized header variants include:

`Department`, `Person in Charged`, `Asset Category`, `Item`, `Brand/Model`, `Description`, `Item Code`, `Good (%)`, `Good`, `For Repair (%)`, `For Repair`, `Missing (%)`, `Missing`, `Damaged/To Condemn (%)`, `Damaged/To Condemn`, `Total Quantity (%)`, `Total Quantity`, `Unit Cost`, `Total Cost`, `Date Ledger`, `Date Purchased`, `Requestor`, `Remarks`, `Verification Status`, `QR Link`.

To add a new header variant, add it to `FIELD_ALIASES` in `Code.gs` and redeploy.

## Record IDs

Each record has an id of the form `<Department>::<row number>`. This identifies the row uniquely even when item codes repeat or are blank.
