import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createKit } from "./kit";
import { SEED_TYPES } from "./seeds";

// What can appear, how often, and in which depth layers.
const CATALOG = [
  { kind: "roundBale", weight: 3, layers: ["fore", "mid"], size: 1 },
  { kind: "squareBale", weight: 3, layers: ["fore", "mid"], size: 1 },
  { kind: "alfalfaBale", weight: 2, layers: ["fore", "mid"], size: 1 },
  { kind: "cottonBoll", weight: 3, layers: ["fore", "mid", "back"], size: 0.8 },
  { kind: "seedBowl", weight: 3, layers: ["fore", "mid"], size: 0.9, variants: SEED_TYPES },
  { kind: "cornCob", weight: 2, layers: ["fore", "mid", "back"], size: 0.85 },
  { kind: "wheatBundle", weight: 2, layers: ["fore", "mid"], size: 1.05 },
  { kind: "wheatSprig", weight: 2, layers: ["mid", "back"], size: 0.9 },
  { kind: "seedSpray", weight: 4, layers: ["mid", "back"], size: 0.8, variants: SEED_TYPES },
  { kind: "leaf", weight: 3, layers: ["fore", "mid", "back"], size: 0.5 },
];

// Three depth layers. `z` is the range an object travels through (far → near),
// `duration` in seconds — a longer trip reads as slower movement.
const LAYERS = {
  back: { z: [-13, -7], scale: [1.3, 1.8], duration: [30, 42], opacity: 0.8, spin: 0.5, cap: [7, 3] },
  mid: { z: [-7.5, -2.5], scale: [0.9, 1.2], duration: [22, 30], opacity: 1, spin: 0.85, cap: [8, 4] },
  fore: { z: [-3.5, 1.2], scale: [0.8, 1.05], duration: [16, 22], opacity: 1, spin: 1.15, cap: [4, 2] },
};

const CAMERA_Z = 10;
const FOV = 34;
const between = (a, b) => a + Math.random() * (b - a);

