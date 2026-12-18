import * as THREE from 'three';
import { LandmarkId } from '../data/portfolio';
import { SceneTextures } from './textures';

export interface MonumentResult {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  focusRing: THREE.Mesh;
  nightLights: THREE.PointLight[];
  lampMats: THREE.MeshStandardMaterial[];
  flagMesh?: THREE.Mesh;
  beaconMat?: THREE.MeshBasicMaterial;
}

interface Mats {
  sandstone: THREE.MeshStandardMaterial;
  stucco: THREE.MeshStandardMaterial;
  marble: THREE.MeshStandardMaterial;
  granite: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  courtyard: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  lamp: THREE.MeshStandardMaterial;
  lawn: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  pool: THREE.MeshStandardMaterial;
}

function makeMats(tex: SceneTextures): Mats {
  return {
    sandstone: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.sandstoneMap,
      bumpMap: tex.sandstoneBump,
      bumpScale: 0.065,
      roughness: 0.8,
      metalness: 0.04,
    }),
    stucco: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.stuccoWarmMap,
      bumpMap: tex.sandstoneBump,
      bumpScale: 0.055,
      roughness: 0.84,
      metalness: 0.03,
    }),
    marble: new THREE.MeshStandardMaterial({
      color: 0xf4f0e8,
      map: tex.marbleMap,
      bumpMap: tex.marbleBump,
      bumpScale: 0.04,
      roughness: 0.5,
      metalness: 0.06,
    }),
    granite: new THREE.MeshStandardMaterial({
      color: 0xd0c9c0,
      map: tex.graniteMap,
      bumpMap: tex.graniteBump,
      bumpScale: 0.08,
      roughness: 0.88,
      metalness: 0.04,
    }),
    rock: new THREE.MeshStandardMaterial({
      color: 0xd6cfc5,
      map: tex.naturalRockMap,
      bumpMap: tex.naturalRockBump,
      bumpScale: 0.22,
      roughness: 0.95,
      metalness: 0.03,
    }),
    courtyard: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.courtyardMap,
      bumpMap: tex.courtyardBump,
      bumpScale: 0.05,
      roughness: 0.86,
      metalness: 0.04,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xc9963b,
      roughness: 0.28,
      metalness: 0.88,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: 0x26292e,
      roughness: 0.5,
      metalness: 0.65,
    }),
    lamp: new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.25,
      roughness: 0.3,
    }),
    lawn: new THREE.MeshStandardMaterial({
      color: 0x5c7352,
      roughness: 0.94,
      metalness: 0.02,
    }),
    foliage: new THREE.MeshStandardMaterial({
      color: 0x455c3f,
      roughness: 0.92,
      flatShading: true,
    }),
    pool: new THREE.MeshStandardMaterial({
      color: 0x2e6f7e,
      roughness: 0.14,
      metalness: 0.42,
    }),
  };
}

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((c) => {
    if (c instanceof THREE.Mesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

/** Pierced Indo-Islamic pointed arch facade via ExtrudeGeometry. */
function createArchedWall(
  width: number,
  height: number,
  depth: number,
  archCount: number,
  archWidth: number,
  archHeight: number,
  mat: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();

  const span = width / archCount;
  for (let i = 0; i < archCount; i++) {
    const cx = -width / 2 + span * (i + 0.5);
    const hw = archWidth / 2;
    const spring = archHeight * 0.6;
    const hole = new THREE.Path();
    hole.moveTo(cx - hw, 0);
    hole.lineTo(cx - hw, spring);
    hole.quadraticCurveTo(cx - hw * 0.66, archHeight * 0.94, cx, archHeight);
    hole.quadraticCurveTo(cx + hw * 0.66, archHeight * 0.94, cx + hw, spring);
    hole.lineTo(cx + hw, 0);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geo, mat);
}

/** Sculpted Deccani bulbous onion dome with lotus collar & gilded finial. */
function createOnionDome(
  radius: number,
  height: number,
  domeMat: THREE.Material,
  brassMat: THREE.Material,
  collarMat?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.85, radius * 0.92, height * 0.24, 24),
    collarMat ?? domeMat
  );
  drum.position.y = height * 0.12;
  g.add(drum);

  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const r =
      t < 0.34
        ? radius * (0.84 + Math.sin((t / 0.34) * Math.PI * 0.5) * 0.26)
        : radius * 1.1 * Math.cos(((t - 0.34) / 0.66) * Math.PI * 0.5);
    pts.push(new THREE.Vector2(Math.max(0.008, r), height * 0.22 + t * height * 0.78));
  }
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 26), domeMat));

  const orb = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.12, 10, 10), brassMat);
  orb.position.y = height * 1.02;
  g.add(orb);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.075, height * 0.36, 10), brassMat);
  spire.position.y = height * 1.24;
  g.add(spire);

  return g;
}

