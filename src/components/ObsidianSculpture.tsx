import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadKeyedAvatar } from '../utils/avatarCutout';

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y++) {
      const base = 114 + Math.floor(Math.sin(y * 0.42) * 14);
      for (let i = 0; i < 6; i++) {
        const shade = Math.max(
          74,
          Math.min(182, base + Math.floor((Math.random() - 0.5) * 32))
        );
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        const x = Math.floor(Math.random() * size);
        const len = 40 + Math.floor(Math.random() * 140);
        ctx.fillRect(x, y, len, 1);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

function StudioEnvironment({ isDark }: { isDark: boolean }) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = isDark ? 0.72 : 0.85;

    return () => {
      scene.environment = null;
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, isDark]);

  return null;
}

const AVATAR_VERTEX_SHADER = /* glsl */ `
  uniform vec2 uPointer;
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Gentle 2.5D sculptural volume peaking over head/shoulders & laptop
    vec2 headCenter = vec2(0.56, 0.62);
    vec2 laptopCenter = vec2(0.28, 0.34);
    float headRelief = smoothstep(0.55, 0.0, distance(uv, headCenter)) * 0.13;
    float laptopRelief = smoothstep(0.42, 0.0, distance(uv, laptopCenter)) * 0.085;
    float elevation = max(headRelief, laptopRelief);

    pos.z += elevation;
    vElevation = elevation;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const AVATAR_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uTextureLoaded;
  uniform float uIsDark;
  uniform vec2 uPointer;
  uniform float uTime;
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    if (uTextureLoaded < 0.5) {
      discard;
    }

    // Subtle internal 2.5D depth parallax tied to cursor
    float depthWeight = smoothstep(0.0, 0.13, vElevation);
    vec2 parallax = uPointer * (0.01 * depthWeight);
    vec2 sampleUv = clamp(vUv + parallax, 0.002, 0.998);

    vec4 tex = texture2D(uTexture, sampleUv);
    if (tex.a < 0.03) {
      discard;
    }

    // Estimate silhouette edge for soft ambient wrap & edge integration
    float eps = 0.008;
    float aL = texture2D(uTexture, clamp(sampleUv + vec2(-eps, 0.0), 0.0, 1.0)).a;
    float aR = texture2D(uTexture, clamp(sampleUv + vec2(eps, 0.0), 0.0, 1.0)).a;
    float aT = texture2D(uTexture, clamp(sampleUv + vec2(0.0, eps), 0.0, 1.0)).a;
    float aB = texture2D(uTexture, clamp(sampleUv + vec2(0.0, -eps), 0.0, 1.0)).a;
    float minNeighborA = min(min(aL, aR), min(aT, aB));
    float silhouetteEdge = clamp((tex.a - minNeighborA) * 1.45, 0.0, 1.0);

    vec3 col = tex.rgb;

    // 1. Reduce saturation for a calm, natural editorial palette
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float saturation = uIsDark > 0.5 ? 0.66 : 0.74;
    col = mix(vec3(luma), col, saturation);

    // 2. Reduce contrast gently around a natural midtone pivot
    float contrast = uIsDark > 0.5 ? 0.80 : 0.84;
    float pivot = uIsDark > 0.5 ? 0.43 : 0.51;
    col = (col - pivot) * contrast + pivot;

    // Soft highlight roll-off so bright shirt/forehead zones never look glossy or harsh
    col = col / (1.0 + max(col - 0.78, 0.0) * 0.45);

    // 3. Harmonize ambient color temperature with website canvas (Noir Dark vs Warm Ivory Light)
    vec3 darkCanvas = vec3(0.059, 0.071, 0.094);
    vec3 lightCanvas = vec3(0.961, 0.949, 0.925);
    vec3 champagneRim = vec3(0.84, 0.75, 0.56);

    if (uIsDark > 0.5) {
      // Lower luminance slightly and veil softly into Noir Editorial atmosphere
      col *= 0.85;
      col = mix(col, darkCanvas, 0.13);

      // Blend outer silhouette gently into the dark canvas so there is zero cutout halo
      col = mix(col, darkCanvas * 1.35 + champagneRim * 0.09, silhouetteEdge * 0.48);

      // Subtle warm champagne key rim only on upper-right contour
      float warmRim = silhouetteEdge * smoothstep(0.25, 0.9, sampleUv.x * 0.6 + sampleUv.y * 0.55);
      col += champagneRim * warmRim * 0.12;
    } else {
      // Lift shadows softly and warm-veil into Warm Ivory paper canvas
      col = mix(col, lightCanvas, 0.10);
      col = mix(col, lightCanvas * 0.96, silhouetteEdge * 0.35);
    }

    // Whisper-subtle diagonal satin ambient light across the figure
    float sheenAxis = vUv.x * 0.78 + vUv.y * 0.52;
    float sheenCenter = 0.60 + uPointer.x * 0.24 - uPointer.y * 0.12 + sin(uTime * 0.4) * 0.035;
    float sheenBand = exp(-pow((sheenAxis - sheenCenter) * 4.2, 2.0));
    col += champagneRim * sheenBand * (uIsDark > 0.5 ? 0.035 : 0.02);

    // 4. Seamless circular radial blend + gentle lower cutoff dissolution
    float radialDist = length(vUv - vec2(0.50, 0.52));
    float circularMask = 1.0 - smoothstep(0.39, 0.495, radialDist);

    float lowerFade = smoothstep(0.125, 0.215, vUv.y);
    float rightChairMask = smoothstep(0.68, 0.84, vUv.x);
    float chairFade = smoothstep(0.185, 0.30, vUv.y);
    float bottomDissolve = mix(mix(1.0, lowerFade, 0.68), chairFade, rightChairMask * 0.88);

    // Gently soften semi-transparent silhouette edges
    float edgeSoftness = mix(tex.a, smoothstep(0.04, 0.88, tex.a), 0.35);
    float finalAlpha = clamp(edgeSoftness * bottomDissolve * circularMask, 0.0, 1.0);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), finalAlpha);
  }
`;