function weightedPick(items, weightOf) {
  let roll = Math.random() * items.reduce((sum, item) => sum + weightOf(item), 0);
  for (const item of items) {
    roll -= weightOf(item);
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}

function createStage({ gl, blurCanvas, compact, still }) {
  const renderer = new THREE.WebGLRenderer({ canvas: gl, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !compact;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const kit = createKit({ textureSize: compact ? 256 : 512 });
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  // Soft golden sun from the upper left, cool sky fill from the right.
  function lit(scene, shadows) {
    scene.environment = environment;
    scene.environmentIntensity = 0.55;
    scene.add(new THREE.HemisphereLight(0xfff8e6, 0xb7d9a2, 0.85));
    const sun = new THREE.DirectionalLight(0xffe2a8, 3.1);
    sun.position.set(-7, 9, 6);
    if (shadows) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.radius = 6;
      sun.shadow.bias = -0.0008;
      sun.shadow.normalBias = 0.05;
      Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 40 });
    }
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xd8f1ff, 0.9);
    fill.position.set(7, 3, -4);
    scene.add(fill);
    return scene;
  }
  const backScene = lit(new THREE.Scene(), false);
  const frontScene = lit(new THREE.Scene(), !compact);
  // Distance haze: things arriving from the back emerge out of the white.
  backScene.fog = new THREE.Fog(0xf6faf2, 17, 44);
  frontScene.fog = new THREE.Fog(0xf6faf2, 14, 40);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.set(0, 0, CAMERA_Z);

  // The floor only shows the shadows that fall on it.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 40),
    new THREE.ShadowMaterial({ color: 0x4b6b3c, opacity: 0.16 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  frontScene.add(floor);

  const blur = blurCanvas.getContext("2d");
  const view = { width: 1, height: 1, aspect: 1, band: [0.02, 0.56], rows: [0.16, 0.9] };
  const halfHeightAt = (z) => (CAMERA_Z - z) * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  // Screen-space (u, v in 0..1) → world position at depth z.
  const place = (u, v, z, target) => {
    const h = halfHeightAt(z);
    return target.set((u * 2 - 1) * h * view.aspect, (v * 2 - 1) * h, z);
  };

  function resize(width, height) {
    view.width = width;
    view.height = height;
    view.aspect = width / height;
    // Wide screens keep the left half for the objects; narrow ones use the full width.
    view.band = view.aspect > 1.25 ? [0.03, 0.45] : [0.04, 0.96];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2));
    renderer.setSize(width, height, false);
    blurCanvas.width = Math.max(1, Math.round(width / 2));
    blurCanvas.height = Math.max(1, Math.round(height / 2));
    camera.aspect = view.aspect;
    camera.updateProjectionMatrix();
    floor.position.y = -halfHeightAt(0) * 0.94;
    if (!opened) open();
    render();
  }

  // ---- object pool -------------------------------------------------------------------
  const pool = new Map();
  const active = new Set();
  const acquire = (kind, variant) => {
    const key = `${kind}:${variant ?? ""}`;
    const spare = pool.get(key);
    return spare?.length ? spare.pop() : kit.make(kind, variant);
  };
  const release = (flight) => {
    active.delete(flight);
    flight.object.removeFromParent();
    const { kind, variant } = flight.object.userData;
    const key = `${kind}:${variant ?? ""}`;
    if (!pool.has(key)) pool.set(key, []);
    pool.get(key).push(flight.object);
  };

  // Five lanes across the band, kept separately for each layer: a new object takes the lane
  // its own layer has left quiet longest, so large things do not pile up in one spot.
  const laneSets = Object.fromEntries(
    Object.keys(LAYERS).map((name) => [name, [0, 1, 2, 3, 4].map((index) => ({ index, lastUsed: -Math.random() }))]),
  );
  let clock = 0;
  const laneU = (lane) => {
    const [from, to] = view.band;
    return from + ((lane.index + between(0.15, 0.85)) / 5) * (to - from);
  };
  const nextLane = (layerName, avoid) => {
    const ordered = [...laneSets[layerName]].sort((a, b) => a.lastUsed - b.lastUsed).filter((lane) => lane !== avoid);
    const lane = ordered[Math.random() < 0.75 ? 0 : 1];
    lane.lastUsed = ++clock;
    return lane;
  };

  let lastKind = null;

  function launch(progress = 0) {
    const counts = { back: 0, mid: 0, fore: 0 };
    for (const flight of active) counts[flight.layerName]++;
    const room = (name) => LAYERS[name].cap[compact ? 1 : 0] - counts[name];

    // Never the same thing twice in a row, and only into a layer that still has room —
    // the emptier the layer, the more likely it is chosen.
    const candidates = CATALOG.filter((item) => item.kind !== lastKind && item.layers.some((name) => room(name) > 0));
    if (!candidates.length) return;
    const entry = weightedPick(candidates, (item) => item.weight);
    lastKind = entry.kind;
    const layerName = weightedPick(entry.layers.filter((name) => room(name) > 0), room);
    const layer = LAYERS[layerName];
    const variant = entry.variants ? entry.variants[Math.floor(Math.random() * entry.variants.length)] : undefined;
    const object = acquire(entry.kind, variant);

    const startLane = nextLane(layerName);
    const endLane = nextLane(layerName, startLane);
    const [rowLow, rowHigh] = view.rows;
    const [zFar, zNear] = layer.z;
    const start = place(laneU(startLane), between(rowLow, rowHigh), zFar - between(0, 2), new THREE.Vector3());
    const end = place(laneU(endLane), between(rowLow, rowHigh), zNear + between(-1, 0.6), new THREE.Vector3());
    // The curve bows through a third point that also stays inside the band.
    const bend = place(
      laneU(nextLane(layerName, endLane)),
      between(rowLow, rowHigh),
      (start.z + end.z) / 2 + between(-1, 1),
      new THREE.Vector3(),
    );

    const size = entry.size * between(layer.scale[0], layer.scale[1]) * (view.aspect > 1.25 ? 1 : 0.62);
    const duration = between(layer.duration[0], layer.duration[1]);
    const flight = {
      object,
      layerName,
      path: { t: 0 },
      look: { opacity: 0, scale: size * between(0.7, 0.95) },
      bob: { phase: between(0, 6.3), speed: between(0.5, 1.1), reach: between(0.05, 0.16) },
      start,
      bend,
      end,
      maxOpacity: layer.opacity,
    };

    object.rotation.set(between(0, 6.3), between(0, 6.3), between(0, 6.3));
    const turn = () => between(0.5, 1.6) * layer.spin * (Math.random() < 0.5 ? -1 : 1);

    // One timeline per object: path, turn, scale and fade all run on their own clocks.
    flight.timeline = gsap
      .timeline({ onComplete: () => release(flight) })
      .to(flight.path, { t: 1, duration, ease: "sine.inOut" }, 0)
      .to(object.rotation, { x: `+=${turn()}`, y: `+=${turn() * 1.4}`, z: `+=${turn() * 0.7}`, duration, ease: "none" }, 0)
      .to(flight.look, { scale: size * between(1, 1.25), duration, ease: "sine.inOut" }, 0)
      .to(flight.look, { opacity: 1, duration: duration * 0.13, ease: "sine.out" }, 0)
      .to(flight.look, { opacity: 0, duration: duration * 0.16, ease: "sine.in" }, duration * 0.84);

    (layerName === "back" ? backScene : frontScene).add(object);
    active.add(flight);
    if (progress) flight.timeline.progress(progress);
    if (still) flight.timeline.pause();
  }

  function pose(time) {
    for (const flight of active) {
      const { object, path, look, bob, start, bend, end } = flight;
      const t = path.t;
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const c = t * t;
      object.position.set(
        a * start.x + b * bend.x + c * end.x,
        a * start.y + b * bend.y + c * end.y + Math.sin(time * bob.speed + bob.phase) * bob.reach,
        a * start.z + b * bend.z + c * end.z,
      );
      object.scale.setScalar(look.scale);
      const opacity = look.opacity * flight.maxOpacity;
      for (const material of object.userData.materials) material.opacity = opacity;
    }
  }

  function render(time = 0) {
    pose(time);
    // Background layer first: it is copied to a soft, half-resolution canvas behind the sharp one.
    renderer.render(backScene, camera);
    blur.clearRect(0, 0, blurCanvas.width, blurCanvas.height);
    blur.drawImage(gl, 0, 0, blurCanvas.width, blurCanvas.height);
    renderer.render(frontScene, camera);
  }

  // ---- independent arrivals -----------------------------------------------------------
  let spawner = null;
  const scheduleNext = () => {
    spawner = gsap.delayedCall(between(1, 3) * (compact ? 1.5 : 1), () => {
      launch();
      scheduleNext();
    });
  };

  // Open on a scene already in motion: each object starts somewhere along its own journey.
  // Called once the stage knows its size, so the first objects land inside the band too.
  let opened = false;
  function open() {
    opened = true;
    const opening = compact ? 7 : 15;
    for (let i = 0; i < opening; i++) launch(still ? between(0.3, 0.7) : between(0.12, 0.78));
  }

  let frame = 0;
  let running = false;
  const tick = (now) => {
    render(now / 1000);
    frame = requestAnimationFrame(tick);
  };
  function setRunning(next) {
    if (still || next === running) return;
    running = next;
    for (const flight of active) flight.timeline.paused(!next);
    if (next) {
      scheduleNext();
      frame = requestAnimationFrame(tick);
    } else {
      spawner?.kill();
      cancelAnimationFrame(frame);
    }
  }

  function dispose() {
    setRunning(false);
    cancelAnimationFrame(frame);
    spawner?.kill();
    for (const flight of active) flight.timeline.kill();
    active.clear();
    pool.clear();
    kit.dispose();
    floor.geometry.dispose();
    floor.material.dispose();
    environment.dispose();
    renderer.dispose();
  }

  return { resize, setRunning, dispose };
}

