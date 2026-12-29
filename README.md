# Drugs 4U Prescription Management E2E Suite (v2)

COMP70047 Enterprise Systems MSc project — Separate Playwright API and Chromium browser end-to-end test repository verifying the full v2 stack (`prescription-management-clean-api` + `prescription-management-web-v2`).

## Live Targets & Companion Repositories

| Target | Live URL | Repository |
|---|---|---|
| **Staff Web App (v2)** | https://prescription-management-web-v2.chamara-iresh.workers.dev | [prescription-management-web-v2](https://github.com/EnterpriseSystems-2026/prescription-management-web-v2) |
| **Clean API (.NET 10)** | https://prescription-management-clean-api.onrender.com | [prescription-management-clean-api](https://github.com/EnterpriseSystems-2026/prescription-management-clean-api) |

## Test Suites
- `tests/api/rbac-matrix.spec.ts`: Live KAN-50 four-role access matrix & store boundary enforcement (Counter, Inventory, Manager, Administrator, Disabled account)
- `tests/web/e2e-workstation.spec.ts`: Full Chromium browser E2E flows across all 4 roles (lookup → profile → availability → DOB pass → FEFO confirm → frozen receipt, batch inspection, reports, audit log)

## GitHub Actions (`.github/workflows/e2e.yml`)
- **On push / PR:** Runs TypeScript typecheck (`npm run typecheck`).
- **On manual `workflow_dispatch`:** Wakes up the Render free-tier API, runs the full Playwright API + Chromium suite against the live Cloudflare Workers & Render URLs, and uploads the HTML test report as an artifact (free on public repos, with zero unnecessary wake-ups on Render).

## Run Locally or Against Live Cloud

```powershell
npm install
npx playwright install chromium

# Against local stack (https://localhost:7100 + http://localhost:3000)
npm run test

# Against live Cloudflare + Render cloud stack
$env:API_BASE_URL = "https://prescription-management-clean-api.onrender.com"
$env:WEB_BASE_URL = "https://prescription-management-web-v2.chamara-iresh.workers.dev"
npm run test
```
