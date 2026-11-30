import type { Page } from "@playwright/test";

export async function simulateVoice(page: Page, denied = false) {
  await page.addInitScript((blocked) => {
    class Speech {
      lang = "";
      onstart?: () => void;
      onend?: () => void;
      onresult?: (event: { results: { transcript: string }[][] }) => void;
      onerror?: (event: { error: string }) => void;
      start() {
        queueMicrotask(() => {
          if (blocked) {
            this.onerror?.({ error: "not-allowed" });
            this.onend?.();
          } else {
            this.onstart?.();
          }
        });
      }
      stop() {
        queueMicrotask(() => {
          if (this.lang === "es-PE")
            this.onresult?.({ results: [[{ transcript: "filips" }]] });
          this.onend?.();
        });
      }
      abort() {
        this.onend?.();
      }
    }
    Object.defineProperty(window, "SpeechRecognition", {
      value: Speech,
      configurable: true,
    });
  }, denied);
}
