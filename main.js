import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

let map_size = 129;
let map_height = Array.from({length: map_size}, () => [])

function generate_heightmap () {
    map_height[0][0] = Math.random();
    map_height[0][map_size - 1] = Math.random();
    map_height[map_size - 1][0] = Math.random();
    map_height[map_size - 1][map_size - 1] = Math.random();

    for (let step = map_size - 1; step >= 2; step /= 2) {
        let half_step = step / 2;
        // Diamond step
        for (let x = half_step; x < map_size; x += step) {
            for (let y = half_step; y < map_size; y += step) {
                let avg = (map_height[x - half_step][y - half_step] +
                           map_height[x - half_step][y + half_step] +
                           map_height[x + half_step][y - half_step] +
                           map_height[x + half_step][y + half_step]) / 4;
                map_height[x][y] = avg + (Math.random() * 2 - 1) * (step / map_size);
            }
        }
        // Square step
        for (let x = 0; x < map_size; x += half_step) {
            for (let y = (x + half_step) % step; y < map_size; y += step) {
                let sum = 0;
                let count = 0;
                if (x - half_step >= 0) {
                    sum += map_height[x - half_step][y];
                    count++;
                }
                if (x + half_step < map_size) {
                    sum += map_height[x + half_step][y];
                    count++;
                }
                if (y - half_step >= 0) {
                    sum += map_height[x][y - half_step];
                    count++;
                }
                if (y + half_step < map_size) {
                    sum += map_height[x][y + half_step];
                    count++;
                }
                let avg = sum / count;
                map_height[x][y] = avg + (Math.random() * 2 - 1) * (step / map_size);
            }
        }
    }
    console.log(map_height);
}

generate_heightmap();

//Three.jsのセットアップ
let width = window.innerWidth;
let height = window.innerHeight;

// レンダラーを作成
const canvasElement = document.querySelector('#main_canvas')
const renderer = new THREE.WebGLRenderer({
  canvas: canvasElement,
});
renderer.setSize(width, height);

// シーンを作成
const scene = new THREE.Scene();

// カメラを作成
const camera = new THREE.PerspectiveCamera(45, width / height, 1, 10000);
camera.position.set(1000, 1000, 2000);

// カメラコントローラーを作成
const controls = new OrbitControls(camera, canvasElement);

// 形状とマテリアルからメッシュを作成します
const geometry = new THREE.PlaneGeometry(
    1000,
    1000,
    map_size - 1,
    map_size - 1
);

const pos = geometry.attributes.position;
console.log(pos);

for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);

    const h = map_height[
      Math.floor((x + 500) / 1000 * 128)
    ][
      Math.floor((y + 500) / 1000 * 128)
    ];
  
    pos.setZ(i, h * 200); // 高さ倍率
  }

  pos.needsUpdate = true;
geometry.computeBoundingBox();

const minH = geometry.boundingBox.min.z;
const maxH = geometry.boundingBox.max.z;
const colors = [];

const lowColor  = new THREE.Color(0x2ecc71); // 低地
const highColor = new THREE.Color(0xffffff); // 高地

for (let i = 0; i < pos.count; i++) {
  const h = pos.getZ(i);

  // 0〜1 に正規化
  const t = THREE.MathUtils.clamp(
    (h - minH) / (maxH - minH),
    0,
    1
  );

  const c = new THREE.Color();
  if (t < 0.2) {
    c.lerpColors(
      new THREE.Color(0x1e90ff),
      lowColor,
      t / 0.2
    );
  } else {
    c.lerpColors(lowColor, highColor, t);
  }

  colors.push(c.r, c.g, c.b);
}

geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(colors, 3)
  );
  
  geometry.computeVertexNormals();
  

const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
        vertexColors: true
      })
  );
  mesh.rotation.x = -Math.PI / 2;
  scene.add(mesh);
  

const light = new THREE.DirectionalLight(0xFFFFFF);
light.position.set(1, 1, 1);
scene.add(light);

tick();

// 毎フレーム時に実行されるループイベントです
function tick() {
  // レンダリング
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

// リサイズ対応
window.addEventListener("resize", () => {
    width = window.innerWidth;
    height = window.innerHeight;
  
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  });