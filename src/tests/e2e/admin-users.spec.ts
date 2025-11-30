import { test, expect, type Page } from "@playwright/test";

const ADMIN_CREDENTIALS = { email: "admin@trustbridge.health", password: "AdminPass123!" };
const USER_CREDENTIALS = { email: "john.doe@example.com", password: "PatientPass123!" };

async function loginAs(page: Page, email: string, password: string) {
  // Use your existing API to obtain a token cookie
  const res = await page.request.post("/api/auth/login", {
    data: { email, password },
  });

  if(!res.ok()){
    console.error(`Login failed for ${email}: ${await res.text()}`);
  }
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body?.token).toBeTruthy();
  
  await page.context().addCookies([{
    name: "token",
    value: body.token,
    url: new URL(page.url()).origin,
    httpOnly: true,
  }]);

  return body.user;
}

test.describe("Admin Users Dashboard", () => {
  test("non-admin is redirected to /", async ({ page }) => {
    // Arrange: login as a regular user
    await loginAs(page, USER_CREDENTIALS.email, USER_CREDENTIALS.password);
    // Act:
    await page.goto("/admin/users");
    // Assert:
    await expect(page).toHaveURL("/");
  });

  test("admin can list, search, paginate, sort, and edit roles", async ({ page }) => {
    await loginAs(page, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);

    await page.goto("/admin/users");
    await expect(page.getByRole("heading", { name: "Users" })).toBeVisible();

    // Search
    await page.getByPlaceholder("Search email or name…").fill("basic");
    await page.waitForTimeout(500); // debounce
    await expect(page.getByText("No users found.")).not.toBeVisible();

    // Sort by role
    await page.getByRole("button", { name: /Sort: Role/ }).click();

    // Paginate
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/page=\d+/);

    // Edit role (promote/demote)
    const editButtons = page.getByRole("button", { name: "Edit role" });
    await editButtons.first().click();
    await page.getByRole("combobox").click();
    await page.getByRole("option", { name: "ADMIN" }).click();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Role updated")).toBeVisible();
  });

  test("cannot demote the last admin", async ({ page }) => {
    await loginAs(page, "admin@example.com", "Password123!");

    await page.goto("/admin/users");

    // Find the current admin row and attempt to demote if it's the only admin.
    // The UI should disable the edit button, but we also test the server behavior:
    // Directly call the API to simulate last-admin attempt.
    const res = await page.request.patch("/api/admin/users/<ADMIN_ID>/role", {
      data: { role: "USER" },
    });
    expect(res.status()).toBe(400); // or 403 based on your route; you said 400/403/404 as appropriate
    const j = await res.json();
    expect(j.error).toBeTruthy();
  });
});
