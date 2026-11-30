import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Outer dimensions of the HD9270/91 reference model in metres, with Y up.
export const fryerSize = { width: 0.315, height: 0.307, depth: 0.403 };

export function buildFryer() {
  const { width, height, depth } = fryerSize;
  const model = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({
    color: 0x202528,
    roughness: 0.43,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: 0x373e41,
    roughness: 0.5,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x090d11,
    roughness: 0.22,
  });
  const light = new THREE.MeshBasicMaterial({ color: 0xc3dfb4 });

  function part(
    [w, h, d]: [number, number, number],
    [x, y, z]: [number, number, number],
    material: THREE.Material,
    radius: number,
  ) {
    const mesh = new THREE.Mesh(
      new RoundedBoxGeometry(w, h, d, 4, radius),
      material,
    );
    mesh.position.set(x, y, z);
    model.add(mesh);
  }

  const foot = 0.012;
  const handleDepth = 0.036;
  const bodyDepth = depth - handleDepth;
  const face = depth / 2 - handleDepth;
  part(
    [width, height - foot, bodyDepth],
    [0, (height + foot) / 2, -handleDepth / 2],
    shell,
    0.046,
  );
  for (const x of [-0.095, 0.095]) {
    for (const z of [-0.12, 0.102])
      part([0.051, foot, 0.054], [x, foot / 2, z], trim, 0.005);
  }
  part([0.254, 0.007, 0.012], [0, 0.173, face - 0.001], glass, 0.003);
  part([0.207, 0.046, 0.009], [0, 0.232, face - 0.002], glass, 0.004);
  part([0.035, 0.004, 0.003], [0, 0.235, face + 0.004], light, 0.001);
  for (const x of [-0.075, -0.057, 0.057, 0.075]) {
    part([0.006, 0.006, 0.003], [x, 0.225, face + 0.004], light, 0.001);
  }
  part(
    [0.056, 0.031, handleDepth],
    [0, 0.143, face + handleDepth / 2],
    trim,
    0.008,
  );
  part([0.052, 0.105, 0.021], [0, 0.091, depth / 2 - 0.0105], trim, 0.009);
  return model;
}

function makeScene() {
  const scene = new THREE.Scene();
  const model = buildFryer();
  const sky = new THREE.HemisphereLight(0xffffff, 0x889581, 2.9);
  const key = new THREE.DirectionalLight(0xfff5e4, 3.2);
  key.position.set(1, 1.5, 1.2);
  scene.add(model, sky, key);
  return { scene, model };
}

function disposeScene(scene: THREE.Scene) {
  const materials = new Set<THREE.Material>();
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
      materials.add(object.material);
    }
  });
  for (const material of materials) material.dispose();
}

export function showFryerPreview(container: HTMLDivElement) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  const { scene, model } = makeScene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 4);
  camera.position.set(0.48, 0.39, 0.64);
  camera.lookAt(0, 0.14, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);
  let angle = 0;
  function draw() {
    model.rotation.y = angle;
    renderer.render(scene, camera);
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    draw();
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  return {
    rotate() {
      angle += Math.PI / 4;
      draw();
    },
    reset() {
      angle = 0;
      draw();
    },
    dispose() {
      observer.disconnect();
      disposeScene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

export type PlacementPhase = "searching" | "ready" | "placed";

export function firstUpwardSurface<
  T extends { transform: { matrix: ArrayLike<number> } },
>(poses: (T | undefined | null)[]) {
  const minimumUp = Math.cos((20 * Math.PI) / 180);
  return poses.find((pose) => pose && pose.transform.matrix[5] >= minimumUp);
}

export async function renderInKitchen(
  session: XRSession,
  onPhase: (phase: PlacementPhase) => void,
) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  const { scene, model } = makeScene();
  const camera = new THREE.PerspectiveCamera();
  const reticle = new THREE.Mesh(
    new THREE.RingGeometry(0.056, 0.063, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xc8e87f, side: THREE.DoubleSide }),
  );
  reticle.matrixAutoUpdate = false;
  reticle.visible = false;
  model.visible = false;
  scene.add(reticle);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local");
  let source: XRHitTestSource | undefined;
  let phase: PlacementPhase | undefined;
  let disposed = false;
  const viewer = new THREE.Vector3();

  function updatePhase(next: PlacementPhase) {
    if (phase === next) return;
    phase = next;
    onPhase(next);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    session.removeEventListener("end", dispose);
    try {
      source?.cancel();
    } catch {
      // The browser may have already cancelled the source when the session ended.
    }
    renderer.setAnimationLoop(null);
    renderer.dispose();
    renderer.forceContextLoss();
    disposeScene(scene);
  }

  try {
    await renderer.xr.setSession(session);
    session.addEventListener("end", dispose);
    const space = renderer.xr.getReferenceSpace();
    const viewerSpace = await session.requestReferenceSpace("viewer");
    source = await session.requestHitTestSource?.({
      space: viewerSpace,
      entityTypes: ["plane"],
    });
    if (!space || !source || disposed)
      throw new Error("Hit test is unavailable");
    const hitSource = source;
    updatePhase("searching");
    renderer.setAnimationLoop((_time, frame) => {
      if (frame && phase !== "placed") {
        const position = frame.getViewerPose(space)?.transform.position;
        const pose =
          position &&
          firstUpwardSurface(
            frame.getHitTestResults(hitSource).map((hit) => hit.getPose(space)),
          );
        reticle.visible = Boolean(pose);
        if (position && pose) {
          viewer.set(position.x, position.y, position.z);
          reticle.matrix.fromArray(pose.transform.matrix);
          reticle.matrixWorldNeedsUpdate = true;
        }
        updatePhase(pose ? "ready" : "searching");
      }
      renderer.render(scene, camera);
    });

    return {
      place() {
        if (phase !== "ready" || disposed) return;
        model.position.setFromMatrixPosition(reticle.matrix);
        model.rotation.y = Math.atan2(
          viewer.x - model.position.x,
          viewer.z - model.position.z,
        );
        model.visible = true;
        reticle.visible = false;
        updatePhase("placed");
      },
      rotate() {
        if (phase === "placed" && !disposed) model.rotation.y += Math.PI / 4;
      },
      relocate() {
        if (phase !== "placed" || disposed) return;
        model.visible = false;
        updatePhase("searching");
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
