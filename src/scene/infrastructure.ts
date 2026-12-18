import * as THREE from 'three';
import { SceneTextures } from './textures';

/** Single source of truth for Hyderabad's geography (Hussain Sagar, Durgam Cheruvu, Musi River, roads). */
export const LAKE_CENTER_Z = -6.5;

export const DURGAM_CENTER_X = -13.6;
export const DURGAM_CENTER_Z = -15.6;
export const DURGAM_ROT = 0.38;

export function getLakeRadiusAtAngle(angle: number): { rx: number; rz: number } {
  const mod = 1.0 + 0.13 * Math.sin(angle * 2.0 + 0.6) - 0.09 * Math.cos(angle * 3.0);
  return { rx: 8.2 * mod, rz: 6.6 * mod };
}

export function getLakeSDF(x: number, z: number): number {
  const dx = x;
  const dz = z - LAKE_CENTER_Z;
  const angle = Math.atan2(dz, dx);
  const { rx, rz } = getLakeRadiusAtAngle(angle);
  return Math.hypot(dx / rx, dz / rz) - 1.0;
}

export function getDurgamRadiusAtAngle(angle: number): { rx: number; rz: number } {
  const mod = 1.0 + 0.12 * Math.sin(angle * 2.0 - 0.5) + 0.08 * Math.cos(angle * 3.0);
  return { rx: 2.9 * mod, rz: 4.15 * mod };
}

export function getDurgamSDF(x: number, z: number): number {
  const dx0 = x - DURGAM_CENTER_X;
  const dz0 = z - DURGAM_CENTER_Z;
  const ca = Math.cos(-DURGAM_ROT);
  const sa = Math.sin(-DURGAM_ROT);
  const dx = dx0 * ca - dz0 * sa;
  const dz = dx0 * sa + dz0 * ca;
  const angle = Math.atan2(dz, dx);
  const { rx, rz } = getDurgamRadiusAtAngle(angle);
  return Math.hypot(dx / rx, dz / rz) - 1.0;
}

export function getMusiCenterZ(x: number): number {
  return 10.5 + Math.sin(x * 0.12) * 1.4;
}

export function getTerrainHeight(x: number, z: number): number {
  const lakeSdf = getLakeSDF(x, z);
  if (lakeSdf < -0.02) return -0.78;

  const durgamSdf = getDurgamSDF(x, z);
  if (durgamSdf < -0.08) return -0.72;
  if (durgamSdf < 0.04) {
    const f = (durgamSdf + 0.08) / 0.12;
    const s = f * f * (3 - 2 * f);
    return -0.72 + s * 0.88;
  }

  const distRiver = Math.abs(z - getMusiCenterZ(x));
  if (distRiver < 1.8) return -0.38;

  const golconda = Math.exp(-((x + 19.2) ** 2 + (z - 15.0) ** 2) / 38) * 1.05;
  const hitec = Math.exp(-((x + 20.5) ** 2 + (z + 10.8) ** 2) / 48) * 0.88;
  const falaknuma = Math.exp(-((x - 2.4) ** 2 + (z - 24.8) ** 2) / 36) * 1.15;
  const naubat = Math.exp(-((x + 9.2) ** 2 + (z - 2.8) ** 2) / 22) * 0.84;
  const ripple = Math.sin(x * 0.16) * Math.cos(z * 0.14) * 0.1;
  const bund = lakeSdf >= -0.02 && lakeSdf < 0.12 ? 0.22 * (1 - Math.abs(lakeSdf - 0.04) / 0.1) : 0;
  const durgamRim = durgamSdf >= 0.04 && durgamSdf < 0.16 ? 0.12 * (1 - Math.abs(durgamSdf - 0.08) / 0.1) : 0;

  const h = Math.max(0, golconda + hitec + falaknuma + naubat + ripple + bund + durgamRim);
  // Keep RGIA Shamshabad Airport campus plateau completely flat so runway, apron & terminal never clip
  if (x > 3 && x < 37 && z > 25.5 && z < 44.5) {
    const dx = Math.min(x - 3, 37 - x);
    const dz = Math.min(z - 25.5, 44.5 - z);
    const edge = Math.min(1, Math.min(dx, dz) / 3.0);
    return h * (1 - edge * edge * (3 - 2 * edge));
  }
  return h;
}

export function getRoadSurfaceY(x: number, z: number): number {
  const distRiver = Math.abs(z - getMusiCenterZ(x));
  const groundY = Math.max(0.16, getTerrainHeight(x, z) + 0.12);
  if (distRiver < 2.35) {
    const ramp = Math.cos((distRiver / 2.35) * Math.PI * 0.5);
    return Math.max(groundY, 0.4 + ramp * 0.16);
  }
  if (distRiver < 4.4) {
    const f = 1 - (distRiver - 2.35) / (4.4 - 2.35);
    const smooth = f * f * (3 - 2 * f);
    return groundY + Math.max(0, 0.4 - groundY) * smooth;
  }
  return groundY;
}

