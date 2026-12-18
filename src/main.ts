import './styles/main.css';
import { HyderabadWorld } from './scene/HyderabadWorld';
import { PortfolioUI } from './ui/PortfolioUI';

function start(): void {
  const canvas = document.getElementById('webgl-canvas') as HTMLCanvasElement | null;
  const calloutLayer = document.getElementById('callout-layer');
  const veil = document.getElementById('intro-veil');

  if (!canvas || !calloutLayer) {
    throw new Error('Missing WebGL mount elements.');
  }

  let ui: PortfolioUI | undefined;
  const world = new HyderabadWorld(canvas, calloutLayer, (lm) => {
    ui?.selectLandmark(lm);
  });
  ui = new PortfolioUI(world);

  requestAnimationFrame(() => {
    setTimeout(() => veil?.classList.add('done'), 260);
  });

  window.addEventListener('beforeunload', () => world.dispose());
}

start();
