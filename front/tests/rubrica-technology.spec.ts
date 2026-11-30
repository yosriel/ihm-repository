import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { mockApi } from "./fixtures";
import { simulateVoice } from "./voice-fixture";

const demoQr = fileURLToPath(
  new URL("../public/images/qr-philips-essential.png", import.meta.url),
);
const otherQr = fileURLToPath(
  new URL("./test-assets/external-qr.png", import.meta.url),
);

test("voice asks for intent, reviews the transcript and uses the catalog", async ({
  page,
}) => {
  await simulateVoice(page);
  await mockApi(page);
  await page.goto("/catalogo");
  await page.getByRole("button", { name: "Buscar por voz" }).click();
  const dialog = page.getByRole("dialog", { name: "Búsqueda por voz" });
  await expect(dialog).toContainText("el audio puede procesarse");
  await expect(
    dialog.getByRole("button", { name: "Buscar en catálogo" }),
  ).toBeDisabled();
  await dialog.getByRole("button", { name: "Iniciar micrófono" }).click();
  await expect(dialog.getByRole("status")).toContainText("Escuchando");
  await dialog.getByRole("button", { name: "Detener escucha" }).click();
  const text = dialog.getByRole("textbox", { name: "Texto de búsqueda" });
  await expect(text).toHaveValue("filips");
  await text.fill("Philips");
  await dialog.getByRole("button", { name: "Buscar en catálogo" }).click();
  await expect(page).toHaveURL(/\/catalogo\?q=Philips$/);
  await expect(page.locator(".product-card")).toHaveCount(1);
  await expect(page.locator(".product-card")).toContainText("Philips");
});

test("microphone denial leaves a usable text search", async ({ page }) => {
  await simulateVoice(page, true);
  await mockApi(page);
  await page.goto("/catalogo");
  const button = page.getByRole("button", { name: "Buscar por voz" });
  await button.click();
  const dialog = page.getByRole("dialog", { name: "Búsqueda por voz" });
  await dialog.getByRole("button", { name: "Iniciar micrófono" }).click();
  await expect(dialog.getByRole("status")).toContainText("denegó el micrófono");
  await dialog
    .getByRole("textbox", { name: "Texto de búsqueda" })
    .fill("Philips");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/catalogo\?q=Philips$/);
  await button.click();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});

test("QR images resolve only catalog products with explicit confirmation", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/catalogo");
  await page.getByRole("button", { name: "Buscar por código QR" }).click();
  const dialog = page.getByRole("dialog", { name: "Buscar por código QR" });
  const file = dialog.getByLabel("Imagen del código QR");
  await file.setInputFiles(otherQr);
  await expect(dialog.getByRole("status")).toContainText(
    "no corresponde al catálogo",
  );
  await expect(page).toHaveURL(/\/catalogo$/);
  await file.setInputFiles(demoQr);
  await expect(dialog.getByRole("status")).toContainText("Producto encontrado");
  await expect(dialog).toContainText("Freidora de aire Essential 6 L");
  await expect(page).toHaveURL(/\/catalogo$/);
  await dialog
    .getByRole("button", { name: "Abrir ficha del producto" })
    .click();
  await expect(page).toHaveURL(/\/producto\/philips-essential$/);
  await expect(
    page.getByRole("heading", { name: "Freidora de aire Essential 6 L" }),
  ).toBeVisible();
});

test("QR camera reads a frame and stops the stream after finding the product", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: async () => {
        const image = new Image();
        image.src = "/images/qr-philips-essential.png";
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 350;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0, 350, 350);
        const stream = canvas.captureStream(8);
        const track = stream.getVideoTracks()[0];
        const draw = window.setInterval(() => {
          if (track.readyState === "ended") {
            window.clearInterval(draw);
            document.body.dataset.testCameraStopped = "yes";
          } else {
            context.drawImage(image, 0, 0, 350, 350);
          }
        }, 125);
        return stream;
      },
    });
  });
  await mockApi(page);
  await page.goto("/catalogo");
  await page.getByRole("button", { name: "Buscar por código QR" }).click();
  const dialog = page.getByRole("dialog", { name: "Buscar por código QR" });
  await dialog.getByRole("button", { name: "Abrir cámara" }).click();
  await expect(dialog.getByRole("status")).toContainText("Producto encontrado");
  await expect(page.locator("body")).toHaveAttribute(
    "data-test-camera-stopped",
    "yes",
  );
  await dialog
    .getByRole("button", { name: "Abrir ficha del producto" })
    .click();
  await expect(page).toHaveURL(/\/producto\/philips-essential$/);
});

test("QR camera denial preserves image reading", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: async () => {
        throw new DOMException("Denied", "NotAllowedError");
      },
    });
  });
  await mockApi(page);
  await page.goto("/catalogo");
  await page.getByRole("button", { name: "Buscar por código QR" }).click();
  const dialog = page.getByRole("dialog", { name: "Buscar por código QR" });
  await dialog.getByRole("button", { name: "Abrir cámara" }).click();
  await expect(dialog.getByRole("status")).toContainText("denegó la cámara");
  await dialog.getByLabel("Imagen del código QR").setInputFiles(demoQr);
  await expect(dialog.getByRole("status")).toContainText("Producto encontrado");
});
