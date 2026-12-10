
import * as THREE from "https://esm.sh/three@0.180.0";
import { OrbitControls } from "https://esm.sh/three@0.180.0/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "https://esm.sh/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "https://esm.sh/three@0.180.0/examples/jsm/libs/meshopt_decoder.module.js";

// ========================================
// 1. 取得 HTML 元素
// ========================================

const container = document.getElementById("anatomy3d");
const details = document.getElementById("muscleDetails");

const skeletonControl = document.getElementById("showSkeleton");
const deepControl = document.getElementById("showDeep");
const superficialControl = document.getElementById("showSuperficial");

const resetButton = document.getElementById("reset3d");
const togglePanel = document.getElementById("togglePanel");

if (!container) {
  throw new Error("找不到 anatomy3d 容器，請檢查 index.html");
}

if (!details) {
  throw new Error("找不到 muscleDetails，請檢查 index.html");
}

// ========================================
// 2. 建立 3D 場景
// ========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf1f3f5);

const camera = new THREE.PerspectiveCamera(
  45,
  container.clientWidth / container.clientHeight,
  0.1,
  2000
);

camera.position.set(0, 1, 5);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

container.innerHTML = "";
container.appendChild(renderer.domElement);

// ========================================
// 3. 燈光
// ========================================

scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2));

const light1 = new THREE.DirectionalLight(0xffffff, 2);
light1.position.set(5, 10, 7);
scene.add(light1);

const light2 = new THREE.DirectionalLight(0xffffff, 1);
light2.position.set(-5, 3, -5);
scene.add(light2);

// ========================================
// 4. OrbitControls
// ========================================

const controls = new OrbitControls(camera, renderer.domElement);

controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enableZoom = true;
controls.enablePan = true;

// ========================================
// 5. 模型及肌肉資料
// ========================================

let human = null;

let skeletonMeshes = [];
let deepMuscles = [];
let superficialMuscles = [];
let muscleMeshes = [];

let selectedMesh = null;
let savedMaterial = null;

let originalCameraPosition = new THREE.Vector3(0, 1, 5);
let originalTarget = new THREE.Vector3(0, 0, 0);

// ========================================
// 6. 取得肌肉基本資料
// ========================================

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

// ========================================
// 7. 中文肌肉名稱
// ========================================

function translateMuscle(name) {

  const n = String(name || "").toLowerCase();

  if (n.includes("biceps brachii")) return "肱二頭肌";
  if (n.includes("triceps brachii")) return "肱三頭肌";

  if (n.includes("deltoid")) return "三角肌";
  if (n.includes("pectoralis major")) return "胸大肌";
  if (n.includes("pectoralis minor")) return "胸小肌";
  if (n.includes("latissimus dorsi")) return "背闊肌";
  if (n.includes("trapezius")) return "斜方肌";
  if (n.includes("rectus abdominis")) return "腹直肌";
  if (n.includes("external oblique")) return "腹外斜肌";
  if (n.includes("gluteus maximus")) return "臀大肌";
  if (n.includes("gluteus medius")) return "臀中肌";
  if (n.includes("quadriceps")) return "股四頭肌";
  if (n.includes("rectus femoris")) return "股直肌";
  if (n.includes("gastrocnemius")) return "腓腸肌";
  if (n.includes("soleus")) return "比目魚肌";
  if (n.includes("hamstring")) return "腿後肌群";

  return name || "未知肌肉";
}

// ========================================
// 8. NASM-CPT 解剖資料庫
// ========================================

