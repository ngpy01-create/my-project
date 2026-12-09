

import * as THREE from "https://esm.sh/three@0.180.0";

import { OrbitControls } from "https://esm.sh/three@0.180.0/examples/jsm/controls/OrbitControls.js";

import { GLTFLoader } from "https://esm.sh/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";

import { MeshoptDecoder } from "https://esm.sh/three@0.180.0/examples/jsm/libs/meshopt_decoder.module.js";

const container = document.getElementById("anatomy3d");

if (container) {
  container.innerHTML = "";

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf1f5f9);

  const camera = new THREE.PerspectiveCamera(
    40,
    container.clientWidth / 520,
    0.1,
    100
  );

  camera.position.set(0, 1.05, 3.8);

  const renderer = new THREE.WebGLRenderer({
    antialias: true
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );

  renderer.setSize(container.clientWidth, 520);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0xf1f5f9);

  container.appendChild(renderer.domElement);

  // 人體旋轉控制
  const controls = new OrbitControls(
    camera,
    renderer.domElement
  );

  controls.enableDamping = true;
  controls.minDistance = 1.8;
  controls.maxDistance = 7;
  controls.target.set(0, 0.95, 0);

  // 燈光
  scene.add(
    new THREE.HemisphereLight(
      0xffffff,
      0x64748b,
      2
    )
  );

  const light = new THREE.DirectionalLight(
    0xffffff,
    2.5
  );

  light.position.set(4, 7, 5);
  scene.add(light);

  // 載入真正 3D 人體解剖模型
  const loader = new GLTFLoader();

  loader.setMeshoptDecoder(MeshoptDecoder);

  const modelURL =
    "https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/models/anatomy-male.glb";

  const loadingText = document.createElement("div");
  loadingText.textContent = "正在載入 3D 人體模型...";
  loadingText.style.padding = "10px";
  container.appendChild(loadingText);

  loader.load(
    modelURL,

    function (gltf) {
      const human = gltf.scene;

      scene.add(human);

     
// 顯示皮膚及肌肉層
const skin = human.getObjectByName("skin");
const muscles = human.getObjectByName("muscles");

// 顯示皮膚，讓頭部可以出現
if (skin) {
  skin.visible = true;

  skin.traverse((obj) => {
    if (obj.isMesh) {
      const materials = Array.isArray(obj.material)
        ? obj.material
        : [obj.material];

      materials.forEach((mat) => {
        mat.transparent = true;
        mat.opacity = 0.15;
        mat.depthWrite = false;
        mat.needsUpdate = true;
      });
    }
  });
}

// 顯示肌肉，並調整為紅粉色
if (muscles) {
  muscles.visible = true;

  muscles.traverse((obj) => {
    if (obj.isMesh) {
      const materials = Array.isArray(obj.material)
        ? obj.material
        : [obj.material];

      materials.forEach((mat) => {
        if (mat.color) {
          mat.color.set(0xc96b65);
        }

        mat.needsUpdate = true;
      });
    }
  });
}

// 隱藏其他系統
["skeleton", "organs", "vessels", "nerves"]
  .forEach((name) => {
    const group = human.getObjectByName(name);
    if (group) group.visible = false;
  });


      loadingText.textContent =
        "3D 人體肌肉模型載入完成";

      console.log("3D 人體模型載入成功");

      console.log(
        "肌肉系統：",
        human.getObjectByName("muscles")
      );
    },

    function (progress) {
      if (progress.total > 0) {
        loadingText.textContent =
          "載入中：" +
          Math.round(
            progress.loaded / progress.total * 100
          ) + "%";
      }
    },

    function (error) {
      console.error("3D 模型載入失敗：", error);

      loadingText.textContent =
        "模型載入失敗，請檢查網絡或重新整理。";
    }
  );

  // 重設視角
  const reset = document.getElementById("reset3d");

  if (reset) {
    reset.addEventListener("click", () => {
      camera.position.set(0, 1.05, 3.8);
      controls.target.set(0, 0.95, 0);
      controls.update();
    });
  }

  // 自動調整畫面
  function resize() {
    const width = container.clientWidth;

    if (!width) return;

    camera.aspect = width / 520;
    camera.updateProjectionMatrix();

    renderer.setSize(width, 520);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(container);

  // 啟動
  function animate() {
    requestAnimationFrame(animate);

    controls.update();
    renderer.render(scene, camera);
  }

  animate();

  // 模型來源及授權
  const credit = document.createElement("small");

  credit.textContent =
    "3D Model: Open Anatomy 3D | CC BY 4.0";

  container.appendChild(credit);
}