/** Multi-tiered octagonal minaret with projected chhajja balconies & onion dome. */
function createMinaret(totalHeight: number, baseR: number, mats: Mats): THREE.Group {
  const g = new THREE.Group();
  const h1 = totalHeight * 0.48;
  const h2 = totalHeight * 0.28;
  const h3 = totalHeight * 0.24;

  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 0.88, baseR, h1, 8), mats.sandstone);
  t1.position.y = h1 * 0.5;
  g.add(t1);

  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 1.24, baseR * 0.94, 0.14, 8), mats.stucco);
  b1.position.y = h1;
  g.add(b1);

  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 0.76, baseR * 0.85, h2, 8), mats.sandstone);
  t2.position.y = h1 + h2 * 0.5;
  g.add(t2);

  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 1.12, baseR * 0.84, 0.12, 8), mats.stucco);
  b2.position.y = h1 + h2;
  g.add(b2);

  const t3 = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 0.66, baseR * 0.74, h3, 8), mats.sandstone);
  t3.position.y = h1 + h2 + h3 * 0.5;
  g.add(t3);

  const b3 = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 0.98, baseR * 0.74, 0.1, 8), mats.stucco);
  b3.position.y = totalHeight;
  g.add(b3);

  const dome = createOnionDome(baseR * 0.78, baseR * 2.1, mats.sandstone, mats.brass, mats.stucco);
  dome.position.y = totalHeight + 0.04;
  g.add(dome);

  return g;
}

function createGraniteMassif(radius: number, height: number, seed: number, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const count = 7;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + seed;
    const dist = i === 0 ? 0 : radius * (0.4 + (i % 2) * 0.14);
    const r = i === 0 ? radius * 0.72 : radius * (0.34 + ((i * 5) % 3) * 0.07);
    const h = i === 0 ? height : height * (0.44 + ((i * 3) % 4) * 0.12);

    const geo = new THREE.DodecahedronGeometry(r, 1);
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const vx = pos.getX(v);
      const vy = pos.getY(v);
      const vz = pos.getZ(v);
      const n = 0.86 + 0.2 * Math.sin(vx * 3.1 + vy * 2.3 + seed + i);
      pos.setXYZ(v, vx * n, vy * (h / r) * 0.6, vz * n);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(Math.cos(a) * dist, h * 0.34, Math.sin(a) * dist);
    m.rotation.y = a;
    g.add(m);
  }
  return g;
}

function createCypress(mat: THREE.Material, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045 * scale, 0.07 * scale, 0.3 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.9 })
  );
  trunk.position.y = 0.15 * scale;
  g.add(trunk);

  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.24 * scale, 0.96 * scale, 7), mat);
  crown.position.y = 0.72 * scale;
  g.add(crown);
  return g;
}

function addInteractionBounds(
  group: THREE.Group,
  radius: number,
  height: number
): { hitMesh: THREE.Mesh; focusRing: THREE.Mesh } {
  const focusRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.96, radius * 1.02, 72),
    new THREE.MeshBasicMaterial({
      color: 0xc27803,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    })
  );
  focusRing.rotation.x = -Math.PI / 2;
  focusRing.position.y = 0.05;
  focusRing.castShadow = false;
  focusRing.receiveShadow = false;
  group.add(focusRing);

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.95, radius, height, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = height * 0.5;
  hitMesh.castShadow = false;
  hitMesh.receiveShadow = false;
  group.add(hitMesh);

  return { hitMesh, focusRing };
}

