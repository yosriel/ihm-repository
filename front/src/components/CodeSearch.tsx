import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { ApiError, request } from "../services/api";
import type { Product } from "../types";
import { Modal } from "./ui";

const allowedImageTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
const maxImageBytes = 5 * 1024 * 1024;

function decode(
  canvas: HTMLCanvasElement,
  input: CanvasImageSource,
  width: number,
  height: number,
) {
  const ratio = Math.min(1, 880 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas unavailable");
  context.drawImage(input, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(pixels.data, pixels.width, pixels.height, {
    inversionAttempts: "attemptBoth",
  })?.data;
}

export default function CodeSearch({
  onClose,
  onProduct,
}: {
  onClose: () => void;
  onProduct: (id: string) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const source = useRef<MediaStream>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(null);
  const job = useRef<AbortController>(null);
  const [mode, setMode] = useState<"idle" | "opening" | "camera" | "checking">(
    "idle",
  );
  const [message, setMessage] = useState("");
  const [found, setFound] = useState<Pick<Product, "id" | "name">>();
  const canUseCamera =
    window.isSecureContext &&
    typeof navigator.mediaDevices?.getUserMedia === "function";

  const releaseCamera = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    source.current?.getTracks().forEach((track) => track.stop());
    source.current = null;
    if (video.current) video.current.srcObject = null;
  }, []);

  const cancelWork = useCallback(() => {
    job.current?.abort();
    releaseCamera();
  }, [releaseCamera]);

  useEffect(() => cancelWork, [cancelWork]);

  function beginWork() {
    cancelWork();
    const next = new AbortController();
    job.current = next;
    setFound(undefined);
    return next.signal;
  }

  async function validate(payload: string | undefined, signal: AbortSignal) {
    if (signal.aborted) return;
    releaseCamera();
    const id = payload?.match(/^IHM:PRODUCTO:([a-z0-9]+(?:-[a-z0-9]+)*)$/)?.[1];
    if (!id || id.length > 80) {
      setMode("idle");
      setMessage(
        payload
          ? "Este QR no corresponde al catálogo de la demo."
          : "No encontramos un QR legible en la imagen.",
      );
      return;
    }
    setMode("checking");
    setMessage("Comprobando el producto en el catálogo…");
    try {
      const product = await request<Product>(
        `/products/${encodeURIComponent(id)}`,
        { signal },
      );
      if (signal.aborted) return;
      setFound({ id, name: product.name });
      setMessage("Producto encontrado. Puedes abrir su ficha.");
    } catch (error) {
      if (signal.aborted) return;
      setMessage(
        error instanceof ApiError && error.status === 404
          ? "El QR es de la demo, pero su producto ya no está disponible."
          : "No pudimos comprobar el producto. Vuelve a intentarlo o usa el buscador.",
      );
    } finally {
      if (!signal.aborted) setMode("idle");
    }
  }

  async function openCamera() {
    if (!canUseCamera) return;
    const signal = beginWork();
    setMode("opening");
    setMessage("Solicitando acceso a la cámara…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
      });
      if (signal.aborted) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const player = video.current!;
      source.current = stream;
      player.srcObject = stream;
      await player.play();
      if (signal.aborted) return;
      setMode("camera");
      setMessage("Centra el código QR y mantenlo quieto.");
      const canvas = document.createElement("canvas");
      function scan() {
        if (signal.aborted) return;
        try {
          if (
            player.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
            player.videoWidth &&
            player.videoHeight
          ) {
            const result = decode(
              canvas,
              player,
              player.videoWidth,
              player.videoHeight,
            );
            if (result) {
              void validate(result, signal);
              return;
            }
          }
          timer.current = setTimeout(scan, 180);
        } catch {
          releaseCamera();
          setMode("idle");
          setMessage(
            "No pudimos leer la cámara. Puedes elegir una imagen del QR.",
          );
        }
      }
      scan();
    } catch (error) {
      if (signal.aborted) return;
      releaseCamera();
      setMode("idle");
      setMessage(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "El navegador denegó la cámara. Puedes elegir una imagen del QR."
          : "No pudimos abrir la cámara. Puedes elegir una imagen del QR.",
      );
    }
  }

  async function openImage(file: File) {
    const signal = beginWork();
    if (!allowedImageTypes.has(file.type) || file.size > maxImageBytes) {
      setMode("idle");
      setMessage("Elige una imagen PNG, JPG o WebP de hasta 5 MB.");
      return;
    }
    setMode("checking");
    setMessage("Leyendo el QR en la imagen…");
    try {
      const image = await createImageBitmap(file);
      let payload: string | undefined;
      try {
        if (signal.aborted) return;
        payload = decode(
          document.createElement("canvas"),
          image,
          image.width,
          image.height,
        );
      } finally {
        image.close();
      }
      await validate(payload, signal);
    } catch {
      if (signal.aborted) return;
      setMode("idle");
      setMessage("No pudimos leer esa imagen. Prueba con otra más nítida.");
    }
  }

  function stopCamera() {
    cancelWork();
    setMode("idle");
    setMessage("Cámara apagada. Puedes elegir una imagen del QR.");
  }

  return (
    <Modal title="Buscar por código QR" onClose={onClose}>
      <div className="search-tool">
        <p>
          Escanea el código de una ficha de la demo. La cámara y las imágenes se
          leen en tu dispositivo.
        </p>
        <div className="search-tool-actions">
          {canUseCamera && (
            <button
              className="button secondary"
              disabled={mode !== "idle"}
              onClick={() => void openCamera()}
            >
              Abrir cámara
            </button>
          )}
          {(mode === "camera" || mode === "opening") && (
            <button className="button secondary" onClick={stopCamera}>
              Apagar cámara
            </button>
          )}
          <a
            className="text-link"
            href="/images/qr-philips-essential.png"
            download
          >
            Descargar QR de prueba
          </a>
        </div>
        {!canUseCamera && (
          <p>
            La cámara requiere un navegador compatible y acceso seguro. Puedes
            elegir una imagen.
          </p>
        )}
        <video
          className="qr-camera"
          ref={video}
          autoPlay
          playsInline
          muted
          aria-hidden="true"
          hidden={mode !== "camera" && mode !== "opening"}
        />
        <label className="field qr-file">
          <span>Imagen del código QR</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void openImage(file);
            }}
          />
        </label>
        <p role="status" aria-atomic="true">
          {message}
        </p>
        {found && (
          <>
            <p>
              <strong>{found.name}</strong>
            </p>
            <button
              className="button primary"
              onClick={() => onProduct(found.id)}
            >
              Abrir ficha del producto
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