function getAnatomyInfo(name) {

  const n = String(name || "").toLowerCase();

  // 肱二頭肌

  if (n.includes("biceps brachii")) {

    if (n.includes("long head")) {
      return {
        chinese: "肱二頭肌－長頭",
        origin: "肩胛骨盂上結節 Supraglenoid tubercle of scapula",
        insertion: "橈骨粗隆 Radial tuberosity；並經肱二頭肌腱膜連接前臂筋膜",
        action: "屈肘、前臂旋後；協助肩關節屈曲",
        innervation: "肌皮神經 Musculocutaneous nerve (C5–C6)",
        exam: "長頭起於盂上結節；主要功能包括屈肘及前臂旋後。"
      };
    }

    if (n.includes("short head")) {
      return {
        chinese: "肱二頭肌－短頭",
        origin: "肩胛骨喙突 Coracoid process of scapula",
        insertion: "橈骨粗隆 Radial tuberosity；並經肱二頭肌腱膜連接前臂筋膜",
        action: "屈肘、前臂旋後；協助肩關節屈曲",
        innervation: "肌皮神經 Musculocutaneous nerve (C5–C6)",
        exam: "短頭起於喙突；與長頭共同完成屈肘及前臂旋後。"
      };
    }
  }

  // 肱三頭肌

  if (n.includes("triceps brachii")) {

    if (n.includes("long head")) {
      return {
        chinese: "肱三頭肌－長頭",
        origin: "肩胛骨盂下結節 Infraglenoid tubercle of scapula",
        insertion: "尺骨鷹嘴 Olecranon process of ulna",
        action: "伸展肘關節；協助肩關節伸展及內收",
        innervation: "橈神經 Radial nerve (C6–C8)",
        exam: "長頭跨越肩關節，亦參與肩關節伸展及內收。"
      };
    }

    if (n.includes("lateral head")) {
      return {
        chinese: "肱三頭肌－外側頭",
        origin: "肱骨橈神經溝以上的後側面 Posterior humerus, superior to radial groove",
        insertion: "尺骨鷹嘴 Olecranon process of ulna",
        action: "伸展肘關節 Elbow extension",
        innervation: "橈神經 Radial nerve (C6–C8)",
        exam: "外側頭參與肘關節伸展。"
      };
    }

    if (n.includes("medial head")) {
      return {
        chinese: "肱三頭肌－內側頭",
        origin: "肱骨橈神經溝以下的後側面 Posterior humerus, inferior to radial groove",
        insertion: "尺骨鷹嘴 Olecranon process of ulna",
        action: "伸展肘關節 Elbow extension",
        innervation: "橈神經 Radial nerve (C6–C8)",
        exam: "內側頭參與肘關節伸展。"
      };
    }
  }

  return null;
}

// ========================================
// 9. 顯示肌肉資料
// ========================================

function addDetail(label, value) {

  const row = document.createElement("div");
  row.style.marginBottom = "10px";

  const heading = document.createElement("strong");
  heading.textContent = label;

  const content = document.createElement("div");
  content.textContent = value || "Not available";

  content.style.marginTop = "3px";

  row.appendChild(heading);
  row.appendChild(content);

  details.appendChild(row);
}

function showMuscle(mesh) {

  const info = getMuscleInfo(mesh);
  const anatomy = getAnatomyInfo(info.name);

  details.innerHTML = "";

  addDetail("English Name", info.name);

  addDetail(
    "中文名稱",
    anatomy ? anatomy.chinese : translateMuscle(info.name)
  );

  addDetail("Side 左右側", info.side);
  addDetail("Layer 肌肉層", info.layer);

  addDetail(
    "Origin 起點",
    anatomy ? anatomy.origin : "資料尚待建立"
  );

  addDetail(
    "Insertion 止點",
    anatomy ? anatomy.insertion : "資料尚待建立"
  );

  addDetail(
    "Action 功能",
    anatomy ? anatomy.action : "資料尚待建立"
  );

  addDetail(
    "Innervation 神經支配",
    anatomy ? anatomy.innervation : "資料尚待建立"
  );

  addDetail(
    "NASM-CPT 考試重點",
    anatomy ? anatomy.exam : "資料尚待建立"
  );

  addDetail("FMA ID", info.fma);
}

// ========================================
// 10. 清除選取
// ========================================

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

// ========================================
// 11. 肌肉層次控制
// ========================================

function updateLayers() {

  skeletonMeshes.forEach(mesh => {
    mesh.visible = skeletonControl
      ? skeletonControl.checked
      : true;
  });

  deepMuscles.forEach(mesh => {
    mesh.visible = deepControl
      ? deepControl.checked
      : true;
  });

  superficialMuscles.forEach(mesh => {
    mesh.visible = superficialControl
      ? superficialControl.checked
      : true;
  });

  if (selectedMesh && !selectedMesh.visible) {
    clearSelection();
    details.innerHTML = "";
  }
}

if (skeletonControl) {
  skeletonControl.addEventListener("change", updateLayers);
}

if (deepControl) {
  deepControl.addEventListener("change", updateLayers);
}

