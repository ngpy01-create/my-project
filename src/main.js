
import * as THREE from "https://esm.sh/three@0.180.0";

import { OrbitControls } from
"https://esm.sh/three@0.180.0/examples/jsm/controls/OrbitControls.js";

import { GLTFLoader } from
"https://esm.sh/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";

import { MeshoptDecoder } from
"https://esm.sh/three@0.180.0/examples/jsm/libs/meshopt_decoder.module.js";

// =====================================
// 1. 基本設定
// =====================================

const container = document.getElementById("anatomy3d");

if (container) {

  container.innerHTML = "";

  container.style.position = "relative";
  container.style.width = "100%";
  container.style.height = "520px";
  container.style.overflow = "hidden";
  container.style.background = "#edf2f7";

  // =====================================
  // 2. 建立 3D 場景
  // =====================================

  const scene = new THREE.Scene();

  scene.background = new THREE.Color(0xedf2f7);

  const camera = new THREE.PerspectiveCamera(
    40,
    1,
    0.01,
    100
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  renderer.toneMappingExposure = 1.25;

  renderer.setSize(
    container.clientWidth,
    container.clientHeight
  );

  container.appendChild(renderer.domElement);

  // =====================================
  // 3. 人體旋轉控制
  // =====================================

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

  // =====================================
  // 4. 燈光
  // =====================================

  scene.add(
    new THREE.HemisphereLight(
      0xffffff,
      0x718096,
      2.5
    )
  );

  const light1 = new THREE.DirectionalLight(
    0xffffff,
    3
  );

  light1.position.set(4, 7, 5);

  scene.add(light1);

  const light2 = new THREE.DirectionalLight(
    0xffffff,
    1.8
  );

  light2.position.set(-4, 3, 4);

  scene.add(light2);

  const light3 = new THREE.DirectionalLight(
    0xffffff,
    2
  );

  light3.position.set(0, 5, -5);

  scene.add(light3);

  // =====================================
  // 5. 載入提示
  // =====================================

  const loading = document.createElement("div");

  loading.textContent = "正在載入人體模型...";

  loading.style.cssText = `
    position:absolute;
    top:10px;
    left:10px;
    padding:8px 12px;
    background:white;
    border-radius:8px;
    z-index:10;
    font-size:12px;
    color:#243447;
  `;

  container.appendChild(loading);

  // =====================================
  // 6. Muscle Explorer 資料框
  // =====================================

  const panel = document.createElement("div");

  panel.style.cssText = `
    position:absolute;
    top:10px;
    right:10px;
    width:185px;
    max-width:30%;
    max-height:350px;
    overflow-y:auto;
    padding:10px;
    background:rgba(255,255,255,0.97);
    border-radius:10px;
    box-shadow:0 3px 12px #0002;
    z-index:5;
    color:#243447;
    font-size:12px;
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
        style="cursor:pointer;padding:5px">
        收合 −
      </button>

    </div>

    <div id="panelContent">

      <p>請點擊人體肌肉。</p>

      <p>Click a muscle.</p>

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

  let isPanelClosed = false;

  panelToggle.addEventListener("click", () => {

    isPanelClosed = !isPanelClosed;

    panelContent.style.display =
      isPanelClosed ? "none" : "block";

    panelToggle.textContent =
      isPanelClosed ? "展開 +" : "收合 −";

    panel.style.width =
      isPanelClosed ? "auto" : "185px";

  });

  // =====================================
  // 7. 模型資料
  // =====================================

  let human = null;

  let muscleRoot = null;

  let skinRoot = null;

  let selectedMesh = null;

  let originalMaterial = null;

  let originalCameraPosition = null;

  let originalTarget = null;

  // 搜尋模型內指定名稱的物件
  function findNamedObject(root, targetName) {

    let result = null;

    root.traverse((obj) => {

      if (
        !result &&
        obj.name.toLowerCase() ===
        targetName.toLowerCase()
      ) {

        result = obj;

      }

    });

    return result;

  }

  // =====================================
  // 8. 載入真正 3D 人體模型
  // =====================================

  const loader = new GLTFLoader();

  loader.setMeshoptDecoder(MeshoptDecoder);

  const modelURL =
    "https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/models/anatomy-male.glb";

  loader.load(

    modelURL,

    function(gltf) {

      human = gltf.scene;

      scene.add(human);

      console.log("人體模型載入成功");

      // 搜尋皮膚及肌肉群組
      skinRoot = findNamedObject(human, "skin");

      muscleRoot = findNamedObject(human, "muscles");

      console.log("Skin:", skinRoot);

      console.log("Muscles:", muscleRoot);

      // 保留原有顏色及材質
      human.traverse((obj) => {

        if (obj.isMesh) {

          obj.visible = true;

          obj.frustumCulled = false;

          if (obj.material) {

            const materials =
              Array.isArray(obj.material)
                ? obj.material
                : [obj.material];

            materials.forEach((mat) => {

              mat.needsUpdate = true;

            });

          }

          console.log(
            "模型部件:",
            obj.name
          );

        }

      });

      // 如果找到肌肉層，優先顯示肌肉
      if (muscleRoot) {

        muscleRoot.visible = true;

        if (skinRoot) {

          skinRoot.visible = false;

        }

        console.log("肌肉層已啟用");

        loading.textContent =
          "肌肉解剖模型已載入";

      } else {

        console.warn(
          "未找到 muscles 群組，保留原始模型"
        );

        loading.textContent =
          "人體模型已載入，待確認肌肉結構";

      }

      // =================================
      // 9. 自動調整人體大小及位置
      // =================================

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

      const radius = Math.max(sphere.radius, 0.5);

      const distance =
        radius /
        Math.sin(
          THREE.MathUtils.degToRad(camera.fov / 2)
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

      originalCameraPosition =
        camera.position.clone();

      originalTarget =
        controls.target.clone();

      setTimeout(() => {

        loading.remove();

      }, 2500);

    },

    function(progress) {

      if (progress.total > 0) {

        const percent = Math.round(
          progress.loaded / progress.total * 100
        );

        loading.textContent =
          "載入中 " + percent + "%";

      }

    },

    function(error) {

      console.error(
        "模型載入失敗:",
        error
      );

      loading.textContent =
        "載入失敗，請檢查網絡或模型網址";

    }

  );

  // =====================================
  // 10. 肌肉點擊系統
  // =====================================

  const raycaster = new THREE.Raycaster();

  const mouse = new THREE.Vector2();

  function restoreMuscle() {

    if (selectedMesh && originalMaterial) {

      const currentMaterial = selectedMesh.material;

      const clonedMaterials =
        Array.isArray(currentMaterial)
          ? currentMaterial
          : [currentMaterial];

      selectedMesh.material = originalMaterial;

      clonedMaterials.forEach((mat) => {

        mat.dispose();

      });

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

      raycaster.setFromCamera(mouse, camera);

      // 優先只搜尋肌肉群組
      let hits = muscleRoot
        ? raycaster.intersectObject(muscleRoot, true)
        : raycaster.intersectObject(human, true);

      // 排除皮膚
      if (!muscleRoot) {

        hits = hits.filter((hit) => {

          let obj = hit.object;

          while (obj && obj !== human) {

            if (/skin/i.test(obj.name)) {

              return false;

            }

            obj = obj.parent;

          }

          return true;

        });

      }

      if (!hits.length) {

        console.log("沒有選取到肌肉");

        return;

      }

      const mesh = hits[0].object;

      if (!mesh.isMesh) return;

      restoreMuscle();

      selectedMesh = mesh;

      originalMaterial = mesh.material;

      // 複製材質，避免破壞原始模型
      const cloned = Array.isArray(mesh.material)
        ? mesh.material.map(mat => mat.clone())
        : mesh.material.clone();

      mesh.material = cloned;

      const materialList = Array.isArray(cloned)
        ? cloned
        : [cloned];

      materialList.forEach((mat) => {

        if (mat.emissive) {

          mat.emissive.set(0xff6600);

          mat.emissiveIntensity = 0.8;

        }

      });

      // 取得完整模型名稱
      const hierarchy = [];

      let node = mesh;

      while (node && node !== human) {

        if (node.name) {

          hierarchy.unshift(node.name);

        }

        node = node.parent;

      }

      const muscleName =
        mesh.name || "Unnamed Muscle";

      const details =
        document.getElementById("muscleDetails");

      details.textContent = "";

      const heading = document.createElement("h3");

      heading.textContent = muscleName;

      heading.style.color = "#b45353";

      details.appendChild(heading);

      const information = [

        ["中文名稱", "待確認實際肌肉名稱"],

        ["Origin 起點", "待建立準確肌肉資料"],

        ["Insertion 止點", "待建立準確肌肉資料"],

        ["Action 功能", "待建立準確肌肉資料"]

      ];

      information.forEach(([title, value]) => {

        const p = document.createElement("p");

        p.innerHTML = "<b></b><br><span></span>";

        p.querySelector("b").textContent = title;

        p.querySelector("span").textContent = value;

        details.appendChild(p);

      });

      const hierarchyText =
        document.createElement("small");

      hierarchyText.textContent =
        "Model: " + hierarchy.join(" → ");

      details.appendChild(hierarchyText);

      console.log("選取肌肉:", muscleName);

      console.log("模型層級:", hierarchy);

    }
  );

  // =====================================
  // 11. 重設視角
  // =====================================

  const reset =
    document.getElementById("reset3d");

  if (reset) {

    reset.addEventListener("click", () => {

      if (!originalCameraPosition) return;

      camera.position.copy(
        originalCameraPosition
      );

      controls.target.copy(
        originalTarget
      );

      controls.update();

      restoreMuscle();

    });

  }

  // =====================================
  // 12. 自動調整畫面
  // =====================================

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

  // =====================================
  // 13. 啟動 3D
  // =====================================

  function animate() {

    requestAnimationFrame(animate);

    controls.update();

    renderer.render(scene, camera);

  }

  animate();

  // =====================================
  // 14. 模型來源
  // =====================================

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

