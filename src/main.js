
import * as THREE from "https://esm.sh/three@0.180.0";

import { OrbitControls } from
"https://esm.sh/three@0.180.0/examples/jsm/controls/OrbitControls.js";

import { GLTFLoader } from
"https://esm.sh/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";

import { MeshoptDecoder } from
"https://esm.sh/three@0.180.0/examples/jsm/libs/meshopt_decoder.module.js";

// ==========================================
// 1. 基本設定
// ==========================================

const container = document.getElementById("anatomy3d");

if (container) {

  container.innerHTML = "";

  container.style.cssText = `
    position:relative;
    width:100%;
    height:520px;
    overflow:hidden;
    background:#edf2f7;
  `;

  // ==========================================
  // 2. 3D 場景
  // ==========================================

  const scene = new THREE.Scene();

  scene.background = new THREE.Color(0xedf2f7);

  const camera = new THREE.PerspectiveCamera(
    40, 1, 0.01, 100
  );

  const renderer = new THREE.WebGLRenderer({
    antialias:true,
    alpha:false
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio,2)
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  renderer.toneMappingExposure = 1.25;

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

  // ==========================================
  // 3. 旋轉控制
  // ==========================================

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

  // ==========================================
  // 4. 燈光
  // ==========================================

  scene.add(
    new THREE.HemisphereLight(
      0xffffff,
      0x777777,
      2.5
    )
  );

  const lights = [
    [4,7,5,3],
    [-4,3,4,2],
    [0,5,-5,2]
  ];

  lights.forEach(([x,y,z,intensity]) => {

    const light = new THREE.DirectionalLight(
      0xffffff,intensity
    );

    light.position.set(x,y,z);

    scene.add(light);

  });

  // ==========================================
  // 5. 載入提示
  // ==========================================

  const loading = document.createElement("div");

  loading.textContent = "正在載入 3D 人體...";

  loading.style.cssText = `
    position:absolute;
    top:10px;
    left:10px;
    z-index:10;
    padding:8px 12px;
    background:white;
    border-radius:8px;
    font-size:12px;
    color:#243447;
  `;

  container.appendChild(loading);

  // ==========================================
  // 6. Muscle Explorer
  // ==========================================

  const panel = document.createElement("div");

  panel.style.cssText = `
    position:absolute;
    top:10px;
    right:10px;
    width:190px;
    max-width:38%;
    max-height:270px;
    box-sizing:border-box;
    overflow-y:auto;
    overflow-x:hidden;
    padding:10px;
    background:rgba(255,255,255,0.96);
    border-radius:10px;
    box-shadow:0 3px 12px #0002;
    z-index:5;
    color:#243447;
    font-size:12px;
    overflow-wrap:anywhere;
  `;

  panel.innerHTML = `
    <div style="
      display:flex;
      justify-content:space-between;
      align-items:center;
      gap:5px;
    ">
      <b style="color:#b45353">
        Muscle Explorer
      </b>

      <button id="panelToggle"
        style="
          border:0;
          background:#173f50;
          color:white;
          padding:6px 8px;
          border-radius:6px;
          cursor:pointer;
          font-size:12px;
        ">
        收合 −
      </button>
    </div>

    <div id="panelContent">

      <p>請點擊人體肌肉。</p>

      <p>Click a muscle to explore.</p>

      <hr>

      <div id="muscleDetails">
        等待選擇肌肉...
      </div>

    </div>
  `;

  container.appendChild(panel);

  const panelToggle =
    document.getElementById("panelToggle");

  const panelContent =
    document.getElementById("panelContent");

  let panelClosed = false;

  panelToggle.addEventListener("click",() => {

    panelClosed = !panelClosed;

    panelContent.style.display =
      panelClosed ? "none" : "block";

    panelToggle.textContent =
      panelClosed ? "展開 +" : "收合 −";

    panel.style.width =
      panelClosed ? "auto" : "190px";

  });

  // ==========================================
  // 7. 人體模型變數
  // ==========================================

  let human = null;

  let skinRoot = null;

  let muscleRoot = null;

  let muscleMeshes = [];

  let selectedMesh = null;

  let originalMaterial = null;

  let originalCamera = null;

  let originalTarget = null;

  // ==========================================
  // 8. 搜尋模型結構
  // ==========================================

  function findNamedObject(root,name) {

    let found = null;

    root.traverse(obj => {

      if (
        !found &&
        obj.name.toLowerCase() === name.toLowerCase()
      ) {
        found = obj;
      }

    });

    return found;

  }

  function hasNameInHierarchy(obj,pattern) {

    let current = obj;

    while (current && current !== human) {

      if (pattern.test(current.name || "")) {
        return true;
      }

      current = current.parent;

    }

    return false;

  }

  // ==========================================
  // 9. 肌肉顏色處理
  // ==========================================

  function prepareMuscles() {

    muscleMeshes = [];

    if (!human) return;

    skinRoot = findNamedObject(human,"skin");

    muscleRoot = findNamedObject(human,"muscles");

    // 搜尋模型內真正命名為肌肉的網格
    human.traverse(obj => {

      if (!obj.isMesh) return;

      const isMuscle =
        hasNameInHierarchy(obj,/muscle|pectoralis|deltoid|biceps|triceps|quadriceps|gluteus|latissimus/i);

      const isSkin =
        hasNameInHierarchy(obj,/skin/i);

      if (isMuscle && !isSkin) {

        muscleMeshes.push(obj);

      }

    });

    console.log("肌肉網格數量:",muscleMeshes.length);

    console.log("肌肉網格清單:",muscleMeshes);

    // 優先顯示肌肉層
    if (muscleRoot) {

      muscleRoot.visible = true;

    }

    // 隱藏皮膚
    if (skinRoot && muscleMeshes.length > 0) {

      skinRoot.visible = false;

    }

    // 有肌肉網格才隱藏骨骼及其他系統
    if (muscleMeshes.length > 0) {

      ["skeleton","organs","vessels","nerves"]
        .forEach(name => {

          const group = findNamedObject(human,name);

          if (group) {
            group.visible = false;
          }

        });

    }

    // 肌肉改成紅粉色
    muscleMeshes.forEach(mesh => {

      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];

      materials.forEach(mat => {

        if (mat.color) {
          mat.color.set(0xc96b65);
        }

        if (mat.emissive) {
          mat.emissive.set(0x351010);
          mat.emissiveIntensity = 0.12;
        }

        mat.needsUpdate = true;

      });

    });

  }

  // ==========================================
  // 10. 載入 3D 人體
  // ==========================================

  const loader = new GLTFLoader();

  loader.setMeshoptDecoder(MeshoptDecoder);

  const modelURL =
    "https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/models/anatomy-male.glb";

  loader.load(

    modelURL,

    function(gltf) {

      human = gltf.scene;

      scene.add(human);

      console.log("人體載入成功");

      // 列出所有模型部件
      human.traverse(obj => {

        if (obj.name) {
          console.log("模型部件:",obj.name);
        }

      });

      // 處理肌肉
      prepareMuscles();

      // 自動調整人體位置
      const box = new THREE.Box3().setFromObject(human);

      const size = new THREE.Vector3();

      const center = new THREE.Vector3();

      box.getSize(size);

      box.getCenter(center);

      if (size.y > 0) {

        const scale = 2.6 / size.y;

        human.scale.setScalar(scale);

        human.position.set(
          -center.x * scale,
          -center.y * scale,
          -center.z * scale
        );

      }

      const finalBox =
        new THREE.Box3().setFromObject(human);

      const sphere =
        finalBox.getBoundingSphere(new THREE.Sphere());

      const radius = Math.max(sphere.radius,0.5);

      const distance =
        radius /
        Math.sin(
          THREE.MathUtils.degToRad(camera.fov/2)
        ) * 1.15;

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

      originalCamera = camera.position.clone();

      originalTarget = controls.target.clone();

      loading.textContent =
        "人體解剖模型載入完成";

      setTimeout(() => loading.remove(),2000);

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
        "模型載入失敗，請檢查網絡或網址。";

    }

  );

  // ==========================================
  // 11. 點擊肌肉
  // ==========================================

  const raycaster = new THREE.Raycaster();

  const mouse = new THREE.Vector2();

  function restoreSelected() {

    if (selectedMesh && originalMaterial) {

      const cloned = selectedMesh.material;

      selectedMesh.material = originalMaterial;

      const materials = Array.isArray(cloned)
        ? cloned
        : [cloned];

      materials.forEach(mat => mat.dispose());

    }

    selectedMesh = null;

    originalMaterial = null;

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

      // 只選取肌肉網格
      const targets = muscleMeshes.length > 0
        ? muscleMeshes
        : human.children;

      const hits = raycaster.intersectObjects(
        targets,
        true
      );

      if (!hits.length) {

        console.log("沒有選取到肌肉");

        return;

      }

      const mesh = hits[0].object;

      if (!mesh.isMesh) return;

      restoreSelected();

      selectedMesh = mesh;

      originalMaterial = mesh.material;

      const cloned = Array.isArray(mesh.material)
        ? mesh.material.map(mat => mat.clone())
        : mesh.material.clone();

      mesh.material = cloned;

      const materials = Array.isArray(cloned)
        ? cloned
        : [cloned];

      materials.forEach(mat => {

        if (mat.emissive) {

          mat.emissive.set(0xff6600);

          mat.emissiveIntensity = 0.8;

        }

      });

      // 取得模型名稱
      const hierarchy = [];

      let current = mesh;

      while (current && current !== human) {

        if (current.name) {
          hierarchy.unshift(current.name);
        }

        current = current.parent;

      }

      const details =
        document.getElementById("muscleDetails");

      details.innerHTML = "";

      const heading = document.createElement("h3");

      heading.textContent =
        mesh.name || "Muscle";

      heading.style.color = "#b45353";

      details.appendChild(heading);

      const data = [

        ["中文名稱","待確認實際肌肉名稱"],

        ["Origin 起點","待建立準確肌肉資料"],

        ["Insertion 止點","待建立準確肌肉資料"],

        ["Action 功能","待建立準確肌肉資料"]

      ];

      data.forEach(([label,value]) => {

        const p = document.createElement("p");

        const b = document.createElement("b");

        b.textContent = label;

        const span = document.createElement("span");

        span.textContent = value;

        p.appendChild(b);

        p.appendChild(document.createElement("br"));

        p.appendChild(span);

        details.appendChild(p);

      });

      const small = document.createElement("small");

      small.textContent =
        "Model: " + hierarchy.join(" → ");

      details.appendChild(small);

      console.log("選取肌肉:",mesh.name);

      console.log("肌肉層級:",hierarchy);

    }
  );

  // ==========================================
  // 12. 重設視角
  // ==========================================

  const reset =
    document.getElementById("reset3d");

  if (reset) {

    reset.addEventListener("click",() => {

      if (!originalCamera) return;

      camera.position.copy(originalCamera);

      controls.target.copy(originalTarget);

      controls.update();

      restoreSelected();

    });

  }

  // ==========================================
  // 13. 畫面自動調整
  // ==========================================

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

  // ==========================================
  // 14. 啟動 3D
  // ==========================================

  function animate() {

    requestAnimationFrame(animate);

    controls.update();

    renderer.render(scene,camera);

  }

  animate();

  // ==========================================
  // 15. 授權資料
  // ==========================================

  const credit = document.createElement("small");

  credit.textContent =
    "3D Model: Open Anatomy 3D | CC BY 4.0";

  credit.style.cssText = `
    position:absolute;
    bottom:3px;
    left:5px;
    font-size:10px;
    color:#64748b;
    z-index:2;
  `;

  container.appendChild(credit);

}
