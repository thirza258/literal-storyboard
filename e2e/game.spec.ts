import { expect, test } from "@playwright/test";

/**
 * End-to-end smoke: create a campaign through the UI, resolve a scene, visit
 * every game screen, reload from persistence, and verify the mobile layout.
 * AI is disabled through settings so the test makes no external model calls.
 */
test("campaign creation, scene resolution, screens, persistence and mobile layout", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "ls.settings.v1",
      JSON.stringify({
        aiEnabled: false,
        imageGenerationEnabled: false,
        textScale: "md",
        contrast: "normal",
        reducedMotion: true,
        dialogueSpeed: "instant",
        textToSpeech: false,
        showHints: true,
        contentBoundaries: "",
        profileName: "E2E Tester",
      })
    );
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("The realm is");
  await page.getByRole("link", { name: /New Campaign/ }).first().click();
  await expect(page).toHaveURL(/\/new$/);

  await page.getByLabel(/Campaign name/).fill("E2E Campaign");
  await page.getByRole("button", { name: /Continue/ }).last().click();
  await page.getByLabel(/Adventurer name/).fill("E2E Hero");
  await page.getByRole("button", { name: /Continue/ }).last().click();
  await page.getByRole("button", { name: /Create campaign/ }).click();

  await expect(page).toHaveURL(/\/play\/.+\/world$/, { timeout: 20_000 });
  await expect(page.locator('[data-testid="map-marker"]').first()).toBeVisible();

  const campaignId = await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => /^ls\.campaign\.campaign_.*\.v1$/.test(name));
    return key ? JSON.parse(localStorage.getItem(key) ?? "{}").campaign?.id : undefined;
  });
  expect(campaignId).toBeTruthy();

  const activity = page.locator('[data-activity-id="rumors"]').first();
  await expect(activity).toBeVisible();
  await activity.click();
  await expect(page).toHaveURL(/\/story$/);
  const choice = page.locator('[data-testid="scene-choice"]:not([disabled])').first();
  await expect(choice).toBeVisible();
  await page.waitForTimeout(900);
  await choice.click();
  await expect(page.getByRole("button", { name: /Continue/ })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: /Continue/ }).click();
  await expect(page).toHaveURL(/\/world$/);

  for (const [route, marker] of [
    ["character", "Character sheet"],
    ["party", "Your party"],
    ["quests", "Leads & obligations"],
    ["inventory", "Pack & equipment"],
    ["journal", "Campaign summary"],
    ["codex", "What you know"],
  ]) {
    await page.goto(`/play/${campaignId}/${route}`);
    await expect(page.getByText(marker, { exact: false }).first()).toBeVisible();
  }

  await page.goto(`/play/${campaignId}/world`);
  await expect(page.locator('[data-testid="map-marker"]').first()).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-testid="map-marker"]').first()).toBeVisible({ timeout: 20_000 });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/play/${campaignId}/world`);
  await expect(page.locator('[data-testid="map-marker"]').first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});