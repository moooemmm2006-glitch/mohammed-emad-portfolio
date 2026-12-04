/* Hero 3D: a slowly turning hex dumbbell (black rubber, lime band, chrome handle). Pauses off-screen. */
import * as THREE from "./vendor/three.module.min.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";

const host = document.getElementById("hero3d");
if (host) {
  try { init(host); } catch (e) { host.classList.add("no-webgl"); }
}

function init(host) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.35, 7.2);

  const LIME = new THREE.Color("#c9f73a");
  const rubber = new THREE.MeshPhysicalMaterial({ color: "#15171a", roughness: 0.48, metalness: 0.15, clearcoat: 0.35, clearcoatRoughness: 0.5 });
  const chrome = new THREE.MeshStandardMaterial({ color: "#d9dde0", roughness: 0.18, metalness: 1 });
  const lime = new THREE.MeshStandardMaterial({ color: LIME, emissive: LIME, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.1 });
  const steel = new THREE.MeshStandardMaterial({ color: "#2a2e33", roughness: 0.35, metalness: 0.9 });

  const bell = new THREE.Group();
  // handle with a slightly thicker knurled grip
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.3, 48), chrome);
  handle.rotation.z = Math.PI / 2; bell.add(handle);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 1.15, 48, 1, true), steel);
  grip.rotation.z = Math.PI / 2; bell.add(grip);

  function head(side) {
    const g = new THREE.Group();
    const hex = new THREE.CylinderGeometry(0.72, 0.72, 0.62, 6, 1);
    const body = new THREE.Mesh(hex, rubber); g.add(body);
    // bevel caps: thin slightly smaller hex at each face
    [-1, 1].forEach(function (s) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.05, 6), rubber);
      cap.position.y = s * 0.335; if (s < 0) cap.rotation.x = Math.PI; g.add(cap);
    });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.735, 0.735, 0.07, 6), lime);
    band.position.y = side * 0.17; g.add(band);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.7, 32), chrome);
    g.add(hub);
    g.rotation.z = Math.PI / 2;
    g.position.x = side * 1.38;
    return g;
  }
  bell.add(head(-1), head(1));
  bell.rotation.set(0.35, -0.6, 0.42);

  const rig = new THREE.Group(); rig.add(bell); scene.add(rig);

  const key = new THREE.DirectionalLight("#ffffff", 1.6); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(LIME, 3.2); rim.position.set(-4, 1.5, -3); scene.add(rim);
  const under = new THREE.PointLight(LIME, 6, 6, 2); under.position.set(0, -2.2, 0.8); scene.add(under);
  scene.add(new THREE.AmbientLight("#ffffff", 0.15));

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < 0.9 ? 8.6 : 7.2;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener("pointermove", function (e) {
    tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  let visible = true, raf = 0;
  const clock = new THREE.Clock();
  function frame() {
    const t = clock.getElapsedTime();
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    bell.rotation.y = -0.6 + t * 0.22;
    rig.position.y = Math.sin(t * 0.9) * 0.08;
    rig.rotation.x = my * 0.12; rig.rotation.y = mx * 0.2;
    renderer.render(scene, camera);
    if (visible && !reduce) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(function (ents) {
    visible = ents[0].isIntersecting;
    cancelAnimationFrame(raf);
    if (visible) raf = requestAnimationFrame(frame);
  }).observe(host);
  frame();
  host.classList.add("ready");
}
