import * as THREE from 'three';

export interface SceneTextures {
  sandstoneMap: THREE.CanvasTexture;
  sandstoneBump: THREE.CanvasTexture;
  stuccoWarmMap: THREE.CanvasTexture;
  marbleMap: THREE.CanvasTexture;
  marbleBump: THREE.CanvasTexture;
  graniteMap: THREE.CanvasTexture;
  graniteBump: THREE.CanvasTexture;
  naturalRockMap: THREE.CanvasTexture;
  naturalRockBump: THREE.CanvasTexture;
  courtyardMap: THREE.CanvasTexture;
  courtyardBump: THREE.CanvasTexture;
  terrainMap: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  roadMap: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  runwayMap: THREE.CanvasTexture;
  runwayBump: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  waterDetail: THREE.CanvasTexture;
  facadeOldMap: THREE.CanvasTexture;
  facadeOldEmissive: THREE.CanvasTexture;
  facadeGlassMap: THREE.CanvasTexture;
  facadeGlassEmissive: THREE.CanvasTexture;
}

function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w = 512, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function toTex(
  canvas: HTMLCanvasElement,
  rx = 1,
  ry = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Tileable periodic value noise grid for organic FBM without visible seams. */
function makeTileableGrid(period: number, seed: number): Float32Array {
  const r = rng(seed);
  const g = new Float32Array(period * period);
  for (let i = 0; i < g.length; i++) g[i] = r();
  return g;
}

function samplePeriodic(grid: Float32Array, period: number, u: number, v: number): number {
  const x = ((u % 1) + 1) % 1 * period;
  const y = ((v % 1) + 1) % 1 * period;
  const x0 = Math.floor(x) % period;
  const y0 = Math.floor(y) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const fx = x - Math.floor(x);
  const fy = y - Math.floor(y);
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = grid[y0 * period + x0];
  const n10 = grid[y0 * period + x1];
  const n01 = grid[y1 * period + x0];
  const n11 = grid[y1 * period + x1];
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbmField(size: number, seed: number, octaves = 5, basePeriod = 4): Float32Array {
  const out = new Float32Array(size * size);
  const grids: Float32Array[] = [];
  const periods: number[] = [];
  let amp = 0.5;
  let norm = 0;
  const amps: number[] = [];

  for (let o = 0; o < octaves; o++) {
    const p = basePeriod * (1 << o);
    periods.push(p);
    grids.push(makeTileableGrid(p, seed + o * 131));
    amps.push(amp);
    norm += amp;
    amp *= 0.52;
  }

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let val = 0;
      for (let o = 0; o < octaves; o++) {
        val += samplePeriodic(grids[o], periods[o], u, v) * amps[o];
      }
      out[y * size + x] = val / norm;
    }
  }
  return out;
}