/**
 * The live 3D half of the hero: agricultural objects drifting through three depth layers.
 * It runs only while on screen and in a visible tab, and holds a single still frame for
 * visitors who prefer reduced motion.
 */
export default function HeroStage3D({ onUnavailable }) {
  const wrapRef = useRef(null);
  const glRef = useRef(null);
  const blurRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Phones, tablets and very small machines get a lighter scene.
    const compact = window.matchMedia("(max-width: 1023px)").matches || (navigator.hardwareConcurrency || 8) <= 2;

    let stage;
    try {
      stage = createStage({ gl: glRef.current, blurCanvas: blurRef.current, compact, still });
    } catch (error) {
      // No WebGL (or it failed to start): the hero falls back to a still image.
      console.warn("3D hero unavailable:", error);
      onUnavailable?.();
      return undefined;
    }

    const fit = () => stage.resize(wrap.clientWidth, wrap.clientHeight);
    fit();
    setReady(true);
    const sizes = new ResizeObserver(fit);
    sizes.observe(wrap);

    let onScreen = true;
    const sync = () => stage.setRunning(onScreen && !document.hidden);
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    watcher.observe(wrap);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      sizes.disconnect();
      watcher.disconnect();
      document.removeEventListener("visibilitychange", sync);
      stage.dispose();
    };
  }, [onUnavailable]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
    >
      <canvas ref={blurRef} className="absolute inset-0 h-full w-full blur-[2.5px]" />
      <canvas ref={glRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
