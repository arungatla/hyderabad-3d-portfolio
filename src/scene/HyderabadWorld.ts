import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  AERIAL_CAMERA,
  HistoricLandmark,
  LANDMARKS,
  LandmarkId,
  OVERVIEW_CAMERA,
  ThemeMode,
} from '../data/portfolio';
import { buildSceneTextures, SceneTextures } from './textures';
import { SKY_FRAG, SKY_VERT, STARS_FRAG, STARS_VERT, WATER_FRAG, WATER_VERT } from './shaders';
import { buildLandmarkMonument, MonumentResult } from './monuments';
import {
  buildHyderabadInfrastructure,
  createMasonryWallGeo,
  createRibbonGeo,
  DURGAM_CENTER_X,
  DURGAM_CENTER_Z,
  DURGAM_ROT,
  getDurgamRadiusAtAngle,
  getDurgamSDF,
  getLakeRadiusAtAngle,
  getLakeSDF,
  getMusiCenterZ,
  getTerrainHeight,
  InfrastructureState,
  LAKE_CENTER_Z,
  updateTrafficLights,
} from './infrastructure';

interface CalloutEntry {
  landmark: HistoricLandmark;
  worldPos: THREE.Vector3;
  el: HTMLButtonElement;
  lastX: number;
  lastY: number;
  lastHidden: boolean;
  lastActive: boolean;
}

interface CurveLUT {
  data: Float32Array;
  count: number;
}

export class HyderabadWorld {
  private canvas: HTMLCanvasElement;
  private calloutLayer: HTMLElement;
  private onSelectLandmark: (lm: HistoricLandmark) => void;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private textures: SceneTextures;

  private clock = new THREE.Clock();
  private rafId = 0;

  private skyMat!: THREE.ShaderMaterial;
  private starsMat!: THREE.ShaderMaterial;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private ambientLight!: THREE.AmbientLight;
  private terrainMat!: THREE.MeshStandardMaterial;
  private waterMats: THREE.ShaderMaterial[] = [];
  private oldCityMat!: THREE.MeshStandardMaterial;
  private glassCityMat!: THREE.MeshStandardMaterial;
  private treeMat!: THREE.MeshStandardMaterial;
  private sunDir = new THREE.Vector3(28, 22, -20).normalize();
  private theme: ThemeMode = 'day';
  private heroEl: HTMLElement | null = null;

  private infra!: InfrastructureState;
  private curveToLUT = new Map<THREE.CatmullRomCurve3, CurveLUT>();
  private monuments = new Map<LandmarkId, MonumentResult>();
  private callouts: CalloutEntry[] = [];
  private boats: { group: THREE.Group; radius: number; speed: number; phase: number }[] = [];
  private flyingPlane!: THREE.Group;
  private clouds: { group: THREE.Group; speed: number; baseX: number; baseY: number; phase: number }[] = [];
  private cloudPuffMat!: THREE.MeshStandardMaterial;

  private desiredPos = new THREE.Vector3(...OVERVIEW_CAMERA.position);
  private desiredTarget = new THREE.Vector3(...OVERVIEW_CAMERA.target);
  private isTransitioning = false;
  private activeLandmarkId: LandmarkId | null = null;
  private drawerOpen = false;
  private lastCamHash = '';
  private lastCalloutWidth = 0;

  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private downPos = new THREE.Vector2();
  private pointerDown = false;
  private dummy = new THREE.Object3D();
  private projVec = new THREE.Vector3();

