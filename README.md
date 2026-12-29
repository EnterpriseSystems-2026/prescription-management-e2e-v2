# Drugs 4U Prescription Management E2E Suite (v2)

COMP70047 Enterprise Systems MSc project — Separate Playwright API and browser end-to-end test repository targeting `prescription-management-clean-api` (`https://localhost:7100`) and `prescription-management-web-v2` (`http://localhost:3000`).

## Test Suites
- `tests/api/rbac-matrix.spec.ts`: Live KAN-50 four-role access matrix & store boundary enforcement
- `tests/web/e2e-workstation.spec.ts`: Full Chromium browser E2E flows for Counter, Inventory, Manager, and Administrator

## Run Locally

```powershell
npm install
npx playwright install chromium
npm run test:api
npm run test:web
```
