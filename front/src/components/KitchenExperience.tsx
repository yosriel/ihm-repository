import { useEffect, useRef, useState } from "react";
import { Modal } from "./ui";
import { renderInKitchen, showFryerPreview } from "./kitchen-scene";
import type { PlacementPhase } from "./kitchen-scene";
import "./kitchen.css";

const guidance = {
  starting: "Iniciando la cámara…",
  searching: "Apunta a una mesa o encimera y mueve el teléfono despacio.",
  ready: "Superficie horizontal detectada. Alinea el círculo y pulsa Colocar.",
  placed: "Freidora colocada. Puedes rodearla, girarla o cambiarla de lugar.",
};

type SessionPhase = PlacementPhase | "starting";

function Preview() {
  const container = useRef<HTMLDivElement>(null);
  const controls = useRef<ReturnType<typeof showFryerPreview>>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let closed = false;
    queueMicrotask(() => {
      if (closed || !container.current) return;
      try {
        controls.current = showFryerPreview(container.current);
      } catch {
        setUnavailable(true);
      }
    });
    return () => {
      closed = true;
      controls.current?.dispose();
      controls.current = null;
    };
  }, []);

  return (
    <>
      <div
        className="kitchen-preview"
        ref={container}
        aria-hidden="true"
        hidden={unavailable}
      />
      {unavailable ? (
        <p>
          La vista 3D requiere WebGL. Usa las medidas para comprobar el espacio.
        </p>
      ) : (
        <div className="kitchen-actions">
          <button
            className="button secondary"
            onClick={() => controls.current?.rotate()}
          >
            Girar vista 3D 45°
          </button>
          <button
            className="button secondary"
            onClick={() => controls.current?.reset()}
          >
            Restablecer vista
          </button>
        </div>
      )}
    </>
  );
}

export default function KitchenExperience({
  onClose,
}: {
  onClose: () => void;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  const overlayTitle = useRef<HTMLHeadingElement>(null);
  const session = useRef<XRSession>(null);
  const placement = useRef<Awaited<ReturnType<typeof renderInKitchen>>>(null);
  const attempt = useRef(0);
  const [support, setSupport] = useState<
    "checking" | "available" | "unavailable"
  >("checking");
  const [phase, setPhase] = useState<SessionPhase>("starting");
  const [starting, setStarting] = useState(false);
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let mounted = true;
    async function checkSupport() {
      try {
        const supported =
          window.isSecureContext &&
          (await navigator.xr?.isSessionSupported("immersive-ar"));
        if (mounted) setSupport(supported ? "available" : "unavailable");
      } catch {
        if (mounted) setSupport("unavailable");
      }
    }
    void checkSupport();
    function endActiveSession() {
      attempt.current++;
      void session.current?.end().catch(() => {});
    }
    return () => {
      mounted = false;
      endActiveSession();
    };
  }, []);

  useEffect(() => {
    if (active) overlayTitle.current?.focus();
  }, [active]);

  async function start() {
    const xr = navigator.xr;
    const root = overlay.current;
    if (!xr || !root || starting || session.current) return;
    const id = ++attempt.current;
    setStarting(true);
    setPhase("starting");
    setMessage("");
    try {
      const opened = await xr.requestSession("immersive-ar", {
        requiredFeatures: ["hit-test", "dom-overlay"],
        domOverlay: { root },
      });
      if (id !== attempt.current) {
        await opened.end().catch(() => {});
        return;
      }
      session.current = opened;
      opened.addEventListener(
        "end",
        () => {
          if (session.current !== opened) return;
          session.current = null;
          placement.current = null;
          if (id === attempt.current) {
            setActive(false);
            setStarting(false);
          }
        },
        { once: true },
      );
      setActive(true);
      const controls = await renderInKitchen(opened, (next) => {
        if (id === attempt.current && session.current === opened)
          setPhase(next);
      });
      if (id === attempt.current && session.current === opened)
        placement.current = controls;
    } catch (error) {
      if (id !== attempt.current) return;
      const opened = session.current;
      session.current = null;
      placement.current = null;
      await opened?.end().catch(() => {});
      if (id !== attempt.current) return;
      setActive(false);
      setStarting(false);
      setMessage(
        error instanceof DOMException &&
          ["NotAllowedError", "SecurityError"].includes(error.name)
          ? "El navegador no autorizó la cámara para RA. Puedes revisar el permiso o usar la vista 3D."
          : "No se pudo iniciar la RA en este dispositivo. Puedes usar la vista 3D.",
      );
    }
  }

  return (
    <>
      {!active && (
        <Modal title="Ver en mi cocina" onClose={onClose}>
          <div className="kitchen-content">
            <p>
              <strong>Modelo de referencia Philips HD9270/91.</strong> Ancho
              31,5 cm, alto 30,7 cm y fondo 40,3 cm.
            </p>
            <Preview />
            <p>
              En RA, el tamaño se mantiene a escala real. Usa una superficie
              plana y despejada.
            </p>
            {support === "available" ? (
              <button
                className="button primary"
                disabled={starting}
                onClick={() => void start()}
              >
                {starting ? "Iniciando RA…" : "Abrir cámara en RA"}
              </button>
            ) : (
              <p role="status">
                {support === "checking"
                  ? "Comprobando compatibilidad con RA…"
                  : "La RA requiere un móvil compatible y acceso seguro. Puedes explorar la vista 3D aquí."}
              </p>
            )}
            {message && (
              <p className="field-error" role="alert">
                {message}
              </p>
            )}
          </div>
        </Modal>
      )}
      <div className="kitchen-overlay" ref={overlay} hidden={!active}>
        <div className="kitchen-overlay-guide">
          <h2 tabIndex={-1} ref={overlayTitle}>
            Ver en mi cocina
          </h2>
          <p role="status" aria-atomic="true">
            {guidance[phase]}
          </p>
        </div>
        <div className="kitchen-overlay-actions">
          {phase === "placed" ? (
            <>
              <button
                className="button primary"
                onClick={() => placement.current?.relocate()}
              >
                Recolocar
              </button>
              <button
                className="button secondary"
                onClick={() => placement.current?.rotate()}
              >
                Girar 45°
              </button>
            </>
          ) : (
            <button
              className="button primary"
              disabled={phase !== "ready"}
              onClick={() => placement.current?.place()}
            >
              Colocar
            </button>
          )}
          <button
            className="button secondary"
            onClick={() => void session.current?.end().catch(() => {})}
          >
            Salir de RA
          </button>
        </div>
      </div>
    </>
  );
}