export function buildLandmarkMonument(id: LandmarkId, tex: SceneTextures): MonumentResult {
  const group = new THREE.Group();
  const mats = makeMats(tex);
  const nightLights: THREE.PointLight[] = [];
  const lampMats: THREE.MeshStandardMaterial[] = [mats.lamp];

  const addNightLight = (color: number, intensity: number, dist: number, x: number, y: number, z: number) => {
    const l = new THREE.PointLight(color, 0, dist, 1.8);
    l.position.set(x, y, z);
    l.userData.nightIntensity = intensity;
    group.add(l);
    nightLights.push(l);
  };

  switch (id) {
    case 'charminar': {
      const plaza = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.22, 5.1), mats.courtyard);
      plaza.position.y = 0.11;
      group.add(plaza);

      const step = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.18, 4.1), mats.stucco);
      step.position.y = 0.3;
      group.add(step);

      const off = 1.32;
      [
        { x: 0, z: -off, ry: 0 },
        { x: 0, z: off, ry: 0 },
        { x: off, z: 0, ry: Math.PI / 2 },
        { x: -off, z: 0, ry: Math.PI / 2 },
      ].forEach(({ x, z, ry }) => {
        const w = createArchedWall(3.08, 2.45, 0.42, 1, 1.62, 1.85, mats.sandstone);
        w.rotation.y = ry;
        w.position.set(x, 0.38, z);
        group.add(w);
      });

      const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.14, 3.48), mats.stucco);
      cornice.position.y = 2.86;
      group.add(cornice);

      [0, Math.PI / 2].forEach((rot, idx) => {
        [-1.36, 1.36].forEach((s) => {
          const arc = createArchedWall(2.86, 0.84, 0.22, 3, 0.56, 0.62, mats.sandstone);
          arc.rotation.y = rot;
          if (idx === 0) arc.position.set(0, 2.93, s);
          else arc.position.set(s, 2.93, 0);
          group.add(arc);
        });
      });

      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 3.1), mats.stucco);
      roof.position.y = 3.82;
      group.add(roof);

      // Decorative roof parapet merlons
      for (let i = -3; i <= 3; i++) {
        [[-1.48, i * 0.4], [1.48, i * 0.4], [i * 0.4, -1.48], [i * 0.4, 1.48]].forEach(([mx, mz]) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), mats.sandstone);
          m.position.set(mx, 3.98, mz);
          group.add(m);
        });
      }

      const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mats.lamp);
      lantern.position.set(0, 1.72, 0);
      group.add(lantern);

      [
        [-1.54, -1.54],
        [1.54, -1.54],
        [-1.54, 1.54],
        [1.54, 1.54],
      ].forEach(([cx, cz]) => {
        const min = createMinaret(4.65, 0.34, mats);
        min.position.set(cx, 0.36, cz);
        group.add(min);
      });

      // Heritage street lanterns at plaza corners
      [[-2.18, 2.18], [2.18, 2.18], [-2.18, -2.18], [2.18, -2.18]].forEach(([lx, lz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 6), mats.iron);
        p.position.set(lx, 0.56, lz);
        group.add(p);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), mats.lamp);
        b.position.set(lx, 0.96, lz);
        group.add(b);
      });

      addNightLight(0xfbbf24, 11.5, 11, 0, 1.6, 0);
      addNightLight(0xf59e0b, 6.0, 9, -2.4, 3.8, 2.4);

      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 3.3, 6.0);
      return { group, hitMesh, focusRing, nightLights, lampMats };
    }

    case 'secretariat': {
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 4.1), mats.lawn);
      lawn.position.y = 0.08;
      group.add(lawn);

      const court = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, 3.2), mats.courtyard);
      court.position.set(0, 0.15, -0.2);
      group.add(court);

      // Reflection pool on North ceremonial lawn
      const poolRim = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.72), mats.marble);
      poolRim.position.set(0, 0.2, -1.62);
      group.add(poolRim);
      const poolWater = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.06, 0.52), mats.pool);
      poolWater.position.set(0, 0.22, -1.62);
      group.add(poolWater);

      // Ceremonial steps facing Hussain Sagar (-Z)
      [0, 1].forEach((s) => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(2.1 - s * 0.2, 0.12, 0.45), mats.marble);
        st.position.set(0, 0.26 + s * 0.12, -1.06 + s * 0.18);
        group.add(st);
      });

      const core = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.05, 1.5), mats.marble);
      core.position.set(0, 1.28, 0.2);
      group.add(core);

      [-0.74, 0.74].forEach((pz) => {
        const port = createArchedWall(2.18, 2.06, 0.24, 3, 0.44, 1.48, mats.sandstone);
        port.position.set(0, 0.26, 0.2 + pz);
        group.add(port);
      });

      [-2.05, 2.05].forEach((wx) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.56, 1.3), mats.marble);
        wing.position.set(wx, 1.02, 0.24);
        group.add(wing);

        const wf = createArchedWall(1.7, 1.56, 0.2, 3, 0.34, 1.12, mats.sandstone);
        wf.position.set(wx, 0.26, -0.44);
        group.add(wf);
        const wb = createArchedWall(1.7, 1.56, 0.2, 3, 0.34, 1.12, mats.sandstone);
        wb.position.set(wx, 0.26, 0.92);
        group.add(wb);

        const par = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 1.48), mats.stucco);
        par.position.set(wx, 1.84, 0.24);
        group.add(par);

        const sd = createOnionDome(0.45, 1.0, mats.marble, mats.brass, mats.stucco);
        sd.position.set(wx, 1.9, 0.24);
        group.add(sd);
      });

      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.16, 1.7), mats.stucco);
      roof.position.set(0, 2.34, 0.2);
      group.add(roof);

      const mainDome = createOnionDome(0.84, 1.85, mats.marble, mats.brass, mats.stucco);
      mainDome.position.set(0, 2.42, 0.2);
      group.add(mainDome);

      [[-0.95, -0.48], [0.95, -0.48], [-0.95, 0.88], [0.95, 0.88]].forEach(([cx, cz]) => {
        const ch = createOnionDome(0.18, 0.42, mats.sandstone, mats.brass);
        ch.position.set(cx, 2.42, cz);
        group.add(ch);
      });

      // Ceremonial Flagpole with Indian Tricolor on the north forecourt
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 3.1, 8), mats.iron);
      pole.position.set(-2.55, 1.7, -1.62);
      group.add(pole);

      const flagGeo = new THREE.PlaneGeometry(0.76, 0.48, 8, 1);
      flagGeo.translate(0.38, 0, 0);
      const fc = document.createElement('canvas');
      fc.width = 128;
      fc.height = 84;
      const fctx = fc.getContext('2d')!;
      fctx.fillStyle = '#e07a24';
      fctx.fillRect(0, 0, 128, 28);
      fctx.fillStyle = '#f8f5ef';
      fctx.fillRect(0, 28, 128, 28);
      fctx.fillStyle = '#1f6f3f';
      fctx.fillRect(0, 56, 128, 28);
      fctx.strokeStyle = '#1d4ed8';
      fctx.lineWidth = 2.5;
      fctx.beginPath();
      fctx.arc(64, 42, 10, 0, Math.PI * 2);
      fctx.stroke();
      const flagTex = new THREE.CanvasTexture(fc);
      flagTex.colorSpace = THREE.SRGBColorSpace;
      const flagMesh = new THREE.Mesh(
        flagGeo,
        new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7 })
      );
      flagMesh.position.set(-2.55, 2.98, -1.62);
      group.add(flagMesh);

      addNightLight(0xfde68a, 10.5, 12, 0, 2.2, -1.2);
      addNightLight(0xf59e0b, 6.0, 9, -2.0, 2.2, -1.0);
      addNightLight(0xf59e0b, 6.0, 9, 2.0, 2.2, -1.0);

      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 3.5, 5.0);
      return { group, hitMesh, focusRing, nightLights, lampMats, flagMesh };
    }

    case 'buddha': {
      const rock = createGraniteMassif(2.2, 0.92, 4.2, mats.rock);
      group.add(rock);

      const jetty = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 1.65), mats.courtyard);
      jetty.position.set(-0.85, 0.22, 1.68);
      jetty.rotation.y = -0.35;
      group.add(jetty);

      [-0.24, 0.24].forEach((jx) => {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mats.lamp);
        l.position.set(-1.1 + jx, 0.42, 2.3);
        group.add(l);
      });

      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.44, 0.3, 12), mats.courtyard);
      terrace.position.y = 0.62;
      group.add(terrace);

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.06, 0.24, 16), mats.stucco);
      plinth.position.y = 0.88;
      group.add(plinth);

      for (let p = 0; p < 16; p++) {
        const pa = (p / 16) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mats.marble);
        pet.scale.set(1.05, 0.55, 1.45);
        pet.position.set(Math.cos(pa) * 0.78, 1.04, Math.sin(pa) * 0.78);
        pet.rotation.y = -pa;
        group.add(pet);
      }

      const lotusTop = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.86, 0.22, 16), mats.marble);
      lotusTop.position.y = 1.1;
      group.add(lotusTop);

      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.46, 0.0),
        new THREE.Vector2(0.43, 0.48),
        new THREE.Vector2(0.37, 1.12),
        new THREE.Vector2(0.41, 1.72),
        new THREE.Vector2(0.46, 2.08),
        new THREE.Vector2(0.24, 2.28),
        new THREE.Vector2(0.02, 2.34),
      ];
      const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mats.marble);
      body.position.y = 1.22;
      group.add(body);

      const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.65, 6, 10), mats.marble);
      leftArm.position.set(-0.44, 2.78, 0.05);
      leftArm.rotation.z = 0.14;
      group.add(leftArm);

      const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.52, 6, 10), mats.marble);
      rightArm.position.set(0.42, 2.94, 0.18);
      rightArm.rotation.x = -0.55;
      rightArm.rotation.z = -0.18;
      group.add(rightArm);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 16), mats.marble);
      head.position.y = 3.74;
      group.add(head);

      const ush = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), mats.marble);
      ush.position.y = 4.02;
      group.add(ush);

      addNightLight(0xfde68a, 8.0, 9, 0.6, 1.7, 1.2);

      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 2.5, 4.8);
      return { group, hitMesh, focusRing, nightLights, lampMats };
    }

    case 'golconda': {
      // Keep natural granite massif strictly inside the r=3.35 outer dressed rampart ring
      const hill = createGraniteMassif(2.6, 2.75, 1.7, mats.rock);
      group.add(hill);

      const count = 8;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const r = 3.35;
        const bx = Math.cos(a) * r;
        const bz = Math.sin(a) * r;

        const bastion = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.32, 8), mats.granite);
        bastion.position.set(bx, 0.66, bz);
        group.add(bastion);

        for (let m = 0; m < 6; m++) {
          const ma = (m / 6) * Math.PI * 2;
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.12), mats.stucco);
          merlon.position.set(bx + Math.cos(ma) * 0.36, 1.38, bz + Math.sin(ma) * 0.36);
          merlon.rotation.y = -ma;
          group.add(merlon);
        }

        const nextA = ((i + 1) / count) * Math.PI * 2;
        const nx = Math.cos(nextA) * r;
        const nz = Math.sin(nextA) * r;
        const mx = (bx + nx) * 0.5;
        const mz = (bz + nz) * 0.5;
        const segLen = Math.hypot(nx - bx, nz - bz);

        if (i !== 1) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.94, 0.34), mats.granite);
          wall.position.set(mx, 0.47, mz);
          wall.lookAt(nx, 0.47, nz);
          wall.rotateY(Math.PI / 2);
          group.add(wall);
        }
      }

      // Bala Hissar Gatehouse
      const gate = createArchedWall(1.75, 1.65, 0.72, 1, 0.85, 1.2, mats.stucco);
      gate.position.set(0.35, 0.08, 3.28);
      group.add(gate);

      const mid = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.25, 0.72, 10), mats.rock);
      mid.position.y = 1.68;
      group.add(mid);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.24, 1.65), mats.courtyard);
      deck.position.y = 2.55;
      group.add(deck);

      const bf = createArchedWall(1.55, 0.85, 0.22, 3, 0.34, 0.62, mats.sandstone);
      bf.position.set(0, 2.68, 0.55);
      group.add(bf);
      const bb = createArchedWall(1.55, 0.85, 0.22, 3, 0.34, 0.62, mats.sandstone);
      bb.position.set(0, 2.68, -0.55);
      group.add(bb);

      const broof = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 1.4), mats.stucco);
      broof.position.y = 3.55;
      group.add(broof);

      const dome = createOnionDome(0.42, 0.85, mats.sandstone, mats.brass);
      dome.position.y = 3.62;
      group.add(dome);

      addNightLight(0xf59e0b, 9.0, 11, 0, 3.1, 0);
      addNightLight(0xfbbf24, 5.5, 8, 0.35, 1.2, 3.5);

      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 4.0, 4.8);
      return { group, hitMesh, focusRing, nightLights, lampMats };
    }

    case 'qutbshahi': {
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.16, 4.0), mats.lawn);
      lawn.position.y = 0.08;
      group.add(lawn);

      const walk = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.19, 0.52), mats.courtyard);
      walk.position.y = 0.1;
      group.add(walk);

      [
        { x: 0, z: 0, s: 1.05 },
        { x: -1.65, z: -0.52, s: 0.72 },
        { x: 1.65, z: 0.48, s: 0.68 },
      ].forEach(({ x, z, s }) => {
        const tg = new THREE.Group();
        tg.position.set(x, 0.18, z);

        const base = new THREE.Mesh(new THREE.BoxGeometry(1.9 * s, 0.28 * s, 1.9 * s), mats.granite);
        base.position.y = 0.14 * s;
        tg.add(base);

        const off = 0.62 * s;
        [0, Math.PI / 2].forEach((rot, idx) => {
          [-off, off].forEach((sign) => {
            const w = createArchedWall(1.42 * s, 1.02 * s, 0.16 * s, 3, 0.28 * s, 0.68 * s, mats.sandstone);
            w.rotation.y = rot;
            if (idx === 0) w.position.set(0, 0.28 * s, sign);
            else w.position.set(sign, 0.28 * s, 0);
            tg.add(w);
          });
        });

        const san = new THREE.Mesh(new THREE.BoxGeometry(0.92 * s, 0.95 * s, 0.92 * s), mats.stucco);
        san.position.y = 0.75 * s;
        tg.add(san);

        const eave = new THREE.Mesh(new THREE.BoxGeometry(1.56 * s, 0.1 * s, 1.56 * s), mats.stucco);
        eave.position.y = 1.32 * s;
        tg.add(eave);

        const d = createOnionDome(0.58 * s, 1.25 * s, mats.sandstone, mats.brass, mats.stucco);
        d.position.y = 1.36 * s;
        tg.add(d);

        group.add(tg);
      });

      [[-2.2, 1.3], [2.2, -1.3], [-2.1, -1.4], [2.1, 1.4]].forEach(([tx, tz]) => {
        const tree = createCypress(mats.foliage, 0.92);
        tree.position.set(tx, 0.16, tz);
        group.add(tree);
      });

      addNightLight(0xfbbf24, 6.0, 9, 0, 1.8, 1.2);
      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 3.0, 3.9);
      return { group, hitMesh, focusRing, nightLights, lampMats };
    }

    case 'chowmahalla': {
      const court = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.2, 4.1), mats.courtyard);
      court.position.y = 0.1;
      group.add(court);

      const poolRim = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 1.15), mats.marble);
      poolRim.position.set(0, 0.24, 0.62);
      group.add(poolRim);
      const pool = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.88), mats.pool);
      pool.position.set(0, 0.28, 0.62);
      group.add(pool);

      const body = new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.15, 0.95), mats.marble);
      body.position.set(0, 0.78, -1.12);
      group.add(body);

      const arc = createArchedWall(3.25, 1.18, 0.18, 5, 0.42, 0.86, mats.sandstone);
      arc.position.set(0, 0.2, -0.58);
      group.add(arc);

      const clock = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.92, 0.62), mats.marble);
      clock.position.set(0, 1.82, -1.05);
      group.add(clock);
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 16), mats.lamp);
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0, 1.88, -0.72);
      group.add(dial);
      const cd = createOnionDome(0.28, 0.58, mats.marble, mats.brass);
      cd.position.set(0, 2.28, -1.05);
      group.add(cd);

      [-1.78, 1.78].forEach((wx) => {
        const w = createArchedWall(2.4, 0.92, 0.58, 4, 0.36, 0.66, mats.marble);
        w.rotation.y = Math.PI / 2;
        w.position.set(wx, 0.2, 0.38);
        group.add(w);
        const cap = createOnionDome(0.26, 0.52, mats.sandstone, mats.brass);
        cap.position.set(wx, 1.12, -0.45);
        group.add(cap);
      });

      addNightLight(0xfde68a, 7.5, 9, 0, 1.4, 0.4);
      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 3.0, 3.3);
      return { group, hitMesh, focusRing, nightLights, lampMats };
    }

    case 'falaknuma': {
      const hill = createGraniteMassif(3.5, 1.25, 8.1, mats.rock);
      group.add(hill);

      const terrace = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, 2.8), mats.courtyard);
      terrace.position.set(0, 1.05, 0.05);
      group.add(terrace);

      [0, 1, 2].forEach((s) => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(1.5 - s * 0.12, 0.14, 0.45), mats.marble);
        st.position.set(0, 0.72 + s * 0.14, 1.38 - s * 0.22);
        group.add(st);
      });

      const mb = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.05, 1.32), mats.marble);
      mb.position.set(0, 1.7, -0.22);
      group.add(mb);

      [-0.72, -0.24, 0.24, 0.72].forEach((cx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.02, 10), mats.marble);
        col.position.set(cx, 1.68, 0.54);
        group.add(col);
      });

      const ped = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.42, 4), mats.stucco);
      ped.rotation.y = Math.PI / 4;
      ped.scale.set(1.2, 1, 0.65);
      ped.position.set(0, 2.42, 0.15);
      group.add(ped);

      [-1, 1].forEach((side) => {
        const w = createArchedWall(1.95, 0.82, 0.52, 4, 0.28, 0.58, mats.marble);
        w.position.set(side * 1.62, 1.18, 0.46);
        w.rotation.y = side * -0.45;
        group.add(w);
      });

      addNightLight(0xfef08a, 7.5, 9, 0, 1.9, 1.0);
      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 3.4, 3.6);
      return { group, hitMesh, focusRing, nightLights, lampMats };
    }

    case 'salarjung': {
      const plaza = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.1, 0.22, 32), mats.courtyard);
      plaza.position.y = 0.11;
      group.add(plaza);

      const gallery = new THREE.Mesh(
        new THREE.CylinderGeometry(2.35, 2.35, 0.92, 28, 1, false, -Math.PI * 0.46, Math.PI * 0.92),
        mats.stucco
      );
      gallery.position.set(0, 0.68, 0.42);
      group.add(gallery);

      const port = createArchedWall(1.75, 1.25, 0.95, 3, 0.36, 0.85, mats.sandstone);
      port.position.set(0, 0.22, -0.35);
      group.add(port);

      const dome = createOnionDome(0.68, 1.25, mats.sandstone, mats.brass, mats.stucco);
      dome.position.set(0, 1.46, -0.35);
      group.add(dome);

      addNightLight(0xfde68a, 6.5, 9, 0, 1.6, -1.1);
      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 3.0, 3.3);
      return { group, hitMesh, focusRing, nightLights, lampMats };
    }

    case 'meccamasjid': {
      const court = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 3.6), mats.courtyard);
      court.position.y = 0.1;
      group.add(court);

      const hauz = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.95), mats.pool);
      hauz.position.set(0, 0.22, 0.72);
      group.add(hauz);

      const back = new THREE.Mesh(new THREE.BoxGeometry(3.25, 1.62, 0.78), mats.stucco);
      back.position.set(0, 1.0, -0.98);
      group.add(back);

      const triple = createArchedWall(3.38, 1.68, 0.36, 3, 0.74, 1.28, mats.sandstone);
      triple.position.set(0, 0.2, -0.44);
      group.add(triple);

      [-1.72, 1.72].forEach((mx) => {
        const min = createMinaret(2.85, 0.24, mats);
        min.position.set(mx, 0.2, 0.95);
        group.add(min);
      });

      addNightLight(0xfbbf24, 7.5, 9, 0, 1.2, -0.4);
      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 2.9, 3.9);
      return { group, hitMesh, focusRing, nightLights, lampMats };
    }

    case 'cybertowers': {
      // Authentic HITEC City Cyber Towers (1998): iconic 4-quadrant circular glass hub + white core + overhanging ring crown
      const concreteMat = new THREE.MeshStandardMaterial({
        color: 0xebe6dc,
        roughness: 0.62,
        metalness: 0.08,
      });
      const podiumBase = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.95, 0.24, 36), mats.courtyard);
      podiumBase.position.y = 0.12;
      group.add(podiumBase);

      const podiumLawn = new THREE.Mesh(new THREE.CylinderGeometry(2.58, 2.66, 0.08, 36), mats.lawn);
      podiumLawn.position.y = 0.22;
      group.add(podiumLawn);

      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.24, 0.16, 36), mats.courtyard);
      terrace.position.y = 0.3;
      group.add(terrace);

      // Double-height colonnaded podium base
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xc2d8e4,
        map: tex.facadeGlassMap,
        emissiveMap: tex.facadeGlassEmissive,
        emissive: new THREE.Color(0xf6dfad),
        emissiveIntensity: 0.0,
        metalness: 0.74,
        roughness: 0.16,
      });
      lampMats.push(glassMat);

      const lobbyGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.56, 32), glassMat);
      lobbyGlass.position.y = 0.64;
      group.add(lobbyGlass);

      const podiumCap = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.72, 0.12, 36), concreteMat);
      podiumCap.position.y = 0.94;
      group.add(podiumCap);

      for (let c = 0; c < 12; c++) {
        const ca = (c / 12) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.62, 10), concreteMat);
        col.position.set(Math.cos(ca) * 1.62, 0.64, Math.sin(ca) * 1.62);
        group.add(col);
      }

      // Tall central white structural service core
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 3.65, 28), concreteMat);
      core.position.y = 2.75;
      group.add(core);

      // Cruciform white structural slot walls creating the signature 4-quadrant split
      [0, Math.PI / 2].forEach((rot) => {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(2.68, 3.05, 0.2), concreteMat);
        slot.position.y = 2.48;
        slot.rotation.y = rot;
        group.add(slot);
      });

      // Four symmetrical curved quarter-circle glass curtain-wall quadrants!
      const qSpan = Math.PI * 0.5 - 0.34;
      for (let q = 0; q < 4; q++) {
        const startA = q * (Math.PI * 0.5) + 0.17;
        const wing = new THREE.Mesh(
          new THREE.CylinderGeometry(1.36, 1.36, 3.02, 20, 1, false, startA, qSpan),
          glassMat
        );
        wing.position.y = 2.5;
        group.add(wing);

        // White concrete edge mullions framing each curved quadrant slot
        [startA, startA + qSpan].forEach((ea) => {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.08, 0.14), concreteMat);
          fin.position.set(Math.sin(ea) * 1.35, 2.5, Math.cos(ea) * 1.35);
          fin.rotation.y = ea;
          group.add(fin);
        });
      }

      // Crisp horizontal white floor spandrel bands wrapping all 4 quadrants
      [1.72, 2.48, 3.24, 4.02].forEach((ry) => {
        const band = new THREE.Mesh(new THREE.TorusGeometry(1.37, 0.045, 8, 44), concreteMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = ry;
        group.add(band);
      });

      // Signature overhanging white circular roof crown / halo ring + radial ribs
      const roofDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.48, 0.16, 40), concreteMat);
      roofDisc.position.y = 4.14;
      group.add(roofDisc);

      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.07, 10, 48), concreteMat);
      haloRing.rotation.x = Math.PI / 2;
      haloRing.position.y = 4.24;
      group.add(haloRing);

      const haloGlow = new THREE.Mesh(
        new THREE.TorusGeometry(1.52, 0.032, 6, 48),
        new THREE.MeshStandardMaterial({
          color: 0xe6f4fb,
          emissive: new THREE.Color(0x9bd6f0),
          emissiveIntensity: 0.15,
          roughness: 0.3,
        })
      );
      haloGlow.rotation.x = Math.PI / 2;
      haloGlow.position.y = 4.05;
      group.add(haloGlow);
      lampMats.push(haloGlow.material as THREE.MeshStandardMaterial);

      const mechDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.34, 24), concreteMat);
      mechDrum.position.y = 4.38;
      group.add(mechDrum);

      // Sweeping entrance glass canopy facing Durgam Cheruvu (SE)
      const canopy = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.92, 0.06, 20, 1, false, Math.PI * 0.15, Math.PI * 0.7),
        glassMat
      );
      canopy.position.set(1.38, 0.88, 1.05);
      canopy.rotation.y = 0.6;
      group.add(canopy);

      // Subtle landscaped cypress accents around plaza perimeter
      [[-2.25, 0.95], [-1.95, -1.6], [1.9, -1.7]].forEach(([tx, tz]) => {
        const tree = createCypress(mats.foliage, 0.68);
        tree.position.set(tx, 0.24, tz);
        group.add(tree);
      });

      // Taramati Baradari sandstone pavilion tucked cleanly on the west corner terrace
      const taramatiBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.96), mats.courtyard);
      taramatiBase.position.set(-1.9, 0.36, 1.25);
      group.add(taramatiBase);
      const taramati = createArchedWall(1.1, 0.72, 0.7, 3, 0.22, 0.48, mats.sandstone);
      taramati.position.set(-1.9, 0.44, 1.25);
      group.add(taramati);

      addNightLight(0xdbeafe, 5.2, 13, 0, 3.5, 3.4);
      addNightLight(0xfde68a, 4.2, 10, 1.9, 1.5, 2.2);
      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 3.0, 4.9);
      return { group, hitMesh, focusRing, nightLights, lampMats };
    }

    case 'birlamandir': {
      const hill = createGraniteMassif(3.1, 1.72, 2.9, mats.rock);
      group.add(hill);

      const terrace = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.24, 2.25), mats.marble);
      terrace.position.y = 1.46;
      group.add(terrace);

      const mandapa = createArchedWall(1.95, 0.78, 1.35, 3, 0.36, 0.56, mats.marble);
      mandapa.position.y = 1.58;
      group.add(mandapa);

      [0, 1, 2, 3, 4].forEach((tier) => {
        const w = 1.18 - tier * 0.19;
        const box = new THREE.Mesh(new THREE.BoxGeometry(w, 0.34, w * 0.92), mats.marble);
        box.position.y = 2.5 + tier * 0.32;
        group.add(box);
      });

      const kalash = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 12), mats.brass);
      kalash.position.y = 4.26;
      group.add(kalash);

      addNightLight(0xfef08a, 10.0, 11, 0, 2.3, 1.2);
      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 3.0, 4.9);
      return { group, hitMesh, focusRing, nightLights, lampMats };
    }

    case 'rgia': {
      // Rajiv Gandhi International Airport (Shamshabad) — Wave Tensile Roof Terminal, ATC Tower, Runway 09L/27R & Airliners
      const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.65, metalness: 0.08 });
      const tarmacMat = new THREE.MeshStandardMaterial({ color: 0x3f434a, roughness: 0.88 });
      const apronMat = new THREE.MeshStandardMaterial({ color: 0x8d8981, roughness: 0.86 });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xaed0e2,
        map: tex.facadeGlassMap,
        emissiveMap: tex.facadeGlassEmissive,
        emissive: new THREE.Color(0xffe6b2),
        emissiveIntensity: 0.0,
        metalness: 0.72,
        roughness: 0.18,
      });
      lampMats.push(glassMat);

      // Airport landscaped campus pad + wide concrete aircraft apron
      const campus = new THREE.Mesh(new THREE.BoxGeometry(30.0, 0.14, 15.2), mats.lawn);
      campus.position.set(0, 0.07, 0.4);
      group.add(campus);

      const apron = new THREE.Mesh(new THREE.BoxGeometry(22.0, 0.16, 5.2), apronMat);
      apron.position.set(-1.0, 0.075, 0.2);
      group.add(apron);

      // Main Runway 09L / 27R (painted asphalt texture) + parallel taxiway + angled connectors
      const runwayMat = new THREE.MeshStandardMaterial({
        map: tex.runwayMap,
        bumpMap: tex.runwayBump,
        bumpScale: 0.04,
        roughness: 0.86,
      });
      const runway = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.18, 2.35), runwayMat);
      runway.position.set(0, 0.105, 5.4);
      group.add(runway);

      const taxiway = new THREE.Mesh(new THREE.BoxGeometry(26.2, 0.16, 0.88), tarmacMat);
      taxiway.position.set(0, 0.092, 2.9);
      group.add(taxiway);

      [-9.6, -2.5, 4.8, 10.6].forEach((cx) => {
        const conn = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 2.4), tarmacMat);
        conn.position.set(cx, 0.09, 4.15);
        group.add(conn);
      });

      // Runway edge & threshold lights
      const edgeLightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
      const greenLightMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
      for (let rx = -13.0; rx <= 13.0; rx += 2.6) {
        [-1.22, 1.22].forEach((rz) => {
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), edgeLightMat);
          bulb.position.set(rx, 0.24, 5.4 + rz);
          group.add(bulb);
        });
      }
      [-13.85, 13.85].forEach((tx) => {
        for (let k = -0.9; k <= 0.9; k += 0.45) {
          const gb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), greenLightMat);
          gb.position.set(tx, 0.24, 5.4 + k);
          group.add(gb);
        }
      });

      // Main Terminal Building: slanted glass concourse under a sweeping double-wave tensile roof!
      const termCore = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.24, 2.8), glassMat);
      termCore.position.set(-0.5, 0.78, -2.5);
      group.add(termCore);

      const termFloor = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.22, 3.6), concreteMat);
      termFloor.position.set(-0.5, 0.22, -2.5);
      group.add(termFloor);

      // Sweeping peacock-wing wave roof sculpted via vertex displacement on a subdivided slab
      const roofGeo = new THREE.BoxGeometry(13.2, 0.16, 4.2, 36, 1, 8);
      const rp = roofGeo.attributes.position;
      for (let i = 0; i < rp.count; i++) {
        const vx = rp.getX(i);
        const vz = rp.getZ(i);
        const wave = Math.cos((vx / 6.6) * Math.PI * 1.5) * 0.28 + Math.cos((vz / 2.1) * Math.PI * 0.5) * 0.24;
        rp.setY(i, rp.getY(i) + wave);
      }
      roofGeo.computeVertexNormals();
      const roofMat = new THREE.MeshStandardMaterial({
        color: 0xf4f3ef,
        roughness: 0.36,
        metalness: 0.38,
      });
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.set(-0.5, 1.66, -2.5);
      group.add(roof);

      // Exterior structural V-columns supporting the sweeping eaves
      for (let vx = -5.8; vx <= 4.8; vx += 2.12) {
        [-1, 1].forEach((side) => {
          const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1.38, 6), concreteMat);
          strut.position.set(vx, 0.9, -2.5 + side * 1.58);
          strut.rotation.x = side * 0.22;
          group.add(strut);
        });
      }

      // Drop-off road canopy along the North departures face
      const dropCanopy = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.1, 1.25), roofMat);
      dropCanopy.position.set(-0.5, 0.95, -4.45);
      group.add(dropCanopy);

      // Three glass jetbridges extending onto the apron + 3 parked sleek commercial airliners
      const fuseMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.32, metalness: 0.25 });
      const tailMat = new THREE.MeshStandardMaterial({ color: 0x1e4d6b, roughness: 0.38, metalness: 0.25 });
      [-4.2, -0.5, 3.2].forEach((jx) => {
        const jb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 1.75), concreteMat);
        jb.position.set(jx, 0.56, -0.35);
        group.add(jb);

        const plane = new THREE.Group();
        const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.9, 12), fuseMat);
        fuse.rotation.x = Math.PI / 2;
        plane.add(fuse);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), fuseMat);
        nose.scale.set(1, 0.95, 1.5);
        nose.position.z = -0.95;
        plane.add(nose);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.04, 0.36), fuseMat);
        wing.position.set(0, -0.02, 0.05);
        plane.add(wing);
        const stab = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.03, 0.22), fuseMat);
        stab.position.set(0, 0.05, 0.85);
        plane.add(stab);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.34), tailMat);
        fin.position.set(0, 0.22, 0.82);
        plane.add(fin);
        [-0.45, 0.45].forEach((ex) => {
          const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.34, 8), tailMat);
          eng.rotation.x = Math.PI / 2;
          eng.position.set(ex, -0.08, -0.06);
          plane.add(eng);
        });
        plane.position.set(jx + 0.15, 0.4, 1.35);
        group.add(plane);
      });

      // Tall Iconic RGIA Air Traffic Control (ATC) Tower
      const atcX = 8.4;
      const atcZ = -2.5;
      const atcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 0.72, 12), concreteMat);
      atcBase.position.set(atcX, 0.46, atcZ);
      group.add(atcBase);

      const atcShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 3.8, 16), concreteMat);
      atcShaft.position.set(atcX, 2.58, atcZ);
      group.add(atcShaft);

      const atcCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.56, 0.42, 12), concreteMat);
      atcCollar.position.set(atcX, 4.5, atcZ);
      group.add(atcCollar);

      const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.78, 0.58, 10), glassMat);
      atcCab.position.set(atcX, 4.98, atcZ);
      group.add(atcCab);

      const atcRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.94, 0.14, 10), roofMat);
      atcRoof.position.set(atcX, 5.32, atcZ);
      group.add(atcRoof);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.95, 6), mats.iron);
      mast.position.set(atcX, 5.82, atcZ);
      group.add(mast);

      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), beaconMat);
      beacon.position.set(atcX, 6.32, atcZ);
      group.add(beacon);

      addNightLight(0xfef08a, 5.2, 17, -0.5, 3.0, 2.2);
      addNightLight(0x9bd6f0, 5.6, 15, 8.4, 5.8, -2.5);
      enableShadows(group);
      const { hitMesh, focusRing } = addInteractionBounds(group, 6.8, 6.5);
      return { group, hitMesh, focusRing, nightLights, lampMats, beaconMat };
    }
  }
}
