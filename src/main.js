
import * as THREE from "https://esm.sh/three@0.180.0";

import { OrbitControls } from
"https://esm.sh/three@0.180.0/examples/jsm/controls/OrbitControls.js";

import { GLTFLoader } from
"https://esm.sh/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";

import { MeshoptDecoder } from
"https://esm.sh/three@0.180.0/examples/jsm/libs/meshopt_decoder.module.js";

// ========================================
// 1. 基本設定
// ========================================

const container = document.getElementById("anatomy3d");

if (container) {

  container.innerHTML = "";

  container.style.position = "relative";
  container.style.width = "100%";
  container.style.height = "600px";
  container.style.overflow = "hidden";
  container.style.background = "#edf2f7";

  // ========================================
  // 2. 建立場景
  // ========================================

  const scene = new THREE.Scene();

  scene.background = new THREE.Color(0xedf2f7);

  const camera = new THREE.PerspectiveCamera(
    40,
    1,
    0.01,
    100
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.setSize(
    container.clientWidth,
    container.clientHeight
  );

  renderer.domElement.style.display = "block";

  container.appendChild(renderer.domElement);

  // ========================================
  // 3. 人體旋轉控制
  // ========================================

  const controls = new OrbitControls(
    camera,
    renderer.domElement
  );

  controls.enableDamping = true;

  controls.dampingFactor = 0.06;

  controls.minDistance = 0.5;

  controls.maxDistance = 8;

  controls.enableZoom = true;

  controls.enablePan = true;

  // ========================================
  // 4. 燈光
  // ========================================

  scene.add(
    new THREE.HemisphereLight(
      0xffffff,
      0x667080,
      2.2
    )
  );

  const light1 = new THREE.DirectionalLight(
    0xffffff,
    2.5
  );

  light1.position.set(4, 6, 5);

  scene.add(light1);

  const light2 = new THREE.DirectionalLight(
    0xffffff,
    1.5
  );

  light2.position.set(-4, 3, -5);

  scene.add(light2);

  // ========================================
  // 5. 建立載入提示
  // ========================================

  const loading = document.createElement("div");

  loading.textContent = "Loading Écorché 3D Anatomy...";

  loading.style.cssText = `
    position:absolute;
    top:10px;
    left:10px;
    padding:9px 12px;
    background:white;
    border-radius:8px;
    font-size:12px;
    z-index:10;
  `;

  container.appendChild(loading);

  // ========================================
  // 6. 建立 Muscle Explorer
  // ========================================

  const panel = document.createElement("div");

  panel.style.cssText = `
    position:absolute;
    top:10px;
    right:10px;
    width:180px;
    max-width:34%;
    max-height:260px;
    overflow-y:auto;
    overflow-x:hidden;
    box-sizing:border-box;
    padding:10px;
    background:rgba(255,255,255,0.97);
    border-radius:10px;
    box-shadow:0 3px 12px #0002;
    font-size:12px;
    color:#243447;
    z-index:5;
    overflow-wrap:anywhere;
  `;

  panel.innerHTML = `
    <div style="
      display:flex;
      justify-content:space-between;
      align-items:center;
      gap:4px;
    ">
      <b style="color:#a83e42">
        Muscle Explorer
      </b>

      <button id="togglePanel">
        收合
      </button>
    </div>

    <div id="panelBody">

      <hr>

      <b>顯示模式 Display</b>

      <label style="display:block;margin:7px 0">
        <input type="checkbox" id="showSkeleton" checked>
        骨骼 Skeleton
      </label>

      <label style="display:block;margin:7px 0">
        <input type="checkbox" id="showDeep" checked>
        深層肌肉 Deep Muscles
      </label>

      <label style="display:block;margin:7px 0">
        <input type="checkbox" id="showSuperficial" checked>
        表層肌肉 Superficial Muscles
      </label>

      <hr>

      <b>肌肉資料 Muscle Details</b>

      <div id="muscleDetails">
        請點擊人體肌肉。
        <br><br>
        Click a muscle to explore.
      </div>

    </div>
  `;

  container.appendChild(panel);

  // 收合功能

  const togglePanel =
    panel.querySelector("#togglePanel");

  const panelBody =
    panel.querySelector("#panelBody");

  togglePanel.style.cssText = `
    border:0;
    border-radius:6px;
    background:#173f50;
    color:white;
    padding:5px 8px;
    cursor:pointer;
  `;

  togglePanel.addEventListener("click", () => {

    const closed =
      panelBody.style.display === "none";

    panelBody.style.display =
      closed ? "block" : "none";

    togglePanel.textContent =
      closed ? "收合" : "展開";

  });

  // ========================================
  // 7. 模型資料
  // ========================================

  let human = null;

  let skeletonMeshes = [];

  let deepMeshes = [];

  let superficialMeshes = [];

  let muscleMeshes = [];

  let selectedMesh = null;

  let savedMaterial = null;

  let initialCamera = null;

  let initialTarget = null;

  const details =
    panel.querySelector("#muscleDetails");

  // ========================================
  // 8. 顯示模式控制
  // ========================================

  function updateLayers() {

    skeletonMeshes.forEach(mesh => {

      mesh.visible =
        panel.querySelector("#showSkeleton").checked;

    });

    deepMeshes.forEach(mesh => {

      mesh.visible =
        panel.querySelector("#showDeep").checked;

    });

    superficialMeshes.forEach(mesh => {

      mesh.visible =
        panel.querySelector("#showSuperficial").checked;

    });

  }

  // ========================================
  // 9. 肌肉名稱翻譯
  // ========================================

  function getMuscleInfo(mesh) {

    const name =
      mesh.userData.name ||
      mesh.name ||
      "Unknown structure";

    const lower = name.toLowerCase();

    let chinese = "請核對解剖名稱";

    if (lower.includes("biceps brachii")) {
      chinese = "肱二頭肌";
    }

    else if (lower.includes("triceps brachii")) {
      chinese = "肱三頭肌";
    }

    else if (lower.includes("brachialis")) {
      chinese = "肱肌";
    }

    else if (lower.includes("deltoid")) {
      chinese = "三角肌";
    }

    else if (lower.includes("pectoralis major")) {
      chinese = "胸大肌";
    }

    else if (lower.includes("pectoralis minor")) {
      chinese = "胸小肌";
    }

    else if (lower.includes("rectus abdominis")) {
      chinese = "腹直肌";
    }

    else if (lower.includes("latissimus dorsi")) {
      chinese = "背闊肌";
    }

    else if (lower.includes("gluteus maximus")) {
      chinese = "臀大肌";
    }

    else if (lower.includes("gluteus medius")) {
      chinese = "臀中肌";
    }

    else if (lower.includes("quadriceps")) {
      chinese = "股四頭肌";
    }

    else if (lower.includes("vastus lateralis")) {
      chinese = "股外側肌";
    }

    else if (lower.includes("vastus medialis")) {
      chinese = "股內側肌";
    }

    else if (lower.includes("rectus femoris")) {
      chinese = "股直肌";
    }

    return {
      english: name,
      chinese: chinese,
      side: mesh.userData.side || "未標示",
      layer: mesh.userData.layer || "muscle"
    };

  }

  // ========================================
  // 10. 顯示肌肉資料
  // ========================================

  function showMuscle(mesh) {

    const info = getMuscleInfo(mesh);

    details.innerHTML = "";

    function addLine(label, value) {

      const p = document.createElement("p");

      const b = document.createElement("b");

      b.textContent = label;

      const span = document.createElement("span");

      span.textContent = value;

      p.appendChild(b);

      p.appendChild(document.createElement("br"));

      p.appendChild(span);

      details.appendChild(p);

    }

    addLine("English Name", info.english);

    addLine("中文名稱", info.chinese);

    addLine("Side 左右側", info.side);

    addLine("Layer 肌肉層", info.layer);

    addLine("Origin 起點", "下一階段建立準確資料");

    addLine("Insertion 止點", "下一階段建立準確資料");

    addLine("Action 功能", "下一階段建立準確資料");

    const note = document.createElement("small");

    note.textContent =
      "資料名稱取自 Écorché 模型 metadata。";

    details.appendChild(note);

  }

  // ========================================
  // 11. 載入 Écorché 模型
  // ========================================

  const loader = new GLTFLoader();

  loader.setMeshoptDecoder(MeshoptDecoder);

  const modelURL = "./ecorche.meshopt.glb";

  loader.load(

    modelURL,

    function(gltf) {

      human = gltf.scene;

      scene.add(human);

      // 模型已有原始比例，不要額外改變比例

      human.updateMatrixWorld(true);

      const box =
        new THREE.Box3().setFromObject(human);

      const center = new THREE.Vector3();

      box.getCenter(center);

      // 將人體置中

      human.position.sub(center);

      human.updateMatrixWorld(true);

      // 收集獨立結構

      human.traverse(obj => {

        if (!obj.isMesh) return;

        const layer = obj.userData.layer;

        if (layer === "skeleton") {

          skeletonMeshes.push(obj);

        }

        if (layer === "deep muscles") {

          deepMeshes.push(obj);

          muscleMeshes.push(obj);

        }

        if (layer === "superficial muscles") {

          superficialMeshes.push(obj);

          muscleMeshes.push(obj);

        }

      });

      console.log(
        "骨骼數量:",
        skeletonMeshes.length
      );

      console.log(
        "深層肌肉數量:",
        deepMeshes.length
      );

      console.log(
        "表層肌肉數量:",
        superficialMeshes.length
      );

      console.log(
        "可點擊肌肉數量:",
        muscleMeshes.length
      );

      // 保留骨骼及頭部結構
      updateLayers();

      // 自動調整相機

      const finalBox =
        new THREE.Box3().setFromObject(human);

      const sphere =
        finalBox.getBoundingSphere(
          new THREE.Sphere()
        );

      const radius =
        Math.max(sphere.radius, 0.5);

      const distance =
        radius /
        Math.sin(
          THREE.MathUtils.degToRad(camera.fov / 2)
        ) * 1.25;

      controls.target.set(0, 0, 0);

      camera.position.set(
        0,
        0,
        distance
      );

      camera.near = 0.01;

      camera.far = distance * 10;

      camera.updateProjectionMatrix();

      controls.update();

      initialCamera = camera.position.clone();

      initialTarget = controls.target.clone();

      loading.textContent =
        "Écorché 人體模型載入成功";

      setTimeout(() => loading.remove(), 2500);

      console.log("Écorché 載入成功");

    },

    function(progress) {

      if (progress.total > 0) {

        loading.textContent =
          "載入中 " +
          Math.round(
            progress.loaded / progress.total * 100
          ) + "%";

      }

    },

    function(error) {

      console.error("Écorché 載入失敗:", error);

      loading.textContent =
        "模型載入失敗，請檢查 GLB 檔案位置。";

    }

  );

  // ========================================
  // 12. 點擊獨立肌肉
  // ========================================

  const raycaster = new THREE.Raycaster();

  const mouse = new THREE.Vector2();

  function clearSelection() {

    if (selectedMesh && savedMaterial) {

      const highlighted = selectedMesh.material;

      selectedMesh.material = savedMaterial;

      const materials = Array.isArray(highlighted)
        ? highlighted
        : [highlighted];

      materials.forEach(mat => mat.dispose());

    }

    selectedMesh = null;

    savedMaterial = null;

  }

  renderer.domElement.addEventListener(
    "click",
    function(event) {

      if (!human) return;

      const rect =
        renderer.domElement.getBoundingClientRect();

      mouse.x =
        ((event.clientX - rect.left) / rect.width) * 2 - 1;

      mouse.y =
        -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      const hits =
        raycaster.intersectObjects(
          muscleMeshes.filter(mesh => mesh.visible),
          false
        );

      if (!hits.length) return;

      const mesh = hits[0].object;

      clearSelection();

      selectedMesh = mesh;

      savedMaterial = mesh.material;

      const highlighted = Array.isArray(mesh.material)
        ? mesh.material.map(mat => mat.clone())
        : mesh.material.clone();

      mesh.material = highlighted;

      const materials = Array.isArray(highlighted)
        ? highlighted
        : [highlighted];

      materials.forEach(mat => {

        if (mat.emissive) {

          mat.emissive.set(0xff8a00);

          mat.emissiveIntensity = 0.65;

        }

      });

      showMuscle(mesh);

      console.log(
        "選取肌肉:",
        mesh.userData.name || mesh.name
      );

    }
  );

  // ========================================
  // 13. 顯示層切換
  // ========================================

  panel.querySelector("#showSkeleton")
    .addEventListener("change", updateLayers);

  panel.querySelector("#showDeep")
    .addEventListener("change", updateLayers);

  panel.querySelector("#showSuperficial")
    .addEventListener("change", updateLayers);

  // ========================================
  // 14. 重設視角
  // ========================================

  const reset =
    document.getElementById("reset3d");

  if (reset) {

    reset.addEventListener("click", () => {

      if (!initialCamera) return;

      camera.position.copy(initialCamera);

      controls.target.copy(initialTarget);

      controls.update();

      clearSelection();

    });

  }

  // ========================================
  // 15. 自動調整畫面
  // ========================================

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

  // ========================================
  // 16. 啟動
  // ========================================

  function animate() {

    requestAnimationFrame(animate);

    controls.update();

    renderer.render(scene, camera);

  }

  animate();

  // ========================================
  // 17. 模型授權
  // ========================================

  const credit = document.createElement("div");

  credit.style.cssText = `
    position:absolute;
    bottom:4px;
    left:5px;
    font-size:9px;
    color:#526174;
    z-index:2;
    background:#ffffffcc;
    padding:3px 5px;
  `;

  credit.textContent =
    "Écorché | CC BY-SA 4.0 | Based on BodyParts3D and Z-Anatomy";

  container.appendChild(credit);

}

