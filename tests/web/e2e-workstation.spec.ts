import { test, expect, Page } from "@playwright/test";

const DEV_PASSWORD = process.env.DEV_STAFF_PASSWORD ?? "Password123!";

async function signInAndEnterWorkspace(page: Page, username: string, grantIds: string[]) {
  await page.goto("/");
  await page.getByTestId("login-username").fill(username);
  await page.getByTestId("login-password").fill(DEV_PASSWORD);
  await page.getByTestId("login-submit").click();

  await expect(page.getByTestId("workspace-selector")).toBeVisible();
  for (const grantId of grantIds) {
    const input = page.getByTestId(`grant-${grantId}`);
    if (!(await input.isChecked())) {
      await input.check();
    }
  }
  await page.getByTestId("workspace-confirm-btn").click();
  await expect(page.getByTestId("active-context-badge")).toBeVisible();
}

test.describe("Drugs 4U Staff Workstation E2E (Next.js + Clean API + MySQL)", () => {
  test("Counter S001 completes full supply flow (lookup -> profile -> availability -> DOB pass -> FEFO confirm -> receipt)", async ({
    page,
  }) => {
    await signInAndEnterWorkspace(page, "s001.example", ["G1"]);
    await expect(page.getByTestId("active-context-badge")).toContainText("counter");
    await expect(page.getByTestId("tab-inventory")).toHaveCount(0);
    await expect(page.getByTestId("tab-reports")).toHaveCount(0);
    await expect(page.getByTestId("tab-audit")).toHaveCount(0);

    // 01 Lookup C001
    await page.getByTestId("lookup-customer-id").fill("C001");
    await page.getByTestId("lookup-customer-name").fill("Alex Example");
    await page.getByTestId("lookup-customer-dob").fill("2000-01-15");
    await page.getByTestId("lookup-submit").click();

    // 02 Verified Profile & History
    await expect(page.getByTestId("customer-profile-card")).toContainText("Alex Example");
    await expect(page.getByTestId("medication-history-card")).toContainText("Sample item M102");

    // 03 Check availability & save line (M101 x 1)
    await page.getByTestId("medicine-select").selectOption("M101");
    await page.getByTestId("units-input").fill("1");
    await page.getByTestId("check-availability-btn").click();
    await expect(page.getByTestId("availability-banner")).toContainText("DOB check: Required");

    await page.getByTestId("save-line-btn").click();
    await expect(page.getByTestId("request-state")).toContainText("pendingId");
    await expect(page.getByTestId("product-dob-panel")).toBeVisible();

    // Record DOB pass -> ready
    await page.getByTestId("dob-pass-btn").click();
    await expect(page.getByTestId("request-state")).toContainText("ready");
    await expect(page.getByTestId("confirmation-panel")).toBeVisible();

    // 04 Confirm -> 05 Frozen Receipt
    await page.getByTestId("confirm-supply-btn").click();
    await expect(page.getByTestId("receipt-card")).toBeVisible();
    await expect(page.getByTestId("receipt-line")).toContainText("M101");

    await page.getByTestId("logout-btn").click();
    await expect(page.getByTestId("login-submit")).toBeVisible();
  });

  test("Inventory S005 inspects Store B batches and cannot see Counter/Reports/Audit", async ({ page }) => {
    await signInAndEnterWorkspace(page, "s005.example", ["S005G0"]);
    await expect(page.getByTestId("tab-inventory")).toBeVisible();
    await expect(page.getByTestId("tab-counter")).toHaveCount(0);
    await expect(page.getByTestId("tab-reports")).toHaveCount(0);

    await page.getByTestId("inv-med-select").selectOption("M101");
    await page.getByTestId("inv-submit").click();
    await expect(page.getByTestId("inv-physical-units")).toHaveText("24");
    await expect(page.getByTestId("inv-usable-units")).toHaveText("24");
    await expect(page.getByTestId("inv-availability")).toHaveText("available");

    await page.getByTestId("logout-btn").click();
  });

  test("Manager S006 reconciles completed prescriptions report across Stores A and B", async ({ page }) => {
    await signInAndEnterWorkspace(page, "s006.example", ["S006G0", "S006G1"]);
    await expect(page.getByTestId("tab-reports")).toBeVisible();
    await expect(page.getByTestId("tab-audit")).toHaveCount(0);

    await page.getByTestId("report-submit").click();
    await expect(page.getByTestId("report-results")).toBeVisible();
    const totalPrescriptions = Number(await page.getByTestId("report-total-prescriptions").textContent());
    expect(totalPrescriptions).toBeGreaterThanOrEqual(1);

    await page.getByTestId("logout-btn").click();
  });

  test("Administrator S009 reviews append-only audit log", async ({ page }) => {
    await signInAndEnterWorkspace(page, "s009.example", ["S009G0"]);
    await expect(page.getByTestId("tab-audit")).toBeVisible();
    await expect(page.getByTestId("tab-counter")).toHaveCount(0);

    await page.getByTestId("audit-submit").click();
    await expect(page.getByTestId("audit-results")).toBeVisible();
    await expect(page.getByTestId("audit-results")).toContainText("AuditRead");

    await page.getByTestId("logout-btn").click();
  });
});