if (superficialControl) {
  superficialControl.addEventListener("change", updateLayers);
}

// ========================================
// 12. 載入 Écorché 人體模型
// ========================================

const loader = new GLTFLoader();

loader.setMeshoptDecoder(MeshoptDecoder);

loader.load(
  "./ecorche.meshopt.glb",

  function(gltf) {

    human = gltf.scene;

    scene.add(human);

    skeletonMeshes = [];
    deepMuscles = [];
    superficialMuscles = [];
    muscleMeshes = [];

    human.traverse(function(mesh) {

      if (!mesh.isMesh) return;

      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const info = getMuscleInfo(mesh);
      const layer = String(info.layer).toLowerCase();

      if (layer.includes("skeleton")) {
        skeletonMeshes.push(mesh);
      } else if (layer.includes("deep")) {
        deepMuscles.push(mesh);
        muscleMeshes.push(mesh);
      } else if (layer.includes("superficial")) {
        superficialMuscles.push(mesh);
        muscleMeshes.push(mesh);
      } else {
        muscleMeshes.push(mesh);
      }
    });

    // 自動置中及調整大小

    const box = new THREE.Box3().setFromObject(human);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    human.position.sub(center);

    const maxDimension = Math.max(size.x, size.y, size.z);
    const distance = maxDimension * 1.8;

    camera.position.set(0, maxDimension * 0.15, distance);

    camera.near = Math.max(maxDimension / 1000, 0.01);
    camera.far = maxDimension * 100;
    camera.updateProjectionMatrix();

    controls.target.set(0, 0, 0);
    controls.update();

    originalCameraPosition.copy(camera.position);
    originalTarget.copy(controls.target);

    updateLayers();

    console.log("人體模型載入成功");
    console.log("骨骼數量:", skeletonMeshes.length);
    console.log("深層肌肉數量:", deepMuscles.length);
    console.log("表層肌肉數量:", superficialMuscles.length);
    console.log("可選取肌肉數量:", muscleMeshes.length);
  },

  function(progress) {
    if (progress.total > 0) {
      console.log(
        "模型載入進度:",
        Math.round(progress.loaded / progress.total * 100) + "%"
      );
    }
  },

  function(error) {
    console.error("人體模型載入失敗:", error);
  }
);

// ========================================
// 13. 點選獨立肌肉
// ========================================

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

renderer.domElement.addEventListener("click", function(event) {

  if (!human) return;

  const rect = renderer.domElement.getBoundingClientRect();

  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const visibleMuscles = muscleMeshes.filter(mesh => mesh.visible);

  const hits = raycaster.intersectObjects(visibleMuscles, false);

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

  console.log("成功選取肌肉:", getMuscleInfo(mesh).name);
});

// ========================================
// 14. Reset 按鈕
// ========================================

if (resetButton) {

  resetButton.addEventListener("click", function() {

    clearSelection();

    camera.position.copy(originalCameraPosition);
    controls.target.copy(originalTarget);

    controls.update();

    details.innerHTML = "";
  });
}

// ========================================
// 15. 顯示或隱藏資料面板
// ========================================

if (togglePanel) {

  togglePanel.addEventListener("click", function() {

    const panel = details.parentElement;

    if (panel) {
      panel.style.display =
        panel.style.display === "none" ? "" : "none";
    }
  });
}

// ========================================
// 16. 視窗大小調整
// ========================================

function resizeRenderer() {

  const width = container.clientWidth;
  const height = container.clientHeight;

  if (width === 0 || height === 0) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

window.addEventListener("resize", resizeRenderer);

if (typeof ResizeObserver !== "undefined") {
  const resizeObserver = new ResizeObserver(resizeRenderer);
  resizeObserver.observe(container);
}

// ========================================
// 17. 動畫
// ========================================

function animate() {

  requestAnimationFrame(animate);

  controls.update();

  renderer.render(scene, camera);
}

animate();

// ========================================
// 18. 授權署名
// ========================================

let credit = document.getElementById("modelCredit");

if (!credit) {
  credit = document.createElement("div");
  credit.id = "modelCredit";
  container.appendChild(credit);
}

credit.textContent =
"Écorché (github.com/Charleeh/ecorche), CC BY-SA 4.0. Based on BodyParts3D, © The Database Center for Life Science, CC BY 4.0, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0.";