interface AvatarMonolithProps {
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  hoveredRef: React.MutableRefObject<boolean>;
  paused: boolean;
  prefersReducedMotion: boolean;
  isDark: boolean;
}

function AvatarSculptureGroup({
  pointerRef,
  hoveredRef,
  paused,
  prefersReducedMotion,
  isDark,
}: AvatarMonolithProps) {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const avatarMeshRef = useRef<THREE.Mesh>(null);
  const haloRingRef = useRef<THREE.Mesh>(null);
  const elapsedRef = useRef(0);
  const smoothPointerRef = useRef(new THREE.Vector2(0, 0));

  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);

  const avatarMaterial = useMemo(() => {
    const placeholder = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 0]),
      1,
      1
    );
    placeholder.needsUpdate = true;

    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTexture: { value: placeholder },
        uTextureLoaded: { value: 0 },
        uIsDark: { value: isDark ? 1.0 : 0.0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uTime: { value: 0 },
      },
      vertexShader: AVATAR_VERTEX_SHADER,
      fragmentShader: AVATAR_FRAGMENT_SHADER,
    });
  }, []);

  useEffect(() => {
    avatarMaterial.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
  }, [isDark, avatarMaterial]);

  useEffect(() => {
    let active = true;
    let loadedTex: THREE.CanvasTexture | null = null;

    loadKeyedAvatar()
      .then((asset) => {
        if (!active) return;
        const tex = new THREE.CanvasTexture(asset.canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
        tex.needsUpdate = true;
        loadedTex = tex;

        const prevTex = avatarMaterial.uniforms.uTexture.value as THREE.Texture;
        avatarMaterial.uniforms.uTexture.value = tex;
        avatarMaterial.uniforms.uTextureLoaded.value = 1;
        prevTex?.dispose();
      })
      .catch(() => {
        // Silently keep hidden if image fails
      });

    return () => {
      active = false;
      loadedTex?.dispose();
    };
  }, [gl, avatarMaterial]);

  const materials = useMemo(() => {
    const champagneHairline = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#C8B58A'),
      metalness: 0.9,
      roughness: 0.32,
      anisotropy: 0.7,
      bumpMap: brushedTex,
      bumpScale: 0.002,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });

    return {
      champagneHairline,
    };
  }, [brushedTex]);

  useEffect(() => {
    if (isDark) {
      materials.champagneHairline.color.set('#D4BC8B');
      materials.champagneHairline.opacity = 0.28;
    } else {
      materials.champagneHairline.color.set('#9A7B46');
      materials.champagneHairline.opacity = 0.24;
    }
    materials.champagneHairline.needsUpdate = true;
  }, [isDark, materials]);

  const geometries = useMemo(() => {
    const avatarPlane = new THREE.PlaneGeometry(2.43, 2.43, 44, 44);
    const haloRing = new THREE.TorusGeometry(1.09, 0.005, 16, 128);

    return {
      avatarPlane,
      haloRing,
    };
  }, []);

  useEffect(() => {
    return () => {
      brushedTex.dispose();
      avatarMaterial.dispose();
      Object.values(materials).forEach((m) => m.dispose());
      geometries.avatarPlane.dispose();
      geometries.haloRing.dispose();
    };
  }, [brushedTex, avatarMaterial, materials, geometries]);

  useFrame((_, rawDelta) => {
    if (paused || !groupRef.current) return;
    const delta = Math.min(rawDelta, 0.05);

    if (!prefersReducedMotion) {
      elapsedRef.current += delta;
    }

    const t = elapsedRef.current;
    const hoverBoost = hoveredRef.current ? 1.25 : 1.0;

    smoothPointerRef.current.x = THREE.MathUtils.damp(
      smoothPointerRef.current.x,
      pointerRef.current.x,
      4.2,
      delta
    );
    smoothPointerRef.current.y = THREE.MathUtils.damp(
      smoothPointerRef.current.y,
      pointerRef.current.y,
      4.2,
      delta
    );

    const targetRotY =
      Math.sin(t * 0.38) * 0.065 + smoothPointerRef.current.x * 0.16 * hoverBoost;
    const targetRotX =
      -0.01 +
      Math.cos(t * 0.32) * 0.024 +
      smoothPointerRef.current.y * 0.1 * hoverBoost;

    groupRef.current.rotation.y = THREE.MathUtils.damp(
      groupRef.current.rotation.y,
      targetRotY,
      4.0,
      delta
    );
    groupRef.current.rotation.x = THREE.MathUtils.damp(
      groupRef.current.rotation.x,
      targetRotX,
      4.0,
      delta
    );
    groupRef.current.position.y = Math.sin(t * 0.62) * 0.035;

    if (avatarMeshRef.current) {
      avatarMeshRef.current.position.x = smoothPointerRef.current.x * 0.035;
      avatarMeshRef.current.position.y = 0.04 - smoothPointerRef.current.y * 0.02;
    }

    avatarMaterial.uniforms.uPointer.value.copy(smoothPointerRef.current);
    avatarMaterial.uniforms.uTime.value = t;

    if (haloRingRef.current) {
      haloRingRef.current.rotation.z = t * 0.055;
      haloRingRef.current.rotation.y = 0.32 + smoothPointerRef.current.x * 0.12;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Whisper-thin satin-champagne orbital halo behind avatar */}
      <mesh
        ref={haloRingRef}
        geometry={geometries.haloRing}
        material={materials.champagneHairline}
        position={[0.04, 0.06, -0.42]}
        rotation={[0.24, 0.32, 0]}
      />

      {/* Frameless 2.5D sculptural avatar blended into the page canvas */}
      <mesh
        ref={avatarMeshRef}
        geometry={geometries.avatarPlane}
        material={avatarMaterial}
        position={[0, 0.04, 0.12]}
        renderOrder={2}
      />
    </group>
  );
}

