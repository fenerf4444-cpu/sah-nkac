// 1. Prosedürel Gece Ortam Haritası (Zero-HDR PBR Reflection)
function createNightCityEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x070b19); // Derin gece laciverti

  // Sodyum turuncusu sokak lambası şeritleri & Camgöbeği/Pembe neonlar
  const lightConfigs = [
    { color: 0xff8c24, pos: [10, 8, 10], scale: [12, 0.6, 0.6] },
    { color: 0xff8c24, pos: [-10, 8, -10], scale: [12, 0.6, 0.6] },
    { color: 0x00f0ff, pos: [12, 3, -8], scale: [0.5, 4, 8] },
    { color: 0xff2a85, pos: [-12, 3, 8], scale: [0.5, 4, 8] }
  ];
  lightConfigs.forEach(cfg => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(...cfg.scale),
      new THREE.MeshBasicMaterial({ color: cfg.color })
    );
    m.position.set(...cfg.pos);
    envScene.add(m);
  });

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

// 2. Hacimsel Far Konisi ShaderMaterial (Fresnel Yumuşatmalı)
function createVolumetricHeadlightMaterial(colorHex = 0xfff2cc) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: 0.45 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(abs(dot(vNormalView, viewDir)), 1.8);
        float longitudinalFade = smoothstep(0.0, 0.15, vUv.y) * pow(1.0 - vUv.y, 1.6);
        float alpha = fresnel * longitudinalFade * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });
}