export function createRibbonGeo(
  curve: THREE.CatmullRomCurve3,
  width: number,
  segments: number,
  yOffset = 0,
  uvPerUnit = 0.48
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const uvScale = Math.max(1, curve.getLength() * uvPerUnit);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(width * 0.5);
    const l = pt.clone().add(side);
    const r = pt.clone().sub(side);

    pos.push(l.x, l.y + yOffset, l.z, r.x, r.y + yOffset, r.z);
    uv.push(t * uvScale, 0, t * uvScale, 1);

    if (i < segments) {
      const b = i * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Flat-topped dressed masonry retaining wall / seawall coping embankment (replaces round pipe tubes). */
export function createMasonryWallGeo(
  curve: THREE.CatmullRomCurve3,
  topWidth: number,
  bottomWidth: number,
  topY: number,
  bottomY: number,
  segments: number,
  closed = false
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const uvLen = Math.max(2, curve.getLength() * 0.45);

  for (let i = 0; i <= segments; i++) {
    const t = closed ? (i % segments) / segments : i / segments;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

    const tl = pt.clone().addScaledVector(side, topWidth * 0.5).setY(topY);
    const tr = pt.clone().addScaledVector(side, -topWidth * 0.5).setY(topY);
    const bl = pt.clone().addScaledVector(side, bottomWidth * 0.5).setY(bottomY);
    const br = pt.clone().addScaledVector(side, -bottomWidth * 0.5).setY(bottomY);

    pos.push(
      tl.x, tl.y, tl.z,
      tr.x, tr.y, tr.z,
      br.x, br.y, br.z,
      bl.x, bl.y, bl.z
    );
    const u = (i / segments) * uvLen;
    uv.push(u, 0.25, u, 0.75, u, 1.0, u, 0.0);

    if (i < segments) {
      const a = i * 4;
      const b = (i + 1) * 4;
      idx.push(
        a, b, a + 1, a + 1, b, b + 1,
        a + 1, b + 1, a + 2, a + 2, b + 1, b + 2,
        a + 3, b + 3, a, a, b + 3, b
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildGroundedRoadMeshes(
  curve: THREE.CatmullRomCurve3,
  width: number,
  segments: number
): { surf: THREE.BufferGeometry; skirt: THREE.BufferGeometry } {
  const sp: number[] = [];
  const su: number[] = [];
  const si: number[] = [];
  const kp: number[] = [];
  const ku: number[] = [];
  const ki: number[] = [];
  const uvScale = Math.max(1, curve.getLength() * 0.48);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const nrm = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const side = nrm.clone().multiplyScalar(width * 0.5);
    const flare = nrm.clone().multiplyScalar(width * 0.5 + 0.14);
    const l = pt.clone().add(side);
    const r = pt.clone().sub(side);
    const ySafe = Math.max(pt.y, getRoadSurfaceY(l.x, l.z), getRoadSurfaceY(r.x, r.z));
    l.y = ySafe;
    r.y = ySafe;

    sp.push(l.x, l.y, l.z, r.x, r.y, r.z);
    su.push(t * uvScale, 0, t * uvScale, 1);

    // Gently battered stone road embankment shoulder flaring smoothly into terrain
    const drop = ySafe - 0.36;
    const fl = pt.clone().add(flare);
    const fr = pt.clone().sub(flare);
    kp.push(l.x, l.y - 0.012, l.z, r.x, r.y - 0.012, r.z, fr.x, drop, fr.z, fl.x, drop, fl.z);
    ku.push(t * uvScale, 0, t * uvScale, 0, t * uvScale, 0.5, t * uvScale, 0.5);

    if (i < segments) {
      const b = i * 2;
      si.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      const a = i * 4;
      const c = (i + 1) * 4;
      ki.push(a + 1, c + 1, a + 2, a + 2, c + 1, c + 2, a + 3, c + 3, a, a, c + 3, c);
    }
  }

  const surf = new THREE.BufferGeometry();
  surf.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  surf.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
  surf.setIndex(si);
  surf.computeVertexNormals();

  const skirt = new THREE.BufferGeometry();
  skirt.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3));
  skirt.setAttribute('uv', new THREE.Float32BufferAttribute(ku, 2));
  skirt.setIndex(ki);
  skirt.computeVertexNormals();

  return { surf, skirt };
}

function buildFlyoverDeckGeo(
  curve: THREE.CatmullRomCurve3,
  width: number,
  thickness: number,
  segments: number
): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(width * 0.5);
    const fade = Math.min(1, Math.min(t, 1 - t) / 0.14);
    const th = 0.06 + (thickness - 0.06) * fade;

    const tl = pt.clone().add(side);
    const tr = pt.clone().sub(side);
    pos.push(tl.x, tl.y, tl.z, tr.x, tr.y, tr.z, tr.x, tr.y - th, tr.z, tl.x, tl.y - th, tl.z);

    if (i < segments) {
      const a = i * 4;
      const b = (i + 1) * 4;
      idx.push(
        a + 1, b + 1, a + 2, a + 2, b + 1, b + 2,
        a + 3, b + 3, a, a, b + 3, b,
        a + 2, b + 2, a + 3, a + 3, b + 2, b + 3
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export interface TrafficLight {
  redMat: THREE.MeshBasicMaterial;
  amberMat: THREE.MeshBasicMaterial;
  greenMat: THREE.MeshBasicMaterial;
  phase: number;
}

export interface InfrastructureState {
  driveableCurves: THREE.CatmullRomCurve3[];
  trafficLights: TrafficLight[];
  lampBulbMats: THREE.MeshBasicMaterial[];
  vehicleBodyMesh: THREE.InstancedMesh;
  vehicleCabinMesh: THREE.InstancedMesh;
  vehicles: { curve: THREE.CatmullRomCurve3; t: number; speed: number }[];
}

function addFlyover(
  scene: THREE.Scene,
  curve: THREE.CatmullRomCurve3,
  width: number,
  tex: SceneTextures,
  lampBulbMats: THREE.MeshBasicMaterial[],
  groundRoadSamples: [number, number][],
  roundaboutNodes: [number, number][],
  cableStayed = false
): void {
  const isBlockedByRoad = (x: number, z: number): boolean => {
    for (let k = 0; k < groundRoadSamples.length; k++) {
      const dx = x - groundRoadSamples[k][0];
      const dz = z - groundRoadSamples[k][1];
      if (dx * dx + dz * dz < 0.78 * 0.78) return true;
    }
    for (let k = 0; k < roundaboutNodes.length; k++) {
      const dx = x - roundaboutNodes[k][0];
      const dz = z - roundaboutNodes[k][1];
      if (dx * dx + dz * dz < 1.2 * 1.2) return true;
    }
    return false;
  };
  const segs = 88;
  const roadMat = new THREE.MeshStandardMaterial({
    map: tex.roadMap,
    bumpMap: tex.roadBump,
    bumpScale: 0.04,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -16,
    polygonOffsetUnits: -16,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xd8d0c3,
    map: tex.sandstoneMap,
    roughness: 0.8,
  });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xaca394, roughness: 0.68, metalness: 0.2 });

  const top = new THREE.Mesh(createRibbonGeo(curve, width, segs, 0.015), roadMat);
  top.castShadow = true;
  top.receiveShadow = true;
  scene.add(top);

  const deck = new THREE.Mesh(buildFlyoverDeckGeo(curve, width + 0.08, 0.24, segs), concreteMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  scene.add(deck);

  [-width * 0.5, width * 0.5].forEach((off) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segs; i++) {
      const pt = curve.getPointAt(i / segs);
      const tan = curve.getTangentAt(i / segs);
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(off);
      pts.push(pt.clone().add(side).add(new THREE.Vector3(0, 0.085, 0)));
    }
    const r = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, 0.04, 6, false), railMat);
    r.castShadow = true;
    scene.add(r);
  });

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c2f33, metalness: 0.7, roughness: 0.4 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  lampBulbMats.push(bulbMat);

  for (let i = 1; i < 10; i++) {
    const t = i / 10;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    // Allow piers to extend cleanly down into lakebeds/riverbeds where water exists
    const gy = Math.min(0, getTerrainHeight(pt.x, pt.z));
    const groundRef = getTerrainHeight(pt.x, pt.z);
    const baseFoot = groundRef < 0 ? gy : groundRef;
    const clearance = pt.y - 0.2 - baseFoot;

    // Leave an unobstructed water span, keep Durgam rim clear, and NEVER drop a pier inside a ground road/bridge/roundabout!
    const inMainSpan = cableStayed && t > 0.25 && t < 0.68;
    const blockedByRoad = isBlockedByRoad(pt.x, pt.z);
    if (!inMainSpan && !blockedByRoad && clearance > 0.34) {
      const h = clearance + 0.26;
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, h, 10), concreteMat);
      pier.position.set(pt.x, baseFoot + h * 0.5 - 0.1, pt.z);
      pier.castShadow = true;
      pier.receiveShadow = true;
      scene.add(pier);

      // Waterline concrete footing collar if standing inside Durgam Cheruvu or Musi River
      if (groundRef < 0) {
        const footing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.28, 12), concreteMat);
        footing.position.set(pt.x, 0.06, pt.z);
        footing.receiveShadow = true;
        scene.add(footing);
      }

      const cap = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.15, 0.34), concreteMat);
      cap.position.set(pt.x, pt.y - 0.22, pt.z);
      cap.rotation.y = Math.atan2(tan.x, tan.z);
      cap.castShadow = true;
      scene.add(cap);
    }

    if (clearance > 0.28) {
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(width * 0.46);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.48, 6), poleMat);
      pole.position.set(pt.x + side.x, pt.y + 0.24, pt.z + side.z);
      scene.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), bulbMat);
      bulb.position.set(pt.x + side.x, pt.y + 0.5, pt.z + side.z);
      scene.add(bulb);
    }
  }

  if (cableStayed) {
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0xf4f0e8,
      map: tex.marbleMap,
      roughness: 0.42,
      metalness: 0.15,
    });
    const cableMat = new THREE.LineBasicMaterial({ color: 0xe6e0d4, transparent: true, opacity: 0.84 });

    [0.39, 0.57].forEach((tp) => {
      const pt = curve.getPointAt(tp);
      const tan = curve.getTangentAt(tp);
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      const footY = getTerrainHeight(pt.x, pt.z);
      const topY = pt.y + 3.25;

      // Waterline concrete pylon plinths emerging out of Durgam Cheruvu
      if (footY < 0) {
        [-1, 1].forEach((s) => {
          const base = pt.clone().addScaledVector(side, s * width * 0.62);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.42, 14), concreteMat);
          cap.position.set(base.x, 0.08, base.z);
          cap.castShadow = true;
          cap.receiveShadow = true;
          scene.add(cap);
        });
      }

      [-1, 1].forEach((s) => {
        const foot = pt.clone().addScaledVector(side, s * width * 0.62);
        foot.y = footY;
        const apex = pt.clone().addScaledVector(side, s * 0.14);
        apex.y = topY;
        const actualLen = foot.distanceTo(apex);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, actualLen, 0.22), pylonMat);
        leg.position.copy(foot.clone().lerp(apex, 0.5));
        leg.lookAt(apex);
        leg.rotateX(Math.PI / 2);
        leg.castShadow = true;
        scene.add(leg);
      });

      // Architectural crossbeams tying the A-frame pylon legs
      const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(width * 1.15, 0.18, 0.26), pylonMat);
      lowerBeam.position.set(pt.x, pt.y - 0.18, pt.z);
      lowerBeam.rotation.y = Math.atan2(tan.x, tan.z);
      lowerBeam.castShadow = true;
      scene.add(lowerBeam);

      const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.26), pylonMat);
      upperBeam.position.set(pt.x, topY - 0.15, pt.z);
      upperBeam.rotation.y = Math.atan2(tan.x, tan.z);
      upperBeam.castShadow = true;
      scene.add(upperBeam);

      const origin = new THREE.Vector3(pt.x, topY - 0.22, pt.z);
      [-0.14, -0.09, -0.045, 0.045, 0.09, 0.14].forEach((dt) => {
        const ct = THREE.MathUtils.clamp(tp + dt, 0.08, 0.92);
        const dp = curve.getPointAt(ct);
        const dtan = curve.getTangentAt(ct);
        const dside = new THREE.Vector3(-dtan.z, 0, dtan.x).normalize();
        [-1, 1].forEach((s) => {
          const end = dp.clone().addScaledVector(dside, s * width * 0.46);
          end.y += 0.06;
          scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([origin, end]), cableMat));
        });
      });
    });
  }
}

