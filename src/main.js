
import * as THREE from "https://esm.sh/three@0.180.0";

import { OrbitControls } from
"https://esm.sh/three@0.180.0/examples/jsm/controls/OrbitControls.js";

import { GLTFLoader } from
"https://esm.sh/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";

import { MeshoptDecoder } from
"https://esm.sh/three@0.180.0/examples/jsm/libs/meshopt_decoder.module.js";

const container = document.getElementById("anatomy3d");

if (container) {

  container.innerHTML = "";

  container.style.width = "100%";
  container.style.height = "520px";
  container.style.position = "relative";
  container.style.background = "#eaf0f5";

  // 1. 建立場景
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeaf0f5);

  // 2. 相機
  const camera = new THREE.PerspectiveCamera(
    40,
    1,
    0.01,
    100
  );

  // 3. 建立 Renderer
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  container.appendChild(renderer.domElement);

  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";

  // 4. 人體旋轉控制
  const controls = new OrbitControls(
    camera,
    renderer.domElement
  );

  controls.enableDamping = true;
  controls.dampingFactor = 0.06;

  controls.enableZoom = true;
  controls.enablePan = true;

  controls.minDistance = 1;
  controls.maxDistance = 12;

  // 5. 燈光
  scene.add(
    new THREE.HemisphereLight(
      0xffffff,
      0x667788,
      2.2
    )
  );

  const mainLight = new THREE.DirectionalLight(
    0xffffff,
    3
  );

  mainLight.position.set(4, 6, 5);
  scene.add(mainLight);

  const fillLight = new THREE.DirectionalLight(
    0xffffff,
    1.5
  );

  fillLight.position.set(-4, 2, 3);
  scene.add(fillLight);

  const backLight = new THREE.DirectionalLight(
    0xffffff,
    2
  );

  backLight.position.set(0, 4, -5);
  scene.add(backLight);

  // 6. 載入狀態
  const loading = document.createElement("div");

  loading.textContent =
    "正在載入完整 3D 人體解剖模型...";

  loading.style.position = "absolute";
  loading.style.top = "15px";
  loading.style.left = "15px";
  loading.style.padding = "10px";
  loading.style.background = "#ffffff";
  loading.style.color = "#123456";
  loading.style.borderRadius = "8px";
  loading.style.zIndex = "2";

  container.appendChild(loading);

  // 7. 載入真正的人體解剖模型
  const loader = new GLTFLoader();

  loader.setMeshoptDecoder(MeshoptDecoder);

  const modelURL =
    "https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/models/anatomy-male.glb";

  let human = null;

  let originalCameraPosition = null;
  let originalTarget = null;

  loader.load(

    modelURL,

    function (gltf) {

      human = gltf.scene;

      scene.add(human);

      // 保留原本模型的材質及顏色
      human.traverse((obj) => {

        if (obj.isMesh) {

          obj.visible = true;
          obj.castShadow = true;
          obj.frustumCulled = false;

          if (obj.material) {
            obj.material.needsUpdate = true;
          }

        }

      });

      // 8. 自動計算人體大小
      const box = new THREE.Box3().setFromObject(human);

      const size = new THREE.Vector3();
      const center = new THREE.Vector3();

      box.getSize(size);
      box.getCenter(center);

      // 將人體置中
      const maxHeight = 2.6;

      const scale = maxHeight / size.y;

      human.scale.setScalar(scale);

      human.position.set(
        -center.x * scale,
        -center.y * scale,
        -center.z * scale
      );

      // 重新計算模型範圍
      const finalBox = new THREE.Box3().setFromObject(human);

      const sphere = finalBox.getBoundingSphere(
        new THREE.Sphere()
      );

      const radius = Math.max(sphere.radius, 0.5);

      // 9. 自動調整鏡頭
      const distance =
        radius /
        Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) *
        1.2;

      controls.target.copy(sphere.center);

      camera.position.set(
        sphere.center.x,
        sphere.center.y,
        sphere.center.z + distance
      );

      camera.near = 0.01;
      camera.far = distance * 10;

      camera.updateProjectionMatrix();

      controls.update();

      originalCameraPosition = camera.position.clone();
      originalTarget = controls.target.clone();

      // =================================
      // 3D 人體肌肉點擊互動系統
      // =================================

      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2();

      let selectedMesh = null;
      let originalMaterial = null;

      // 建立肌肉資料顯示面板
      const infoPanel = document.createElement("div");

      infoPanel.style.cssText = `
        position:absolute;
        top:15px;
        right:15px;
        width:230px;
        max-width:45%;
        padding:15px;
        background:white;
        border-radius:12px;
        box-shadow:0 3px 15px #0002;
        z-index:5;
        color:#243447;
        font-size:14px;
      `;

      infoPanel.innerHTML = `
        <h3 style="margin:0 0 10px;color:#b45353">
          Muscle Explorer
        </h3>
        <p>請用滑鼠點擊人體肌肉。</p>
        <p>Click a muscle to explore.</p>
        <hr>
        <div id="muscleDetails">
          等待選擇肌肉...
        </div>
      `;

      container.appendChild(infoPanel);

      // 恢復之前選擇的肌肉材質
      function restoreMuscle() {

        if (selectedMesh && originalMaterial) {
          selectedMesh.material = originalMaterial;
        }

        selectedMesh = null;
        originalMaterial = null;

      }

      // 滑鼠點擊人體
      renderer.domElement.addEventListener(
        "click",
        function(event) {

          const rect =
            renderer.domElement.getBoundingClientRect();

          mouse.x =
            ((event.clientX - rect.left) / rect.width) * 2 - 1;

          mouse.y =
            -((event.clientY - rect.top) / rect.height) * 2 + 1;

          raycaster.setFromCamera(mouse, camera);

          const hits = raycaster.intersectObject(
            human,
            true
          );

          if (!hits.length) return;

          const mesh = hits[0].object;

          if (!mesh.isMesh) return;

          restoreMuscle();

          selectedMesh = mesh;

          originalMaterial = mesh.material;

          // 複製材質，避免改動原始模型
          const materials = Array.isArray(mesh.material)
            ? mesh.material.map(m => m.clone())
            : mesh.material.clone();

          mesh.material = materials;

          const materialList = Array.isArray(materials)
            ? materials
            : [materials];

          materialList.forEach(mat => {

            if (mat.emissive) {
              mat.emissive.set(0xff6600);
              mat.emissiveIntensity = 0.8;
            } else if (mat.color) {
              mat.color.multiplyScalar(1.5);
            }

          });

          // 顯示模型內實際名稱
          let hierarchy = [];
          let current = mesh;

          while (current && current !== human) {
            if (current.name) {
              hierarchy.unshift(current.name);
            }
            current = current.parent;
          }

          const muscleName =
            mesh.name || "Unnamed Mesh";

          const details =
            document.getElementById("muscleDetails");

          details.innerHTML = `
            <h3 style="color:#b45353">
              ${muscleName}
            </h3>

            <p><b>中文名稱：</b>待確認解剖結構</p>

            <hr>

            <p><b>Origin 起點</b></p>
            <p>待建立準確肌肉資料</p>

            <p><b>Insertion 止點</b></p>
            <p>待建立準確肌肉資料</p>

            <p><b>Action 功能</b></p>
            <p>待建立準確肌肉資料</p>

            <hr>

            <small>
              Model hierarchy:<br>
              ${hierarchy.join(" → ")}
            </small>
          `;

        }
      );

      console.log("肌肉點擊系統已啟動");

      loading.textContent =
        "3D 人體模型載入成功！可以旋轉及放大。";

      console.log("人體模型載入成功");
      console.log("人體結構數量：", countMeshes(human));

      setTimeout(() => {
        loading.remove();
      }, 2500);

    },

    function (progress) {

      if (progress.total > 0) {

        const percent = Math.round(
          progress.loaded / progress.total * 100
        );

        loading.textContent =
          "人體模型載入中：" + percent + "%";

      }

    },

    function (error) {

      console.error("人體模型載入失敗：", error);

      loading.textContent =
        "模型載入失敗，請檢查網絡或 Console 錯誤。";

    }

  );

  function countMeshes(model) {

    let count = 0;

    model.traverse((obj) => {

      if (obj.isMesh) count++;

    });

    return count;

  }

  // 10. 重設視角
  const reset = document.getElementById("reset3d");

  if (reset) {

    reset.addEventListener("click", () => {

      if (!originalCameraPosition) return;

      camera.position.copy(originalCameraPosition);

      controls.target.copy(originalTarget);

      controls.update();

    });

  }

  // 11. 自動適應畫面
  function resize() {

    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.setSize(width, height);

  }

  const observer = new ResizeObserver(resize);

  observer.observe(container);

  resize();

  // 12. 啟動 3D 動畫
  function animate() {

    requestAnimationFrame(animate);

    controls.update();

    renderer.render(scene, camera);

  }

  animate();

  // 13. 模型授權資料
  const credit = document.createElement("small");

  credit.textContent =
    "3D Model: Open Anatomy 3D | CC BY 4.0";

  credit.style.display = "block";
  credit.style.padding = "6px";
  credit.style.fontSize = "11px";
  credit.style.background = "#ffffff";

  container.appendChild(credit);

}
