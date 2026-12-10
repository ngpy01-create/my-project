
import * as THREE from "https://esm.sh/three@0.180.0";

import { OrbitControls } from
"https://esm.sh/three@0.180.0/examples/jsm/controls/OrbitControls.js";

import { GLTFLoader } from
"https://esm.sh/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";

import { MeshoptDecoder } from
"https://esm.sh/three@0.180.0/examples/jsm/libs/meshopt_decoder.module.js";

// ======================================
// 1. 人體解剖容器
// ======================================

const container = document.getElementById("anatomy3d");

if (container) {

  container.innerHTML = "";

  container.style.cssText = `
    position:relative;
    width:100%;
    height:600px;
    overflow:hidden;
    background:#edf2f7;
  `;

  // ======================================
  // 2. 建立 3D 場景
  // ======================================

  const scene = new THREE.Scene();

  scene.background = new THREE.Color(0xedf2f7);

  const camera = new THREE.PerspectiveCamera(
    40,
    1,
    0.01,
    100
  );

  const renderer = new THREE.WebGLRenderer({
    antialias:true
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio,2)
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.setSize(
    container.clientWidth,
    container.clientHeight
  );

  renderer.domElement.style.cssText = `
    display:block;
    width:100%;
    height:100%;
    touch-action:none;
  `;

  container.appendChild(renderer.domElement);

  // ======================================
  // 3. 人體旋轉
  // ======================================

  const controls = new OrbitControls(
    camera,
    renderer.domElement
  );

  controls.enableDamping = true;

  controls.dampingFactor = 0.06;

  controls.minDistance = 0.5;

  controls.maxDistance = 10;

  controls.enableZoom = true;

  controls.enablePan = true;

  // ======================================
  // 4. 燈光
  // ======================================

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

  light1.position.set(4,6,5);

  scene.add(light1);

  const light2 = new THREE.DirectionalLight(
    0xffffff,
    1.5
  );

  light2.position.set(-4,3,-5);

  scene.add(light2);

  // ======================================
  // 5. 載入提示
  // ======================================

  const loading = document.createElement("div");

  loading.textContent =
    "正在載入 Écorché 人體模型...";

  loading.style.cssText = `
    position:absolute;
    top:10px;
    left:10px;
    padding:8px 12px;
    background:white;
    border-radius:8px;
    font-size:12px;
    z-index:10;
  `;

  container.appendChild(loading);

  // ======================================
  // 6. Muscle Explorer
  // ======================================

  const panel = document.createElement("div");

  panel.style.cssText = `
    position:absolute;
    top:10px;
    right:10px;
    width:175px;
    max-width:35%;
    max-height:260px;
    overflow-y:auto;
    overflow-x:hidden;
    box-sizing:border-box;
    padding:9px;
    background:rgba(255,255,255,0.96);
    border-radius:9px;
    box-shadow:0 3px 12px #0002;
    font-size:11px;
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

      <button id="togglePanel"
        style="
          background:#173f50;
          color:white;
          border:0;
          border-radius:5px;
          padding:5px 7px;
          cursor:pointer;
        ">
        收合
      </button>
    </div>

    <div id="panelBody">

      <hr>

      <b>顯示模式 Display Layers</b>

      <label style="display:block;margin:8px 0">
        <input type="checkbox" id="showSkeleton" checked>
        骨骼 Skeleton
      </label>

      <label style="display:block;margin:8px 0">
        <input type="checkbox" id="showDeep" checked>
        深層肌肉 Deep Muscles
      </label>

      <label style="display:block;margin:8px 0">
        <input type="checkbox" id="showSuperficial" checked>
        表層肌肉 Superficial Muscles
      </label>

      <hr>

      <b>Muscle Details 肌肉資料</b>

      <div id="muscleDetails">
        請點擊人體肌肉。
        <br><br>
        Click a muscle to explore.
      </div>

    </div>
  `;

  container.appendChild(panel);

  const panelBody =
    panel.querySelector("#panelBody");

  const togglePanel =
    panel.querySelector("#togglePanel");

  togglePanel.addEventListener("click",() => {

    const closed =
      panelBody.style.display === "none";

    panelBody.style.display =
      closed ? "block" : "none";

    togglePanel.textContent =
      closed ? "收合" : "展開";

  });

  // ======================================
  // 7. 人體模型資料
  // ======================================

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

  // ======================================
  // 8. 搜尋肌肉資料
  // ======================================

  function getMuscleInfo(mesh) {

    const data = mesh.userData || {};

    return {

      name: data.name || mesh.name || "Unknown",

      layer: data.layer || "Unknown",

      side: data.side || "Unknown",

      source: data.source || "Unknown",

      fma: data.fma || "Not available",

      group: data.group || ""

    };

  }

  // ======================================
  // 9. 中英文名稱
  // ======================================

  function translateMuscle(name) {

    const n = name.toLowerCase();

    const dictionary = [

      [/biceps brachii/,"肱二頭肌"],

      [/triceps brachii/,"肱三頭肌"],

      [/brachialis/,"肱肌"],

      [/deltoid/,"三角肌"],

      [/pectoralis major/,"胸大肌"],

      [/pectoralis minor/,"胸小肌"],

      [/rectus abdominis/,"腹直肌"],

      [/external oblique/,"腹外斜肌"],

      [/internal oblique/,"腹內斜肌"],

      [/transversus abdominis/,"腹橫肌"],

      [/latissimus dorsi/,"背闊肌"],

      [/trapezius/,"斜方肌"],

      [/gluteus maximus/,"臀大肌"],

      [/gluteus medius/,"臀中肌"],

      [/gluteus minimus/,"臀小肌"],

      [/rectus femoris/,"股直肌"],

      [/vastus lateralis/,"股外側肌"],

      [/vastus medialis/,"股內側肌"],

      [/vastus intermedius/,"股中間肌"],

      [/biceps femoris/,"股二頭肌"],

      [/gastrocnemius/,"腓腸肌"],

      [/soleus/,"比目魚肌"],

      [/tibialis anterior/,"脛骨前肌"]

    ];

    for (const [pattern,chinese] of dictionary) {

      if (pattern.test(n)) return chinese;

    }

    return "待確認中文名稱";

  }

  // ======================================
  // 10. 肌肉資料展示
  // ======================================

  function addDetail(label,value) {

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

  function showMuscle(mesh) {

    const info = getMuscleInfo(mesh);

    details.innerHTML = "";

    addDetail("English Name",info.name);

    addDetail("中文名稱",translateMuscle(info.name));

    addDetail(
      "Side 左右側",
      info.side
    );

    addDetail(
      "Layer 肌肉層",
      info.layer
    );

    addDetail(
      "Origin 起點",
      "下一階段建立解剖資料"
    );

    addDetail(
      "Insertion 止點",
      "下一階段建立解剖資料"
    );

    addDetail(
      "Action 功能",
      "下一階段建立解剖資料"
    );

    addDetail(
      "FMA ID",
      info.fma
    );

  }

  // ======================================
  // 11. 載入 Écorché
  // ======================================

  const loader = new GLTFLoader();

  loader.setMeshoptDecoder(MeshoptDecoder);

  // 模型已放在 my-project 最外層

  const modelURL = "./ecorche.meshopt.glb";

  loader.load(

    modelURL,

    function(gltf) {

      human = gltf.scene;

      // 使用外層容器移動模型，
      // 保留 GLB 原本的 0.0001 比例。

      const modelHolder = new THREE.Group();

      scene.add(modelHolder);

      modelHolder.add(human);

      human.updateMatrixWorld(true);

      // 收集獨立結構

      human.traverse(obj => {

        if (!obj.isMesh) return;

        const info = getMuscleInfo(obj);

        if (info.layer === "skeleton") {

          skeletonMeshes.push(obj);

        }

        else if (info.layer === "deep muscles") {

          deepMeshes.push(obj);

          muscleMeshes.push(obj);

        }

        else if (info.layer === "superficial muscles") {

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
        "肌肉總數:",
        muscleMeshes.length
      );

      // 人體置中

      const box =
        new THREE.Box3().setFromObject(modelHolder);

      const center = new THREE.Vector3();

      box.getCenter(center);

      modelHolder.position.set(
        -center.x,
        -center.y,
        -center.z
      );

      modelHolder.updateMatrixWorld(true);

      // 計算人體尺寸

      const finalBox =
        new THREE.Box3().setFromObject(modelHolder);

      const sphere =
        finalBox.getBoundingSphere(new THREE.Sphere());

      const radius =
        Math.max(sphere.radius,0.1);

      const distance =
        radius /
        Math.sin(
          THREE.MathUtils.degToRad(camera.fov / 2)
        ) * 1.2;

      controls.target.set(0,0,0);

      camera.position.set(
        0,
        0,
        distance
      );

      camera.near = 0.001;

      camera.far = distance * 20;

      camera.updateProjectionMatrix();

      controls.update();

      initialCamera = camera.position.clone();

      initialTarget = controls.target.clone();

      // 顯示載入成功

      loading.textContent =
        "Écorché 人體載入成功";

      console.log("Écorché 模型載入成功");

      console.log("模型結構清單:");

      muscleMeshes.forEach(mesh => {

        console.log(
          mesh.userData.name,
          mesh.userData.layer,
          mesh.userData.side
        );

      });

      setTimeout(() => loading.remove(),2500);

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

      console.error("模型載入失敗:",error);

      loading.textContent =
        "模型載入失敗，請檢查檔案路徑。";

    }

  );

  // ======================================
  // 12. 控制骨骼及肌肉層
  // ======================================

  function updateLayers() {

    const skeletonOn =
      panel.querySelector("#showSkeleton").checked;

    const deepOn =
      panel.querySelector("#showDeep").checked;

    const superficialOn =
      panel.querySelector("#showSuperficial").checked;

    skeletonMeshes.forEach(mesh => {

      mesh.visible = skeletonOn;

    });

    deepMeshes.forEach(mesh => {

      mesh.visible = deepOn;

    });

    superficialMeshes.forEach(mesh => {

      mesh.visible = superficialOn;

    });

  }

  panel.querySelector("#showSkeleton")
    .addEventListener("change",updateLayers);

  panel.querySelector("#showDeep")
    .addEventListener("change",updateLayers);

  panel.querySelector("#showSuperficial")
    .addEventListener("change",updateLayers);

  // ======================================
  // 13. 肌肉點擊選擇
  // ======================================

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

      raycaster.setFromCamera(mouse,camera);

      const visibleMuscles =
        muscleMeshes.filter(mesh => mesh.visible);

      const hits =
        raycaster.intersectObjects(
          visibleMuscles,
          false
        );

      if (!hits.length) return;

      const mesh = hits[0].object;

      clearSelection();

      selectedMesh = mesh;

      savedMaterial = mesh.material;

      const highlighted =
        Array.isArray(mesh.material)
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

     const info = getMuscleInfo(mesh);

console.log("成功選取肌肉:", info.name);
console.log("肌肉層次:", info.layer);
console.log("左右位置:", info.side);
      );

    }
  );

  // ======================================
  // 14. 重設視角
  // ======================================

  const reset =
    document.getElementById("reset3d");

  if (reset) {

    reset.addEventListener("click",() => {

      if (!initialCamera) return;

      camera.position.copy(initialCamera);

      controls.target.copy(initialTarget);

      controls.update();

      clearSelection();

    });

  }

  // ======================================
  // 15. 自動調整畫面
  // ======================================

  function resize() {

    const width = container.clientWidth;

    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.setSize(width,height);

  }

  const observer = new ResizeObserver(resize);

  observer.observe(container);

  resize();

  // ======================================
  // 16. 啟動 3D
  // ======================================

  function animate() {

    requestAnimationFrame(animate);

    controls.update();

    renderer.render(scene,camera);

  }

  animate();

  // ======================================
  // 17. 模型授權
  // ======================================

  const credit = document.createElement("div");

  credit.style.cssText = `
    position:absolute;
    bottom:4px;
    left:5px;
    background:#ffffffdd;
    padding:4px 6px;
    font-size:9px;
    color:#526174;
    z-index:2;
  `;

  
credit.textContent =
"Écorché (github.com/Charleeh/ecorche), CC BY-SA 4.0. Based on BodyParts3D, © The Database Center for Life Science, CC BY 4.0, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0.";

  container.appendChild(credit);

}
