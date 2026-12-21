import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export function iris(el) {
  const r = new T.WebGLRenderer({ alpha: true, antialias: true, canvas: el });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 80);
  camera.position.z = 10;
  const g = new T.Group();
  scene.add(g, new T.HemisphereLight(0xfffbfa, 0xb290ac, 1.6));
  for (const [x, y, z, p] of [
    [-4, 6, 5, 2.3],
    [3, 1, -4, 3],
    [2, -3, 3, 0.65],
  ]) {
    const l = new T.DirectionalLight(0xfff4ea, p);
    l.position.set(x, y, z);
    scene.add(l);
  }
  const blade = new RoundedBoxGeometry(0.19, 1.72, 1.19, 5, 0.094);
  const colors = [
    "#ff885b",
    "#ffc58c",
    "#ffa394",
    "#ee97b9",
    "#b5a0e4",
    "#96cbd1",
    "#f4dcb8",
    "#ff885b",
  ].map((c) => new T.Color(c));
  const blades = Array.from({ length: 68 }, (_, i) => {
    const j = (i / 68) * 7;
    const m = new T.Mesh(
      blade,
      new T.MeshStandardMaterial({
        color: colors[Math.floor(j)].clone().lerp(colors[Math.ceil(j)], j % 1),
        roughness: 0.36,
      }),
    );
    g.add(m);
    return m;
  });
  const pebble = new T.IcosahedronGeometry(0.1, 0);
  const stones = Array.from({ length: 17 }, (_, i) => {
    const m = new T.Mesh(
      pebble,
      new T.MeshStandardMaterial({
        color: i % 3 ? "#3d3044" : "#fa9c73",
        flatShading: true,
      }),
    );
    scene.add(m);
    return m;
  });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame,
    x = 0,
    y = 0,
    last = -100;
  const move = (e) => {
    x = e.clientX / innerWidth - 0.5;
    y = e.clientY / innerHeight - 0.5;
  };
  function resize() {
    r.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    r.setSize(el.clientWidth, el.clientHeight, false);
    camera.aspect = el.clientWidth / el.clientHeight;
    camera.updateProjectionMatrix();
  }
  function draw(t) {
    frame = requestAnimationFrame(draw);
    if (t - last < 32 || scrollY > innerHeight * 2.2) return;
    last = t;
    const s = reduce ? 0 : scrollY / innerHeight,
      k = reduce ? 0 : t * 0.00022;
    g.rotation.set(
      0.34 + 0.35 * y + s * 0.66,
      -0.48 + x * 0.3 + s * 1.75,
      0.45 + k * 0.28 + s * 2,
    );
    g.scale.setScalar(1 + 0.25 * Math.sin(s * Math.PI));
    blades.forEach((m, i) => {
      const a = (i / blades.length) * 2 * Math.PI,
        d =
          1.47 +
          0.11 * Math.sin(a * 3 + k) +
          0.35 * Math.sin(s * Math.PI) * Math.sin(7 * a);
      m.position.set(
        d * Math.cos(a),
        d * Math.sin(a),
        0.38 * Math.sin(2 * a + k),
      );
      m.rotation.set(
        0.2 * Math.cos(a + k),
        a * 1.5 + k * 0.45,
        a - Math.PI / 2,
        "ZXY",
      );
    });
    stones.forEach((m, i) => {
      const a = i * 2.4 + k * 0.12,
        d = 2.45 + 0.32 * Math.sin(i * 5);
      m.position.set(d * Math.cos(a), d * Math.sin(a), Math.sin(i) * 0.8);
      m.rotation.set(a, k + i, a);
      m.scale.setScalar(0.24 + (i % 5) * 0.19);
    });
    r.render(scene, camera);
  }
  if (!reduce) window.addEventListener("pointermove", move);
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  resize();
  draw(0);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", move);
    ro.disconnect();
    blade.dispose();
    pebble.dispose();
    [...blades, ...stones].forEach((m) => m.material.dispose());
    r.dispose();
  };
}
