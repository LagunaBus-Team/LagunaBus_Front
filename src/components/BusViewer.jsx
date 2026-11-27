import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const TEXTURAS_CAMION = [
  { url: '/models/autobus/piso camion.jpg', materialNames: ['blinn2.001'], repeat: [8, 20] },
  {
    url: '/models/autobus/860250.jpeg',
    materialNames: ['aistandarsurface11.001', 'aistandardsurface11.001'],
  },
  {
    url: '/models/autobus/silla gris1.jpg',
    materialNames: ['aistandarsurface1.001', 'aistandardsurface1.001'],
    repeat: [4, 4],
  },
];
const MATERIAL_VIDRIO = 'vidrio.001';
const MATERIAL_CARROCERIA = 'blinn5.001';

function logModelStructure(model) {
  const inventory = [];
  model.traverse(object => {
    if (!object.isMesh) return;
    inventory.push({
      kind: 'Mesh',
      name: object.name || '(sin nombre)',
      type: object.type,
    });

    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach(material => {
      inventory.push({
        kind: 'Material',
        name: material?.name || '(sin nombre)',
        type: material?.type || '(tipo desconocido)',
        mesh: object.name || '(sin nombre)',
      });
    });
  });
  console.log('[BusViewer] Inventario de mallas y materiales:', inventory);
}

function disposeModel(model, materialClones) {
  model.traverse(object => {
    if (!object.isMesh) return;
    object.geometry?.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    const cached = materialClones.get(object);
    const allMaterials = [
      ...materials,
      ...(cached?.originalMaterials ?? []),
      ...(cached?.clones.values() ?? []),
    ];
    [...new Set(allMaterials)].forEach(material => material?.dispose());
  });
}

function disposeTextures(textures) {
  [...new Set(textures)].forEach(texture => texture.dispose());
}

async function loadTruckTextures() {
  const loader = new THREE.TextureLoader();
  const results = await Promise.allSettled(TEXTURAS_CAMION.map(async definition => {
    const texture = await loader.loadAsync(encodeURI(definition.url));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = false;
    if (definition.repeat) {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(...definition.repeat);
    }
    texture.needsUpdate = true;
    return { ...definition, texture };
  }));
  const failedIndex = results.findIndex(result => result.status === 'rejected');

  if (failedIndex !== -1) {
    disposeTextures(results
      .filter(result => result.status === 'fulfilled')
      .map(result => result.value.texture));
    const failedTexture = TEXTURAS_CAMION[failedIndex].url;
    const reason = results[failedIndex].reason;
    throw new Error(`No se pudo cargar la textura ${failedTexture}: ${reason.message}`);
  }

  return results.map(result => result.value);
}

function applyTruckMaterials(model, textures) {
  const materialsByName = new Map();
  model.traverse(object => {
    if (!object.isMesh) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach(material => {
      if (!material?.name) return;
      const key = material.name.toLowerCase();
      const entries = materialsByName.get(key) ?? [];
      entries.push(material);
      materialsByName.set(key, entries);
    });
  });

  textures.forEach(({ materialNames, texture, url }) => {
    const materials = [...new Set(materialNames.flatMap(name => materialsByName.get(name.toLowerCase()) ?? []))];
    if (!materials.length) {
      throw new Error(`No existe ninguno de los materiales "${materialNames.join(', ')}" para aplicar ${url}.`);
    }
    materials.forEach(material => {
      material.color = new THREE.Color(0xffffff);
      material.map = texture;
      material.needsUpdate = true;
    });
  });

  const glassMaterials = materialsByName.get(MATERIAL_VIDRIO.toLowerCase());
  if (!glassMaterials?.length) {
    throw new Error(`No existe el material de vidrio "${MATERIAL_VIDRIO}".`);
  }
  glassMaterials.forEach(material => {
    material.transparent = true;
    material.opacity = 0.3;
    material.depthWrite = false;
    material.roughness = 0.1;
    material.needsUpdate = true;
  });

  const bodyMaterials = materialsByName.get(MATERIAL_CARROCERIA.toLowerCase()) ?? [];
  bodyMaterials.forEach(material => {
    if (material.map) return;
    material.roughness = 0.35;
    material.metalness = 0.15;
    material.needsUpdate = true;
  });
}

function colorizeTarget(model, color, targetMeshName, materialClones) {
  model.traverse(object => {
    if (!object.isMesh) return;

    let cached = materialClones.get(object);
    if (!cached) {
      const originalMaterials = Array.isArray(object.material) ? object.material : [object.material];
      cached = { originalMaterials, clones: new Map() };
      materialClones.set(object, cached);
    }

    const meshMatches = object.name === targetMeshName;
    const materials = cached.originalMaterials.map((material, index) => {
      const targetMatches = meshMatches || material.name === targetMeshName;
      if (!targetMatches || material.name === MATERIAL_VIDRIO || material.map) return material;

      let clone = cached.clones.get(index);
      if (!clone) {
        clone = material.clone();
        cached.clones.set(index, clone);
      }
      if (clone.color) clone.color.set(color);
      return clone;
    });

    object.material = Array.isArray(object.material) ? materials : materials[0];
  });
}

