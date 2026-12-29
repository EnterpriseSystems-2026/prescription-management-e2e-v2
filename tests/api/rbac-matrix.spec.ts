import { test, expect, APIRequestContext } from "@playwright/test";

const DEV_PASSWORD = process.env.DEV_STAFF_PASSWORD ?? "Password123!";

async function loginAndSelect(
  request: APIRequestContext,
  username: string,
  grantIds: string[]
) {
  const csrfRes = await request.get("/api/v1/session/csrf");
  expect(csrfRes.status()).toBe(200);
  const { token } = (await csrfRes.json()) as { token: string };

  const loginRes = await request.post("/api/v1/session", {
    headers: { "X-CSRF-Token": token },
    data: { username, password: DEV_PASSWORD },
  });
  expect(loginRes.status()).toBe(200);
  const session = (await loginRes.json()) as { contextVersion: number };

  let contextVersion = session.contextVersion;
  if (grantIds.length > 0) {
    const wsRes = await request.put("/api/v1/session/workspace", {
      headers: {
        "X-CSRF-Token": token,
        "X-Context-Version": String(contextVersion),
      },
      data: { grantIds },
    });
    expect(wsRes.status()).toBe(200);
    const updated = (await wsRes.json()) as { contextVersion: number };
    contextVersion = updated.contextVersion;
  }

  return { token, contextVersion };
}

test.describe("KAN-50 Four-Role Access Matrix (Live API + MySQL)", () => {
  test("health/ready returns 200 ready", async ({ request }) => {
    const res = await request.get("/health/ready");
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ status: "ready" });
  });

  test("disabled account S008 is rejected with 401", async ({ request }) => {
    const csrfRes = await request.get("/api/v1/session/csrf");
    const { token } = (await csrfRes.json()) as { token: string };

    const loginRes = await request.post("/api/v1/session", {
      headers: { "X-CSRF-Token": token },
      data: { username: "s008.example", password: DEV_PASSWORD },
    });
    expect(loginRes.status()).toBe(401);
  });

  test("Counter S001 (Store A) allowed Store A availability, denied Store B, inventory, reports, audit", async ({
    playwright,
  }) => {
    const ctx = await playwright.request.newContext({
      baseURL: process.env.API_BASE_URL ?? "https://localhost:7100",
      ignoreHTTPSErrors: true,
    });
    const { contextVersion } = await loginAndSelect(ctx, "s001.example", ["G1"]);
    const headers = { "X-Context-Version": String(contextVersion) };

    expect((await ctx.get("/api/v1/stores/A/availability?medicineId=M101", { headers })).status()).toBe(200);
    expect((await ctx.get("/api/v1/stores/B/availability?medicineId=M101", { headers })).status()).toBe(403);
    expect((await ctx.get("/api/v1/stores/A/inventory?medicineId=M101", { headers })).status()).toBe(403);
    expect((await ctx.get("/api/v1/reports/prescriptions", { headers })).status()).toBe(403);
    expect(
      (await ctx.get("/api/v1/audit-events?start=2026-12-28T00:00:00Z&end=2026-12-30T00:00:00Z", { headers })).status()
    ).toBe(403);

    await ctx.dispose();
  });

  test("Manager S003 (Store A only) allowed Store A report, denied Store B report and audit", async ({
    playwright,
  }) => {
    const ctx = await playwright.request.newContext({
      baseURL: process.env.API_BASE_URL ?? "https://localhost:7100",
      ignoreHTTPSErrors: true,
    });
    const { contextVersion } = await loginAndSelect(ctx, "s003.example", ["S003G0"]);
    const headers = { "X-Context-Version": String(contextVersion) };

    expect((await ctx.get("/api/v1/reports/prescriptions?storeId=A", { headers })).status()).toBe(200);
    expect((await ctx.get("/api/v1/reports/prescriptions?storeId=B", { headers })).status()).toBe(403);
    expect(
      (await ctx.get("/api/v1/audit-events?start=2026-12-28T00:00:00Z&end=2026-12-30T00:00:00Z", { headers })).status()
    ).toBe(403);

    await ctx.dispose();
  });

  test("Administrator S009 allowed all stores, reports, and audit; denied counter supply", async ({
    playwright,
  }) => {
    const ctx = await playwright.request.newContext({
      baseURL: process.env.API_BASE_URL ?? "https://localhost:7100",
      ignoreHTTPSErrors: true,
    });
    const { token, contextVersion } = await loginAndSelect(ctx, "s009.example", ["S009G0"]);
    const headers = { "X-Context-Version": String(contextVersion) };

    expect((await ctx.get("/api/v1/stores/A/inventory?medicineId=M101", { headers })).status()).toBe(200);
    expect((await ctx.get("/api/v1/stores/B/inventory?medicineId=M101", { headers })).status()).toBe(200);
    expect((await ctx.get("/api/v1/reports/prescriptions", { headers })).status()).toBe(200);
    expect(
      (await ctx.get("/api/v1/audit-events?start=2026-12-28T00:00:00Z&end=2026-12-30T00:00:00Z", { headers })).status()
    ).toBe(200);

    const supplyRes = await ctx.post("/api/v1/prescriptions", {
      headers: { ...headers, "X-CSRF-Token": token },
      data: { customerId: "C001", name: "Alex Example", birthDate: "2000-01-15" },
    });
    expect(supplyRes.status()).toBe(403);

    await ctx.dispose();
  });
});
