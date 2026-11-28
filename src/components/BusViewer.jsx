import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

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
const CAMPOS_LETREROS = [
  { campo: 'texto_frente_1', nombre: 'camion-texto-frente-1', escalaFuente: 1.35 },
  { campo: 'texto_frente_2', nombre: 'camion-texto-frente-2', escalaFuente: 1, fondo: '#fff' },
  { campo: 'texto_lado_izq', nombre: 'camion-texto-lado-izq', escalaFuente: 1.35 },
  { campo: 'texto_lado_der', nombre: 'camion-texto-lado-der', escalaFuente: 1.35 },
];

function envolverTexto(context, texto, anchoMaximo) {
  const lineas = [];
  let linea = '';

  for (const palabra of texto.split(/\s+/)) {
    if (context.measureText(palabra).width > anchoMaximo) {
      if (linea) {
        lineas.push(linea);
        linea = '';
      }

      let fragmento = '';
      for (const caracter of Array.from(palabra)) {
        if (fragmento && context.measureText(fragmento + caracter).width > anchoMaximo) {
          lineas.push(fragmento);
          fragmento = caracter;
        } else {
          fragmento += caracter;
        }
      }
      linea = fragmento;
      continue;
    }

    const candidata = linea ? `${linea} ${palabra}` : palabra;
    if (linea && context.measureText(candidata).width > anchoMaximo) {
      lineas.push(linea);
      linea = palabra;
    } else {
      linea = candidata;
    }
  }

  if (linea) lineas.push(linea);
  return lineas;
}