/** Realistic hand-dressed ashlar stone with hairline mortar, mineral variation, and rain weathering. */
function createAshlarPair(
  base: [number, number, number],
  mortar: [number, number, number],
  rows: number,
  cols: number,
  seed: number,
  grainStrength = 0.22
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const r = rng(seed);
  const noise = fbmField(size, seed + 55, 5, 6);
  const [cc, ctxC] = makeCanvas(size);
  const [cb, ctxB] = makeCanvas(size);

  ctxC.fillStyle = `rgb(${mortar[0]},${mortar[1]},${mortar[2]})`;
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = 'rgb(112,112,112)';
  ctxB.fillRect(0, 0, size, size);

  const rh = size / rows;
  const cw = size / cols;

  for (let row = 0; row < rows; row++) {
    const off = (row % 2) * cw * 0.5 + (r() - 0.5) * cw * 0.08;
    for (let col = -1; col <= cols + 1; col++) {
      const x = col * cw + off;
      const y = row * rh;
      const d = (r() - 0.5) * 18;
      const cr = Math.min(255, Math.max(0, Math.round(base[0] + d)));
      const cg = Math.min(255, Math.max(0, Math.round(base[1] + d * 0.94)));
      const cbv = Math.min(255, Math.max(0, Math.round(base[2] + d * 0.87)));
      // Fine 1px hairline joint — authentic carved stone, never cartoon thick outlines
      ctxC.fillStyle = `rgb(${cr},${cg},${cbv})`;
      ctxC.fillRect(x + 0.8, y + 0.8, cw - 1.6, rh - 1.6);

      const bv = Math.round(168 + (r() - 0.5) * 28);
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(x + 0.8, y + 0.8, cw - 1.6, rh - 1.6);
    }
  }

  // Blend organic FBM limestone mottling + subtle pitting
  const imgC = ctxC.getImageData(0, 0, size, size);
  const imgB = ctxB.getImageData(0, 0, size, size);
  for (let i = 0; i < size * size; i++) {
    const n = noise[i] - 0.5;
    const p = i * 4;
    const delta = n * 42 * grainStrength * 3.2;
    imgC.data[p] = Math.min(255, Math.max(0, imgC.data[p] + delta));
    imgC.data[p + 1] = Math.min(255, Math.max(0, imgC.data[p + 1] + delta * 0.96));
    imgC.data[p + 2] = Math.min(255, Math.max(0, imgC.data[p + 2] + delta * 0.9));
    const bDelta = n * 38;
    imgB.data[p] = imgB.data[p + 1] = imgB.data[p + 2] = Math.min(
      255,
      Math.max(0, imgB.data[p] + bDelta)
    );
  }
  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  // Delicate monsoon weathering streaks
  for (let s = 0; s < 36; s++) {
    const sx = r() * size;
    const sy = r() * size;
    const sw = 6 + r() * 18;
    const sh = 50 + r() * 150;
    const g = ctxC.createLinearGradient(sx, sy, sx, sy + sh);
    g.addColorStop(0, `rgba(54, 42, 30, ${r() * 0.065})`);
    g.addColorStop(1, 'rgba(54, 42, 30, 0)');
    ctxC.fillStyle = g;
    ctxC.fillRect(sx, sy, sw, sh);
  }

  return { map: toTex(cc, 2, 2, true), bump: toTex(cb, 2, 2, false) };
}

/** Organic natural Deccan granite boulder texture — ZERO brick mortar lines! */
function createNaturalRockPair(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const f1 = fbmField(size, 613, 6, 4);
  const f2 = fbmField(size, 977, 5, 10);
  const r = rng(419);
  const [cc, ctxC] = makeCanvas(size);
  const [cb, ctxB] = makeCanvas(size);
  const imgC = ctxC.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);

  for (let i = 0; i < size * size; i++) {
    const v1 = f1[i];
    const v2 = f2[i];
    // Crevice ridge lines where noise crosses 0.5 create believable fractured granite faces
    const crack = Math.pow(1 - Math.abs(v2 - 0.5) * 2, 8) * 0.28;
    const moss = Math.max(0, (v1 - 0.56) * 2.2) * 0.18;
    const spec = (r() - 0.5) * 14;
    const p = i * 4;

    const baseR = 122 + (v1 - 0.5) * 66 - crack * 56 - moss * 22 + spec;
    const baseG = 111 + (v1 - 0.5) * 60 - crack * 52 + moss * 12 + spec * 0.96;
    const baseB = 98 + (v1 - 0.5) * 52 - crack * 46 - moss * 18 + spec * 0.92;

    imgC.data[p] = Math.min(255, Math.max(0, baseR));
    imgC.data[p + 1] = Math.min(255, Math.max(0, baseG));
    imgC.data[p + 2] = Math.min(255, Math.max(0, baseB));
    imgC.data[p + 3] = 255;

    const bv = Math.min(255, Math.max(0, Math.round(130 + (v1 - 0.5) * 90 + (v2 - 0.5) * 65 - crack * 90)));
    imgB.data[p] = imgB.data[p + 1] = imgB.data[p + 2] = bv;
    imgB.data[p + 3] = 255;
  }

  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  return { map: toTex(cc, 2, 2, true), bump: toTex(cb, 2, 2, false) };
}

