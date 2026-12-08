import { chromium, firefox, webkit } from "playwright";

const engines = [["Chromium", chromium], ["Firefox", firefox], ["WebKit", webkit]];
const baseURL = process.env.SPIKE_TEST_URL || "http://127.0.0.1:4173";
const failures = [];

for (const [name, engine] of engines) {
  let browser;
  try {
    browser = await engine.launch({ headless: true });
    for (const viewport of [
      { name: "desktop", width: 1440, height: 900 },
      { name: "tablet", width: 820, height: 1180 },
      { name: "phone-portrait", width: 390, height: 844 },
      { name: "phone-small", width: 320, height: 640 },
      { name: "phone-landscape", width: 844, height: 390 },
    ]) {
      const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(baseURL, { waitUntil: "networkidle", timeout: 45000 });
      await page.locator("canvas").waitFor({ state: "attached" });
      await page.waitForTimeout(200);

      const agentTab = page.getByRole("navigation", { name: "Navigation principale" }).getByRole("button", { name: /AGENT/ });
      await agentTab.click();
      const trailCards = page.locator(".trail-vault-grid .trail-vault-card");
      await trailCards.first().waitFor({ state: "visible" });
      const trailFilters = page.getByRole("group", { name: "Filtrer les traînées" });
      await trailFilters.getByRole("button", { name: "À DÉBLOQUER" }).click();
      const lockedCount = await trailCards.count();
      if (!lockedCount) errors.push("Filtre traînées verrouillées vide");
      for (let index = 0; index < lockedCount; index++) {
        if (!(await trailCards.nth(index).evaluate(node => node.classList.contains("is-locked")))) errors.push("Le filtre À DÉBLOQUER affiche une traînée déjà acquise");
      }
      await trailFilters.getByRole("button", { name: "DÉBLOQUÉES" }).click();
      const ownedCount = await trailCards.count();
      if (!ownedCount) errors.push("Filtre traînées débloquées vide");
      for (let index = 0; index < ownedCount; index++) {
        if (!(await trailCards.nth(index).evaluate(node => node.classList.contains("is-unlocked")))) errors.push("Le filtre DÉBLOQUÉES affiche une traînée verrouillée");
      }
      await trailFilters.getByRole("button", { name: "TOUTES" }).click();
      const metrics = await page.evaluate(() => ({
        width: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        canvasWidth: document.querySelector("canvas")?.width || 0,
        canvasHeight: document.querySelector("canvas")?.height || 0,
        title: document.title,
      }));
      if (!metrics.canvasWidth || !metrics.canvasHeight) errors.push("Canvas sans dimensions");
      if (metrics.scrollWidth > metrics.width + 2) errors.push("Débordement horizontal");
      if (!metrics.title.includes("SPIKE PROTOCOL")) errors.push("Titre de page incorrect");
      if (errors.length) failures.push(`${name}/${viewport.name}: ${errors.join("; ")}`);
      await page.close();
    }
    console.log(`✓ ${name}: 5 formats testés`);
  } catch (error) {
    failures.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    await browser?.close();
  }
}

if (failures.length) {
  console.error("\nÉCHECS DE COMPATIBILITÉ");
  for (const failure of failures) console.error(" - " + failure);
  process.exit(1);
}
console.log("\nCompatibilité navigateur validée : 3 moteurs × 5 formats.");
