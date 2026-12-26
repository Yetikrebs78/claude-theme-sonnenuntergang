import { expect, type Page, test } from "@playwright/test";

const zahl = async (page: Page, id: string) => Number((await page.getByTestId(id).innerText()).replace(/[^\d]/g, ""));
const schritt = (page: Page, name: string) => page.getByRole("navigation", { name: "Schritte" }).getByRole("button", { name }).click();
const karte = (page: Page, name: string) => page.locator("label.karte").filter({ has: page.getByText(name, { exact: true }) });
const keinQuerscrollen = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

let fehler: string[];
test.beforeEach(({ page }) => {
  fehler = [];
  page.on("pageerror", (e) => fehler.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") fehler.push(m.text()); });
});
test.afterEach(() => expect(fehler).toEqual([]));

test("einmal komplett: Van leer, Schritt für Schritt ausbauen, anfragen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Van konfigurieren" }).last().click();
  await expect(page).toHaveURL(/konfigurator/);
  await expect(page.locator(".van-buehne[data-stand=da]")).toBeVisible({ timeout: 30_000 });
  const start = { preis: await zahl(page, "preis"), kg: await zahl(page, "gewicht") };
  expect(start).toEqual({ preis: 49700, kg: 2595 });

  await karte(page, "Schilfgrün").click();
  expect(await zahl(page, "preis")).toBe(start.preis + 1900);
  const weiter = page.locator(".weiter .knopf").last();
  await weiter.click();
  await karte(page, "Querbett").click();
  expect(await zahl(page, "gewicht")).toBe(start.kg + 62);
  await weiter.click();
  await karte(page, "Große Küche").click();
  await karte(page, "Kühlschrank 90 l").click();
  await expect(page.getByText("Dafür brauchst Du eine Batterie")).toBeVisible();
  await weiter.click();
  await karte(page, "Bad mit Dusche").click();
  await weiter.click();
  await karte(page, "400 W Solar").click();
  await karte(page, "200 Ah Lithium").click();
  await weiter.click();
  await karte(page, "Dieselheizung").click();
  await weiter.click();
  await expect(page.getByRole("slider", { name: "Frischwasser" })).toBeEnabled();
  await weiter.click();
  const erwartet = { preis: 49700 + 1900 + 2400 + 6200 + 1250 + 7400 + 1790 + 2150 + 2900, kg: 2595 + 62 + 88 + 27 + 126 + 38 + 23 + 24 + 50 };
  expect(await zahl(page, "preis")).toBe(erwartet.preis);
  expect(await zahl(page, "gewicht")).toBe(erwartet.kg);
  await keinQuerscrollen(page);

  await page.getByRole("link", { name: "Unverbindlich anfragen" }).click();
  await expect(page.getByRole("heading", { name: "Dein Van" })).toBeVisible();
  await page.getByRole("button", { name: "Anfrage senden" }).click();
  await expect(page.getByText("Wie heißt Du?")).toBeVisible();
  await page.getByLabel("Name").fill("Kim Beispiel");
  await page.getByLabel("E-Mail").fill("kim@example.org");
  await page.getByLabel("Wann soll es losgehen?").selectOption("Nächstes Jahr");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Anfrage senden" }).click();
  await expect(page.getByRole("heading", { name: "Danke, Kim Beispiel!" })).toBeVisible();
  await expect(page.getByText(/WK-[0-9A-F]{6}/)).toBeVisible();
});

const SCHWER = "/konfigurator?f=B&bett=doppel&kueche=voll&bad=ohne&batterie=200&solar=400&x=kuehlschrank.sitzgruppe.heizung.markise.fahrradtraeger&p=4&w=100&g=160";

test("bei 3,5 t ist Schluss: sperren, entlasten, C1", async ({ page }) => {
  await page.goto(SCHWER);
  await schritt(page, "Bad");
  await expect(karte(page, "Bad mit Dusche")).toContainText("Passt nicht mehr");
  const vorher = await zahl(page, "gewicht");
  await karte(page, "Bad mit Dusche").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Bei 3,5 t ist Schluss" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  expect(await zahl(page, "gewicht")).toBe(vorher);
  await expect(page.locator('input[name=bad][value=dusche]')).not.toBeChecked();

  // Mit C1 geht es weiter
  await karte(page, "Bad mit Dusche").click();
  await dialog.getByRole("button", { name: /Ich habe C1/ }).click();
  await expect(dialog).toBeHidden();
  expect(await zahl(page, "gewicht")).toBe(vorher + 126 + 28);
  // Zurück zu B: Warnung, und die Anfrage bleibt zu
  await schritt(page, "Basis");
  await page.locator("label.klasse").first().click();
  await expect(page.locator(".warnung")).toContainText("zu schwer");
  await schritt(page, "Übersicht");
  await expect(page.getByRole("button", { name: "Erst leichter werden" })).toBeDisabled();
  await page.getByRole("button", { name: "Rückgängig" }).click();
  await expect(page.getByRole("link", { name: "Unverbindlich anfragen" })).toBeVisible();
});

