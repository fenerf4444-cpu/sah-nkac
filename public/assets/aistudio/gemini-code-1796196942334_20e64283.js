// Three.js ShaderPass için Birleştirilmiş Sinematik Shader
const SahinCinematicShader = {
  uniforms: {
    tDiffuse: { value: null },
    uNosAmount: { value: 0.0 }, // 0.0 -> 1.0 (NOS aktifken artar)
    uVignette: { value: 0.38 },
    uHeartbeat: { value: 0.0 }  // Kuşatma (Busted) sayacı dolarken nabız
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uNosAmount;
    uniform float uVignette;
    uniform float uHeartbeat;
    varying vec2 vUv;

    void main() {
      vec2 dir = vUv - 0.5;
      float dist = length(dir);

      // NOS anında kenarlarda Chromatic Aberration (Hız tüneli etkisi)
      float caOffset = uNosAmount * dist * 0.015;
      float r = texture2D(tDiffuse, vUv + dir * caOffset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - dir * caOffset).b;
      vec3 col = vec3(r, g, b);

      // Pixar Gece Renk Derecelendirmesi (Teal gölgeler + Sodyum turuncusu vurgular)
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 tealShadow = vec3(0.04, 0.14, 0.22);
      vec3 warmHighlight = vec3(1.05, 0.94, 0.82);
      col = mix(col + tealShadow * (1.0 - luma) * 0.35, col * warmHighlight, smoothstep(0.3, 0.9, luma));

      // Vignette + Kuşatma anında kırmızı-mavi nabız çerçevesi
      float vig = smoothstep(0.85, 0.25, dist * (1.0 + uVignette));
      col *= mix(0.65, 1.0, vig);
      col.r += uHeartbeat * smoothstep(0.35, 0.75, dist) * 0.45;

      gl_FragColor = vec4(col, 1.0);
    }
  `
};