function dibujarTextoLetrero(canvas, texto, color, escalaFuente, fondo) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No se pudo crear el contexto 2D para los textos del camión.');

  context.clearRect(0, 0, canvas.width, canvas.height);
  if (fondo) {
    context.fillStyle = fondo;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (!texto) return;

  const padding = Math.max(8, Math.round(canvas.height * 0.08));
  const anchoMaximo = canvas.width - padding * 2;
  const altoMaximo = canvas.height - padding * 2;
  let tamanoFuente = Math.min(150, altoMaximo * 0.7) * escalaFuente;
  let lineas = [];

  while (tamanoFuente >= 18) {
    context.font = `700 ${tamanoFuente}px Arial, sans-serif`;
    lineas = envolverTexto(context, texto, anchoMaximo);
    if (lineas.length * tamanoFuente * 1.12 <= altoMaximo) break;
    tamanoFuente -= 2;
  }

  context.font = `700 ${tamanoFuente}px Arial, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  const altoLinea = tamanoFuente * 1.12;
  const inicioY = canvas.height / 2 - ((lineas.length - 1) * altoLinea) / 2;

  lineas.forEach((linea, index) => {
    const y = inicioY + index * altoLinea;
    context.strokeStyle = 'rgba(0, 0, 0, 0.8)';
    context.lineWidth = Math.max(5, tamanoFuente * 0.1);
    context.strokeText(linea, canvas.width / 2, y, anchoMaximo);
    context.fillStyle = color;
    context.fillText(linea, canvas.width / 2, y, anchoMaximo);
  });
}

function dibujarTextoLetreroUnaLinea(canvas, texto, color, fondo) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No se pudo crear el contexto 2D para los textos del camión.');

  context.clearRect(0, 0, canvas.width, canvas.height);
  if (fondo) {
    context.fillStyle = fondo;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (!texto) return;

  const padding = Math.max(8, Math.round(canvas.height * 0.08));
  const anchoMaximo = canvas.width - padding * 2;
  const altoMaximo = canvas.height - padding * 2;
  let tamanoFuente = Math.min(150, altoMaximo * 0.7);

  context.font = `700 ${tamanoFuente}px Arial, sans-serif`;
  while (tamanoFuente > 18 && context.measureText(texto).width > anchoMaximo) {
    tamanoFuente -= 2;
    context.font = `700 ${tamanoFuente}px Arial, sans-serif`;
  }

  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.strokeStyle = 'rgba(0, 0, 0, 0.8)';
  context.lineWidth = Math.max(5, tamanoFuente * 0.1);
  context.strokeText(texto, canvas.width / 2, canvas.height / 2, anchoMaximo);
  context.fillStyle = color;
  context.fillText(texto, canvas.width / 2, canvas.height / 2, anchoMaximo);
}

function crearGeometriaDeMaterial(mesh, materialIndex) {
  const source = mesh.geometry;
  const groups = source.groups.filter(group => group.materialIndex === materialIndex);
  if (!groups.length) {
    if (materialIndex === 0 && !Array.isArray(mesh.material)) return source.clone();
    throw new Error(`No se encontró el grupo de material ${materialIndex} para proyectar un texto.`);
  }

  const indices = [];
  groups.forEach(group => {
    const end = group.start + group.count;
    for (let index = group.start; index < end; index += 1) {
      indices.push(source.index ? source.index.getX(index) : index);
    }
  });

  const geometry = new THREE.BufferGeometry();
  Object.entries(source.attributes).forEach(([name, attribute]) => geometry.setAttribute(name, attribute));
  geometry.setIndex(indices);
  return geometry;
}

function crearGeometriaLetrero(model, bounds, spec) {
  model.updateMatrixWorld(true);

  const normalBuscada = new THREE.Vector3(...spec.normal).normalize();
  const anchor = new THREE.Vector3(...spec.position);
  const maxDimension = Math.max(bounds.getSize(new THREE.Vector3()).length(), 1);
  const raycaster = new THREE.Raycaster(
    anchor.clone().addScaledVector(normalBuscada, maxDimension),
    normalBuscada.clone().negate(),
    0,
    maxDimension * 3,
  );
  const hit = raycaster.intersectObject(model, true).find(intersection => {
    const materials = Array.isArray(intersection.object.material)
      ? intersection.object.material
      : [intersection.object.material];
    return materials[intersection.face.materialIndex]?.name === spec.surfaceMaterial;
  });

  if (!hit) {
    throw new Error(`No se encontró la superficie "${spec.surfaceMaterial}" para ${spec.campo}.`);
  }

  const materialIndex = hit.face.materialIndex;
  const materialGeometry = crearGeometriaDeMaterial(hit.object, materialIndex);
  const surfaceMesh = new THREE.Mesh(materialGeometry);
  surfaceMesh.matrixAutoUpdate = false;
  surfaceMesh.matrix.copy(hit.object.matrixWorld);
  surfaceMesh.matrixWorld.copy(hit.object.matrixWorld);
  surfaceMesh.matrixWorldNeedsUpdate = false;

  const normalMatrix = new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld);
  const normal = hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();
  const widthAxis = new THREE.Vector3(...spec.widthAxis);
  widthAxis.addScaledVector(normal, -widthAxis.dot(normal)).normalize();
  const heightAxis = new THREE.Vector3().crossVectors(normal, widthAxis).normalize();
  const orientationMatrix = new THREE.Matrix4().makeBasis(widthAxis, heightAxis, normal);
  const orientation = new THREE.Euler().setFromRotationMatrix(orientationMatrix);
  const projectorPosition = hit.point.clone().addScaledVector(normal, 0.015);
  const projectorSize = new THREE.Vector3(spec.width, spec.height, 0.2);
  const geometry = new DecalGeometry(surfaceMesh, projectorPosition, orientation, projectorSize);
  materialGeometry.dispose();

  const positionAttribute = geometry.getAttribute('position');
  if (!positionAttribute?.count) {
    geometry.dispose();
    throw new Error(`No se pudo proyectar el texto sobre la superficie de ${spec.campo}.`);
  }

  const inverseModelMatrix = model.matrixWorld.clone().invert();
  const localNormalMatrix = new THREE.Matrix3().getNormalMatrix(inverseModelMatrix);
  const normalAttribute = geometry.getAttribute('normal');
  const fallbackNormal = normal.clone();

  for (let index = 0; index < positionAttribute.count; index += 1) {
    const point = new THREE.Vector3().fromBufferAttribute(positionAttribute, index);
    const vertexNormal = normalAttribute
      ? new THREE.Vector3().fromBufferAttribute(normalAttribute, index).normalize()
      : fallbackNormal;
    point.addScaledVector(vertexNormal, 0.003).applyMatrix4(inverseModelMatrix);
    positionAttribute.setXYZ(index, point.x, point.y, point.z);

    if (normalAttribute) {
      vertexNormal.applyMatrix3(localNormalMatrix).normalize();
      normalAttribute.setXYZ(index, vertexNormal.x, vertexNormal.y, vertexNormal.z);
    }
  }

  positionAttribute.needsUpdate = true;
  if (normalAttribute) normalAttribute.needsUpdate = true;
  geometry.computeBoundingSphere();

  return geometry;
}

function crearLetrerosRuta(model, bounds, size, renderer, textos, routeColor) {
  const group = new THREE.Group();
  group.name = 'camion-letreros-ruta';

  const anchoFrente = Math.min(size.z * 0.78, 3.2);
  const altoFrente = 0.28;
  const anchoFrenteInferior = Math.min(size.z * 0.34, 1.4);
  const altoFrenteInferior = 0.24;
  const anchoCostado = Math.min(size.x * 0.2, 2.6);
  const altoCostado = 0.54;
  const frenteX = bounds.max.x - size.x * 0.04 + 0.035;
  const centroFranjaNegraY = bounds.max.y - size.y * 0.21;
  const esquinaInferiorFrenteY = bounds.min.y + size.y * 0.6;
  const centroCostadoY = bounds.min.y + size.y * 0.48;
  const centroCostadoX = bounds.getCenter(new THREE.Vector3()).x;
  const costadoZ = Math.min(size.z * 0.44, 1.82) + 0.04;
  const posiciones = {
    texto_frente_1: {
      width: anchoFrente,
      height: altoFrente,
      position: [frenteX, centroFranjaNegraY, 0],
      normal: [1, 0, 0],
      widthAxis: [0, 0, -1],
      surfaceMaterial: 'negro.001',
    },
    texto_frente_2: {
      width: anchoFrenteInferior,
      height: altoFrenteInferior,
      position: [frenteX + 0.2, esquinaInferiorFrenteY, Math.min(size.z * 0.23, 0.9)],
      normal: [1, 0, 0],
      widthAxis: [0, 0, -1],
      surfaceMaterial: 'vidrio.001',
    },
    texto_lado_izq: {
      width: anchoCostado,
      height: altoCostado,
      position: [centroCostadoX, centroCostadoY, -costadoZ],
      normal: [0, 0, -1],
      widthAxis: [-1, 0, 0],
      surfaceMaterial: 'blanco.001',
    },
    texto_lado_der: {
      width: anchoCostado,
      height: altoCostado,
      position: [centroCostadoX, centroCostadoY, costadoZ],
      normal: [0, 0, 1],
      widthAxis: [1, 0, 0],
      surfaceMaterial: 'blanco.001',
    },
  };
  const letreros = new Map();

  model.add(group);

  CAMPOS_LETREROS.forEach(({ campo, nombre }) => {
    const spec = { campo, ...posiciones[campo] };
    const canvas = document.createElement('canvas');
    const aspectRatio = spec.width / spec.height;
    canvas.height = Math.min(256, Math.floor(renderer.capabilities.maxTextureSize / Math.max(aspectRatio, 1)));
    canvas.width = Math.ceil(canvas.height * aspectRatio);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const mesh = new THREE.Mesh(crearGeometriaLetrero(model, bounds, spec), material);
    mesh.name = nombre;
    mesh.renderOrder = 2;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
    letreros.set(campo, { canvas, mesh, texture, texto: null, color: null });
  });

  actualizarLetrerosRuta(letreros, textos, routeColor);
  return letreros;
}

function actualizarLetrerosRuta(letreros, textos, routeColor) {
  if (!letreros) return;

  CAMPOS_LETREROS.forEach(({ campo, escalaFuente, fondo }) => {
    const letrero = letreros.get(campo);
    const texto = typeof textos[campo] === 'string' ? textos[campo].trim().replace(/\s+/g, ' ') : '';
    if (letrero.texto === texto && letrero.color === routeColor) return;
    letrero.texto = texto;
    letrero.color = routeColor;
    letrero.mesh.visible = Boolean(texto);
    if (campo === 'texto_frente_2') {
      dibujarTextoLetreroUnaLinea(letrero.canvas, texto, routeColor, fondo);
      letrero.texture.needsUpdate = true;
    } else {
      dibujarTextoLetrero(letrero.canvas, texto, routeColor, escalaFuente, fondo);
      letrero.texture.needsUpdate = true;
    }
  });
}

function disposeRouteSignage(letreros) {
  letreros?.forEach(({ texture }) => texture.dispose());
}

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

export default function BusViewer({
  routeColor,
  targetMeshName,
  texto_frente_1 = '',
  texto_frente_2 = '',
  texto_lado_izq = '',
  texto_lado_der = '',
}) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const modelRef = useRef(null);
  const routeSignageRef = useRef(null);
  const materialClonesRef = useRef(new WeakMap());
  const texturesRef = useRef([]);
  const routeColorRef = useRef(routeColor);
  const targetMeshNameRef = useRef(targetMeshName);
  const routeTextsRef = useRef({});
  const [status, setStatus] = useState('loading');

  routeColorRef.current = routeColor;
  targetMeshNameRef.current = targetMeshName;
  routeTextsRef.current = { texto_frente_1, texto_frente_2, texto_lado_izq, texto_lado_der };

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
      routeSignageRef.current = crearLetrerosRuta(
        model,
        bounds,
        size,
        renderer,
        routeTextsRef.current,
        routeColorRef.current
      );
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

      const verticalHalfFov = THREE.MathUtils.degToRad(camera.fov / 2);
      const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * camera.aspect);
      const viewDirection = new THREE.Vector3(1.35, 0.8, 1.35).normalize();
      const viewForward = viewDirection.clone().negate();
      const viewRight = new THREE.Vector3().crossVectors(viewForward, camera.up).normalize();
      const viewUp = new THREE.Vector3().crossVectors(viewRight, viewForward).normalize();
      let distance = 0;

      for (const x of [bounds.min.x, bounds.max.x]) {
        for (const y of [bounds.min.y, bounds.max.y]) {
          for (const z of [bounds.min.z, bounds.max.z]) {
            const corner = new THREE.Vector3(x, y, z).sub(center);
            const depth = corner.dot(viewDirection);
            const horizontalDistance = depth + Math.abs(corner.dot(viewRight)) / Math.tan(horizontalHalfFov);
            const verticalDistance = depth + Math.abs(corner.dot(viewUp)) / Math.tan(verticalHalfFov);
            distance = Math.max(distance, horizontalDistance, verticalDistance);
          }
        }
      }

      distance *= 1.08;
      camera.position.copy(viewDirection).multiplyScalar(distance);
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
        disposeRouteSignage(routeSignageRef.current);
        routeSignageRef.current = null;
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
      disposeRouteSignage(routeSignageRef.current);
      routeSignageRef.current = null;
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

  useEffect(() => {
    actualizarLetrerosRuta(routeSignageRef.current, routeTextsRef.current, routeColorRef.current);
  }, [routeColor, texto_frente_1, texto_frente_2, texto_lado_izq, texto_lado_der]);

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
