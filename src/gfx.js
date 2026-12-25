import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

export const renderer = new THREE.WebGLRenderer({ powerPreference: 'high-performance', antialias: false });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(55, 1, 0.3, 1500);

const SpeedShader = {
  uniforms: { tDiffuse: { value: null }, uSpeed: { value: 0 }, uNitro: { value: 0 }, uDamage: { value: 0 }, uTime: { value: 0 }, uCop: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uSpeed,uNitro,uDamage,uTime,uCop; varying vec2 vUv;
  void main(){
    vec2 d = vUv-vec2(0.5,0.54); float r = length(d);
    float blur = (uSpeed*0.030+uNitro*0.028)*smoothstep(0.18,0.75,r);
    vec3 c = vec3(0.0);
    float ca = 0.0016*(uSpeed+uNitro*2.0)*r;
    for(int i=0;i<8;i++){ float k=1.0-blur*float(i)/7.0; vec2 p=vec2(0.5,0.54)+d*k;
      c.r+=texture2D(tDiffuse,p+d*ca).r; c.g+=texture2D(tDiffuse,p).g; c.b+=texture2D(tDiffuse,p-d*ca).b; }
    c/=8.0;
    float a = atan(d.y,d.x); float n = fract(sin(floor(a*90.0)*91.7+floor(uTime*24.0)*13.3)*4375.5);
    c += vec3(0.5,0.65,0.9)*step(0.965,n)*smoothstep(0.42,0.8,r)*uNitro*0.55;
    c += vec3(0.75,0.78,0.85)*step(0.982,n)*smoothstep(0.5,0.85,r)*smoothstep(0.55,1.0,uSpeed)*0.22;  /* hız çizgileri */
    float lum = dot(c, vec3(0.2126,0.7152,0.0722));
    c = mix(vec3(lum), c, 1.14);                                   /* doygunluk */
    c = mix(c, c*c*(3.0-2.0*c), 0.22);                             /* kontrast */
    c *= mix(vec3(0.95,1.0,1.07), vec3(1.05,1.0,0.95), smoothstep(0.1,0.75,lum)); /* soğuk gölge, sıcak ışık */
    c *= 1.0-smoothstep(0.45,0.95,r)*(0.38+uSpeed*0.18);
    c = mix(c, c*vec3(1.6,0.35,0.3), uDamage*smoothstep(0.2,0.8,r));
    float s = sin(uTime*9.0);
    c += (s>0.0?vec3(0.55,0.02,0.02):vec3(0.02,0.08,0.65))*uCop*smoothstep(0.42,0.85,abs(vUv.x-0.5)+0.12)*abs(s)*0.55;
    gl_FragColor=vec4(c,1.0);
  }` };

const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
export const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
/* ortam gölgelenmesi: köşe ve temas gölgeleri (yalnızca Ultra) */
export const ao = new GTAOPass(scene, camera, 256, 256);
ao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 12 });
ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
/* duman, kıvılcım gibi saydam nesneler gölge hesabına girerse kara bulut gibi görünür: gizle */
const hideForAO = ao._overrideVisibility.bind(ao);
ao._overrideVisibility = () => {
  hideForAO();
  scene.traverseVisible(o => { if (o.isSprite || (o.isMesh && !Array.isArray(o.material) && o.material.transparent)) ao._visibilityCache.push(o); });
  for (const o of ao._visibilityCache) o.visible = false;
};
composer.addPass(ao);
export const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.5, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());
export const fx = new ShaderPass(SpeedShader);
composer.addPass(fx);

export const quality = { level: 'high', scale: 1 };
export function resize() {
  const w = innerWidth, h = innerHeight;
  const cap = quality.level === 'high' ? 2 : quality.level === 'medium' ? 1.4 : 1;
  const pr = Math.min(devicePixelRatio, cap) * quality.scale;
  renderer.setPixelRatio(pr); renderer.setSize(w, h);
  composer.setPixelRatio(pr); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
export function setQuality(level) {
  quality.level = level; quality.scale = 1;
  bloom.enabled = level !== 'low';
  ao.enabled = level === 'high';
  sun.castShadow = level !== 'low';
  sun.shadow.mapSize.setScalar(level === 'high' ? 3072 : 1536);
  sun.shadow.map?.dispose(); sun.shadow.map = null;
  resize();
}

export const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
const sc = sun.shadow.camera; sc.left = sc.bottom = -70; sc.right = sc.top = 70; sc.near = 1; sc.far = 320;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
export const hemi = new THREE.HemisphereLight(0xbfd6ff, 0x57493a, 0.6);
scene.add(sun, sun.target, hemi);

const manager = new THREE.LoadingManager();
export const loading = { onProgress: null };
manager.onProgress = (_u, n, t) => loading.onProgress?.(n / t);
const texLoader = new THREE.TextureLoader(manager);
const hdrLoader = new HDRLoader(manager);

export const TEX = {};
export const SKY = {};
export async function loadAssets() {
  const sets = ['asphalt_02', 'asphalt_04', 'concrete_pavement', 'cobblestone_floor_08', 'painted_plaster_wall', 'red_brick_03', 'roof_tiles_14', 'leafy_grass', 'stacked_stone_wall'];
  const jobs = [];
  for (const s of sets) {
    TEX[s] = {};
    for (const k of ['diff', 'nor', 'rough']) {
      jobs.push(texLoader.loadAsync(`./tex/${s}_${k}.jpg`).then(t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        if (k === 'diff') t.colorSpace = THREE.SRGBColorSpace;
        TEX[s][k] = t;
      }));
    }
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const skies = { day: 'kloofendal_43d_clear_puresky', sunset: 'belfast_sunset_puresky', night: 'qwantani_dusk_2_puresky', rain: 'kloofendal_overcast_puresky' };
  for (const [k, f] of Object.entries(skies)) {
    jobs.push(hdrLoader.loadAsync(`./sky/${f}.hdr`).then(t => {
      t.mapping = THREE.EquirectangularReflectionMapping;
      SKY[k] = { bg: t, env: pm.fromEquirectangular(t).texture };
    }));
  }
  await Promise.all(jobs);
}

export const TOD = {
  day:    { sun: 0xfff1d8, si: 3.6, dir: [0.45, 0.8, 0.35], hemi: 0.45, env: 0.65, bg: 0.9, exp: 0.82, fog: 0xbcd0e6, fd: 0.0017, night: 0.0, bloom: 0.18, wet: 0 },
  sunset: { sun: 0xff9a4d, si: 3.4, dir: [-0.8, 0.28, 0.45], hemi: 0.45, env: 0.6, bg: 0.62, exp: 0.82, fog: 0xb9755f, fd: 0.0019, night: 0.45, bloom: 0.22, wet: 0 },
  night:  { sun: 0x8fa8ff, si: 0.7, dir: [0.3, 0.7, -0.5], hemi: 0.35, env: 0.28, bg: 0.12, exp: 1.15, fog: 0x0b1228, fd: 0.0027, night: 1.0, bloom: 0.38, wet: 0.35 },
  rain:   { sun: 0xaab8cc, si: 1.1, dir: [0.2, 0.8, 0.4], hemi: 0.55, env: 0.75, bg: 0.5, exp: 0.9, fog: 0x6e7a8a, fd: 0.0036, night: 0.6, bloom: 0.3, wet: 1 },
};
export const sunDir = new THREE.Vector3();
export function applyTime(name) {
  const t = TOD[name], s = SKY[name];
  scene.background = s.bg; scene.environment = s.env;
  scene.backgroundIntensity = t.bg; scene.environmentIntensity = t.env;
  sun.color.set(t.sun); sun.intensity = t.si; sunDir.set(...t.dir).normalize();
  hemi.intensity = t.hemi;
  renderer.toneMappingExposure = t.exp;
  scene.fog = new THREE.FogExp2(t.fog, t.fd);
  bloom.strength = t.bloom * 1.3;
  return t;
}

/* canvas -> texture */
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
