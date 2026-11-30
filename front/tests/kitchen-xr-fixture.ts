import type { Page } from "@playwright/test";

export async function simulateKitchenXR(page: Page, denied = false) {
  await page.addInitScript((blocked) => {
    let surface = "none";
    window.addEventListener("test:xr-surface", (event) => {
      surface = (event as CustomEvent<string>).detail;
    });
    const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const viewer = {
      transform: { matrix: identity, position: { x: 0, y: 0.5, z: 0 } },
      views: [
        {
          transform: { matrix: identity },
          projectionMatrix: [
            1.3, 0, 0, 0, 0, 1.3, 0, 0, 0, 0, -1.002, -1, 0, 0, -0.1, 0,
          ],
        },
      ],
    };
    const frame = {
      getViewerPose: () => viewer,
      getHitTestResults: () => {
        if (surface === "none") return [];
        const matrix = [...identity];
        if (surface === "wall") {
          matrix[0] = 0;
          matrix[1] = -1;
          matrix[4] = 1;
          matrix[5] = 0;
        }
        matrix[13] = -0.1;
        matrix[14] = -0.7;
        return [{ getPose: () => ({ transform: { matrix } }) }];
      },
    };
    class Session extends EventTarget {
      environmentBlendMode = "alpha-blend";
      enabledFeatures = ["hit-test", "dom-overlay"];
      requestAnimationFrame(
        callback: (time: number, sample: typeof frame) => void,
      ) {
        return window.requestAnimationFrame((time) => callback(time, frame));
      }
      cancelAnimationFrame(id: number) {
        window.cancelAnimationFrame(id);
      }
      async requestReferenceSpace() {
        return {};
      }
      updateRenderState() {}
      async requestHitTestSource() {
        return { cancel() {} };
      }
      async end() {
        this.dispatchEvent(new Event("end"));
      }
    }
    class Layer {
      framebuffer = null;
      framebufferWidth = 320;
      framebufferHeight = 480;
      getViewport() {
        return { x: 0, y: 0, width: 320, height: 480 };
      }
    }
    Object.defineProperty(window, "XRWebGLBinding", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(window, "XRWebGLLayer", {
      configurable: true,
      value: Layer,
    });
    Object.defineProperty(
      WebGL2RenderingContext.prototype,
      "makeXRCompatible",
      {
        configurable: true,
        value: async () => {},
      },
    );
    Object.defineProperty(navigator, "xr", {
      configurable: true,
      value: {
        isSessionSupported: async (mode: string) => mode === "immersive-ar",
        requestSession: async (mode: string, options: XRSessionInit) => {
          if (blocked)
            throw new DOMException("Permission denied", "NotAllowedError");
          if (
            mode !== "immersive-ar" ||
            !options.domOverlay?.root ||
            !options.requiredFeatures?.includes("hit-test") ||
            !options.requiredFeatures.includes("dom-overlay")
          ) {
            throw new Error("Invalid immersive session request");
          }
          return new Session();
        },
      },
    });
  }, denied);
}
