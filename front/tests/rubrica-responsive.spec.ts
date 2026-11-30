import { expect, test } from "@playwright/test";
import type { Locator } from "@playwright/test";
import { mockApi } from "./fixtures";

async function expectTouchTarget(control: Locator) {
  const box = await control.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
}

for (const width of [320, 390, 768, 1440]) {
  test(`catalog and simulated purchase at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await mockApi(page);
    await page.goto("/");
    const search = page.getByRole("searchbox");
    const submit = page.getByRole("button", { name: "Buscar", exact: true });
    const nav = page.getByRole("navigation", { name: "Navegación principal" });
    const cart = nav.getByRole("link", { name: /Mi carrito/ });
    await expectTouchTarget(submit);
    if (width <= 540) {
      await expectTouchTarget(cart);
      await expect(nav.getByRole("link", { name: "Catálogo" })).toBeVisible();
      await expect(nav).toHaveCSS("position", "fixed");
    }
    async function expectNoOverflow() {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await search.fill("freidora");
    await submit.click();
    await page.getByRole("button", { name: "Precio", exact: true }).click();
    const price = page.getByLabel("Precio máximo");
    await expect(price).toHaveAttribute("inputmode", "decimal");
    await price.fill("400");
    await page.getByRole("button", { name: "Aplicar filtros" }).click();
    await expect(page.locator(".product-card")).toHaveCount(2);
    await expectNoOverflow();
    await page.locator(".compare-check input").first().check();
    const clear = page.getByRole("button", { name: "Vaciar comparación" });
    await expectTouchTarget(clear);
    if (width <= 540) {
      expect((await clear.boundingBox())!.y + 44).toBeLessThan(
        (await nav.boundingBox())!.y,
      );
    }
    await clear.click();
    await page.getByRole("link", { name: /Air Fry Digital/ }).click();
    await page.getByRole("button", { name: "Agregar al carrito" }).click();
    await expectNoOverflow();
    await cart.click();
    await page.getByRole("link", { name: "Continuar con la entrega" }).click();
    await page
      .getByLabel("Distrito", { exact: true })
      .selectOption("Miraflores");
    await page.getByLabel("Calle, avenida o jirón").fill("Avenida Arequipa");
    const number = page.getByLabel("Número", { exact: true });
    await expect(number).toHaveAttribute("inputmode", "numeric");
    await number.fill("123");
    await expectNoOverflow();
    await page.getByRole("button", { name: "Revisar dirección" }).click();
    await page.getByRole("button", { name: "Usar esta dirección" }).click();
    await page.getByLabel("Acepto las condiciones de compra.").check();
    await expectNoOverflow();
    await page.getByRole("button", { name: "Confirmar compra" }).click();
    await expect(
      page.getByRole("heading", { name: "Confirmación completada" }),
    ).toBeVisible();
    await expectNoOverflow();
  });
}
