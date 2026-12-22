"use client";

import { useEffect, useRef } from "react";
import { SPHERE_FRAG, SPHERE_VERT } from "./sphere-shaders";

// 首屏背景里那团缓慢起伏的球体。直接用 WebGL2 画，不引入三维库。
// 几何、相机、光照与运动参数对照 Hamish Williams 个人站的实现（见 sphere-shaders.ts 顶部的说明）。
// 没有硬件加速、不支持 WebGL2 时什么都不画；开启"减少动态效果"时只画一帧静止画面。

const RADIUS = 32;
const SEGMENTS = 128;
const CAMERA_Z = 52;
const FOV = (54 * Math.PI) / 180;
const SPRING = { stiffness: 30, damping: 20, mass: 2 };
// 画布比视口高出三成，球体的下半部分会延伸到首屏之下
export const SPHERE_OVERSCAN = 1.3;

function buildSphere() {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let iy = 0; iy <= SEGMENTS; iy++) {
    const v = iy / SEGMENTS;
    for (let ix = 0; ix <= SEGMENTS; ix++) {
      const u = ix / SEGMENTS;
      const x = -Math.cos(u * Math.PI * 2) * Math.sin(v * Math.PI);
      const y = Math.cos(v * Math.PI);
      const z = Math.sin(u * Math.PI * 2) * Math.sin(v * Math.PI);
      positions.push(x * RADIUS, y * RADIUS, z * RADIUS);
      normals.push(x, y, z);
      uvs.push(u, 1 - v);
    }
  }
  const row = SEGMENTS + 1;
  for (let iy = 0; iy < SEGMENTS; iy++) {
    for (let ix = 0; ix < SEGMENTS; ix++) {
      const a = iy * row + ix + 1;
      const b = iy * row + ix;
      const c = (iy + 1) * row + ix;
      const d = (iy + 1) * row + ix + 1;
      if (iy !== 0) indices.push(a, b, d);
      if (iy !== SEGMENTS - 1) indices.push(b, c, d);
    }
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
  };
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

// 球体在场景里的位置：屏幕越窄越靠中间
function offsetFor(width: number): [number, number] {
  if (width <= 696) return [14, 10];
  if (width <= 1040) return [18, 14];
  return [22, 16];
}

export function Sphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: true,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl) return;

    const vert = compile(gl, gl.VERTEX_SHADER, SPHERE_VERT);
    const frag = compile(gl, gl.FRAGMENT_SHADER, SPHERE_FRAG);
    const program = gl.createProgram();
    if (!vert || !frag || !program) return;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const mesh = buildSphere();
    const attribute = (name: string, data: Float32Array, size: number) => {
      const location = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    };
    attribute("position", mesh.positions, 3);
    attribute("normal", mesh.normals, 3);
    attribute("uv", mesh.uvs, 2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uProjection = uniform("uProjection");
    const uModelView = uniform("uModelView");
    const uNormalMatrix = uniform("uNormalMatrix");
    const uTime = uniform("uTime");
    const uDirect = uniform("uDirect");
    const uAmbient = uniform("uAmbient");
    const uSaturation = uniform("uSaturation");

    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    let offset: [number, number] = [22, 16];

    const applyTheme = () => {
      const dark = root.classList.contains("dark");
      gl.uniform1f(uDirect, dark ? 2.0 : 1.8);
      gl.uniform1f(uAmbient, dark ? 0.4 : 2.7);
      gl.uniform1f(uSaturation, dark ? 1.0 : 0.38);
    };

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight * SPHERE_OVERSCAN;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const f = 1 / Math.tan(FOV / 2);
      const near = 0.1;
      const far = 100;
      // prettier-ignore
      gl.uniformMatrix4fv(uProjection, false, new Float32Array([
        f / (width / height), 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) / (near - far), -1,
        0, 0, (2 * far * near) / (near - far), 0,
      ]));
      offset = offsetFor(width);
    };

    // 旋转：z 轴匀速自转，x、y 轴用弹簧跟随鼠标位置
    const rotation = { x: 0, y: 0, z: 0 };
    const velocity = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    const started = performance.now();
    let last = started;

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      for (const axis of ["x", "y"] as const) {
        const force = -SPRING.stiffness * (rotation[axis] - target[axis]) - SPRING.damping * velocity[axis];
        velocity[axis] += (force / SPRING.mass) * dt;
        rotation[axis] += velocity[axis] * dt;
      }
      rotation.z += 0.06 * dt;

      const a = Math.cos(rotation.x);
      const b = Math.sin(rotation.x);
      const c = Math.cos(rotation.y);
      const d = Math.sin(rotation.y);
      const e = Math.cos(rotation.z);
      const s = Math.sin(rotation.z);
      // 欧拉角 XYZ → 旋转矩阵（列主序），再加上球体位置与相机后退的平移
      // prettier-ignore
      const r = [
        c * e, a * s + b * e * d, b * s - a * e * d,
        -c * s, a * e - b * s * d, b * e + a * s * d,
        d, -b * c, a * c,
      ];
      // prettier-ignore
      gl.uniformMatrix4fv(uModelView, false, new Float32Array([
        r[0], r[1], r[2], 0,
        r[3], r[4], r[5], 0,
        r[6], r[7], r[8], 0,
        offset[0], offset[1], -CAMERA_Z, 1,
      ]));
      gl.uniformMatrix3fv(uNormalMatrix, false, new Float32Array(r));
      gl.uniform1f(uTime, 0.00005 * (now - started));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
    };

    let frame = 0;
    let visible = true;
    const loop = (now: number) => {
      draw(now);
      frame = requestAnimationFrame(loop);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (visible && !document.hidden && !reduceMotion.matches) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      } else {
        draw(performance.now());
      }
    };

    let pending = false;
    const onMouseMove = (event: MouseEvent) => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        target.x = event.clientY / window.innerHeight / 2;
        target.y = event.clientX / window.innerWidth / 2;
      });
    };
    const onResize = () => {
      resize();
      if (!frame) draw(performance.now());
    };

    const inView = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    const themeWatch = new MutationObserver(() => {
      applyTheme();
      if (!frame) draw(performance.now());
    });

    applyTheme();
    resize();
    update();
    canvas.dataset.ready = "true";
    inView.observe(canvas);
    themeWatch.observe(root, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", onResize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("visibilitychange", update);
    reduceMotion.addEventListener("change", update);

    return () => {
      cancelAnimationFrame(frame);
      inView.disconnect();
      themeWatch.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("visibilitychange", update);
      reduceMotion.removeEventListener("change", update);
      // 不主动丢弃上下文：开发模式下 effect 会执行两次，同一块画布要能重新初始化
      gl.deleteProgram(program);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="sphere" />;
}
