"use client";

import {
  useEffect,
  useRef,
  type RefObject,
} from "react";
import styles from "./PondRippleBackground.module.css";

export const POND_RIPPLE_CONFIG = {
  damping: 0.985,
  dropRadius: 0.018,
  dropStrength: 0.24,
  idleRainInterval: [1500, 3000] as const,
  refractionStrength: 0.055,
  specularStrength: 0.34,
} as const;

const SIMULATION_SIZE = 256;
const MAX_DROPS = 8;

const FULLSCREEN_VERTEX = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const SIMULATION_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uState;
uniform vec2 uTexel;
uniform float uDamping;
uniform vec4 uDrops[8];
uniform int uDropCount;
out vec4 outColor;

void main() {
  vec4 state = texture(uState, vUv);
  float current = state.r;
  float previous = state.g;
  float left = texture(uState, vUv - vec2(uTexel.x, 0.0)).r;
  float right = texture(uState, vUv + vec2(uTexel.x, 0.0)).r;
  float down = texture(uState, vUv - vec2(0.0, uTexel.y)).r;
  float up = texture(uState, vUv + vec2(0.0, uTexel.y)).r;

  float next = ((left + right + down + up) * 0.5 - previous) * uDamping;

  for (int i = 0; i < 8; i++) {
    if (i >= uDropCount) break;
    vec2 delta = vUv - uDrops[i].xy;
    float falloff = exp(-dot(delta, delta) / max(uDrops[i].z * uDrops[i].z, 0.000001));
    next += uDrops[i].w * falloff;
  }

  outColor = vec4(next, current, 0.0, 1.0);
}`;

const RENDER_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uHeight;
uniform vec2 uTexel;
uniform vec2 uResolution;
uniform float uRefractionStrength;
uniform float uSpecularStrength;
out vec4 outColor;

vec3 pondScene(vec2 uv) {
  vec3 ink = vec3(56.0 / 255.0, 26.0 / 255.0, 39.0 / 255.0);
  vec3 blush = vec3(247.0 / 255.0, 228.0 / 255.0, 233.0 / 255.0);
  vec3 pink = vec3(231.0 / 255.0, 169.0 / 255.0, 186.0 / 255.0);
  vec3 teal = vec3(47.0 / 255.0, 227.0 / 255.0, 192.0 / 255.0);

  float gradientMix = smoothstep(0.0, 1.0, uv.x * 0.58 + uv.y * 0.42);
  vec3 color = mix(blush, ink, gradientMix);

  float eclipseDistance = length(uv - vec2(0.72, 0.62));
  float eclipse = 1.0 - smoothstep(0.20, 0.24, eclipseDistance);
  color = mix(color, pink, eclipse * 0.96);

  float tealGlow = exp(-dot(uv - vec2(0.18, 0.74), uv - vec2(0.18, 0.74)) * 72.0);
  float pinkGlow = exp(-dot(uv - vec2(0.86, 0.20), uv - vec2(0.86, 0.20)) * 96.0);
  float smallGlow = exp(-dot(uv - vec2(0.35, 0.22), uv - vec2(0.35, 0.22)) * 130.0);
  color = mix(color, teal, tealGlow * 0.16);
  color = mix(color, pink, pinkGlow * 0.18);
  color = mix(color, teal, smallGlow * 0.11);

  return color;
}

void main() {
  float height = texture(uHeight, vUv).r;
  float heightLeft = texture(uHeight, vUv - vec2(uTexel.x, 0.0)).r;
  float heightRight = texture(uHeight, vUv + vec2(uTexel.x, 0.0)).r;
  float heightDown = texture(uHeight, vUv - vec2(0.0, uTexel.y)).r;
  float heightUp = texture(uHeight, vUv + vec2(0.0, uTexel.y)).r;

  vec2 gradient = vec2(heightRight - heightLeft, heightUp - heightDown);
  vec3 normal = normalize(vec3(-gradient.x * 7.5, -gradient.y * 7.5, 1.0));
  vec2 refractedUv = vUv + normal.xy * uRefractionStrength;

  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 sceneUv = vec2((refractedUv.x - 0.5) * aspect + 0.5, refractedUv.y);
  vec3 color = pondScene(sceneUv);

  color *= 1.0 + height * 0.12;
  vec3 lightDirection = normalize(vec3(-0.35, 0.55, 0.75));
  float specular = pow(max(dot(normal, lightDirection), 0.0), 34.0);
  color += vec3(1.0) * specular * uSpecularStrength;

  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

type Drop = {
  x: number;
  y: number;
  radius: number;
  strength: number;
};

type GLResources = {
  simulationProgram: WebGLProgram;
  renderProgram: WebGLProgram;
  simulationUniforms: {
    state: WebGLUniformLocation | null;
    texel: WebGLUniformLocation | null;
    damping: WebGLUniformLocation | null;
    drops: WebGLUniformLocation | null;
    dropCount: WebGLUniformLocation | null;
  };
  renderUniforms: {
    height: WebGLUniformLocation | null;
    texel: WebGLUniformLocation | null;
    resolution: WebGLUniformLocation | null;
    refractionStrength: WebGLUniformLocation | null;
    specularStrength: WebGLUniformLocation | null;
  };
  vertexArray: WebGLVertexArrayObject;
  textures: WebGLTexture[];
  framebuffers: WebGLFramebuffer[];
};

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to create WebGL shader.");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) ?? "Unknown shader compile error.";
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function createProgram(
  gl: WebGL2RenderingContext,
  fragmentSource: string
) {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, FULLSCREEN_VERTEX);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    throw new Error("Unable to create WebGL program.");
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program) ?? "Unknown program link error.";
    gl.deleteProgram(program);
    throw new Error(message);
  }
  return program;
}

function createSimulationTexture(
  gl: WebGL2RenderingContext
) {
  const texture = gl.createTexture();
  if (!texture) throw new Error("Unable to create simulation texture.");
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA16F,
    SIMULATION_SIZE,
    SIMULATION_SIZE,
    0,
    gl.RGBA,
    gl.HALF_FLOAT,
    null
  );
  return texture;
}

function createFramebuffer(
  gl: WebGL2RenderingContext,
  texture: WebGLTexture
) {
  const framebuffer = gl.createFramebuffer();
  if (!framebuffer) throw new Error("Unable to create simulation framebuffer.");
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    texture,
    0
  );
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    gl.deleteFramebuffer(framebuffer);
    throw new Error("Simulation framebuffer is incomplete.");
  }
  return framebuffer;
}

function createResources(gl: WebGL2RenderingContext): GLResources {
  let simulationProgram: WebGLProgram | null = null;
  let renderProgram: WebGLProgram | null = null;
  let vertexArray: WebGLVertexArrayObject | null = null;
  const textures: WebGLTexture[] = [];
  const framebuffers: WebGLFramebuffer[] = [];

  try {
    simulationProgram = createProgram(gl, SIMULATION_FRAGMENT);
    renderProgram = createProgram(gl, RENDER_FRAGMENT);
    vertexArray = gl.createVertexArray();
    if (!vertexArray) throw new Error("Unable to create WebGL vertex array.");

    textures.push(createSimulationTexture(gl), createSimulationTexture(gl));
    framebuffers.push(
      createFramebuffer(gl, textures[0]),
      createFramebuffer(gl, textures[1])
    );

    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffers[0]);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffers[1]);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    return {
      simulationProgram,
      renderProgram,
      simulationUniforms: {
        state: gl.getUniformLocation(simulationProgram, "uState"),
        texel: gl.getUniformLocation(simulationProgram, "uTexel"),
        damping: gl.getUniformLocation(simulationProgram, "uDamping"),
        drops: gl.getUniformLocation(simulationProgram, "uDrops"),
        dropCount: gl.getUniformLocation(simulationProgram, "uDropCount"),
      },
      renderUniforms: {
        height: gl.getUniformLocation(renderProgram, "uHeight"),
        texel: gl.getUniformLocation(renderProgram, "uTexel"),
        resolution: gl.getUniformLocation(renderProgram, "uResolution"),
        refractionStrength: gl.getUniformLocation(
          renderProgram,
          "uRefractionStrength"
        ),
        specularStrength: gl.getUniformLocation(
          renderProgram,
          "uSpecularStrength"
        ),
      },
      vertexArray,
      textures,
      framebuffers,
    };
  } catch (error) {
    if (simulationProgram) gl.deleteProgram(simulationProgram);
    if (renderProgram) gl.deleteProgram(renderProgram);
    if (vertexArray) gl.deleteVertexArray(vertexArray);
    textures.forEach((texture) => gl.deleteTexture(texture));
    framebuffers.forEach((framebuffer) =>
      gl.deleteFramebuffer(framebuffer)
    );
    throw error;
  }
}

function deleteResources(
  gl: WebGL2RenderingContext,
  resources: GLResources | null
) {
  if (!resources) return;
  gl.deleteProgram(resources.simulationProgram);
  gl.deleteProgram(resources.renderProgram);
  gl.deleteVertexArray(resources.vertexArray);
  resources.textures.forEach((texture) => gl.deleteTexture(texture));
  resources.framebuffers.forEach((framebuffer) =>
    gl.deleteFramebuffer(framebuffer)
  );
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value));
}

function randomRainInterval() {
  const [minimum, maximum] = POND_RIPPLE_CONFIG.idleRainInterval;
  return minimum + Math.random() * (maximum - minimum);
}

export function PondRippleBackground({
  targetRef,
  onFrame,
}: {
  targetRef: RefObject<HTMLElement | null>;
  onFrame?: (now: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);
  const onFrameRef = useRef(onFrame);

  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const fallback = fallbackRef.current;
    const target = targetRef.current;
    if (!canvas || !fallback || !target) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frameId = 0;
    let loopRunning = false;
    let visible = true;
    let documentHidden = document.hidden;
    let reducedMotion = motionQuery.matches;
    let contextLost = false;
    let gl: WebGL2RenderingContext | null = null;
    let resources: GLResources | null = null;
    let currentTexture = 0;
    let previousTexture = 1;
    let lastPointer: { x: number; y: number; time: number } | null = null;
    let lastInteraction = performance.now();
    let nextRainAt = lastInteraction + randomRainInterval();
    const drops: Drop[] = [];
    const dropData = new Float32Array(MAX_DROPS * 4);

    const showFallback = () => {
      canvas.style.display = "none";
      fallback.style.display = "block";
    };

    const showCanvas = () => {
      fallback.style.display = "none";
      canvas.style.display = "block";
    };

    const stopLoop = () => {
      loopRunning = false;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const resizeCanvas = () => {
      if (!gl || !resources || contextLost) return;
      const rect = target.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.floor(rect.width * dpr));
      const height = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    const queueDrop = (
      x: number,
      y: number,
      radius: number,
      strength: number
    ) => {
      if (drops.length >= MAX_DROPS) drops.shift();
      drops.push({
        x: clamp(x, 0, 1),
        y: clamp(y, 0, 1),
        radius,
        strength,
      });
    };

    const addPointerDrop = (
      clientX: number,
      clientY: number,
      large: boolean
    ) => {
      const rect = target.getBoundingClientRect();
      const x = clamp((clientX - rect.left) / rect.width, 0, 1);
      const y = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
      const now = performance.now();

      if (large) {
        queueDrop(
          x,
          y,
          POND_RIPPLE_CONFIG.dropRadius * 2.2,
          POND_RIPPLE_CONFIG.dropStrength * 2.1
        );
      } else if (lastPointer) {
        const dx = clientX - lastPointer.x;
        const dy = clientY - lastPointer.y;
        const distance = Math.hypot(dx, dy);
        const elapsed = Math.max(8, now - lastPointer.time);
        const speed = distance / elapsed;
        const speedScale = Math.min(speed / 1.2, 1);
        const steps = Math.max(1, Math.min(8, Math.ceil(distance / 12)));
        for (let step = 1; step <= steps; step++) {
          const progress = step / steps;
          queueDrop(
            clamp(
              ((lastPointer.x + dx * progress - rect.left) / rect.width),
              0,
              1
            ),
            clamp(
              1 - ((lastPointer.y + dy * progress - rect.top) / rect.height),
              0,
              1
            ),
            POND_RIPPLE_CONFIG.dropRadius *
              (0.72 + speedScale * 0.72),
            POND_RIPPLE_CONFIG.dropStrength *
              (0.42 + speedScale * 0.72)
          );
        }
      } else {
        queueDrop(
          x,
          y,
          POND_RIPPLE_CONFIG.dropRadius,
          POND_RIPPLE_CONFIG.dropStrength
        );
      }

      lastPointer = { x: clientX, y: clientY, time: now };
      lastInteraction = now;
    };

    const handlePointerMove = (event: PointerEvent) => {
      addPointerDrop(event.clientX, event.clientY, false);
    };

    const handlePointerDown = (event: PointerEvent) => {
      addPointerDrop(event.clientX, event.clientY, true);
    };

    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (touch) addPointerDrop(touch.clientX, touch.clientY, false);
    };

    const handleVisibilityChange = () => {
      documentHidden = document.hidden;
      if (documentHidden) stopLoop();
      else startLoop();
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        stopLoop();
        showFallback();
      } else {
        initialize();
      }
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      stopLoop();
      showFallback();
    };

    const handleContextRestored = () => {
      contextLost = false;
      initialize();
    };

    function initialize() {
      if (reducedMotion || contextLost) {
        showFallback();
        return;
      }

      stopLoop();
      if (gl && resources) {
        deleteResources(gl, resources);
        resources = null;
      }
      gl =
        canvas?.getContext("webgl2", {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          preserveDrawingBuffer: false,
          powerPreference: "high-performance",
        }) ?? null;

      if (!gl || !gl.getExtension("EXT_color_buffer_float")) {
        showFallback();
        return;
      }

      try {
        resources = createResources(gl);
        currentTexture = 0;
        previousTexture = 1;
        resizeCanvas();
        showCanvas();
        startLoop();
      } catch (error) {
        console.warn("Pond ripple WebGL fallback:", error);
        showFallback();
      }
    }

    const renderFrame = (now: number) => {
      if (
        !gl ||
        !resources ||
        reducedMotion ||
        contextLost ||
        documentHidden ||
        !visible
      ) {
        loopRunning = false;
        frameId = 0;
        return;
      }

      onFrameRef.current?.(now);

      if (now - lastInteraction >= 3000 && now >= nextRainAt) {
        queueDrop(
          0.1 + Math.random() * 0.8,
          0.1 + Math.random() * 0.8,
          POND_RIPPLE_CONFIG.dropRadius * 0.72,
          POND_RIPPLE_CONFIG.dropStrength * 0.58
        );
        nextRainAt = now + randomRainInterval();
      }

      const dropCount = Math.min(drops.length, MAX_DROPS);
      dropData.fill(0);
      for (let index = 0; index < dropCount; index++) {
        const drop = drops[index];
        dropData[index * 4] = drop.x;
        dropData[index * 4 + 1] = drop.y;
        dropData[index * 4 + 2] = drop.radius;
        dropData[index * 4 + 3] = drop.strength;
      }
      drops.length = 0;

      const current = resources.textures[currentTexture];
      const writeFramebuffer = resources.framebuffers[previousTexture];

      gl.bindFramebuffer(gl.FRAMEBUFFER, writeFramebuffer);
      gl.viewport(0, 0, SIMULATION_SIZE, SIMULATION_SIZE);
      gl.useProgram(resources.simulationProgram);
      gl.bindVertexArray(resources.vertexArray);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, current);
      gl.uniform1i(resources.simulationUniforms.state, 0);
      gl.uniform2f(resources.simulationUniforms.texel, 1 / SIMULATION_SIZE, 1 / SIMULATION_SIZE);
      gl.uniform1f(resources.simulationUniforms.damping, POND_RIPPLE_CONFIG.damping);
      gl.uniform4fv(resources.simulationUniforms.drops, dropData);
      gl.uniform1i(resources.simulationUniforms.dropCount, dropCount);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const swapped = currentTexture;
      currentTexture = previousTexture;
      previousTexture = swapped;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(resources.renderProgram);
      gl.bindVertexArray(resources.vertexArray);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, resources.textures[currentTexture]);
      gl.uniform1i(resources.renderUniforms.height, 0);
      gl.uniform2f(resources.renderUniforms.texel, 1 / SIMULATION_SIZE, 1 / SIMULATION_SIZE);
      gl.uniform2f(resources.renderUniforms.resolution, canvas.width, canvas.height);
      gl.uniform1f(
        resources.renderUniforms.refractionStrength,
        POND_RIPPLE_CONFIG.refractionStrength
      );
      gl.uniform1f(
        resources.renderUniforms.specularStrength,
        POND_RIPPLE_CONFIG.specularStrength
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      frameId = window.requestAnimationFrame(renderFrame);
    };

    function startLoop() {
      if (
        loopRunning ||
        reducedMotion ||
        contextLost ||
        documentHidden ||
        !visible ||
        !resources
      ) {
        return;
      }
      loopRunning = true;
      frameId = window.requestAnimationFrame(renderFrame);
    }

    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(target);

    const intersectionObserver = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible) startLoop();
      else stopLoop();
    });
    intersectionObserver.observe(target);

    target.addEventListener("pointermove", handlePointerMove);
    target.addEventListener("pointerdown", handlePointerDown);
    target.addEventListener("touchmove", handleTouchMove, { passive: true });
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    motionQuery.addEventListener("change", handleMotionChange);

    initialize();

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      target.removeEventListener("pointermove", handlePointerMove);
      target.removeEventListener("pointerdown", handlePointerDown);
      target.removeEventListener("touchmove", handleTouchMove);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      motionQuery.removeEventListener("change", handleMotionChange);
      if (gl && resources) deleteResources(gl, resources);
    };
  }, [targetRef]);

  return (
    <div className={styles.root} aria-hidden="true">
      <div ref={fallbackRef} className={styles.fallback} />
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}