interface ObsidianSculptureProps {
  prefersReducedMotion: boolean;
  theme: 'dark' | 'light';
}

export default function ObsidianSculpture({
  prefersReducedMotion,
  theme,
}: ObsidianSculptureProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const hoveredRef = useRef(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden
  );
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const isDark = theme === 'dark';

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const circularMaskStyle = {
    WebkitMaskImage:
      'radial-gradient(closest-side circle at 50% 49%, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 66%, rgba(0,0,0,0.72) 79%, rgba(0,0,0,0.16) 90%, rgba(0,0,0,0) 98%)',
    maskImage:
      'radial-gradient(closest-side circle at 50% 49%, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 66%, rgba(0,0,0,0.72) 79%, rgba(0,0,0,0.16) 90%, rgba(0,0,0,0) 98%)',
  } as const;

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
      }}
      aria-label="Interactive 3D portrait of Samyak Kala"
      className="relative mx-auto aspect-square w-full max-w-[510px] lg:w-[98%] lg:max-w-[646px]"
    >
      {/* Organic circular ambient halo harmonizing avatar with website background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full transition-opacity duration-500"
        style={{
          background: isDark
            ? 'radial-gradient(closest-side circle at 50% 49%, rgba(215,192,142,0.11) 0%, rgba(47,160,255,0.032) 38%, rgba(15,18,24,0) 74%)'
            : 'radial-gradient(closest-side circle at 50% 49%, rgba(140,109,56,0.10) 0%, rgba(13,125,229,0.025) 40%, rgba(245,242,236,0) 74%)',
        }}
      />

      {/* Soft diffused contact shadow placed behind the blend-mode canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[12%] left-1/2 h-10 w-[62%] -translate-x-1/2 rounded-full blur-xl"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse at center, rgba(4, 6, 10, 0.52) 0%, rgba(4, 6, 10, 0) 72%)'
            : 'radial-gradient(ellipse at center, rgba(18, 21, 28, 0.13) 0%, rgba(18, 21, 28, 0) 72%)',
        }}
      />

      {/* Circular radial-masked & theme-blended 3D Canvas */}
      <div
        className={`relative h-full w-full transition-[filter] duration-300 ${
          isDark
            ? 'mix-blend-lighten saturate-[0.94] contrast-[0.95]'
            : 'mix-blend-multiply saturate-[0.94] contrast-[0.96]'
        }`}
        style={circularMaskStyle}
      >
        <Canvas
          dpr={isSoftwareGl ? 1 : [1, 1.5]}
          frameloop={inView && tabVisible && !prefersReducedMotion ? 'always' : 'demand'}
          camera={{ position: [0, 0, 4.5], fov: 38 }}
          gl={{
            antialias: !isSoftwareGl,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: isDark ? 0.98 : 1.0,
          }}
        >
          <StudioEnvironment isDark={isDark} />

          {/* Soft warm key light for the thin champagne halo */}
          <directionalLight
            position={[4.2, 3.8, 4.2]}
            intensity={isDark ? 1.8 : 1.65}
            color={isDark ? '#F3E3C2' : '#FFF7E8'}
          />

          {/* Soft architectural hemisphere fill */}
          <hemisphereLight
            args={isDark ? ['#A8B8CE', '#0F1218', 0.65] : ['#FFFDF8', '#DDD6C9', 0.95]}
          />

          {/* Gentle rear rim light */}
          <directionalLight
            position={[-3.8, 2.0, -3.0]}
            intensity={isDark ? 1.4 : 1.1}
            color="#E2D1AD"
          />

          <AvatarSculptureGroup
            pointerRef={pointerRef}
            hoveredRef={hoveredRef}
            paused={!inView || !tabVisible}
            prefersReducedMotion={prefersReducedMotion}
            isDark={isDark}
          />
        </Canvas>
      </div>
    </div>
  );
}
