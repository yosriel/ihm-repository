import { useEffect, useRef, useState } from "react";
import { Modal } from "./ui";

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult:
    | ((event: {
        results: ArrayLike<ArrayLike<{ transcript: string }>>;
      }) => void)
    | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const errorMessages: Record<string, string> = {
  "not-allowed":
    "El navegador denegó el micrófono. Puedes escribir la consulta.",
  "service-not-allowed":
    "El servicio de voz está deshabilitado. Puedes escribir la consulta.",
  "audio-capture":
    "No hay un micrófono disponible. Puedes escribir la consulta.",
  "no-speech": "No se detectó voz. Intenta de nuevo o escribe la consulta.",
  network: "El servicio de voz no respondió. Puedes escribir la consulta.",
};

export function VoiceSearch({
  onClose,
  onSearch,
}: {
  onClose: () => void;
  onSearch: (query: string) => void;
}) {
  const browser = window as RecognitionWindow;
  const Speech =
    window.isSecureContext &&
    (browser.SpeechRecognition || browser.webkitSpeechRecognition);
  const current = useRef<Recognition>(null);
  const [query, setQuery] = useState("");
  const [session, setSession] = useState<
    "idle" | "starting" | "listening" | "processing"
  >("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    function cancel() {
      const recognition = current.current;
      current.current = null;
      recognition?.abort();
    }
    return cancel;
  }, []);

  function start() {
    if (!Speech || current.current) return;
    setSession("starting");
    setMessage("Solicitando acceso al micrófono…");
    try {
      const recognition = new Speech();
      current.current = recognition;
      recognition.lang = "es-PE";
      recognition.continuous = false;
      recognition.interimResults = false;
      let received = false;
      recognition.onstart = () => {
        if (current.current !== recognition) return;
        setSession("listening");
        setMessage("Escuchando. Di el producto o la marca.");
      };
      recognition.onresult = (event) => {
        if (current.current !== recognition) return;
        const transcript = event.results[0]?.[0]?.transcript
          .trim()
          .slice(0, 120);
        if (transcript) {
          received = true;
          setQuery(transcript);
          setMessage("Revisa el texto reconocido antes de buscar.");
        }
      };
      recognition.onerror = ({ error }) => {
        if (current.current !== recognition) return;
        received = true;
        setMessage(
          errorMessages[error] ||
            "La búsqueda por voz se interrumpió. Puedes escribir la consulta.",
        );
      };
      recognition.onend = () => {
        if (current.current !== recognition) return;
        current.current = null;
        setSession("idle");
        if (!received)
          setMessage(
            "No se obtuvo texto. Intenta de nuevo o escribe la consulta.",
          );
      };
      recognition.start();
    } catch {
      current.current = null;
      setSession("idle");
      setMessage("No se pudo abrir el micrófono. Puedes escribir la consulta.");
    }
  }

  function stop() {
    try {
      current.current?.stop();
      setSession("processing");
      setMessage("Procesando la voz…");
    } catch {
      current.current = null;
      setSession("idle");
      setMessage(
        "No se pudo finalizar el dictado. Puedes escribir la consulta.",
      );
    }
  }

  return (
    <Modal title="Búsqueda por voz" onClose={onClose}>
      <div className="search-tool">
        <p>
          Dicta el producto o la marca y revisa el texto antes de buscar. Según
          el navegador, el audio puede procesarse en su servicio de voz.
        </p>
        {Speech ? (
          <div className="search-tool-actions">
            <button
              className="button secondary"
              onClick={start}
              disabled={session !== "idle"}
            >
              Iniciar micrófono
            </button>
            {session === "listening" && (
              <button className="button secondary" onClick={stop}>
                Detener escucha
              </button>
            )}
          </div>
        ) : (
          <p>
            Este navegador no ofrece dictado aquí. Puedes escribir la consulta.
          </p>
        )}
        <p role="status" aria-atomic="true">
          {message}
        </p>
        <label className="field">
          <span>Texto de búsqueda</span>
          <input
            maxLength={120}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && query.trim() && session === "idle")
                onSearch(query);
            }}
          />
        </label>
        <button
          className="button primary"
          disabled={!query.trim() || session !== "idle"}
          onClick={() => onSearch(query)}
        >
          Buscar en catálogo
        </button>
      </div>
    </Modal>
  );
}
