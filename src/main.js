
import * as THREE from "https://esm.sh/three@0.180.0";
import { OrbitControls } from "https://esm.sh/three@0.180.0/examples/jsm/controls/OrbitControls.js";

// 1. 找到 3D 人體顯示區
const container = document.getElementById("anatomy3d");

if (container) {
  container.innerHTML = "";

  // 2. 建立 3D 場景
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf1f5f9);

  const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / 520,
    0.1,
    100
  );

  camera.position.set(0, 2.5, 8);

  const renderer = new THREE.WebGLRenderer({
    antialias: true
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, 520);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // 3. 加入控制器
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 3;
  controls.maxDistance = 12;
  controls.target.set(0, 1.6, 0);

  // 4. 燈光
  scene.add(new THREE.HemisphereLight(0xffffff, 0x64748b, 2));

  const light = new THREE.DirectionalLight(0xffffff, 2.5);
  light.position.set(4, 7, 5);
  scene.add(light);

  // 5. 人體模型
  const human = new THREE.Group();
  scene.add(human);

  function muscle(x, y, z, sx, sy, sz, color) {
    const geometry = new THREE.SphereGeometry(1, 32, 24);

    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.65
    });

    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    part.scale.set(sx, sy, sz);
    human.add(part);

    return part;
  }

  // 頭部及頸部
  muscle(0, 3.35, 0, 0.32, 0.40, 0.30, 0xd6a58b);
  muscle(0, 2.90, 0, 0.14, 0.22, 0.14, 0xd6a58b);

  // 軀幹
  muscle(0, 2.25, 0, 0.67, 0.78, 0.34, 0xd6a58b);
  muscle(0, 1.55, 0, 0.48, 0.32, 0.30, 0xc68e78);

  // 胸大肌示意
  muscle(-0.29, 2.52, 0.30, 0.30, 0.25, 0.12, 0xa94747);
  muscle(0.29, 2.52, 0.30, 0.30, 0.25, 0.12, 0xa94747);

  // 腹肌示意
  for (let x of [-0.17, 0.17]) {
    for (let y of [2.15, 1.92, 1.69]) {
      muscle(x, y, 0.325, 0.13, 0.095, 0.045, 0xb85b50);
    }
  }

  // 肩膀及手臂
  for (let side of [-1, 1]) {
    muscle(side * 0.72, 2.72, 0, 0.28, 0.28, 0.27, 0xb85b50);

    muscle(side * 0.91, 2.30, 0, 0.20, 0.43, 0xd6a58b);
    muscle(side * 0.96, 2.30, 0.18, 0.14, 0.29, 0xb85b50);

    muscle(side * 0.98, 1.85, 0, 0.15, 0.35, 0xd6a58b);
    muscle(side * 0.98, 1.38, 0, 0.13, 0.14, 0xd6a58b);
  }

  // 大腿及小腿
  for (let side of [-1, 1]) {
    muscle(side * 0.28, 1.02, 0, 0.25, 0.65, 0.26, 0xd6a58b);

    // 股四頭肌示意
    muscle(side * 0.28, 1.10, 0.23, 0.18, 0.43, 0.09, 0xb85b50);

    muscle(side * 0.28, 0.38, 0, 0.17, 0.42, 0.19, 0xd6a58b);

    // 腓腸肌示意
    muscle(side * 0.28, 0.45, 0.14, 0.14, 0.25, 0.10, 0xb85b50);

    // 腳掌
    muscle(side * 0.28, 0.08, 0.13, 0.18, 0.10, 0.32, 0xd6a58b);
  }

  // 6. 地面參考線
  const grid = new THREE.GridHelper(8, 16, 0x94a3b8, 0xcbd5e1);
  grid.position.y = -0.04;
  scene.add(grid);

  // 7. 重設視角
  const reset = document.getElementById("reset3d");

  if (reset) {
    reset.addEventListener("click", () => {
      camera.position.set(0, 2.5, 8);
      controls.target.set(0, 1.6, 0);
      controls.update();
    });
  }

  // 8. 自動調整畫面大小
  function resize() {
    const width = container.clientWidth;
    if (!width) return;

    camera.aspect = width / 520;
    camera.updateProjectionMatrix();
    renderer.setSize(width, 520);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(container);

  // 9. 啟動 3D 動畫
  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }

  animate();
}