function createMarblePair(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const f = fbmField(size, 811, 5, 4);
  const vNoise = fbmField(size, 859, 4, 6);
  const [cc, ctxC] = makeCanvas(size);
  const [cb, ctxB] = makeCanvas(size);
  const imgC = ctxC.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const vein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((x / size * 3 + y / size * 2 + f[i] * 2.8) * Math.PI))), 14);
      const tone = 236 + (vNoise[i] - 0.5) * 14 - vein * 34;
      const p = i * 4;
      imgC.data[p] = Math.min(255, Math.max(0, tone));
      imgC.data[p + 1] = Math.min(255, Math.max(0, tone - 3));
      imgC.data[p + 2] = Math.min(255, Math.max(0, tone - 9));
      imgC.data[p + 3] = 255;
      const bv = Math.round(192 - vein * 28 + (vNoise[i] - 0.5) * 12);
      imgB.data[p] = imgB.data[p + 1] = imgB.data[p + 2] = bv;
      imgB.data[p + 3] = 255;
    }
  }

  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  // Subtle dressed marble slab joints
  ctxC.strokeStyle = 'rgba(110, 102, 92, 0.1)';
  ctxC.lineWidth = 1;
  for (let p = 128; p < size; p += 128) {
    ctxC.beginPath();
    ctxC.moveTo(0, p);
    ctxC.lineTo(size, p);
    ctxC.stroke();
    ctxC.beginPath();
    ctxC.moveTo(p, 0);
    ctxC.lineTo(p, size);
    ctxC.stroke();
  }

  return { map: toTex(cc, 2, 2, true), bump: toTex(cb, 2, 2, false) };
}

function createCourtyardPair(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const r = rng(991);
  const f = fbmField(size, 997, 4, 8);
  const [cc, ctxC] = makeCanvas(size);
  const [cb, ctxB] = makeCanvas(size);

  ctxC.fillStyle = '#9c8c78';
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = 'rgb(112,112,112)';
  ctxB.fillRect(0, 0, size, size);

  const step = 64;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const alt = ((x + y) / step) % 2 === 0;
      const d = (r() - 0.5) * 14;
      const base = alt ? [208, 194, 172] : [188, 173, 150];
      ctxC.fillStyle = `rgb(${Math.round(base[0] + d)},${Math.round(base[1] + d)},${Math.round(base[2] + d)})`;
      ctxC.fillRect(x + 1, y + 1, step - 2, step - 2);
      ctxB.fillStyle = alt ? 'rgb(186,186,186)' : 'rgb(172,172,172)';
      ctxB.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  const imgC = ctxC.getImageData(0, 0, size, size);
  for (let i = 0; i < size * size; i++) {
    const delta = (f[i] - 0.5) * 24;
    const p = i * 4;
    imgC.data[p] = Math.min(255, Math.max(0, imgC.data[p] + delta));
    imgC.data[p + 1] = Math.min(255, Math.max(0, imgC.data[p + 1] + delta * 0.96));
    imgC.data[p + 2] = Math.min(255, Math.max(0, imgC.data[p + 2] + delta * 0.9));
  }
  ctxC.putImageData(imgC, 0, 0);

  return { map: toTex(cc, 4, 4, true), bump: toTex(cb, 4, 4, false) };
}

