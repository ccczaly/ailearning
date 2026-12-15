<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer } from 'three';

const canvas = ref<HTMLCanvasElement>();
const active = ref(false);
const ready = ref(false);
let dispose: (() => void) | undefined;

// 保留原始圆环公式，仅添加悬停强度，并适配 Three.js 的着色器入口。
const fragmentShader = `
uniform vec2 iResolution;
uniform float iTime;
uniform float interaction;
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * iResolution) / iResolution.y;
  float t = iTime;
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  float radius = 0.28 + 0.025 * sin(a * 5.0 + t * 1.2)
    + 0.012 * sin(a * 9.0 - t * 1.7) + interaction * 0.012;
  float d = r - radius;
  float halo = exp(-abs(d) * 6.0);
  float glow = exp(-abs(d) * 22.0);
  float core = exp(-abs(d) * 90.0);
  vec3 col = vec3(0.0);
  col += vec3(0.02, 0.12, 0.45) * halo;
  col += vec3(0.02, 0.42, 1.0) * glow * (1.0 + interaction * 0.4);
  col += vec3(0.25, 0.85, 1.0) * core;
  col *= 0.35 + 0.65 * (1.0 - smoothstep(0.2, 0.75, r));
  float alpha = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
  gl_FragColor = vec4(col / max(alpha, 0.001), alpha);
}`;

onMounted(() => {
  if (!canvas.value) return;
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ canvas: canvas.value, antialias: true, alpha: true }); }
  catch { return; } // 无 WebGL 时保留 CSS 圆环和按钮。
  renderer.setClearColor(0x000000, 0);
  ready.value = true;
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    iResolution: { value: [1, 1] },
    iTime: { value: 0 },
    interaction: { value: 0 },
  };
  const geometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({
    uniforms, fragmentShader,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    depthTest: false, depthWrite: false,
  });
  scene.add(new Mesh(geometry, material));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let visible = true;
  let time = 0;
  let previous = performance.now();
  function draw(now: number) {
    frame = 0;
    if (!visible || document.hidden) return;
    if (!motion.matches) time += Math.min((now - previous) / 1000, 0.05);
    previous = now;
    uniforms.iTime.value = time;
    uniforms.interaction.value = active.value ? 1 : 0;
    renderer.render(scene, camera);
    if (!motion.matches) frame = requestAnimationFrame(draw);
  }
  function resume() {
    cancelAnimationFrame(frame);
    previous = performance.now();
    draw(previous);
  }
  const resize = new ResizeObserver(() => {
    if (!canvas.value) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(canvas.value.clientWidth, canvas.value.clientHeight, false);
    uniforms.iResolution.value = [renderer.domElement.width, renderer.domElement.height];
    resume();
  });
  resize.observe(canvas.value);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    resume();
  });
  intersection.observe(canvas.value);
  document.addEventListener('visibilitychange', resume);
  motion.addEventListener('change', resume);
  dispose = () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    intersection.disconnect();
    document.removeEventListener('visibilitychange', resume);
    motion.removeEventListener('change', resume);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
});
onBeforeUnmount(() => dispose?.());
</script>

<template>
  <span class="glow-ring" aria-hidden="true"
    @pointerenter="active = true" @pointerleave="active = false">
    <span v-if="!ready" class="ring-fallback"></span>
    <canvas ref="canvas"></canvas>
  </span>
</template>

<style scoped>
.glow-ring { position: relative; display: inline-block; flex: 0 0 28px; width: 28px; height: 28px; pointer-events: none; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; background: transparent; }
.ring-fallback { position: absolute; inset: 6px; border: 1px solid #63d8ff; border-radius: 50%; box-shadow: 0 0 5px #147aff, inset 0 0 4px #147aff; }
</style>
