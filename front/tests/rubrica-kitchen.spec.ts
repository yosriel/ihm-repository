import { expect, test } from "@playwright/test";
import { Box3, Vector3 } from "three";
import {
  buildFryer,
  fryerSize,
  firstUpwardSurface,
} from "../src/components/kitchen-scene";
import { simulateKitchenXR } from "./kitchen-xr-fixture";
import { mockApi } from "./fixtures";

test("the model matches the reference dimensions in metres and rejects ceilings", () => {
  const bounds = new Box3().setFromObject(buildFryer());
  const dimensions = bounds.getSize(new Vector3());
  expect(dimensions.x).toBeCloseTo(fryerSize.width, 5);
  expect(dimensions.y).toBeCloseTo(fryerSize.height, 5);
  expect(dimensions.z).toBeCloseTo(fryerSize.depth, 5);
  expect(bounds.min.y).toBeCloseTo(0, 5);
  expect(
    firstUpwardSurface([{ transform: { matrix: [0, 0, 0, 0, 0, -1] } }]),
  ).toBeUndefined();
});

test("kitchen preview is available without AR and restores focus", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "xr", {
      value: undefined,
      configurable: true,
    }),
  );
  await mockApi(page);
  await page.goto("/producto/philips-essential");
  const open = page.getByRole("button", { name: "Ver en mi cocina" });
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Ver en mi cocina" });
  await expect(dialog).toContainText(
    "Ancho 31,5 cm, alto 30,7 cm y fondo 40,3 cm",
  );
  await expect(dialog).toContainText("La RA requiere un móvil compatible");
  await dialog.getByRole("button", { name: "Girar vista 3D 45°" }).click();
  await dialog.getByRole("button", { name: "Restablecer vista" }).click();
  await expect(dialog.locator("canvas")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
});

test("WebXR rejects vertical hits and supports placement, rotation and relocation", async ({
  page,
}) => {
  await simulateKitchenXR(page);
  await mockApi(page);
  await page.goto("/producto/philips-essential");
  await page.getByRole("button", { name: "Ver en mi cocina" }).click();
  await page.getByRole("button", { name: "Abrir cámara en RA" }).click();
  const overlay = page.locator(".kitchen-overlay");
  const place = overlay.getByRole("button", { name: "Colocar", exact: true });
  await expect(overlay.getByRole("status")).toContainText("Apunta a una mesa");
  await expect(place).toBeDisabled();
  async function setSurface(value: string) {
    await page.evaluate(
      (detail) =>
        window.dispatchEvent(new CustomEvent("test:xr-surface", { detail })),
      value,
    );
  }
  await setSurface("wall");
  await expect(place).toBeDisabled();
  await setSurface("table");
  await expect(overlay.getByRole("status")).toContainText(
    "Superficie horizontal detectada",
  );
  await setSurface("none");
  await expect(place).toBeDisabled();
  await setSurface("table");
  await place.click();
  await expect(overlay.getByRole("status")).toContainText("Freidora colocada");
  await overlay.getByRole("button", { name: "Girar 45°" }).click();
  await setSurface("none");
  await overlay.getByRole("button", { name: "Recolocar" }).click();
  await expect(place).toBeDisabled();
  await setSurface("table");
  await place.click();
  await expect(overlay.getByRole("status")).toContainText("Freidora colocada");
  await overlay.getByRole("button", { name: "Salir de RA" }).click();
  await expect(overlay).toBeHidden();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("camera denial keeps the 3D alternative available", async ({ page }) => {
  await simulateKitchenXR(page, true);
  await mockApi(page);
  await page.goto("/producto/philips-essential");
  await page.getByRole("button", { name: "Ver en mi cocina" }).click();
  await page.getByRole("button", { name: "Abrir cámara en RA" }).click();
  await expect(page.getByRole("alert")).toContainText("no autorizó la cámara");
  await expect(
    page.getByRole("button", { name: "Girar vista 3D 45°" }),
  ).toBeVisible();
});
