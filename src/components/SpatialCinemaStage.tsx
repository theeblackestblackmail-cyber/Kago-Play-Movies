import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface SpatialCinemaStageProps {
  accentHex?: string;
  slideIndex: number;
  pointerX: number; // normalized -1 to 1
  pointerY: number; // normalized -1 to 1
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function createBokehTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.35, 'rgba(255,230,238,0.45)');
    grad.addColorStop(0.7, 'rgba(225,29,72,0.12)');
    grad.addColorStop(1, 'rgba(225,29,72,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function SpatialCinemaStage({
  accentHex = '#E11D48',
  slideIndex,
  pointerX,
  pointerY,
}: SpatialCinemaStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    accentHex,
    slideIndex,
    pointerX,
    pointerY,
  });

  useEffect(() => {
    stateRef.current.accentHex = accentHex;
    stateRef.current.slideIndex = slideIndex;
    stateRef.current.pointerX = pointerX;
    stateRef.current.pointerY = pointerY;
  }, [accentHex, slideIndex, pointerX, pointerY]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = Math.max(1, mount.clientWidth);
    const height = Math.max(1, mount.clientHeight);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b0d12, 0.055);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(0, 0.15, 9.2);

    // Studio Environment Map (PMREM + RoomEnvironment) for crisp metallic rim highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Lighting rig: obsidian hemisphere + warm crimson key + cool cinema rim
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x0b0d12, 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.PointLight(0xe11d48, 32, 26, 1.6);
    keyLight.position.set(4.5, 2.8, 4.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x94a3b8, 1.35);
    rimLight.position.set(-5.5, 4.0, 3.2);
    scene.add(rimLight);

    // Composite 3D Cinema Aperture Sculpture (positioned subtly behind the right 3D coverflow stage)
    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.set(2.3, 0.05, -2.4);
    scene.add(sculptureGroup);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const darkObsidianMat = new THREE.MeshStandardMaterial({
      color: 0x161a26,
      metalness: 0.82,
      roughness: 0.24,
      envMapIntensity: 1.15,
    });
    const brushedSlateMat = new THREE.MeshStandardMaterial({
      color: 0x262c3d,
      metalness: 0.65,
      roughness: 0.42,
      envMapIntensity: 0.9,
    });
    const accentGlowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.9,
      metalness: 0.45,
      roughness: 0.2,
    });
    materials.push(darkObsidianMat, brushedSlateMat, accentGlowMat);

    // 1. Outer cinematic aperture ring
    const outerRingGeo = new THREE.TorusGeometry(3.45, 0.075, 24, 96);
    const outerRing = new THREE.Mesh(outerRingGeo, darkObsidianMat);
    sculptureGroup.add(outerRing);
    geometries.push(outerRingGeo);

    // 2. Luminous accent arc ring
    const accentRingGeo = new THREE.TorusGeometry(2.85, 0.032, 16, 84, Math.PI * 1.45);
    const accentRing = new THREE.Mesh(accentRingGeo, accentGlowMat);
    accentRing.rotation.z = 0.5;
    sculptureGroup.add(accentRing);
    geometries.push(accentRingGeo);

    // 3. Inner beveled gimbal ring
    const innerRingGeo = new THREE.TorusGeometry(2.15, 0.055, 20, 72);
    const innerRing = new THREE.Mesh(innerRingGeo, brushedSlateMat);
    innerRing.rotation.x = 0.42;
    innerRing.rotation.y = -0.35;
    sculptureGroup.add(innerRing);
    geometries.push(innerRingGeo);

    // 4. Precision cinema shutter fins around the aperture perimeter (6 blades)
    const finGeo = new THREE.BoxGeometry(0.68, 0.06, 0.14);
    geometries.push(finGeo);
    const finGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(finGeo, i % 2 === 0 ? darkObsidianMat : brushedSlateMat);
      fin.position.set(Math.cos(angle) * 3.15, Math.sin(angle) * 3.15, 0.08);
      fin.rotation.z = angle + Math.PI / 6;
      finGroup.add(fin);
    }
    sculptureGroup.add(finGroup);

    // 5. Floating Glassmorphic Prism Slices (cinematic anamorphic light catchers)
    const prismGeo = new THREE.PlaneGeometry(5.6, 0.035);
    geometries.push(prismGeo);
    const flareMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentHex),
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(flareMat);
    const anamorphicBar = new THREE.Mesh(prismGeo, flareMat);
    anamorphicBar.position.set(0, 0, 0.65);
    sculptureGroup.add(anamorphicBar);

    // Instanced Volumetric Cinema Bokeh Field (single draw call)
    const particleCount = isSoftwareGl ? 36 : 72;
    const bokehGeo = new THREE.PlaneGeometry(0.32, 0.32);
    geometries.push(bokehGeo);
    const bokehTex = createBokehTexture();
    const bokehMat = new THREE.MeshBasicMaterial({
      map: bokehTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(bokehMat);

    const bokehMesh = new THREE.InstancedMesh(bokehGeo, bokehMat, particleCount);
    bokehMesh.frustumCulled = false;
    scene.add(bokehMesh);

    const seeds = Array.from({ length: particleCount }, (_, i) => {
      const t = i / particleCount;
      return {
        x: (Math.sin(i * 12.9898) * 0.5 + (t - 0.5)) * 12.5,
        y: Math.cos(i * 78.233) * 4.4,
        z: -5.5 + ((i * 37) % 100) * 0.075,
        speed: 0.16 + (i % 7) * 0.045,
        phase: i * 1.17,
        scale: 0.45 + (i % 5) * 0.32,
      };
    });

    // Pre-allocated math objects for zero per-frame allocations
    const dummy = new THREE.Object3D();
    const targetColor = new THREE.Color(accentHex);
    const currentColor = new THREE.Color(accentHex);

    let disposed = false;
    let contextLost = false;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    let currentRotY = 0;
    let currentRotX = 0;
    let currentSlideAngle = 0;

    const afterDraw = (fn: () => void) => {
      if (isSoftwareGl) {
        const ctx = renderer.getContext();
        if (ctx) ctx.finish();
        rafId = window.setTimeout(fn, 24) as unknown as number;
      } else {
        rafId = window.requestAnimationFrame(fn);
      }
    };

    const renderFrame = (dt: number) => {
      elapsed += dt;
      const { accentHex: nextHex, slideIndex: nextSlide, pointerX: px, pointerY: py } =
        stateRef.current;

      // Smoothly blend accent color when active movie slide changes
      targetColor.set(nextHex || '#E11D48');
      currentColor.lerp(targetColor, Math.min(1, dt * 3.2));
      accentGlowMat.color.copy(currentColor);
      accentGlowMat.emissive.copy(currentColor);
      keyLight.color.copy(currentColor);
      flareMat.color.copy(currentColor);

      // Smooth damped camera & sculpture parallax
      const targetSlideAngle = nextSlide * 0.65;
      currentSlideAngle = THREE.MathUtils.damp(currentSlideAngle, targetSlideAngle, 3.6, dt);
      currentRotY = THREE.MathUtils.damp(currentRotY, px * 0.32, 4.2, dt);
      currentRotX = THREE.MathUtils.damp(currentRotX, -py * 0.22, 4.2, dt);

      sculptureGroup.rotation.y = currentRotY + Math.sin(elapsed * 0.22) * 0.14;
      sculptureGroup.rotation.x = currentRotX + Math.cos(elapsed * 0.18) * 0.08;
      outerRing.rotation.z = elapsed * 0.08 + currentSlideAngle * 0.35;
      accentRing.rotation.z = -elapsed * 0.14 + currentSlideAngle;
      innerRing.rotation.z = elapsed * 0.18 - currentSlideAngle * 0.5;
      finGroup.rotation.z = -elapsed * 0.06 + currentSlideAngle * 0.6;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, px * 0.55, 3.2, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.15 - py * 0.3, 3.2, dt);
      camera.lookAt(0.4, 0, -2.0);

      // Update instanced volumetric bokeh motes
      for (let i = 0; i < particleCount; i++) {
        const s = seeds[i];
        const driftY = Math.sin(elapsed * s.speed + s.phase) * 0.42;
        const driftX = Math.cos(elapsed * s.speed * 0.7 + s.phase) * 0.35;
        dummy.position.set(s.x + driftX, s.y + driftY, s.z);
        dummy.scale.setScalar(s.scale * (0.85 + Math.sin(elapsed * 0.9 + s.phase) * 0.15));
        dummy.quaternion.copy(camera.quaternion);
        dummy.updateMatrix();
        bokehMesh.setMatrixAt(i, dummy.matrix);
      }
      bokehMesh.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
    };

    const tick = () => {
      if (disposed || contextLost) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      if (!document.hidden) {
        renderFrame(dt);
      }
      afterDraw(tick);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
      lastTime = performance.now();
      if (!prefersReducedMotion) tick();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      if (!mount || disposed) return;
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (prefersReducedMotion) renderFrame(0.016);
    });
    resizeObserver.observe(mount);

    // Initial render
    renderFrame(0.016);
    if (!prefersReducedMotion) {
      afterDraw(tick);
    }

    return () => {
      disposed = true;
      if (isSoftwareGl) {
        window.clearTimeout(rafId);
      } else {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      bokehTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] overflow-hidden opacity-85"
    />
  );
}