/** Natural multi-octave FBM Deccan ground texture — zero polka dots, zero grid squares! */
function createTerrainPair(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const f1 = fbmField(size, 404, 5, 4);
  const f2 = fbmField(size, 521, 4, 12);
  const r = rng(409);
  const [cc, ctxC] = makeCanvas(size);
  const [cb, ctxB] = makeCanvas(size);
  const imgC = ctxC.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);

  for (let i = 0; i < size * size; i++) {
    const v1 = f1[i];
    const v2 = f2[i];
    const grain = (r() - 0.5) * 11;
    // Neutral light base so vertexColors (grass, hills, urban concrete, lakebeds) blend authentically
    const shade = 216 + (v1 - 0.5) * 34 + (v2 - 0.5) * 20 + grain;
    const p = i * 4;
    imgC.data[p] = Math.min(255, Math.max(0, shade + (v1 - 0.5) * 8));
    imgC.data[p + 1] = Math.min(255, Math.max(0, shade + (v2 - 0.5) * 6));
    imgC.data[p + 2] = Math.min(255, Math.max(0, shade - 4));
    imgC.data[p + 3] = 255;

    const bv = Math.min(255, Math.max(0, Math.round(128 + (v1 - 0.5) * 48 + (v2 - 0.5) * 62)));
    imgB.data[p] = imgB.data[p + 1] = imgB.data[p + 2] = bv;
    imgB.data[p + 3] = 255;
  }

  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  return { map: toTex(cc, 10, 10, true), bump: toTex(cb, 10, 10, false) };
}

function createRoadPair(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const r = rng(505);
  const [cc, ctxC] = makeCanvas(size);
  const [cb, ctxB] = makeCanvas(size);

  // Realistic weathered urban slate tarmac
  ctxC.fillStyle = '#3f434a';
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = 'rgb(122,122,122)';
  ctxB.fillRect(0, 0, size, size);

  // Subtle dual-lane tire wear polishing
  const drawLane = (cy: number) => {
    const g = ctxC.createLinearGradient(0, cy - 42, 0, cy + 42);
    g.addColorStop(0, 'rgba(28,30,34,0)');
    g.addColorStop(0.5, 'rgba(28,30,34,0.2)');
    g.addColorStop(1, 'rgba(28,30,34,0)');
    ctxC.fillStyle = g;
    ctxC.fillRect(0, cy - 42, size, 84);
  };
  drawLane(158);
  drawLane(354);

  // Dressed limestone sidewalks / curbs with soft ambient-occlusion edge crease
  ctxC.fillStyle = '#b9b0a0';
  ctxC.fillRect(0, 0, size, 38);
  ctxC.fillRect(0, size - 38, size, 38);
  ctxC.fillStyle = 'rgba(22, 24, 28, 0.35)';
  ctxC.fillRect(0, 38, size, 9);
  ctxC.fillRect(0, size - 47, size, 9);
  ctxB.fillStyle = 'rgb(218,218,218)';
  ctxB.fillRect(0, 0, size, 38);
  ctxB.fillRect(0, size - 38, size, 38);

  ctxC.strokeStyle = 'rgba(92, 84, 72, 0.42)';
  ctxC.lineWidth = 1.6;
  for (let x = 0; x < size; x += 64) {
    ctxC.beginPath();
    ctxC.moveTo(x, 0);
    ctxC.lineTo(x, 38);
    ctxC.stroke();
    ctxC.beginPath();
    ctxC.moveTo(x, size - 38);
    ctxC.lineTo(x, size);
    ctxC.stroke();
  }

  // Crisp subtle edge shoulder lines
  ctxC.fillStyle = 'rgba(238, 232, 220, 0.65)';
  ctxC.fillRect(0, 52, size, 5);
  ctxC.fillRect(0, size - 57, size, 5);

  // Refined dashed centerline
  ctxC.fillStyle = 'rgba(242, 228, 198, 0.8)';
  for (let x = 18; x < size; x += 86) {
    ctxC.fillRect(x, size / 2 - 3.5, 42, 7);
  }

  // Fine asphalt mineral aggregate
  for (let i = 0; i < 8200; i++) {
    const gx = r() * size;
    const gy = 39 + r() * (size - 78);
    const bright = r() > 0.5;
    ctxC.fillStyle = bright ? 'rgba(255,252,246,0.065)' : 'rgba(0,0,0,0.13)';
    ctxC.fillRect(gx, gy, 1.8, 1.8);
    ctxB.fillStyle = bright ? 'rgb(152,152,152)' : 'rgb(96,96,96)';
    ctxB.fillRect(gx, gy, 1.8, 1.8);
  }

  return { map: toTex(cc, 1, 1, true), bump: toTex(cb, 1, 1, false) };
}