test("Vorschlag annehmen schafft Platz", async ({ page }) => {
  await page.goto(SCHWER);
  await schritt(page, "Bad");
  await karte(page, "Bad mit Dusche").click();
  const dialog = page.getByRole("dialog");
  for (let i = 0; i < 4 && (await dialog.isVisible()); i++) await dialog.locator("li button").first().click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('input[name=bad][value=dusche]')).toBeChecked();
  expect(await zahl(page, "gewicht")).toBeLessThanOrEqual(3500);
});

test("Regler bleibt an der Grenze stehen", async ({ page }) => {
  await page.goto(SCHWER.replace("g=160", "g=0"));
  await schritt(page, "Beladung");
  const r = page.getByRole("slider", { name: "Gepäck und Vorräte" });
  await r.focus();
  await page.keyboard.press("End");
  expect(await zahl(page, "gewicht")).toBeLessThanOrEqual(3500);
  expect(await zahl(page, "rest")).toBeLessThan(5);
  await expect(page.getByText("Hier ist Schluss")).toBeVisible();
});

test("Stand übersteht Neuladen, Link und Beispiel öffnen", async ({ page }) => {
  await page.goto("/konfigurator?vorlage=familie");
  await expect.poll(() => zahl(page, "preis")).toBe(73700);
  await expect(page).toHaveURL(/bett=doppel/);
  await page.goto("/konfigurator");
  await expect.poll(() => zahl(page, "preis")).toBe(73700);
});

test("3D-Ansicht: drehen, zoomen, schließen", async ({ page }) => {
  await page.goto("/konfigurator?vorlage=fernweh");
  await expect(page.locator(".van-buehne[data-stand=da]")).toBeVisible({ timeout: 30_000 });
  const bild = async () => (await page.locator(".van-leinwand").screenshot()).toString("base64");
  await page.waitForTimeout(800);
  const a = await bild();
  await page.getByRole("button", { name: "Nach rechts drehen" }).click();
  await page.waitForTimeout(500);
  const b = await bild();
  expect(b).not.toBe(a);
  await page.getByRole("button", { name: "Wand schließen" }).click();
  await page.waitForTimeout(500);
  expect(await bild()).not.toBe(b);
  await expect(page.getByRole("button", { name: "Aufschneiden" })).toBeVisible();
});

test("alle Seiten passen in die Breite, Menü und Links gehen", async ({ page, request }) => {
  for (const p of ["/", "/konfigurator", "/anfrage", "/impressum", "/datenschutz"]) {
    await page.goto(p);
    await expect(page.locator("h1").first()).toBeAttached();
    await keinQuerscrollen(page);
  }
  await page.goto("/");
  const ziele = await page.locator("a[href^='/']").evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute("href")!.split("#")[0] || "/"))]);
  for (const z of ziele) expect((await request.get(z)).status(), z).toBe(200);
  const menue = page.getByRole("button", { name: "Menü" });
  if (await menue.isVisible()) await menue.click();
  await page.getByRole("navigation", { name: "Hauptmenü" }).getByRole("link", { name: "Fragen" }).click();
  await expect(page).toHaveURL(/#fragen/);
  await page.getByText("Was steckt im Leergewicht?").click();
  await expect(page.getByText("ein voller Tank und 75 kg")).toBeVisible();
});

test("Server rechnet selbst nach und lehnt Unsinn ab", async ({ request }) => {
  const gut = { name: "Kim", email: "kim@example.org", telefon: "", termin: "Nächstes Jahr", nachricht: "", einverstanden: true, konfiguration: "vorlage=wochenende" };
  const ok = await request.post("/api/anfrage", { data: gut });
  expect(ok.status()).toBe(200);
  expect(await ok.json()).toMatchObject({ preis: 58590, kg: 2773 });
  const schwer = "f=B&bett=doppel&kueche=voll&bad=dusche&batterie=400&solar=400&x=sitzgruppe.klima.markise.fahrradtraeger&p=4&w=100&g=300";
  expect((await request.post("/api/anfrage", { data: { ...gut, konfiguration: schwer } })).status()).toBe(422);
  expect((await request.post("/api/anfrage", { data: { ...gut, email: "x" } })).status()).toBe(422);
  expect((await request.post("/api/anfrage", { headers: { "content-type": "application/json" }, data: Buffer.from("{kaputt") })).status()).toBe(400);
});
