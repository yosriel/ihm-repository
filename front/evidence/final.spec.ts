import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import axe from "axe-core";
import type { AxeResults } from "axe-core";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { simulateKitchenXR } from "../tests/kitchen-xr-fixture";
import { simulateVoice } from "../tests/voice-fixture";

const dir = resolve(process.env.IHM_EVIDENCE_DIR || "../outputs/rubrica-final");
const states = resolve(dir, "recorridos");
const technology = resolve(dir, "tecnologias");
const rules = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function ready(page: Page) {
  const response = await page.request.get("/api/health");
  expect(
    response.ok(),
    "Arranca la API y MySQL de la demo antes de capturar",
  ).toBe(true);
  expect(await response.json()).toMatchObject({ status: "UP" });
}

async function snapshot(page: Page, directory: string, name: string) {
  await mkdir(directory, { recursive: true });
  const dimensions = await page.evaluate(() => ({
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width);
  await page.screenshot({
    path: resolve(directory, `${name}.jpg`),
    quality: 88,
    animations: "disabled",
  });
  await page.addScriptTag({ content: axe.source });
  const report = await page.evaluate(async (tags) => {
    const { axe: current } = window as unknown as {
      axe: { run: (document: Document, config: object) => Promise<AxeResults> };
    };
    const result = await current.run(document, {
      runOnly: { type: "tag", values: tags },
    });
    function summarize(entries: AxeResults["violations"]) {
      return entries.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((node) => node.target),
      }));
    }
    return {
      violations: summarize(result.violations),
      needsReview: summarize(result.incomplete),
    };
  }, rules);
  expect(report.violations).toEqual([]);
  return { file: `${name}.jpg`, ...dimensions, ...report };
}

for (const width of [320, 390, 768, 1440]) {
  test(`evidencia de los dos recorridos a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await ready(page);
    const evidence: Awaited<ReturnType<typeof snapshot>>[] = [];
    async function record(name: string) {
      evidence.push(await snapshot(page, states, `${width}-${name}`));
    }
    await page.goto("/");
    await page.getByRole("searchbox").fill("freidora");
    await page.getByRole("button", { name: "Buscar", exact: true }).click();
    await page.getByRole("button", { name: "Precio", exact: true }).click();
    const price = page.getByLabel("Precio máximo");
    await price.fill("400");
    await record("filtros");
    await page.getByRole("button", { name: "Aplicar filtros" }).click();
    const product = page.locator(
      '.product-name a[href="/producto/taurus-air-fry"]',
    );
    await expect(product).toBeVisible();
    await record("catalogo");
    await product.click();
    const add = page.getByRole("button", { name: "Agregar al carrito" });
    await expect(add).toBeVisible();
    await record("ficha");
    await add.click();
    await page.getByRole("link", { name: "Ver carrito", exact: true }).click();
    const delivery = page.getByRole("link", {
      name: "Continuar con la entrega",
    });
    await expect(delivery).toBeVisible();
    await record("carrito");
    await delivery.click();
    await page
      .getByLabel("Distrito", { exact: true })
      .selectOption("Miraflores");
    await page
      .getByLabel("Calle, avenida o jirón")
      .fill("Avenida de Demostración");
    await page.getByLabel("Número", { exact: true }).fill("123");
    await record("entrega");
    await page.getByRole("button", { name: "Revisar dirección" }).click();
    await page.getByRole("button", { name: "Usar esta dirección" }).click();
    await expect(
      page.getByText("Total confirmado", { exact: true }),
    ).toBeVisible();
    await record("revision");
    await page.getByLabel("Acepto las condiciones de compra.").check();
    await page.getByRole("button", { name: "Confirmar compra" }).click();
    await expect(
      page.getByRole("heading", { name: "Confirmación completada" }),
    ).toBeVisible();
    await expect(page.locator(".confirmation-receipt")).toContainText("SIM-");
    await record("confirmacion");
    await writeFile(
      resolve(states, `${width}.json`),
      JSON.stringify(evidence, null, 2) + "\n",
    );
  });
}

test("evidencia de RA emulada, voz emulada y QR leído en el navegador", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await simulateKitchenXR(page);
  await simulateVoice(page);
  await ready(page);
  const evidence: Awaited<ReturnType<typeof snapshot>>[] = [];
  async function record(name: string) {
    evidence.push(await snapshot(page, technology, name));
  }
  await page.goto("/producto/philips-essential");
  const openKitchen = page.getByRole("button", { name: "Ver en mi cocina" });
  await openKitchen.click();
  await expect(page.getByRole("dialog").locator("canvas")).toBeVisible();
  await record("ra-vista-previa");
  await page.getByRole("button", { name: "Abrir cámara en RA" }).click();
  const overlay = page.locator(".kitchen-overlay");
  await expect(overlay.getByRole("status")).toContainText("Apunta a una mesa");
  await record("ra-busqueda-emulada");
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent("test:xr-surface", { detail: "table" }),
    ),
  );
  await expect(overlay.getByRole("status")).toContainText(
    "Superficie horizontal detectada",
  );
  await record("ra-superficie-emulada");
  await overlay.getByRole("button", { name: "Colocar", exact: true }).click();
  await expect(overlay.getByRole("status")).toContainText("Freidora colocada");
  await record("ra-colocacion-emulada");
  await overlay.getByRole("button", { name: "Salir de RA" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Buscar por voz" }).click();
  const voice = page.getByRole("dialog", { name: "Búsqueda por voz" });
  await voice.getByRole("button", { name: "Iniciar micrófono" }).click();
  await expect(voice.getByRole("status")).toContainText("Escuchando");
  await record("voz-escuchando-emulada");
  await voice.getByRole("button", { name: "Detener escucha" }).click();
  const transcript = voice.getByLabel("Texto de búsqueda");
  await expect(transcript).toHaveValue("filips");
  await transcript.fill("Philips");
  await record("voz-revision-emulada");
  await voice.getByRole("button", { name: "Buscar en catálogo" }).click();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await record("voz-resultado");
  await page.getByRole("button", { name: "Buscar por código QR" }).click();
  const code = page.getByRole("dialog", { name: "Buscar por código QR" });
  await code
    .getByLabel("Imagen del código QR")
    .setInputFiles(
      fileURLToPath(
        new URL("../public/images/qr-philips-essential.png", import.meta.url),
      ),
    );
  await expect(code.getByRole("status")).toContainText("Producto encontrado");
  await record("qr-reconocido");
  await code.getByRole("button", { name: "Abrir ficha del producto" }).click();
  await expect(
    page.getByRole("heading", { name: "Freidora de aire Essential 6 L" }),
  ).toBeVisible();
  await record("qr-ficha");
  await writeFile(
    resolve(technology, "resultados.json"),
    JSON.stringify(evidence, null, 2) + "\n",
  );
});