/** High-resolution RGIA Shamshabad Runway 09L / 27R painted asphalt texture. */
function createRunwayPair(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const w = 1024;
  const h = 256;
  const r = rng(1998);
  const [cc, ctx] = makeCanvas(w, h);
  const [cb, ctxB] = makeCanvas(w, h);

  ctx.fillStyle = '#33363d';
  ctx.fillRect(0, 0, w, h);
  ctxB.fillStyle = 'rgb(128,128,128)';
  ctxB.fillRect(0, 0, w, h);

  // Subtle concrete shoulder strips
  ctx.fillStyle = '#53575f';
  ctx.fillRect(0, 0, w, 18);
  ctx.fillRect(0, h - 18, w, 18);

  // Asphalt micro-speckle
  for (let i = 0; i < 9000; i++) {
    const gx = r() * w;
    const gy = 18 + r() * (h - 36);
    ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Soft black rubber tire skid marks in touchdown zones
  [210, w - 210].forEach((tx) => {
    const g = ctx.createLinearGradient(tx - 95, 0, tx + 95, 0);
    g.addColorStop(0, 'rgba(15,16,18,0)');
    g.addColorStop(0.5, 'rgba(15,16,18,0.42)');
    g.addColorStop(1, 'rgba(15,16,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(tx - 95, 86, 190, 84);
  });

  // White edge lines
  ctx.fillStyle = 'rgba(244,242,238,0.9)';
  ctx.fillRect(14, 24, w - 28, 5);
  ctx.fillRect(14, h - 29, w - 28, 5);

  // Threshold piano keys at both ends
  [26, w - 74].forEach((px) => {
    for (let k = 0; k < 6; k++) {
      const py = 38 + k * 32;
      if (k === 3) continue;
      ctx.fillRect(px, py, 48, 16);
    }
  });

  // Touchdown aiming point bars
  [185, w - 245].forEach((ax) => {
    ctx.fillRect(ax, 54, 60, 26);
    ctx.fillRect(ax, h - 80, 60, 26);
  });

  // Painted runway numbers ("09" / "27")
  ctx.fillStyle = 'rgba(245,243,238,0.88)';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(122, h / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('09L', 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(w - 122, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('27R', 0, 0);
  ctx.restore();

  // Centerline dashes
  for (let x = 165; x < w - 165; x += 58) {
    ctx.fillRect(x, h / 2 - 4, 34, 8);
  }

  return { map: toTex(cc, 1, 1, true), bump: toTex(cb, 1, 1, false) };
}

/** Organic multi-octave tileable FBM wave height & normal map — ZERO diagonal zebra stripes! */
function createWaterPair(): { normal: THREE.CanvasTexture; detail: THREE.CanvasTexture } {
  const size = 512;
  const f1 = fbmField(size, 307, 5, 6);
  const f2 = fbmField(size, 919, 5, 12);
  const h = new Float32Array(size * size);

  for (let i = 0; i < size * size; i++) {
    h[i] = f1[i] * 0.68 + f2[i] * 0.32;
  }

  const [cn, ctxN] = makeCanvas(size);
  const [cd, ctxD] = makeCanvas(size);
  const imgN = ctxN.createImageData(size, size);
  const imgD = ctxD.createImageData(size, size);

  const strength = 5.4;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      const dx = (h[y * size + xp] - h[y * size + xm]) * strength;
      const dy = (h[yp * size + x] - h[ym * size + x]) * strength;
      const len = Math.hypot(-dx, -dy, 1.0);
      const i = (y * size + x) * 4;

      imgN.data[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      imgN.data[i + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      imgN.data[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      imgN.data[i + 3] = 255;

      const hv = h[y * size + x];
      const crest = Math.max(0, Math.min(255, Math.round(hv * 255)));
      const caust = Math.max(0, Math.min(255, Math.round(Math.pow(hv, 2.2) * 255)));
      imgD.data[i] = crest;
      imgD.data[i + 1] = caust;
      imgD.data[i + 2] = 255;
      imgD.data[i + 3] = 255;
    }
  }

  ctxN.putImageData(imgN, 0, 0);
  ctxD.putImageData(imgD, 0, 0);

  return { normal: toTex(cn, 1, 1, false), detail: toTex(cd, 1, 1, false) };
}

/** Realistic Hyderabadi residential/commercial plaster facades & sleek HITEC glass curtain walls. */
function createFacadePair(modern: boolean): { map: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const size = 512;
  const r = rng(modern ? 777 : 333);
  const f = fbmField(size, modern ? 881 : 389, 3, 6);
  const [cm, ctxM] = makeCanvas(size);
  const [ce, ctxE] = makeCanvas(size);

  if (modern) {
    // Sleek reflective slate-blue aluminum curtain wall
    const bg = ctxM.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, '#6a8797');
    bg.addColorStop(0.5, '#556f7f');
    bg.addColorStop(1, '#3d515e');
    ctxM.fillStyle = bg;
    ctxM.fillRect(0, 0, size, size);
    ctxE.fillStyle = '#000000';
    ctxE.fillRect(0, 0, size, size);

    const cols = 10;
    const rows = 16;
    const cw = size / cols;
    const rh = size / rows;

    for (let row = 0; row < rows; row++) {
      // Concrete/aluminum horizontal spandrel band
      ctxM.fillStyle = 'rgba(195, 206, 214, 0.34)';
      ctxM.fillRect(0, row * rh, size, 6);

      for (let col = 0; col < cols; col++) {
        const x = col * cw + 2.5;
        const y = row * rh + 6;
        const w = cw - 5;
        const h = rh - 8;

        const shade = (r() - 0.5) * 26;
        const gr = Math.min(255, Math.max(0, 62 + shade));
        const gg = Math.min(255, Math.max(0, 90 + shade * 1.1));
        const gb = Math.min(255, Math.max(0, 108 + shade * 1.2));
        ctxM.fillStyle = `rgb(${Math.round(gr)},${Math.round(gg)},${Math.round(gb)})`;
        ctxM.fillRect(x, y, w, h);

        // Subtle diagonal sky reflection glint on glass panes
        ctxM.fillStyle = `rgba(218, 236, 246, ${0.06 + r() * 0.1})`;
        ctxM.fillRect(x, y, w, h * 0.45);

        if (r() < 0.38) {
          const alpha = 0.45 + r() * 0.45;
          ctxE.fillStyle =
            r() > 0.38
              ? `rgba(248, 224, 178, ${alpha})`
              : `rgba(192, 224, 248, ${alpha})`;
          ctxE.fillRect(x + 2, y + 2, w - 4, h - 4);
        }
      }
    }
  } else {
    // Neutral light warm plaster base tinted per-building via InstancedMesh.setColorAt!
    ctxM.fillStyle = '#ddd6ca';
    ctxM.fillRect(0, 0, size, size);
    ctxE.fillStyle = '#000000';
    ctxE.fillRect(0, 0, size, size);

    // Subtle stucco weathering
    const imgM = ctxM.getImageData(0, 0, size, size);
    for (let i = 0; i < size * size; i++) {
      const d = (f[i] - 0.5) * 18;
      const p = i * 4;
      imgM.data[p] = Math.min(255, Math.max(0, imgM.data[p] + d));
      imgM.data[p + 1] = Math.min(255, Math.max(0, imgM.data[p + 1] + d));
      imgM.data[p + 2] = Math.min(255, Math.max(0, imgM.data[p + 2] + d));
    }
    ctxM.putImageData(imgM, 0, 0);

    const cols = 6;
    const rows = 8;
    const cw = size / cols;
    const rh = size / rows;

    for (let row = 0; row < rows; row++) {
      const ledgeY = row * rh;
      // Subtle floor slab shadow & parapet band
      ctxM.fillStyle = 'rgba(248, 244, 236, 0.45)';
      ctxM.fillRect(0, ledgeY, size, 4);
      ctxM.fillStyle = 'rgba(62, 54, 46, 0.16)';
      ctxM.fillRect(0, ledgeY + 4, size, 4);

      for (let col = 0; col < cols; col++) {
        const isBalcony = row < rows - 1 && (col + row) % 3 === 0;
        const w = cw * (isBalcony ? 0.54 : 0.42);
        const h = rh * (isBalcony ? 0.5 : 0.42);
        const x = col * cw + (cw - w) * 0.5;
        const y = ledgeY + rh * 0.28;

        // Recessed cool-slate interior glass (NOT huge thick brown waffle squares!)
        ctxM.fillStyle = '#4c545b';
        ctxM.fillRect(x, y, w, h);
        // Window frame & slender mullion
        ctxM.strokeStyle = 'rgba(232, 224, 212, 0.55)';
        ctxM.lineWidth = 2;
        ctxM.strokeRect(x, y, w, h);
        ctxM.fillStyle = 'rgba(232, 224, 212, 0.4)';
        ctxM.fillRect(x + w * 0.5 - 1, y, 2, h);

        if (isBalcony) {
          // Subtle balcony rail lip shadow
          ctxM.fillStyle = 'rgba(72, 64, 56, 0.25)';
          ctxM.fillRect(x - 4, y + h, w + 8, 5);
        }

        if (r() < 0.26) {
          const alpha = 0.5 + r() * 0.45;
          ctxE.fillStyle =
            r() > 0.35
              ? `rgba(252, 214, 146, ${alpha})`
              : `rgba(244, 178, 72, ${alpha})`;
          ctxE.fillRect(x + 2, y + 2, w - 4, h - 4);
        }
      }
    }
  }

  return { map: toTex(cm, 1, 1, true), emissive: toTex(ce, 1, 1, true) };
}

export function buildSceneTextures(): SceneTextures {
  const sandstone = createAshlarPair([228, 214, 190], [176, 160, 136], 16, 8, 101, 0.26);
  const stuccoWarm = createAshlarPair([208, 188, 158], [156, 138, 114], 14, 7, 144, 0.25);
  const marble = createMarblePair();
  const granite = createAshlarPair([132, 124, 114], [84, 78, 70], 12, 6, 202, 0.3);
  const naturalRock = createNaturalRockPair();
  const courtyard = createCourtyardPair();
  const terrain = createTerrainPair();
  const road = createRoadPair();
  const runway = createRunwayPair();
  const water = createWaterPair();
  const fOld = createFacadePair(false);
  const fGlass = createFacadePair(true);

  return {
    sandstoneMap: sandstone.map,
    sandstoneBump: sandstone.bump,
    stuccoWarmMap: stuccoWarm.map,
    marbleMap: marble.map,
    marbleBump: marble.bump,
    graniteMap: granite.map,
    graniteBump: granite.bump,
    naturalRockMap: naturalRock.map,
    naturalRockBump: naturalRock.bump,
    courtyardMap: courtyard.map,
    courtyardBump: courtyard.bump,
    terrainMap: terrain.map,
    terrainBump: terrain.bump,
    roadMap: road.map,
    roadBump: road.bump,
    runwayMap: runway.map,
    runwayBump: runway.bump,
    waterNormal: water.normal,
    waterDetail: water.detail,
    facadeOldMap: fOld.map,
    facadeOldEmissive: fOld.emissive,
    facadeGlassMap: fGlass.map,
    facadeGlassEmissive: fGlass.emissive,
  };
}
