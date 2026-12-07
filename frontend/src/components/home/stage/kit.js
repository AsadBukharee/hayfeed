// Procedural 3D models for the hero stage: hay, grain, cotton, corn, seed bowls and leaves.
// One kit owns every geometry, texture and material it creates, so `dispose()` frees them all.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { SEEDS } from "./seeds";

const HAY = {
  golden: { h: 38, s: 60, l: 52 },
  straw: { h: 44, s: 62, l: 60 },
  alfalfa: { h: 78, s: 40, l: 40, hVar: 14 },
};

export function createKit({ textureSize = 512, seed = 11 } = {}) {
  const owned = new Set();
  const own = (thing) => {
    owned.add(thing);
    return thing;
  };

  let state = seed;
  const rnd = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  const rr = (a, b) => a + (b - a) * rnd();
  const hsl = (h, s, l) => `hsl(${h} ${s}% ${Math.max(0, Math.min(100, l))}%)`;

  // ---- textures -------------------------------------------------------------------------
  function canvasTexture(draw, { repeat = [1, 1], color = true, size = textureSize } = {}) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    draw(canvas.getContext("2d"), size);
    const texture = own(new THREE.CanvasTexture(canvas));
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
    texture.anisotropy = 4;
    return texture;
  }

  function bumpOf(texture) {
    const source = texture.image;
    return canvasTexture(
      (g) => {
        g.filter = "grayscale(1) contrast(1.6)";
        g.drawImage(source, 0, 0);
      },
      { repeat: [texture.repeat.x, texture.repeat.y], color: false, size: source.width },
    );
  }

  // Dry stalks packed together: dark gaps underneath, bright fibres on top.
  function strawTexture({ h, s, l, hVar = 7 }, { rings = false, repeat = [2, 1] } = {}) {
    return canvasTexture((g, S) => {
      g.fillStyle = hsl(h - 6, s - 8, l - 22);
      g.fillRect(0, 0, S, S);
      g.lineCap = "round";
      const k = S / 1024;
      const n = 6800;
      for (let i = 0; i < n; i++) {
        const shade = rnd();
        g.strokeStyle = hsl(h + rr(-hVar, hVar), s + rr(-14, 8), shade < 0.2 ? l - rr(18, 30) : l + rr(-10, 20));
        g.globalAlpha = rr(0.5, 1);
        g.lineWidth = rr(1.4, 3.6) * k;
        g.beginPath();
        if (rings) {
          const r = Math.sqrt(rnd()) * (S / 2);
          const a = rnd() * Math.PI * 2;
          if (rnd() < 0.16) {
            const b = a + rr(0.9, 2.2);
            const len = rr(20, 80) * k;
            g.moveTo(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r);
            g.lineTo(S / 2 + Math.cos(a) * r + Math.cos(b) * len, S / 2 + Math.sin(a) * r + Math.sin(b) * len);
          } else {
            g.arc(S / 2, S / 2, Math.max(1, r + rr(-3, 3)), a, a + rr(0.06, 0.32) * (60 / (r / k + 40)) + 0.05);
          }
        } else {
          const x = rnd() * S;
          const y = rnd() * S;
          const a = rr(-0.3, 0.3) + (rnd() < 0.08 ? rr(-1.3, 1.3) : 0);
          const len = rr(30, 120) * k;
          for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
            g.moveTo(x + ox, y + oy);
            g.lineTo(x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len);
          }
        }
        g.stroke();
      }
      g.globalAlpha = 1;
      if (rings) {
        const core = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.2);
        core.addColorStop(0, "rgba(40,24,6,0.5)");
        core.addColorStop(1, "rgba(40,24,6,0)");
        g.fillStyle = core;
        g.fillRect(0, 0, S, S);
      }
    }, { repeat });
  }

  const woodTexture = () =>
    canvasTexture((g, S) => {
      g.fillStyle = "#a9713c";
      g.fillRect(0, 0, S, S);
      for (let i = 0; i < 260; i++) {
        g.strokeStyle = hsl(26 + rr(-4, 6), 48 + rr(-10, 10), 34 + rr(-12, 16));
        g.globalAlpha = rr(0.25, 0.7);
        g.lineWidth = rr(1, 5);
        const y = rnd() * S;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(S * 0.3, y + rr(-14, 14), S * 0.7, y + rr(-14, 14), S, y);
        g.stroke();
      }
      g.globalAlpha = 1;
    }, { repeat: [2, 1] });

  const fluffTexture = () =>
    canvasTexture((g, S) => {
      g.fillStyle = "#808080";
      g.fillRect(0, 0, S, S);
      for (let i = 0; i < 1400; i++) {
        const v = Math.round(rr(70, 190));
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.globalAlpha = 0.35;
        g.beginPath();
        g.arc(rnd() * S, rnd() * S, rr(3, 16), 0, Math.PI * 2);
        g.fill();
      }
    }, { color: false, size: 256, repeat: [2, 2] });

  const leafTexture = () =>
    canvasTexture((g, S) => {
      const base = g.createLinearGradient(0, 0, S, 0);
      base.addColorStop(0, "#3f8f3a");
      base.addColorStop(0.5, "#6bb24a");
      base.addColorStop(1, "#3f8f3a");
      g.fillStyle = base;
      g.fillRect(0, 0, S, S);
      g.strokeStyle = "rgba(214,240,170,0.75)";
      g.lineWidth = S / 90;
      g.beginPath();
      g.moveTo(S / 2, 0);
      g.lineTo(S / 2, S);
      g.stroke();
      g.lineWidth = S / 220;
      g.strokeStyle = "rgba(200,232,160,0.5)";
      for (let i = 1; i < 12; i++) {
        const y = (i / 12) * S;
        for (const dir of [-1, 1]) {
          g.beginPath();
          g.moveTo(S / 2, y);
          g.quadraticCurveTo(S / 2 + dir * S * 0.2, y - S * 0.05, S / 2 + dir * S * 0.48, y - S * 0.16);
          g.stroke();
        }
      }
    }, { size: 256 });

  // ---- shared resources (built on first use) ---------------------------------------------
  const cache = new Map();
  const once = (key, build) => {
    if (!cache.has(key)) cache.set(key, build());
    return cache.get(key);
  };
  const geo = (key, build) => once(`g:${key}`, () => own(build()));

  const hayTextures = (name, rings) =>
    once(`hay:${name}:${rings}`, () => {
      const map = strawTexture(HAY[name], { rings, repeat: rings ? [1, 1] : [2, 1] });
      return { map, bumpMap: bumpOf(map) };
    });

  // Materials are per object so each one can fade on its own timeline.
  const mat = (params, Type = THREE.MeshStandardMaterial) => own(new Type({ transparent: true, ...params }));
  const hayMaterial = (name, rings = false, repeat) => {
    const { map, bumpMap } = hayTextures(name, rings);
    const material = mat({ map, bumpMap, bumpScale: 3.4, roughness: 0.9 });
    if (repeat) material.userData.repeat = repeat;
    return material;
  };

  const mesh = (geometry, material, shadow = true) => {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = shadow;
    return m;
  };

  function latheArc(points, segments) {
    const g = new THREE.LatheGeometry(points, segments);
    const lengths = [0];
    for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]));
    const uv = g.attributes.uv;
    for (let i = 0; i <= segments; i++) {
      for (let j = 0; j < points.length; j++) uv.setY(i * points.length + j, lengths[j] / lengths[lengths.length - 1]);
    }
    return g;
  }

  // Loose stalks that break the clean silhouette of a bale.
  function strayStalks(count, place, color) {
    const geometry = geo("stalk", () => new THREE.CylinderGeometry(0.006, 0.004, 1, 4));
    const inst = own(new THREE.InstancedMesh(geometry, mat({ color, roughness: 0.85 }), count));
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3();
    const dir = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      place(pos, dir);
      q.setFromUnitVectors(up, dir.normalize());
      const len = rr(0.1, 0.3);
      pos.addScaledVector(dir, len * 0.35);
      m.compose(pos, q, new THREE.Vector3(1, len, 1));
      inst.setMatrixAt(i, m);
    }
    return inst;
  }

  // ---- models (each roughly fits a unit sphere) ------------------------------------------
  function roundBale(palette = "golden") {
    const r = 0.74;
    const w = 1.02;
    const bevel = 0.09;
    const group = new THREE.Group();
    const side = geo("bale-side", () => {
      const pts = [new THREE.Vector2(r - bevel * 1.2, -w / 2)];
      for (let i = 0; i <= 6; i++) {
        const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
        pts.push(new THREE.Vector2(r - bevel + Math.cos(a) * bevel, -w / 2 + bevel + Math.sin(a) * bevel));
      }
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * (Math.PI / 2);
        pts.push(new THREE.Vector2(r - bevel + Math.cos(a) * bevel, w / 2 - bevel + Math.sin(a) * bevel));
      }
      pts.push(new THREE.Vector2(r - bevel * 1.2, w / 2));
      const g = latheArc(pts, 56);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 2);
      return g;
    });
    group.add(mesh(side, hayMaterial(palette)));
    const capGeo = geo("bale-cap", () => new THREE.CircleGeometry(r - bevel * 1.15, 56));
    const capMat = hayMaterial(palette, true);
    for (const s of [-1, 1]) {
      const cap = mesh(capGeo, capMat);
      cap.rotation.x = (-s * Math.PI) / 2;
      cap.position.y = (s * w) / 2;
      group.add(cap);
    }
    const p = HAY[palette];
    group.add(
      strayStalks(
        110,
        (pos, dir) => {
          const a = rnd() * Math.PI * 2;
          if (rnd() < 0.7) {
            pos.set(Math.cos(a) * r, rr(-w / 2, w / 2), Math.sin(a) * r);
            dir.set(Math.cos(a) + rr(-0.9, 0.9), rr(-0.9, 0.9), Math.sin(a) + rr(-0.9, 0.9));
          } else {
            const d = Math.sqrt(rnd()) * r * 0.95;
            const s = rnd() < 0.5 ? -1 : 1;
            pos.set(Math.cos(a) * d, (s * w) / 2, Math.sin(a) * d);
            dir.set(rr(-0.8, 0.8), s, rr(-0.8, 0.8));
          }
        },
        new THREE.Color().setHSL(p.h / 360, p.s / 100, (p.l + 8) / 100),
      ),
    );
    group.rotation.z = Math.PI / 2;
    const root = new THREE.Group();
    root.add(group);
    return root;
  }

  function squareBale(palette = "golden", twine = "#d9cdb0") {
    const L = 1.5;
    const H = 0.66;
    const D = 0.76;
    const root = new THREE.Group();
    root.add(mesh(geo("sq-body", () => new RoundedBoxGeometry(L, H, D, 5, 0.07)), hayMaterial(palette)));
    const band = geo("sq-twine", () => new RoundedBoxGeometry(0.03, H + 0.012, D + 0.012, 2, 0.012));
    const twineMat = mat({ color: twine, roughness: 0.6 });
    for (const x of [-L * 0.25, L * 0.25]) {
      const t = mesh(band, twineMat);
      t.position.x = x;
      root.add(t);
    }
    const p = HAY[palette];
    root.add(
      strayStalks(
        90,
        (pos, dir) => {
          const face = Math.floor(rnd() * 3);
          const s = rnd() < 0.5 ? -1 : 1;
          pos.set(rr(-L / 2, L / 2), rr(-H / 2, H / 2), rr(-D / 2, D / 2));
          dir.set(rr(-0.8, 0.8), rr(-0.8, 0.8), rr(-0.8, 0.8));
          if (face === 0) { pos.x = (s * L) / 2; dir.x = s; }
          else if (face === 1) { pos.y = (s * H) / 2; dir.y = s; }
          else { pos.z = (s * D) / 2; dir.z = s; }
        },
        new THREE.Color().setHSL(p.h / 360, p.s / 100, (p.l + 6) / 100),
      ),
    );
    return root;
  }

  function wheatEar(material, grainGeo, awnGeo) {
    const head = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      for (const side of [-1, 1, 0]) {
        const grain = mesh(grainGeo, material);
        const y = i * 0.075 + (side === 0 ? 0.035 : 0);
        const spread = side === 0 ? 0 : 0.052 * (1 - i / 13);
        grain.position.set(side * spread, y, side === 0 ? 0.04 : 0);
        grain.rotation.z = -side * 0.35;
        head.add(grain);
        const awn = mesh(awnGeo, material, false);
        awn.position.set(side * (spread + 0.045), y + 0.17, side === 0 ? 0.055 : 0);
        awn.rotation.z = -side * 0.26;
        head.add(awn);
      }
    }
    return head;
  }

  function wheatStalk(material, height = 1.5, lean = 0.12) {
    const group = new THREE.Group();
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * 0.2, height * 0.6, 0),
      new THREE.Vector3(lean, height, 0),
    );
    group.add(mesh(own(new THREE.TubeGeometry(curve, 10, 0.014, 5)), material));
    const grainGeo = geo("grain", () => new THREE.SphereGeometry(0.05, 8, 6).scale(0.75, 1.7, 0.75));
    const awnGeo = geo("awn", () => new THREE.CylinderGeometry(0.003, 0.005, 0.3, 3));
    const head = wheatEar(material, grainGeo, awnGeo);
    head.position.copy(curve.getPoint(1));
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangent(1));
    group.add(head);
    return group;
  }

  function wheatBundle() {
    const root = new THREE.Group();
    const material = mat({ color: "#d99a2b", roughness: 0.55 });
    const inner = new THREE.Group();
    for (let i = 0; i < 11; i++) {
      const stalk = wheatStalk(material, rr(1.5, 1.85), rr(0.05, 0.3));
      const a = (i / 11) * Math.PI * 2;
      stalk.position.set(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05);
      stalk.rotation.y = -a + Math.PI;
      inner.add(stalk);
    }
    const tie = mesh(geo("tie", () => new THREE.TorusGeometry(0.085, 0.022, 6, 20)), mat({ color: "#a8743a", roughness: 0.7 }));
    tie.rotation.x = Math.PI / 2;
    tie.position.y = 0.62;
    inner.add(tie);
    inner.position.y = -1;
    root.add(inner);
    return root;
  }

  function wheatSprig() {
    const root = new THREE.Group();
    const stalk = wheatStalk(mat({ color: "#d99a2b", roughness: 0.55 }), 1.2, 0.2);
    stalk.position.y = -0.85;
    root.add(stalk);
    return root;
  }

  function leaf(scale = 1, material) {
    const geometry = geo("leaf", () => {
      const g = new THREE.PlaneGeometry(0.62, 1.5, 6, 14);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const t = (y + 0.75) / 1.5;
        const width = Math.sin(Math.PI * Math.pow(t, 0.75)) ** 0.85;
        const nx = x * width;
        pos.setXYZ(i, nx, y, -nx * nx * 1.1 + Math.sin(t * Math.PI) * 0.14 - 0.07);
      }
      g.computeVertexNormals();
      return g;
    });
    const root = new THREE.Group();
    const blade = mesh(
      geometry,
      material ?? mat({ map: once("leaf-map", leafTexture), roughness: 0.42, side: THREE.DoubleSide }),
    );
    blade.scale.setScalar(scale);
    root.add(blade);
    return root;
  }

  function cornCob() {
    const root = new THREE.Group();
    const inner = new THREE.Group();
    const rows = 14;
    const perRow = 22;
    const kernelGeo = geo("kernel", () => new THREE.SphereGeometry(1, 7, 5));
    const kernels = own(new THREE.InstancedMesh(kernelGeo, mat({ color: "#f4b21f", roughness: 0.28 }), rows * perRow));
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const color = new THREE.Color();
    let n = 0;
    for (let j = 0; j < perRow; j++) {
      const t = j / (perRow - 1);
      const y = -0.72 + t * 1.44;
      const radius = 0.25 * Math.sin(Math.PI * (0.12 + t * 0.8)) ** 0.5 * (1 - t * 0.28);
      for (let i = 0; i < rows; i++) {
        const a = ((i + (j % 2) * 0.5) / rows) * Math.PI * 2;
        e.set(0, -a, 0);
        q.setFromEuler(e);
        const size = (radius * Math.PI * 2) / rows / 2;
        m.compose(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius), q, new THREE.Vector3(0.05, 0.04, size * 1.12));
        kernels.setMatrixAt(n, m);
        kernels.setColorAt(n++, color.setHSL(rr(0.11, 0.135), rr(0.85, 0.95), rr(0.5, 0.6)));
      }
    }
    kernels.castShadow = true;
    inner.add(kernels);
    inner.add(mesh(geo("cob-core", () => new THREE.CapsuleGeometry(0.19, 1.1, 4, 12)), mat({ color: "#e0a019", roughness: 0.6 })));
    const huskMat = mat({ color: "#c9d38a", roughness: 0.6, side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) {
      const husk = leaf(0.95, huskMat).children[0];
      const holder = new THREE.Group();
      husk.position.set(0, -0.35, 0.3);
      husk.rotation.x = 0.55;
      holder.add(husk);
      holder.rotation.y = (i / 3) * Math.PI * 2 + 0.4;
      holder.position.y = -0.55;
      inner.add(holder);
    }
    inner.rotation.z = -0.5;
    root.add(inner);
    return root;
  }

  function cottonBoll() {
    const root = new THREE.Group();
    const lobeGeo = geo("lobe", () => {
      const g = new THREE.SphereGeometry(0.34, 20, 14);
      const pos = g.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const k = 1 + Math.sin(v.x * 17) * Math.sin(v.y * 15 + 1) * Math.sin(v.z * 16 + 2) * 0.09 + Math.sin(v.x * 7 + v.z * 9) * 0.05;
        pos.setXYZ(i, v.x * k, v.y * k, v.z * k);
      }
      g.computeVertexNormals();
      return g;
    });
    const fluff = mat({ color: "#ffffff", roughness: 1, bumpMap: once("fluff", fluffTexture), bumpScale: 2.5 }, THREE.MeshStandardMaterial);
    const lobes = [[0, 0.3, 0, 1.05], [0.3, 0.08, 0.12, 1], [-0.28, 0.08, 0.16, 1], [0.05, 0.06, -0.3, 0.98], [-0.02, -0.02, 0.3, 0.9]];
    for (const [x, y, z, s] of lobes) {
      const lobe = mesh(lobeGeo, fluff);
      lobe.position.set(x, y, z);
      lobe.scale.setScalar(s);
      lobe.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3));
      root.add(lobe);
    }
    const bractGeo = geo("bract", () => new THREE.ConeGeometry(0.17, 0.5, 5, 1).scale(1, 1, 0.28));
    const brown = mat({ color: "#7a4a25", roughness: 0.85 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const bract = mesh(bractGeo, brown);
      bract.position.set(Math.cos(a) * 0.3, -0.22, Math.sin(a) * 0.3);
      bract.rotation.set(0, -a + Math.PI / 2, 0);
      bract.rotateX(Math.PI - 1.05);
      root.add(bract);
    }
    const stem = mesh(geo("stem", () => new THREE.CylinderGeometry(0.03, 0.045, 0.6, 6)), brown);
    stem.position.set(0.05, -0.6, 0);
    stem.rotation.z = 0.18;
    root.add(stem);
    return root;
  }

  const seedGeometry = (type) =>
    geo(`seed:${type}`, () => {
      const [x, y, z] = SEEDS[type].scale;
      const g = type === "peanut" ? new THREE.CapsuleGeometry(0.5, 0.7, 3, 8) : new THREE.SphereGeometry(1, 8, 6);
      return g.scale(type === "peanut" ? 1 : x, type === "peanut" ? 1 : y, type === "peanut" ? 1 : z);
    });

  function seedInstances(type, count, place, size) {
    const spec = SEEDS[type];
    const inst = own(new THREE.InstancedMesh(seedGeometry(type), mat({ color: "#ffffff", roughness: spec.rough }), count));
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pos = new THREE.Vector3();
    const base = new THREE.Color(spec.color);
    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      place(pos, i);
      e.set(rr(0, 6.3), rr(0, 6.3), rr(0, 6.3));
      q.setFromEuler(e);
      const s = size * rr(0.85, 1.15);
      m.compose(pos, q, new THREE.Vector3(s, s, s));
      inst.setMatrixAt(i, m);
      color.copy(spec.streak && rnd() < 0.12 ? new THREE.Color(spec.streak) : base).offsetHSL(rr(-0.012, 0.012), 0, rr(-0.07, 0.07));
      inst.setColorAt(i, color);
    }
    inst.castShadow = true;
    return inst;
  }

  function seedBowl(type = "wheat") {
    const root = new THREE.Group();
    const bowlGeo = geo("bowl", () => {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * (Math.PI / 2);
        pts.push(new THREE.Vector2(Math.sin(a) * 0.82, -Math.cos(a) * 0.5));
      }
      pts.push(new THREE.Vector2(0.86, 0.03), new THREE.Vector2(0.8, 0.05));
      for (let i = 12; i >= 0; i--) {
        const a = (i / 12) * (Math.PI / 2);
        pts.push(new THREE.Vector2(Math.sin(a) * 0.76, -Math.cos(a) * 0.44));
      }
      return latheArc(pts, 40);
    });
    const wood = once("wood", woodTexture);
    root.add(mesh(bowlGeo, mat({ map: wood, roughness: 0.5, side: THREE.DoubleSide })));
    const size = type === "rice" || type === "wheat" ? 0.085 : type === "peanut" ? 0.09 : 0.078;
    root.add(
      seedInstances(
        type,
        340,
        (pos) => {
          const a = rnd() * Math.PI * 2;
          const d = Math.sqrt(rnd()) * 0.7;
          pos.set(Math.cos(a) * d, -0.02 + (1 - (d / 0.7) ** 2) * 0.2 + rr(-0.03, 0.03), Math.sin(a) * d);
        },
        size,
      ),
    );
    root.rotation.x = 0.5;
    const holder = new THREE.Group();
    holder.add(root);
    return holder;
  }

  // A handful of seeds in the air.
  function seedSpray(type = "corn") {
    const root = new THREE.Group();
    root.add(
      seedInstances(
        type,
        9,
        (pos) => pos.set(rr(-0.8, 0.8), rr(-0.7, 0.7), rr(-0.5, 0.5)),
        type === "rice" || type === "wheat" ? 0.13 : 0.11,
      ),
    );
    return root;
  }

  const builders = {
    roundBale: () => roundBale("golden"),
    squareBale: () => squareBale("golden"),
    alfalfaBale: () => squareBale("alfalfa", "#e8b04a"),
    wheatBundle,
    wheatSprig,
    cornCob,
    cottonBoll,
    leaf: () => leaf(1),
    seedBowl,
    seedSpray,
  };

  function make(kind, variant) {
    const object = builders[kind](variant);
    const materials = new Set();
    object.traverse((node) => {
      if (node.material) materials.add(node.material);
    });
    object.userData = { kind, variant, materials: [...materials] };
    return object;
  }

  function dispose() {
    for (const thing of owned) thing.dispose?.();
    owned.clear();
    cache.clear();
  }

  return { make, dispose, random: rnd };
}
