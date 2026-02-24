import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ======= Scena & Camera ======= //
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(
    70,
    window.innerWidth / window.innerHeight,
    0.1,
    100
);
camera.position.set(2, 2, 2);

// ======= Renderer ========= //
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.getElementById('illustration-3d-container')
    .appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(-2, 0.5, 0.5);
controls.update();

// ======== Lighting & Axes helper======= //
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(5, 10, 7);
dirLight.castShadow = true;
scene.add(dirLight);

const axesHelper = new THREE.AxesHelper(2);
scene.add(axesHelper);

// ======== Loader ======== //
const loader = new FBXLoader();

loader.load('model/wood/wood.fbx', (object) => {

    object.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
        }
    });

    const wood = object;

    function createWood(length, height, depth, position) {
        const piece = wood.clone(true);
        piece.scale.set(length, height, depth);
        piece.position.set(position.x, position.y, position.z);
        scene.add(piece);
    }

    // ====== Creating object ======= //
    
    createWood(3, 0.2, 0.5, { x: -3, y: 0.2, z: 0.5 });

    createWood(2, 0.2, 0.5, { x: -3.08, y: 0.2, z: 1.5 });

    createWood(2, 0.2, 0.4, { x: -3.12, y: 0.6, z: 1.2 });
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
    controls.update();
    renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);