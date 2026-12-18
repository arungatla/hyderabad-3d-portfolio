# Hyderabad 3D Architectural Portfolio — Arun Gatla

An interactive **Three.js + TypeScript** 3D portfolio built around a sculpted architectural map of **Hyderabad, India**, featuring Golden Hour daylight and Midnight Nizami night lighting.

## Highlights

- **12 Handcrafted Landmarks** — Charminar, Dr. B.R. Ambedkar Secretariat (with reflection pool & waving tricolor flag), Hussain Sagar & Buddha Statue, Golconda Fort, Qutb Shahi Tombs, Chowmahalla Palace, Taj Falaknuma Palace, Salar Jung Museum, Mecca Masjid, authentic 4-quadrant Cyber Towers & Taramati Baradari, Birla Mandir, and **Rajiv Gandhi International Airport (RGIA)** (wave tensile roof terminal, ATC tower with blinking beacon, Runway `09L / 27R`, parked airliners, and live circling jet).
- **Connected Infrastructure** — Tank Bund / Necklace Road ring, 10 connected ground corridors, 4 Musi River stone arch bridges, dressed masonry seawalls & river ghats, sloped-apron roundabouts, animated traffic signals, **PVNR**, **Khairatabad**, and **Durgam Cheruvu** cable-stayed skybridge spanning carved lake water, plus 40 instanced vehicles.
- **Procedural PBR Materials & Custom Shaders** — Multi-octave FBM terrain, organic fractured granite rocks, ashlar sandstone/marble/courtyard stone, varied plaster & curtain-wall city facades, dual-scale sky-reflecting mirror water shader, and sculpted drifting cumulus clouds.
- **Performance Tuned** — Direct MSAA daytime rendering, half-resolution bloom reserved for Midnight Nizami night mode, baked static `2048×2048` PCFSoft shadows, daytime culling of night point lights, and zero-allocation `Float32Array` vehicle lookup tables.
- **Portfolio Integration** — Verified experience, 18+ skills, education, and 6 featured projects sourced from [portfolio.arungatla.xyz](https://portfolio.arungatla.xyz), paired with an editorial collapsible drawer and bottom landmark rail.

## Tech Stack

- **Three.js** (`0.175`)
- **TypeScript** (`5.8`)
- **Vite** (`6.2`)

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Keyboard Shortcuts

- `ArrowLeft` / `ArrowRight` — Cycle featured landmarks
- `1`–`8` — Jump directly to a landmark stop
- `M` / `0` — Aerial map view
- `D` — Toggle Golden Hour / Midnight Nizami
- `H` — Hide / show UI overlays
- `Esc` — Close drawer or return to Overview

## Author

**Arun Gatla** — Full Stack & AI Engineer · [arungatla.xyz](https://arungatla.xyz) · [GitHub](https://github.com/arungatla) · [LinkedIn](https://linkedin.com/in/arungatla)