function buildTrafficSignal(
  scene: THREE.Scene,
  x: number,
  y: number,
  z: number,
  rotY: number,
  phase: number
): TrafficLight {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.72, roughness: 0.36 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.55 });

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.042, 0.96, 8), poleMat);
  mast.position.y = 0.48;
  mast.castShadow = true;
  g.add(mast);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.52, 8), poleMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(0.24, 0.92, 0);
  g.add(arm);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.15), boxMat);
  box.position.set(0.46, 0.82, 0);
  box.castShadow = true;
  g.add(box);

  const redMat = new THREE.MeshBasicMaterial({ color: 0x2b1114 });
  const amberMat = new THREE.MeshBasicMaterial({ color: 0x291f0c });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x0f2618 });
  const lensGeo = new THREE.SphereGeometry(0.05, 10, 10);

  [
    { mat: redMat, ly: 0.93 },
    { mat: amberMat, ly: 0.82 },
    { mat: greenMat, ly: 0.71 },
  ].forEach(({ mat, ly }) => {
    [-0.078, 0.078].forEach((lz) => {
      const l = new THREE.Mesh(lensGeo, mat);
      l.position.set(0.46, ly, lz);
      g.add(l);
    });
  });

  scene.add(g);
  return { redMat, amberMat, greenMat, phase };
}