  constructor(
    canvas: HTMLCanvasElement,
    calloutLayer: HTMLElement,
    onSelectLandmark: (lm: HistoricLandmark) => void
  ) {
    this.canvas = canvas;
    this.calloutLayer = calloutLayer;
    this.onSelectLandmark = onSelectLandmark;

    const w = window.innerWidth;
    const h = window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.heroEl = document.getElementById('hero-overlay');

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#efe1c9', 0.0082);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.36;

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.25, 240);
    this.camera.position.copy(this.desiredPos);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = true;
    this.controls.panSpeed = 0.65;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 88;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.minPolarAngle = Math.PI * 0.09;
    this.controls.target.copy(this.desiredTarget);
    this.controls.addEventListener('start', () => {
      this.isTransitioning = false;
    });

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // Half-resolution bloom used only in Midnight Nizami mode to keep 60fps interaction buttery smooth
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5))),
      0.14,
      0.4,
      0.82
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.textures = buildSceneTextures();

    this.setupSkyAndStars();
    this.setupLights();
    this.setupTerrain();
    this.setupWaterBodies();
    this.infra = buildHyderabadInfrastructure(this.scene, this.textures);
    this.buildCarLUTs();
    this.setupCityAndParks();
    this.setupMonuments();
    this.setupFlyingPlane();
    this.setupCallouts();
    this.applyTheme('day');

    // Disable shadow casting on moving micro-objects & bake the 2048x2048 static shadow map ONCE!
    this.infra.vehicleBodyMesh.castShadow = false;
    this.infra.vehicleCabinMesh.castShadow = false;
    this.flyingPlane.castShadow = false;
    this.renderer.shadowMap.needsUpdate = true;

    this.bindEvents();
    this.rafId = requestAnimationFrame(this.animate);
  }

  private setupSkyAndStars(): void {
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uZenith: { value: new THREE.Color('#a7bccf') },
        uMid: { value: new THREE.Color('#e3d7c3') },
        uHorizon: { value: new THREE.Color('#f4e5cb') },
        uSunColor: { value: new THREE.Color('#ffdfa2') },
        uSunDir: { value: this.sunDir.clone() },
        uSunDisc: { value: 0.72 },
      },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(172, 32, 24), this.skyMat));

    // Soft sculpted opaque matte cumulus clouds (no overlapping double-alpha ovals, zero heavy sky FBM pass!)
    this.cloudPuffMat = new THREE.MeshStandardMaterial({
      color: 0xfbf6ee,
      roughness: 1.0,
      metalness: 0.0,
      fog: false,
    });
    const puffGeo = new THREE.IcosahedronGeometry(1, 2);
    const cloudPlacements: { x: number; y: number; z: number; s: number; speed: number }[] = [
      { x: -34, y: 15.8, z: -28, s: 2.3, speed: 0.65 },
      { x: -8, y: 17.5, z: -34, s: 2.8, speed: 0.52 },
      { x: 18, y: 16.2, z: -30, s: 2.5, speed: 0.58 },
      { x: 40, y: 15.2, z: -20, s: 2.2, speed: 0.48 },
      { x: 36, y: 14.8, z: 8, s: 2.0, speed: 0.62 },
      { x: 32, y: 15.5, z: 26, s: 2.1, speed: 0.55 },
      { x: -38, y: 15.0, z: 4, s: 2.1, speed: 0.5 },
      { x: -16, y: 16.8, z: -16, s: 1.8, speed: 0.7 },
      { x: 8, y: 15.4, z: -18, s: 1.9, speed: 0.64 },
      { x: 26, y: 14.2, z: 48, s: 2.0, speed: 0.58 },
    ];
    cloudPlacements.forEach((cfg, idx) => {
      const cg = new THREE.Group();
      const lobes = [
        [0, 0, 0, 1.35, 0.58, 0.92],
        [-1.05, -0.14, 0.15, 0.95, 0.46, 0.78],
        [1.08, -0.12, -0.12, 1.0, 0.48, 0.75],
        [-0.45, 0.28, -0.12, 0.85, 0.52, 0.7],
        [0.48, 0.22, 0.14, 0.78, 0.45, 0.68],
      ];
      lobes.forEach(([lx, ly, lz, sx, sy, sz]) => {
        const m = new THREE.Mesh(puffGeo, this.cloudPuffMat);
        m.position.set(lx, ly, lz);
        m.scale.set(sx, sy, sz);
        cg.add(m);
      });
      cg.scale.setScalar(cfg.s);
      cg.position.set(cfg.x, cfg.y, cfg.z);
      this.scene.add(cg);
      this.clouds.push({ group: cg, speed: cfg.speed, baseX: cfg.x, baseY: cfg.y, phase: idx * 0.9 });
    });

    const starCount = 720;
    const pos = new Float32Array(starCount * 3);
    const sz = new Float32Array(starCount);
    const ph = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      const r = 52 + Math.random() * 68;
      const th = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(th) * r;
      pos[i * 3 + 1] = 16 + Math.random() * 52;
      pos[i * 3 + 2] = Math.sin(th) * r;
      sz[i] = 0.8 + Math.random() * 1.8;
      ph[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
    this.starsMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uOpacity: { value: 0 },
      },
      vertexShader: STARS_VERT,
      fragmentShader: STARS_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.scene.add(new THREE.Points(geo, this.starsMat));
  }

  private setupLights(): void {
    this.ambientLight = new THREE.AmbientLight(0xf6efe2, 0.58);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xf4ead8, 0x877b67, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe1a8, 2.25);
    this.sunLight.position.copy(this.sunDir).multiplyScalar(48);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 148;
    this.sunLight.shadow.camera.left = -48;
    this.sunLight.shadow.camera.right = 48;
    this.sunLight.shadow.camera.top = 48;
    this.sunLight.shadow.camera.bottom = -48;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  private setupTerrain(): void {
    const geo = new THREE.PlaneGeometry(144, 144, 180, 180);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colArr = new Float32Array(pos.count * 3);
    const cBed = new THREE.Color('#233540');
    const cPark = new THREE.Color('#667b56');
    const cHill = new THREE.Color('#978c76');
    const cCity = new THREE.Color('#bdb4a4');
    const cOld = new THREE.Color('#c2b59f');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const lakeSdf = getLakeSDF(x, z);
      const durgamSdf = getDurgamSDF(x, z);
      const rDist = Math.abs(z - getMusiCenterZ(x));

      if (lakeSdf < 0 || durgamSdf < 0 || rDist < 1.8) {
        tmp.copy(cBed);
      } else if (
        (lakeSdf >= 0 && lakeSdf < 0.34) ||
        (durgamSdf >= 0 && durgamSdf < 0.4) ||
        Math.hypot(x + 19.5, z - 2.2) < 4.6 ||
        Math.hypot(x - 0.8, z - 4.45) < 4.4 ||
        (x > 3 && x < 36 && z > 25 && z < 44)
      ) {
        tmp.copy(cPark);
      } else if (y > 0.36) {
        tmp.copy(cCity).lerp(cHill, Math.min(1, (y - 0.36) * 1.4));
      } else if (z > 12) {
        tmp.copy(cOld);
      } else {
        tmp.copy(cCity);
      }

      colArr[i * 3] = tmp.r;
      colArr[i * 3 + 1] = tmp.g;
      colArr[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    geo.computeVertexNormals();

    this.terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: this.textures.terrainMap,
      bumpMap: this.textures.terrainBump,
      bumpScale: 0.16,
      roughness: 0.96,
      metalness: 0.01,
    });

    const mesh = new THREE.Mesh(geo, this.terrainMat);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  private setupWaterBodies(): void {
    const makeWaterMat = (isLake: number) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDeep: { value: new THREE.Color('#143547') },
          uShallow: { value: new THREE.Color('#275969') },
          uSky: { value: new THREE.Color('#e6d9c3') },
          uZenith: { value: new THREE.Color('#8ea9c2') },
          uSunColor: { value: new THREE.Color('#ffdfa2') },
          uSunDir: { value: this.sunDir.clone() },
          uLakeCenter: { value: new THREE.Vector2(0, LAKE_CENTER_Z) },
          uIsLake: { value: isLake },
          uNormalMap: { value: this.textures.waterNormal },
          uDetailMap: { value: this.textures.waterDetail },
        },
        vertexShader: WATER_VERT,
        fragmentShader: WATER_FRAG,
        transparent: true,
      });

    // High-resolution radial Hussain Sagar Lake matched to SDF
    const radial = 28;
    const angular = 96;
    const lp: number[] = [0, 0, 0];
    const li: number[] = [];

    for (let ir = 1; ir <= radial; ir++) {
      const f = (ir / radial) * 1.01;
      for (let ia = 0; ia < angular; ia++) {
        const a = (ia / angular) * Math.PI * 2;
        const { rx, rz } = getLakeRadiusAtAngle(a);
        lp.push(Math.cos(a) * rx * f, 0, Math.sin(a) * rz * f);
      }
    }
    for (let ia = 0; ia < angular; ia++) li.push(0, 1 + ((ia + 1) % angular), 1 + ia);
    for (let ir = 1; ir < radial; ir++) {
      const r0 = 1 + (ir - 1) * angular;
      const r1 = 1 + ir * angular;
      for (let ia = 0; ia < angular; ia++) {
        const na = (ia + 1) % angular;
        li.push(r0 + ia, r0 + na, r1 + ia, r0 + na, r1 + na, r1 + ia);
      }
    }

    const lakeGeo = new THREE.BufferGeometry();
    lakeGeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    lakeGeo.setIndex(li);
    lakeGeo.computeVertexNormals();
    const lMat = makeWaterMat(1.0);
    this.waterMats.push(lMat);
    const lake = new THREE.Mesh(lakeGeo, lMat);
    lake.position.set(0, 0.08, LAKE_CENTER_Z);
    lake.receiveShadow = true;
    this.scene.add(lake);

    // Tank Bund stone retaining wall + tiled promenade + warm heritage lamps
    const shorePts: THREE.Vector3[] = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const { rx, rz } = getLakeRadiusAtAngle(a);
      shorePts.push(new THREE.Vector3(Math.cos(a) * rx, 0.22, LAKE_CENTER_Z + Math.sin(a) * rz));
    }
    const rimCurve = new THREE.CatmullRomCurve3(shorePts, true);
    const bundMat = new THREE.MeshStandardMaterial({
      color: 0xc8bfb0,
      map: this.textures.graniteMap,
      bumpMap: this.textures.graniteBump,
      bumpScale: 0.06,
      roughness: 0.86,
    });
    const rim = new THREE.Mesh(createMasonryWallGeo(rimCurve, 0.36, 0.56, 0.24, -0.82, 128, true), bundMat);
    rim.castShadow = true;
    rim.receiveShadow = true;
    this.scene.add(rim);

    const promPts = shorePts.map((pt) => {
      const dir = new THREE.Vector3(pt.x, 0, pt.z - LAKE_CENTER_Z).normalize();
      return pt.clone().addScaledVector(dir, 0.42).setY(0.26);
    });
    const promCurve = new THREE.CatmullRomCurve3(promPts, true);
    const prom = new THREE.Mesh(
      createRibbonGeo(promCurve, 0.86, 128, 0, 0.4),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.textures.courtyardMap,
        bumpMap: this.textures.courtyardBump,
        bumpScale: 0.04,
        roughness: 0.86,
      })
    );
    prom.receiveShadow = true;
    this.scene.add(prom);

    // Cast-iron promenade lamp posts
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c2926, metalness: 0.65, roughness: 0.4 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    const lamps = 38;
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.032, 0.56, 6), poleMat, lamps);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 8), bulbMat, lamps);
    for (let i = 0; i < lamps; i++) {
      const p = promCurve.getPointAt(i / lamps);
      this.dummy.position.set(p.x, 0.52, p.z);
      this.dummy.scale.setScalar(1);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.updateMatrix();
      poles.setMatrixAt(i, this.dummy.matrix);
      this.dummy.position.set(p.x, 0.83, p.z);
      this.dummy.updateMatrix();
      bulbs.setMatrixAt(i, this.dummy.matrix);
    }
    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    this.scene.add(poles, bulbs);

    // Lumbini Park wooden boat pier + cruising boats
    const jAng = 2.15;
    const jr = getLakeRadiusAtAngle(jAng);
    const jetty = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.2, 1.9),
      new THREE.MeshStandardMaterial({ color: 0x9c8264, roughness: 0.82 })
    );
    jetty.position.set(Math.cos(jAng) * jr.rx * 0.92, 0.2, LAKE_CENTER_Z + Math.sin(jAng) * jr.rz * 0.92);
    jetty.lookAt(0, 0.2, LAKE_CENTER_Z);
    jetty.castShadow = true;
    this.scene.add(jetty);

    const hullMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.45 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x2e6f7e, roughness: 0.4 });
    [
      { radius: 3.6, speed: 0.13, phase: 0.3 },
      { radius: 4.8, speed: -0.09, phase: 2.5 },
      { radius: 4.2, speed: 0.1, phase: 4.6 },
    ].forEach((cfg) => {
      const bg = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.72), hullMat);
      hull.position.y = 0.06;
      bg.add(hull);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.34), trimMat);
      cab.position.set(0, 0.16, -0.04);
      bg.add(cab);
      this.scene.add(bg);
      this.boats.push({ group: bg, ...cfg });
    });

    // Musi River flowing West-to-East inside dressed masonry stone ghats
    const musiPts: THREE.Vector3[] = [];
    for (let x = -66; x <= 66; x += 2.0) {
      musiPts.push(new THREE.Vector3(x, 0.08, getMusiCenterZ(x)));
    }
    const musiGeo = createRibbonGeo(new THREE.CatmullRomCurve3(musiPts), 3.45, 132);
    const mMat = makeWaterMat(0.0);
    this.waterMats.push(mMat);
    const musi = new THREE.Mesh(musiGeo, mMat);
    musi.receiveShadow = true;
    this.scene.add(musi);

    // Durgam Cheruvu ("Secret Lake") right underneath the Cable-Stayed Skybridge!
    const dRadial = 20;
    const dAngular = 72;
    const dp: number[] = [0, 0, 0];
    const di: number[] = [];
    for (let ir = 1; ir <= dRadial; ir++) {
      const f = (ir / dRadial) * 1.02;
      for (let ia = 0; ia < dAngular; ia++) {
        const a = (ia / dAngular) * Math.PI * 2;
        const { rx, rz } = getDurgamRadiusAtAngle(a);
        dp.push(Math.cos(a) * rx * f, 0, Math.sin(a) * rz * f);
      }
    }
    for (let ia = 0; ia < dAngular; ia++) di.push(0, 1 + ((ia + 1) % dAngular), 1 + ia);
    for (let ir = 1; ir < dRadial; ir++) {
      const r0 = 1 + (ir - 1) * dAngular;
      const r1 = 1 + ir * dAngular;
      for (let ia = 0; ia < dAngular; ia++) {
        const na = (ia + 1) % dAngular;
        di.push(r0 + ia, r0 + na, r1 + ia, r0 + na, r1 + na, r1 + ia);
      }
    }
    const durgamGeo = new THREE.BufferGeometry();
    durgamGeo.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
    durgamGeo.setIndex(di);
    durgamGeo.computeVertexNormals();

    const dMat = makeWaterMat(0.0);
    this.waterMats.push(dMat);
    const durgamLake = new THREE.Mesh(durgamGeo, dMat);
    durgamLake.position.set(DURGAM_CENTER_X, 0.08, DURGAM_CENTER_Z);
    // Negative Y rotation aligns Three.js mesh (+sin X, -sin Z) with getDurgamSDF & dShorePts (-sin X, +sin Z)
    durgamLake.rotation.y = -DURGAM_ROT;
    durgamLake.receiveShadow = true;
    this.scene.add(durgamLake);

    // Granite rock shoreline embankment rim around Durgam Cheruvu
    const dShorePts: THREE.Vector3[] = [];
    const ca = Math.cos(DURGAM_ROT);
    const sa = Math.sin(DURGAM_ROT);
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const { rx, rz } = getDurgamRadiusAtAngle(a);
      const lx = Math.cos(a) * rx;
      const lz = Math.sin(a) * rz;
      dShorePts.push(
        new THREE.Vector3(
          DURGAM_CENTER_X + lx * ca - lz * sa,
          0.21,
          DURGAM_CENTER_Z + lx * sa + lz * ca
        )
      );
    }
    const dRim = new THREE.Mesh(
      createMasonryWallGeo(new THREE.CatmullRomCurve3(dShorePts, true), 0.34, 0.54, 0.22, -0.78, 96, true),
      bundMat
    );
    dRim.castShadow = true;
    dRim.receiveShadow = true;
    this.scene.add(dRim);
  }

  private setupCityAndParks(): void {
    const oldCount = 210;
    const hitecCount = 74;
    const box = new THREE.BoxGeometry(1, 1, 1);

    this.oldCityMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.facadeOldMap,
      emissiveMap: this.textures.facadeOldEmissive,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0,
      roughness: 0.84,
      metalness: 0.04,
    });
    const roofCapMat = new THREE.MeshStandardMaterial({
      color: 0x8f877b,
      roughness: 0.92,
      metalness: 0.04,
    });
    this.glassCityMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.facadeGlassMap,
      emissiveMap: this.textures.facadeGlassEmissive,
      emissive: new THREE.Color(0xfde68a),
      emissiveIntensity: 0,
      metalness: 0.68,
      roughness: 0.18,
    });
    const modernCapMat = new THREE.MeshStandardMaterial({
      color: 0x5c6670,
      roughness: 0.55,
      metalness: 0.35,
    });

    const oldMesh = new THREE.InstancedMesh(box, this.oldCityMat, oldCount);
    const oldRoofMesh = new THREE.InstancedMesh(box, roofCapMat, oldCount);
    const glassMesh = new THREE.InstancedMesh(box, this.glassCityMat, hitecCount);
    const glassRoofMesh = new THREE.InstancedMesh(box, modernCapMat, hitecCount);
    oldMesh.castShadow = oldMesh.receiveShadow = true;
    oldRoofMesh.castShadow = oldRoofMesh.receiveShadow = true;
    glassMesh.castShadow = glassMesh.receiveShadow = true;
    glassRoofMesh.castShadow = glassRoofMesh.receiveShadow = true;

    const oldTints = ['#eee6d8', '#e3d5bf', '#d7cbb8', '#e5cfc0', '#d8d3c9', '#cbbda8'];
    const glassTints = ['#d7e6ee', '#c3d9e6', '#bdd1dc', '#d0dbe2', '#a8c2d0'];

    // Pre-sample every road & flyover centerline so buildings and trees never clip into lanes
    const roadSamples: [number, number][] = [];
    for (const curve of this.infra.driveableCurves) {
      const samples = 64;
      for (let i = 0; i <= samples; i++) {
        const p = curve.getPointAt(i / samples);
        roadSamples.push([p.x, p.z]);
      }
    }

    const nearRoad = (x: number, z: number, minDist: number): boolean => {
      const minSq = minDist * minDist;
      for (let i = 0; i < roadSamples.length; i++) {
        const dx = x - roadSamples[i][0];
        const dz = z - roadSamples[i][1];
        if (dx * dx + dz * dz < minSq) return true;
      }
      return false;
    };

    const clear = (x: number, z: number, roadPad = 1.15): boolean => {
      if (getLakeSDF(x, z) < 0.24) return false;
      if (getDurgamSDF(x, z) < 0.28) return false;
      if (Math.abs(z - getMusiCenterZ(x)) < 2.65) return false;
      // Keep RGIA Shamshabad Airport campus & runway flight corridor unobstructed
      if (x > 2 && x < 39 && z > 25 && z < 46) return false;
      // Keep Durgam Cheruvu / Cyber Towers SE camera sightline completely unobstructed
      if (x > -24 && x < -9.5 && z > -18 && z < -4) return false;
      if (nearRoad(x, z, roadPad)) return false;
      for (const lm of LANDMARKS) {
        if (lm.id === 'rgia') continue;
        const pad = lm.id === 'cybertowers' ? 6.8 : lm.id === 'golconda' ? 5.8 : 5.1;
        if (Math.hypot(x - lm.position[0], z - lm.position[2]) < pad) return false;
      }
      return true;
    };

    let po = 0;
    for (let i = 0; i < 2000 && po < oldCount; i++) {
      const south = i % 2 === 0;
      const x = (Math.random() - 0.35) * 44;
      const z = south ? 13.5 + Math.random() * 19 : -15 + Math.random() * 20;
      if (!clear(x, z)) continue;
      const h = 0.42 + Math.random() * (south ? 1.0 : 1.48);
      const w = 0.56 + Math.random() * 0.72;
      const d = 0.56 + Math.random() * 0.72;
      const ry = (Math.random() - 0.5) * 0.22;
      const gy = getTerrainHeight(x, z);
      this.dummy.position.set(x, gy + h * 0.5, z);
      this.dummy.scale.set(w, h, d);
      this.dummy.rotation.set(0, ry, 0);
      this.dummy.updateMatrix();
      oldMesh.setMatrixAt(po, this.dummy.matrix);
      oldMesh.setColorAt(po, new THREE.Color(oldTints[po % oldTints.length]));

      // Crisp rooftop terrace / parapet cap gives realistic architectural silhouettes
      this.dummy.position.set(x, gy + h + 0.04, z);
      this.dummy.scale.set(w + 0.06, 0.09, d + 0.06);
      this.dummy.updateMatrix();
      oldRoofMesh.setMatrixAt(po, this.dummy.matrix);
      po++;
    }
    oldMesh.count = oldRoofMesh.count = po;
    oldMesh.instanceMatrix.needsUpdate = true;
    oldRoofMesh.instanceMatrix.needsUpdate = true;
    if (oldMesh.instanceColor) oldMesh.instanceColor.needsUpdate = true;
    this.scene.add(oldMesh, oldRoofMesh);

    let ph = 0;
    for (let i = 0; i < 1100 && ph < hitecCount; i++) {
      const x = -34 + Math.random() * 16;
      const z = -24 + Math.random() * 18;
      if (!clear(x, z)) continue;
      const h = 1.25 + Math.random() * 3.3;
      const w = 0.62 + Math.random() * 0.76;
      const d = 0.62 + Math.random() * 0.76;
      const ry = (Math.random() - 0.5) * 0.18;
      const gy = getTerrainHeight(x, z);
      this.dummy.position.set(x, gy + h * 0.5, z);
      this.dummy.scale.set(w, h, d);
      this.dummy.rotation.set(0, ry, 0);
      this.dummy.updateMatrix();
      glassMesh.setMatrixAt(ph, this.dummy.matrix);
      glassMesh.setColorAt(ph, new THREE.Color(glassTints[ph % glassTints.length]));

      this.dummy.position.set(x, gy + h + 0.06, z);
      this.dummy.scale.set(w * 0.88, 0.14, d * 0.88);
      this.dummy.updateMatrix();
      glassRoofMesh.setMatrixAt(ph, this.dummy.matrix);
      ph++;
    }
    glassMesh.count = glassRoofMesh.count = ph;
    glassMesh.instanceMatrix.needsUpdate = true;
    glassRoofMesh.instanceMatrix.needsUpdate = true;
    if (glassMesh.instanceColor) glassMesh.instanceColor.needsUpdate = true;
    this.scene.add(glassMesh, glassRoofMesh);

    // Refined olive-sage park canopy clusters
    const treeCount = 130;
    this.treeMat = new THREE.MeshStandardMaterial({
      color: 0x566e4d,
      roughness: 0.94,
      flatShading: true,
    });
    const trees = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.36, 1), this.treeMat, treeCount);
    trees.castShadow = trees.receiveShadow = true;

    const hubs: [number, number][] = [
      [-19.5, 2.2],
      [-9.2, 2.8],
      [0.8, 4.45],
      [-7.8, -1.8],
      [14.6, 17.5],
      [-5.1, 20.3],
      [-10.5, -17.5],
      [-15.5, -19.8],
      [12.0, 27.0],
      [27.0, 27.0],
    ];

    let pt = 0;
    for (let i = 0; i < 420 && pt < treeCount; i++) {
      const [hx, hz] = hubs[i % hubs.length];
      const ang = Math.random() * Math.PI * 2;
      const rad = 4.2 + Math.random() * 3.4;
      const tx = hx + Math.cos(ang) * rad;
      const tz = hz + Math.sin(ang) * rad;
      if (!clear(tx, tz, 0.96)) continue;
      this.dummy.position.set(tx, getTerrainHeight(tx, tz) + 0.34, tz);
      this.dummy.scale.set(0.75 + Math.random() * 0.65, 0.85 + Math.random() * 0.65, 0.75 + Math.random() * 0.65);
      this.dummy.rotation.set(0, Math.random() * Math.PI, 0);
      this.dummy.updateMatrix();
      trees.setMatrixAt(pt++, this.dummy.matrix);
    }
    trees.count = pt;
    trees.instanceMatrix.needsUpdate = true;
    this.scene.add(trees);
  }

  private setupMonuments(): void {
    for (const lm of LANDMARKS) {
      const res = buildLandmarkMonument(lm.id, this.textures);
      const y =
        lm.id === 'buddha' ? 0.08 : Math.max(0, getTerrainHeight(lm.position[0], lm.position[2]) - 0.12);
      res.group.position.set(lm.position[0], y, lm.position[2]);
      this.scene.add(res.group);
      this.monuments.set(lm.id, res);
    }
  }

  private setupFlyingPlane(): void {
    const g = new THREE.Group();
    const fuseMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.3, metalness: 0.28 });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0x1e4d6b, roughness: 0.35, metalness: 0.28 });

    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.15, 12), fuseMat);
    fuse.rotation.x = Math.PI / 2;
    g.add(fuse);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), fuseMat);
    nose.scale.set(1, 0.92, 1.6);
    nose.position.z = 1.08;
    g.add(nose);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.045, 0.4), fuseMat);
    wing.position.set(0, -0.02, -0.05);
    g.add(wing);
    const stab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.035, 0.24), fuseMat);
    stab.position.set(0, 0.06, -0.95);
    g.add(stab);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.48, 0.36), tailMat);
    fin.position.set(0, 0.24, -0.92);
    g.add(fin);
    const navR = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    navR.position.set(-1.18, 0, -0.05);
    g.add(navR);
    const navL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    navL.position.set(1.18, 0, -0.05);
    g.add(navL);

    g.castShadow = true;
    this.flyingPlane = g;
    this.scene.add(g);
  }

  private buildCarLUTs(): void {
    const count = 160;
    for (const curve of this.infra.driveableCurves) {
      const data = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const pt = curve.getPointAt(i / (count - 1));
        data[i * 3] = pt.x;
        data[i * 3 + 1] = pt.y;
        data[i * 3 + 2] = pt.z;
      }
      const lut: CurveLUT = { data, count };
      this.curveToLUT.set(curve, lut);
    }
  }

  private setupCallouts(): void {
    for (const lm of LANDMARKS) {
      const m = this.monuments.get(lm.id)!;
      const worldPos = m.group.position.clone().add(new THREE.Vector3(0, lm.pinHeight, 0));

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'landmark-callout';
      btn.innerHTML = `<span class="callout-tag">${lm.shortName}</span><span class="callout-stem"></span><span class="callout-dot"></span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onSelectLandmark(lm);
      });
      this.calloutLayer.appendChild(btn);
      this.callouts.push({
        landmark: lm,
        worldPos,
        el: btn,
        lastX: -9999,
        lastY: -9999,
        lastHidden: false,
        lastActive: false,
      });
    }
  }

  public applyTheme(mode: ThemeMode): void {
    this.theme = mode;
    const isDay = mode === 'day';

    const skyHorizon = isDay ? '#f4e5cb' : '#182438';
    this.skyMat.uniforms.uZenith.value.set(isDay ? '#9eb6cb' : '#060a13');
    this.skyMat.uniforms.uMid.value.set(isDay ? '#e2d5bf' : '#101a2c');
    this.skyMat.uniforms.uHorizon.value.set(skyHorizon);
    this.skyMat.uniforms.uSunColor.value.set(isDay ? '#ffdfa2' : '#d8e3f5');
    this.skyMat.uniforms.uSunDisc.value = isDay ? 0.72 : 0.42;
    this.starsMat.uniforms.uOpacity.value = isDay ? 0.0 : 0.85;

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(skyHorizon);
      this.scene.fog.density = isDay ? 0.008 : 0.0095;
    }

    this.sunLight.color.set(isDay ? '#ffe2ab' : '#bdd0ec');
    this.sunLight.intensity = isDay ? 2.25 : 0.72;
    this.hemiLight.color.set(isDay ? '#f4ead8' : '#2d4163');
    this.hemiLight.groundColor.set(isDay ? '#877b67' : '#111622');
    this.hemiLight.intensity = isDay ? 0.92 : 0.55;
    this.ambientLight.intensity = isDay ? 0.58 : 0.25;
    this.scene.environmentIntensity = isDay ? 0.36 : 0.14;
    this.bloomPass.strength = isDay ? 0.0 : 0.34;
    this.bloomPass.threshold = isDay ? 0.84 : 0.52;

    this.cloudPuffMat.color.set(isDay ? '#fbf6ee' : '#24334d');

    this.terrainMat.color.set(isDay ? '#ffffff' : '#667185');
    this.treeMat.color.set(isDay ? '#566e4d' : '#2d3f34');
    this.oldCityMat.emissiveIntensity = isDay ? 0.0 : 0.68;
    this.glassCityMat.emissiveIntensity = isDay ? 0.0 : 0.72;

    this.waterMats.forEach((m) => {
      m.uniforms.uDeep.value.set(isDay ? '#143547' : '#071625');
      m.uniforms.uShallow.value.set(isDay ? '#275969' : '#13384d');
      m.uniforms.uSky.value.set(isDay ? '#e6d9c3' : '#1b2b42');
      m.uniforms.uZenith.value.set(isDay ? '#8ea9c2' : '#081020');
      m.uniforms.uSunColor.value.set(isDay ? '#ffdfa2' : '#d2e2f7');
    });

    this.monuments.forEach((m) => {
      m.nightLights.forEach((l) => {
        // Hide 18 PointLights completely during Golden Hour so shaders skip evaluating them every pixel
        l.visible = !isDay;
        l.intensity = isDay ? 0 : (l.userData.nightIntensity as number);
      });
      m.lampMats.forEach((lm, idx) => {
        lm.emissiveIntensity = isDay ? (idx === 0 ? 0.18 : 0.0) : idx === 0 ? 1.85 : 0.8;
      });
    });

    this.infra.lampBulbMats.forEach((b) => {
      b.color.set(isDay ? '#f4e6c2' : '#fde68a');
    });
  }

  public setDrawerOpen(open: boolean): void {
    this.drawerOpen = open;
  }

  public flyToOverview(): void {
    this.activeLandmarkId = null;
    this.desiredPos.set(...OVERVIEW_CAMERA.position);
    this.desiredTarget.set(...OVERVIEW_CAMERA.target);
    this.isTransitioning = true;
  }

  public flyToAerial(): void {
    this.activeLandmarkId = null;
    this.desiredPos.set(...AERIAL_CAMERA.position);
    this.desiredTarget.set(...AERIAL_CAMERA.target);
    this.isTransitioning = true;
  }

  public flyToLandmark(id: LandmarkId): void {
    const lm = LANDMARKS.find((l) => l.id === id);
    const m = this.monuments.get(id);
    if (!lm || !m) return;

    this.activeLandmarkId = id;
    const base = m.group.position;
    const mobile = window.innerWidth < 960;

    this.desiredTarget.set(
      base.x + (mobile ? 0 : lm.targetOffset[0]),
      base.y + lm.targetOffset[1] - (mobile ? 0.9 : 0),
      base.z + lm.targetOffset[2]
    );
    this.desiredPos.set(
      base.x + lm.cameraOffset[0] * (mobile ? 1.25 : 1),
      base.y + lm.cameraOffset[1] * (mobile ? 1.25 : 1),
      base.z + lm.cameraOffset[2] * (mobile ? 1.25 : 1)
    );
    this.isTransitioning = true;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    this.canvas.addEventListener('pointerdown', this.handleDown);
    this.canvas.addEventListener('pointerup', this.handleUp);
  }

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.composer.setSize(w, h);
    this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
    this.starsMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 1.5);
    this.lastCalloutWidth = 0;
  };

  private handleDown = (e: PointerEvent): void => {
    this.pointerDown = true;
    this.downPos.set(e.clientX, e.clientY);
  };

  private handleUp = (e: PointerEvent): void => {
    if (!this.pointerDown) return;
    this.pointerDown = false;
    if (Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) > 6) return;

    this.ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);

    const hitList = Array.from(this.monuments.values()).map((m) => m.hitMesh);
    const hits = this.raycaster.intersectObjects(hitList, false);
    if (!hits.length) return;

    for (const [id, m] of this.monuments) {
      if (m.hitMesh === hits[0].object) {
        const lm = LANDMARKS.find((l) => l.id === id);
        if (lm) this.onSelectLandmark(lm);
        break;
      }
    }
  };

  private updateCallouts(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const heroVisible = !this.heroEl?.classList.contains('is-hidden');
    const camHash = `${this.camera.position.x.toFixed(2)},${this.camera.position.y.toFixed(2)},${this.camera.position.z.toFixed(2)},${this.controls.target.x.toFixed(2)},${this.controls.target.y.toFixed(2)},${this.controls.target.z.toFixed(2)},${this.activeLandmarkId},${this.drawerOpen},${heroVisible}`;
    if (camHash === this.lastCamHash && w === this.lastCalloutWidth) return;
    this.lastCamHash = camHash;
    this.lastCalloutWidth = w;

    const rightLimit = this.drawerOpen && w >= 960 ? w - 432 : w - 58;
    const placed: { l: number; r: number; t: number; b: number }[] = [];

    for (const c of this.callouts) {
      const isActive = c.landmark.id === this.activeLandmarkId;
      this.projVec.copy(c.worldPos).project(this.camera);

      let hide = this.projVec.z > 1 || this.projVec.z < -1;
      const sx = (this.projVec.x * 0.5 + 0.5) * w;
      const sy = (-this.projVec.y * 0.5 + 0.5) * h;

      if (!hide && (sx < 56 || sx > rightLimit || sy < 114 || sy > h - 84)) hide = true;
      if (!hide && heroVisible && w >= 960 && sx < 540 && sy > h - 460) hide = true;

      if (!hide) {
        const box = { l: sx - 58, r: sx + 58, t: sy - 54, b: sy + 8 };
        if (!isActive && placed.some((p) => !(box.r < p.l || box.l > p.r || box.b < p.t || box.t > p.b))) {
          hide = true;
        } else {
          placed.push(box);
        }
      }

      if (hide !== c.lastHidden) {
        c.el.classList.toggle('is-hidden', hide);
        c.lastHidden = hide;
      }
      if (hide) continue;

      if (isActive !== c.lastActive) {
        c.el.classList.toggle('active', isActive);
        c.lastActive = isActive;
      }
      if (Math.abs(sx - c.lastX) >= 0.35 || Math.abs(sy - c.lastY) >= 0.35) {
        c.lastX = sx;
        c.lastY = sy;
        c.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    }
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.starsMat.uniforms.uTime.value = elapsed;
    this.waterMats.forEach((m) => (m.uniforms.uTime.value = elapsed));
    updateTrafficLights(this.infra.trafficLights, elapsed);

    // Zero-allocation Float32Array LUT lookup for all 40 miniature vehicles
    const vCount = this.infra.vehicles.length;
    for (let i = 0; i < vCount; i++) {
      const v = this.infra.vehicles[i];
      v.t = (v.t + dt * v.speed) % 1;
      const lut = this.curveToLUT.get(v.curve);
      if (!lut) continue;
      const maxI = lut.count - 1;
      const idx0 = Math.floor(v.t * maxI);
      const idx1 = (idx0 + 1) % lut.count;
      const d = lut.data;
      const px = d[idx0 * 3];
      const py = d[idx0 * 3 + 1] + 0.055;
      const pz = d[idx0 * 3 + 2];
      const nx = d[idx1 * 3];
      const ny = d[idx1 * 3 + 1] + 0.055;
      const nz = d[idx1 * 3 + 2];

      this.dummy.position.set(px, py, pz);
      this.dummy.scale.setScalar(1);
      this.dummy.lookAt(nx, ny, nz);
      this.dummy.updateMatrix();
      this.infra.vehicleBodyMesh.setMatrixAt(i, this.dummy.matrix);

      this.dummy.position.set(px, py + 0.07, pz);
      this.dummy.updateMatrix();
      this.infra.vehicleCabinMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.infra.vehicleBodyMesh.instanceMatrix.needsUpdate = true;
    this.infra.vehicleCabinMesh.instanceMatrix.needsUpdate = true;

    // Boats cruising Hussain Sagar Lake
    for (const b of this.boats) {
      const a = b.phase + elapsed * b.speed;
      const na = a + (b.speed >= 0 ? 0.06 : -0.06);
      b.group.position.set(Math.cos(a) * b.radius, 0.1 + Math.sin(elapsed * 2 + b.phase) * 0.015, LAKE_CENTER_Z + Math.sin(a) * b.radius * 0.8);
      b.group.lookAt(Math.cos(na) * b.radius, 0.1, LAKE_CENTER_Z + Math.sin(na) * b.radius * 0.8);
    }

    // Drift sculpted cumulus clouds smoothly across the upper skyline
    for (const c of this.clouds) {
      let cx = c.baseX + elapsed * c.speed;
      cx = (((cx + 58) % 116) + 116) % 116 - 58;
      c.group.position.x = cx;
      c.group.position.y = c.baseY + Math.sin(elapsed * 0.4 + c.phase) * 0.25;
    }

    // Live commercial airliner gently circling RGIA Shamshabad airspace
    if (this.flyingPlane) {
      const pa = elapsed * 0.16;
      const rx = 20.0;
      const rz = 13.5;
      const px = 19.5 + Math.cos(pa) * rx;
      const pz = 34.0 + Math.sin(pa) * rz;
      const py = 9.2 + Math.sin(pa * 2.0) * 1.4;
      const nx = 19.5 + Math.cos(pa + 0.04) * rx;
      const nz = 34.0 + Math.sin(pa + 0.04) * rz;
      const ny = 9.2 + Math.sin((pa + 0.04) * 2.0) * 1.4;
      this.flyingPlane.position.set(px, py, pz);
      this.flyingPlane.lookAt(nx, ny, nz);
      this.flyingPlane.rotateZ(-0.22);
    }

    // Blinking aviation red strobe atop RGIA ATC Tower
    const rgia = this.monuments.get('rgia');
    if (rgia?.beaconMat) {
      rgia.beaconMat.color.setHex(Math.sin(elapsed * 4.2) > 0.25 ? 0xff453a : 0x5c1a16);
    }

    // Gentle breeze waving Secretariat tricolor flag
    const sec = this.monuments.get('secretariat');
    if (sec?.flagMesh) {
      const pos = sec.flagMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const fx = pos.getX(i);
        pos.setZ(i, Math.sin(elapsed * 4.5 - fx * 6) * fx * 0.11);
      }
      pos.needsUpdate = true;
    }

    // Subtle brass ring fade on active monument
    this.monuments.forEach((m, id) => {
      const mat = m.focusRing.material as THREE.MeshBasicMaterial;
      const target = id === this.activeLandmarkId ? 0.55 : 0.0;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, target, dt * 6);
    });

    if (this.isTransitioning) {
      const alpha = Math.min(dt * 3.4, 1);
      this.camera.position.lerp(this.desiredPos, alpha);
      this.controls.target.lerp(this.desiredTarget, alpha);
      if (this.camera.position.distanceTo(this.desiredPos) < 0.06 && this.controls.target.distanceTo(this.desiredTarget) < 0.06) {
        this.isTransitioning = false;
      }
    }

    this.controls.update();
    this.updateCallouts();
    // Skip expensive multi-pass bloom in Golden Hour for crisp native MSAA 60fps interaction
    if (this.theme === 'night') this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.handleDown);
    this.canvas.removeEventListener('pointerup', this.handleUp);
    this.controls.dispose();
    this.composer.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