export default function BusViewer({ routeColor, targetMeshName }) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const modelRef = useRef(null);
  const materialClonesRef = useRef(new WeakMap());
  const texturesRef = useRef([]);
  const routeColorRef = useRef(routeColor);
  const targetMeshNameRef = useRef(targetMeshName);
  const [status, setStatus] = useState('loading');

  routeColorRef.current = routeColor;
  targetMeshNameRef.current = targetMeshName;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let disposed = false;
    let frameId;
    let observer;
    let model;
    let shadowReceiver;
    let environmentTarget;
    let pmremGenerator;
    let environmentScene;
    const scene = new THREE.Scene();
    scene.background = null;

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.3);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.set(2048, 2048);
    directionalLight.shadow.bias = -0.0001;
    directionalLight.shadow.normalBias = 0.02;
    scene.add(directionalLight);
    scene.add(directionalLight.target);

    scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x46515d, 0.5));

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    environmentScene = new RoomEnvironment();
    environmentTarget = pmremGenerator.fromScene(environmentScene, 0.04);
    scene.environment = environmentTarget.texture;
    environmentScene.dispose();
    environmentScene = null;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 0.5;
    controls.maxDistance = 100;
    sceneRef.current = scene;

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    const modelPromise = new GLTFLoader().loadAsync('/models/camion.glb');
    const texturesPromise = loadTruckTextures();
    Promise.allSettled([modelPromise, texturesPromise]).then(([modelResult, texturesResult]) => {
      const loadedModel = modelResult.status === 'fulfilled' ? modelResult.value.scene : null;
      const loadedTextures = texturesResult.status === 'fulfilled'
        ? texturesResult.value.map(entry => entry.texture)
        : [];

      if (disposed) {
        if (loadedModel) disposeModel(loadedModel, materialClonesRef.current);
        disposeTextures(loadedTextures);
        return;
      }

      if (modelResult.status === 'rejected' || texturesResult.status === 'rejected') {
        if (loadedModel) disposeModel(loadedModel, materialClonesRef.current);
        disposeTextures(loadedTextures);
        throw modelResult.status === 'rejected' ? modelResult.reason : texturesResult.reason;
      }

      model = loadedModel;
      logModelStructure(model);
      texturesRef.current = loadedTextures;
      applyTruckMaterials(model, texturesResult.value);

      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const maxDimension = Math.max(size.x, size.y, size.z, 0.1);
      model.position.sub(center);

      const groundY = bounds.min.y - center.y - 0.01;
      const groundSize = Math.max(size.x, size.z) * 1.3;
      shadowReceiver = new THREE.Mesh(
        new THREE.PlaneGeometry(groundSize, groundSize),
        new THREE.ShadowMaterial({ color: 0x18202a, opacity: 0.2 }),
      );
      shadowReceiver.name = 'camion-shadow-receiver';
      shadowReceiver.rotation.x = -Math.PI / 2;
      shadowReceiver.position.set(0, groundY, 0);
      shadowReceiver.receiveShadow = true;
      scene.add(shadowReceiver);

      model.traverse(object => {
        if (!object.isMesh) return;
        object.castShadow = true;
        object.receiveShadow = true;
      });

      const lightOffset = maxDimension * 1.4;
      directionalLight.position.set(lightOffset * 0.6, lightOffset, lightOffset * 0.75);
      directionalLight.target.position.set(0, groundY, 0);
      const shadowExtent = Math.max(size.x, size.z) * 0.75;
      directionalLight.shadow.camera.left = -shadowExtent;
      directionalLight.shadow.camera.right = shadowExtent;
      directionalLight.shadow.camera.top = shadowExtent;
      directionalLight.shadow.camera.bottom = -shadowExtent;
      directionalLight.shadow.camera.far = maxDimension * 5;
      directionalLight.shadow.camera.updateProjectionMatrix();

      scene.add(model);
      modelRef.current = model;

      const distance = maxDimension / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      camera.position.set(distance * 1.35, distance * 0.8, distance * 1.35);
      camera.near = Math.max(maxDimension / 1000, 0.01);
      camera.far = Math.max(maxDimension * 100, 100);
      camera.updateProjectionMatrix();
      controls.target.set(0, 0, 0);
      controls.minDistance = maxDimension * 0.4;
      controls.maxDistance = maxDimension * 8;
      controls.update();

      colorizeTarget(model, routeColorRef.current, targetMeshNameRef.current, materialClonesRef.current);
      setStatus('ready');
    }).catch(error => {
      if (disposed) return;
      if (model) {
        scene.remove(model);
        disposeModel(model, materialClonesRef.current);
        model = null;
        modelRef.current = null;
      }
      disposeTextures(texturesRef.current);
      texturesRef.current = [];
      console.error('No se pudo preparar el visor 3D del camión:', error);
      setStatus('error');
    });

    const render = () => {
      if (disposed) return;
      frameId = window.requestAnimationFrame(render);
      controls.update();
      renderer.render(scene, camera);
    };
    render();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
      controls.dispose();
      if (model) disposeModel(model, materialClonesRef.current);
      disposeTextures(texturesRef.current);
      texturesRef.current = [];
      if (shadowReceiver) {
        scene.remove(shadowReceiver);
        shadowReceiver.geometry.dispose();
        shadowReceiver.material.dispose();
      }
      scene.environment = null;
      environmentTarget?.dispose();
      environmentScene?.dispose();
      pmremGenerator?.dispose();
      scene.clear();
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
      modelRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!modelRef.current) return;
    colorizeTarget(modelRef.current, routeColor, targetMeshName, materialClonesRef.current);
  }, [routeColor, targetMeshName]);

  return (
    <div ref={containerRef} className="dt-unidad__visor" id="visor-3d">
      {status !== 'ready' && (
        <p
          role="status"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            margin: 0,
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          {status === 'error'
            ? 'No se pudo cargar el modelo 3D o sus texturas. Verifica public/models/camion.glb y public/models/autobus/.'
            : 'Cargando modelo 3D...'}
        </p>
      )}
    </div>
  );
}