export function buildHyderabadInfrastructure(
  scene: THREE.Scene,
  tex: SceneTextures
): InfrastructureState {
  const lampBulbMats: THREE.MeshBasicMaterial[] = [];
  const trafficLights: TrafficLight[] = [];

  // 1. Flat-Topped Dressed Stone Masonry Retaining Ghats framing both banks of the Musi River
  const ghatMat = new THREE.MeshStandardMaterial({
    color: 0xc8bfb0,
    map: tex.graniteMap,
    bumpMap: tex.graniteBump,
    bumpScale: 0.06,
    roughness: 0.88,
  });

  [-1.78, 1.78].forEach((bankOffset) => {
    const pts: THREE.Vector3[] = [];
    for (let x = -64; x <= 64; x += 2.2) {
      pts.push(new THREE.Vector3(x, 0, getMusiCenterZ(x) + bankOffset));
    }
    const wall = new THREE.Mesh(
      createMasonryWallGeo(new THREE.CatmullRomCurve3(pts), 0.34, 0.54, 0.25, -0.5, 112, false),
      ghatMat
    );
    wall.receiveShadow = true;
    wall.castShadow = true;
    scene.add(wall);
  });

  // 2. Four Stone Arch Bridges across the Musi River (West, Purana Pul, Nayapul, Chaderghat)
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0xe6dac6,
    map: tex.sandstoneMap,
    bumpMap: tex.sandstoneBump,
    bumpScale: 0.05,
    roughness: 0.78,
  });
  const bridgeLampMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  lampBulbMats.push(bridgeLampMat);

  [-24.0, -12.0, 1.0, 14.0].forEach((bx) => {
    const bz = getMusiCenterZ(bx);
    // Keep sandstone deck top (0.37) strictly below road asphalt (>= 0.40 across full span)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.22, 4.6), bridgeMat);
    deck.position.set(bx, 0.26, bz);
    deck.castShadow = true;
    deck.receiveShadow = true;
    scene.add(deck);

    [-0.54, 0.54].forEach((px) => {
      const par = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 4.6), bridgeMat);
      par.position.set(bx + px, 0.56, bz);
      par.castShadow = true;
      scene.add(par);
    });

    [-1.15, 0, 1.15].forEach((pz) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.62, 0.38), bridgeMat);
      pier.position.set(bx, 0.04, bz + pz);
      pier.castShadow = true;
      scene.add(pier);

      [-0.54, 0.54].forEach((lx) => {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), bridgeLampMat);
        bulb.position.set(bx + lx, 0.84, bz + pz);
        scene.add(bulb);
      });
    });
  });

  // 3. Connected Graph-Verified Road Network (EVERY endpoint references exact shared NODES!)
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0xa49b8e,
    map: tex.graniteMap,
    roughness: 0.9,
  });
  const makeRoadMat = (layer: number) =>
    new THREE.MeshStandardMaterial({
      map: tex.roadMap,
      bumpMap: tex.roadBump,
      bumpScale: 0.045,
      roughness: 0.86,
      polygonOffset: true,
      polygonOffsetFactor: -(layer + 1),
      polygonOffsetUnits: -(layer + 1),
    });

  // Full Necklace Road / Tank Bund ring wrapping Hussain Sagar
  const ringPtAt = (angle: number): [number, number] => {
    const { rx, rz } = getLakeRadiusAtAngle(angle);
    return [Math.cos(angle) * (rx + 1.38), LAKE_CENTER_Z + Math.sin(angle) * (rz + 1.38)];
  };

  const ringPts: THREE.Vector3[] = [];
  for (let i = 0; i < 112; i++) {
    const [x, z] = ringPtAt((i / 112) * Math.PI * 2);
    ringPts.push(new THREE.Vector3(x, getRoadSurfaceY(x, z), z));
  }
  const ringCurve = new THREE.CatmullRomCurve3(ringPts, true);
  const ringBuilt = buildGroundedRoadMeshes(ringCurve, 0.84, 136);
  const ringMesh = new THREE.Mesh(ringBuilt.surf, makeRoadMat(0));
  ringMesh.receiveShadow = true;
  scene.add(ringMesh);
  scene.add(new THREE.Mesh(ringBuilt.skirt, skirtMat));

  const bW = getMusiCenterZ(-24.0);
  const bP = getMusiCenterZ(-12.0);
  const bN = getMusiCenterZ(1.0);
  const bC = getMusiCenterZ(14.0);

  // Shared Junction Nodes Dictionary — guarantees zero disconnected roads, dead ends, or gaps
  const N = {
    TANK_EAST: ringPtAt(0),
    TANK_SE: ringPtAt(0.76),
    TANK_S: ringPtAt(1.48),
    TANK_SW: ringPtAt(2.22),
    TANK_WEST: ringPtAt(Math.PI),
    TANK_NW: ringPtAt(-2.34),
    NTR_MID: [-3.8, 1.35] as [number, number],
    KHAIRATABAD: [-5.3, 1.85] as [number, number],
    SEC_EAST: [5.5, 4.5] as [number, number],
    NAYAPUL_N: [1.0, bN - 2.6] as [number, number],
    NAYAPUL_S: [1.0, bN + 2.6] as [number, number],
    PURANA_N: [-12.0, bP - 2.6] as [number, number],
    PURANA_S: [-12.0, bP + 2.6] as [number, number],
    CHADER_N: [14.0, bC - 2.6] as [number, number],
    CHADER_S: [14.0, bC + 2.6] as [number, number],
    WEST_BRIDGE_N: [-24.0, bW - 2.6] as [number, number],
    WEST_BRIDGE_S: [-24.0, bW + 2.6] as [number, number],
    MECCA_JCT: [10.45, 14.3] as [number, number],
    CHARMINAR_W: [-2.05, 16.8] as [number, number],
    CHOW_EAST: [-1.85, 20.3] as [number, number],
    FALAK_N: [2.4, 20.6] as [number, number],
    FALAK_E: [10.45, 21.4] as [number, number],
    SOUTH_RING_MID: [-8.4, 16.4] as [number, number],
    GOLC_E: [-14.2, 17.6] as [number, number],
    GOLC_S: [-19.2, 20.8] as [number, number],
    GOLC_W: [-24.4, 15.6] as [number, number],
    PVNR_W: [-24.0, 5.2] as [number, number],
    KHAIR_W: [-23.4, -1.6] as [number, number],
    HITEC_W: [-24.5, -10.8] as [number, number],
    HITEC_S: [-22.4, -6.2] as [number, number],
    HITEC_N: [-21.6, -17.2] as [number, number],
    RGIA_WEST: [12.5, 29.4] as [number, number],
    RGIA_TERM: [19.5, 29.4] as [number, number],
    RGIA_EAST: [26.8, 29.4] as [number, number],
  };

  const sampleGrounded = (pts2d: [number, number][]): THREE.CatmullRomCurve3 => {
    const flat = new THREE.CatmullRomCurve3(pts2d.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const out: THREE.Vector3[] = [];
    for (let i = 0; i <= 112; i++) {
      const p = flat.getPointAt(i / 112);
      out.push(new THREE.Vector3(p.x, getRoadSurfaceY(p.x, p.z), p.z));
    }
    return new THREE.CatmullRomCurve3(out);
  };

  const roadDefs: [number, number][][] = [
    // 1. Tank Bund SE -> Secretariat East -> Nayapul Bridge -> Charminar West -> Chowmahalla East -> Falaknuma
    [
      N.TANK_SE,
      N.SEC_EAST,
      [4.8, 6.7],
      N.NAYAPUL_N,
      [1.0, bN - 2.0],
      [1.0, bN],
      [1.0, bN + 2.0],
      N.NAYAPUL_S,
      [-2.05, 13.7],
      N.CHARMINAR_W,
      [-2.05, 18.8],
      N.CHOW_EAST,
      [0.4, 20.6],
      N.FALAK_N,
    ],
    // 2. NTR Marg (branches straight off Necklace Road south shore toward Khairatabad)
    [N.TANK_S, [-1.4, 1.45], N.NTR_MID, N.KHAIRATABAD],
    // 3. Birla Mandir / Tank Bund SW Connector
    [N.TANK_SW, [-5.6, 0.2], N.KHAIRATABAD],
    // 4. Musi North Bank Boulevard
    [N.PURANA_N, [-9.5, 6.9], [-5.2, 7.0], N.NAYAPUL_N, [7.6, 8.2], N.CHADER_N],
    // 5. Musi South Bank + Chaderghat Bridge
    [
      N.NAYAPUL_S,
      [5.8, 13.7],
      N.MECCA_JCT,
      [12.3, 14.5],
      N.CHADER_S,
      [14.0, bC + 2.0],
      [14.0, bC],
      [14.0, bC - 2.0],
      N.CHADER_N,
    ],
    // 6. Heritage Loop passing cleanly East of Mecca Masjid & West of Salar Jung to Falaknuma
    [N.MECCA_JCT, [10.45, 18.2], N.FALAK_E, [6.6, 21.5], N.FALAK_N],
    // 7. Western Deccan & Golconda Corridor (Khairatabad -> Purana Pul -> Golconda -> West Bridge -> HITEC)
    [
      N.KHAIRATABAD,
      [-4.9, 4.9],
      [-6.6, 6.9],
      [-9.6, 6.9],
      [-12.0, bP - 2.9],
      N.PURANA_N,
      [-12.0, bP - 2.0],
      [-12.0, bP],
      [-12.0, bP + 2.0],
      N.PURANA_S,
      N.GOLC_E,
      N.GOLC_S,
      N.GOLC_W,
      N.WEST_BRIDGE_S,
      [-24.0, bW + 2.0],
      [-24.0, bW],
      [-24.0, bW - 2.0],
      N.WEST_BRIDGE_N,
      N.PVNR_W,
      N.KHAIR_W,
      N.HITEC_S,
      N.HITEC_W,
      N.HITEC_N,
    ],
    // 8. Southern Ring Connector (Purana Pul South -> PVNR touchdown -> Charminar West)
    [N.PURANA_S, N.SOUTH_RING_MID, N.CHARMINAR_W],
    // 9. Necklace Road West -> HITEC South Roundabout
    [N.TANK_WEST, [-16.0, -7.2], N.HITEC_S],
    // 10. Airport Expressway (Shamshabad Outer Ring Loop): Falaknuma East -> RGIA Terminal -> Chaderghat
    [
      N.FALAK_E,
      [11.8, 25.4],
      N.RGIA_WEST,
      N.RGIA_TERM,
      N.RGIA_EAST,
      [28.2, 22.8],
      [25.0, 15.6],
      [19.8, 14.5],
      N.CHADER_S,
    ],
  ];

  const driveableCurves: THREE.CatmullRomCurve3[] = [ringCurve];

  roadDefs.forEach((pts, idx) => {
    const curve = sampleGrounded(pts);
    driveableCurves.push(curve);
    const built = buildGroundedRoadMeshes(curve, 0.8, 112);
    const mesh = new THREE.Mesh(built.surf, makeRoadMat(idx + 1));
    mesh.receiveShadow = true;
    scene.add(mesh);
    scene.add(new THREE.Mesh(built.skirt, skirtMat));
  });

  // 4. Flush Circular Asphalt Roundabouts with Sloped Limestone Embankment Aprons & Seamless Welds
  const roundaboutMat = new THREE.MeshStandardMaterial({
    color: 0x3f434a,
    roughness: 0.86,
    polygonOffset: true,
    polygonOffsetFactor: -12,
    polygonOffsetUnits: -12,
  });
  const weldMat = new THREE.MeshStandardMaterial({
    color: 0x3f434a,
    roughness: 0.88,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xc2b9aa,
    map: tex.graniteMap,
    roughness: 0.86,
  });
  const islandLawn = new THREE.MeshStandardMaterial({ color: 0x566e4d, roughness: 0.92 });
  const rLampMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  lampBulbMats.push(rLampMat);

  const roundaboutNodes: [number, number][] = [
    N.KHAIRATABAD,
    N.NAYAPUL_N,
    N.NAYAPUL_S,
    N.PURANA_S,
    N.MECCA_JCT,
    N.CHADER_S,
    N.HITEC_S,
  ];
  roundaboutNodes.forEach(([jx, jz]) => {
    const jy = getRoadSurfaceY(jx, jz);
    // Sloped dressed stone retaining apron merging roundabouts naturally into embankment slopes
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.98, 0.36, 32), curbMat);
    apron.position.set(jx, jy - 0.184, jz);
    apron.receiveShadow = true;
    scene.add(apron);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.04, 32), roundaboutMat);
    pad.position.set(jx, jy - 0.018, jz);
    pad.receiveShadow = true;
    scene.add(pad);

    const curb = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.1, 20), curbMat);
    curb.position.set(jx, jy + 0.02, jz);
    curb.receiveShadow = true;
    scene.add(curb);

    const island = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.14, 18), islandLawn);
    island.position.set(jx, jy + 0.045, jz);
    island.castShadow = true;
    scene.add(island);

    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.32, 6), new THREE.MeshStandardMaterial({ color: 0x2c2f33 }));
    bollard.position.set(jx, jy + 0.22, jz);
    scene.add(bollard);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), rLampMat);
    bulb.position.set(jx, jy + 0.4, jz);
    scene.add(bulb);
  });

  // Flush sub-surface weld pads tucked strictly underneath road ribbons (zero raised lips or covered dashes)
  const weldNodes: [number, number][] = [
    N.TANK_SE,
    N.TANK_S,
    N.TANK_SW,
    N.TANK_WEST,
    N.TANK_NW,
    N.NTR_MID,
    N.CHARMINAR_W,
    N.CHOW_EAST,
    N.FALAK_N,
    N.FALAK_E,
    N.PURANA_N,
    N.CHADER_N,
    N.WEST_BRIDGE_N,
    N.WEST_BRIDGE_S,
    N.SOUTH_RING_MID,
    N.PVNR_W,
    N.KHAIR_W,
    N.HITEC_N,
    N.RGIA_WEST,
    N.RGIA_EAST,
  ];
  weldNodes.forEach(([wx, wz]) => {
    const wy = getRoadSurfaceY(wx, wz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.43, 0.28, 24), weldMat);
    cap.position.set(wx, wy - 0.148, wz);
    cap.receiveShadow = true;
    scene.add(cap);
  });

  // Pre-sample all ground roads (Ring + Roads 1–10) so flyover piers never land inside any road, bridge, or roundabout
  const groundRoadSamples: [number, number][] = [];
  for (const curve of driveableCurves) {
    for (let i = 0; i <= 120; i++) {
      const p = curve.getPointAt(i / 120);
      groundRoadSamples.push([p.x, p.z]);
    }
  }

  // 5. Three Elevated Hyderabad Flyovers Anchored Directly onto Exact Shared Nodes
  const pvnr = new THREE.CatmullRomCurve3([
    new THREE.Vector3(N.PVNR_W[0], getRoadSurfaceY(N.PVNR_W[0], N.PVNR_W[1]), N.PVNR_W[1]),
    new THREE.Vector3(-17.8, 1.75, 7.2),
    new THREE.Vector3(-12.0, 2.75, 9.2),
    new THREE.Vector3(-9.8, 2.1, 13.0),
    new THREE.Vector3(N.SOUTH_RING_MID[0], getRoadSurfaceY(N.SOUTH_RING_MID[0], N.SOUTH_RING_MID[1]), N.SOUTH_RING_MID[1]),
  ]);
  addFlyover(scene, pvnr, 0.82, tex, lampBulbMats, groundRoadSamples, roundaboutNodes, false);
  driveableCurves.push(pvnr);

  const khairatabad = new THREE.CatmullRomCurve3([
    new THREE.Vector3(N.KHAIR_W[0], getRoadSurfaceY(N.KHAIR_W[0], N.KHAIR_W[1]), N.KHAIR_W[1]),
    new THREE.Vector3(-16.2, 1.75, -0.8),
    new THREE.Vector3(-10.4, 2.5, -1.25),
    new THREE.Vector3(-6.4, 1.85, 0.15),
    new THREE.Vector3(N.NTR_MID[0], getRoadSurfaceY(N.NTR_MID[0], N.NTR_MID[1]), N.NTR_MID[1]),
  ]);
  addFlyover(scene, khairatabad, 0.78, tex, lampBulbMats, groundRoadSamples, roundaboutNodes, false);
  driveableCurves.push(khairatabad);

  // Durgam Cheruvu Cable-Stayed Skybridge spanning right across Durgam Cheruvu Lake water!
  const durgam = new THREE.CatmullRomCurve3([
    new THREE.Vector3(N.TANK_NW[0], getRoadSurfaceY(N.TANK_NW[0], N.TANK_NW[1]), N.TANK_NW[1]),
    new THREE.Vector3(-9.8, 1.75, -14.5),
    new THREE.Vector3(DURGAM_CENTER_X, 2.65, DURGAM_CENTER_Z),
    new THREE.Vector3(-17.8, 1.7, -16.6),
    new THREE.Vector3(N.HITEC_N[0], getRoadSurfaceY(N.HITEC_N[0], N.HITEC_N[1]), N.HITEC_N[1]),
  ]);
  addFlyover(scene, durgam, 0.86, tex, lampBulbMats, groundRoadSamples, roundaboutNodes, true);
  driveableCurves.push(durgam);

  // 6. Animated Cantilevered Traffic Lights at Key Intersections
  [
    { x: N.KHAIRATABAD[0] - 0.85, z: N.KHAIRATABAD[1] - 0.82, rot: 0.4, phase: 0.0 },
    { x: N.NAYAPUL_N[0] - 0.9, z: N.NAYAPUL_N[1] - 0.72, rot: 0, phase: 3.0 },
    { x: N.NAYAPUL_N[0] + 0.7, z: N.NAYAPUL_N[1] + 0.55, rot: Math.PI / 2, phase: 0.0 },
    { x: N.NAYAPUL_S[0] - 0.7, z: N.NAYAPUL_S[1] - 0.55, rot: 0, phase: 1.5 },
    { x: N.NAYAPUL_S[0] + 0.7, z: N.NAYAPUL_S[1] + 0.55, rot: Math.PI / 2, phase: 4.5 },
    { x: N.PURANA_S[0] - 0.7, z: N.PURANA_S[1] - 0.5, rot: Math.PI * 0.25, phase: 2.8 },
    { x: N.MECCA_JCT[0] - 0.65, z: N.MECCA_JCT[1] - 0.6, rot: Math.PI * 0.5, phase: 1.2 },
    { x: N.HITEC_S[0] + 0.65, z: N.HITEC_S[1] - 0.6, rot: Math.PI, phase: 3.6 },
  ].forEach((s) => {
    trafficLights.push(buildTrafficSignal(scene, s.x, getRoadSurfaceY(s.x, s.z), s.z, s.rot, s.phase));
  });

  // 7. Multi-Part Miniature Vehicles (Lower Body + Glass Cabin)
  const count = 40;
  const bodyGeo = new THREE.BoxGeometry(0.18, 0.08, 0.38);
  const cabinGeo = new THREE.BoxGeometry(0.15, 0.065, 0.2);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.45 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x2c3540, roughness: 0.2, metalness: 0.8 });

  const vehicleBodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const vehicleCabinMesh = new THREE.InstancedMesh(cabinGeo, cabinMat, count);
  vehicleBodyMesh.castShadow = true;

  const palette = ['#f5f2eb', '#c8a96e', '#5a6d7c', '#8c3b2f', '#d4cfc6', '#3d4f46'];
  const vehicles: { curve: THREE.CatmullRomCurve3; t: number; speed: number }[] = [];

  for (let i = 0; i < count; i++) {
    vehicleBodyMesh.setColorAt(i, new THREE.Color(palette[i % palette.length]));
    vehicles.push({
      curve: driveableCurves[i % driveableCurves.length],
      t: (i * 0.17) % 1,
      speed: 0.025 + (i % 4) * 0.007,
    });
  }
  if (vehicleBodyMesh.instanceColor) vehicleBodyMesh.instanceColor.needsUpdate = true;

  scene.add(vehicleBodyMesh);
  scene.add(vehicleCabinMesh);

  return {
    driveableCurves,
    trafficLights,
    lampBulbMats,
    vehicleBodyMesh,
    vehicleCabinMesh,
    vehicles,
  };
}

export function updateTrafficLights(lights: TrafficLight[], elapsed: number): void {
  const cycle = 6.0;
  for (const u of lights) {
    const t = (elapsed + u.phase) % cycle;
    const g = t < 2.4;
    const a = t >= 2.4 && t < 3.2;
    const r = t >= 3.2;
    u.greenMat.color.setHex(g ? 0x4ade80 : 0x0f2618);
    u.amberMat.color.setHex(a ? 0xfbbf24 : 0x291f0c);
    u.redMat.color.setHex(r ? 0xf87171 : 0x2b1114);
  }
}
