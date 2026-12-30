import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createEffects(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.35, 0.5, 0.85));
  composer.addPass(new OutputPass());
  return composer;
}

export function showFilm(model, title) {
  const screen = model.getObjectByName('Screen');
  if (!screen || !title) return;
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 700;
  const ctx = canvas.getContext('2d');
  const background = ctx.createRadialGradient(800, 350, 50, 800, 350, 900);
  background.addColorStop(0, '#7a1f35');
  background.addColorStop(1, '#070712');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1600, 700);
  ctx.translate(1600, 0);
  ctx.scale(-1, 1); // the screen in the model is mirrored
  ctx.fillStyle = '#f5f1e8';
  ctx.textAlign = 'center';
  ctx.font = 'bold 110px Georgia, serif';
  ctx.fillText(title, 800, 370, 1450);
  ctx.font = '44px sans-serif';
  ctx.fillText('CinéStar', 800, 480);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  screen.traverse((o) => {
    if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false });
  });
}