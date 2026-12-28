import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface BlochSphere3DProps {
  thetaDeg: number;
  phiDeg: number;
  targetThetaDeg?: number;
  targetPhiDeg?: number;
  radiusScale?: number;
  height?: number;
  autoRotate?: boolean;
}

function makeLabelSprite(text: string, color = '#e2e8f0') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.font = 'bold 42px Inter, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 48);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.75, 0.28, 1);
  return sprite;
}

// Convert quantum Bloch (x, y, z) to Three.js (X=y_bloch, Y=z_bloch, Z=x_bloch) so |0> is straight UP
function blochToThree(thetaDeg: number, phiDeg: number, r = 1): THREE.Vector3 {
  const th = (thetaDeg * Math.PI) / 180;
  const ph = (phiDeg * Math.PI) / 180;
  const bx = Math.sin(th) * Math.cos(ph) * r;
  const by = Math.sin(th) * Math.sin(ph) * r;
  const bz = Math.cos(th) * r;
  return new THREE.Vector3(by, bz, bx);
}

export function BlochSphere3D({
  thetaDeg,
  phiDeg,
  targetThetaDeg,
  targetPhiDeg,
  radiusScale = 1,
  height = 330,
  autoRotate = false,
}: BlochSphere3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ thetaDeg, phiDeg, targetThetaDeg, targetPhiDeg, radiusScale, autoRotate });
  stateRef.current = { thetaDeg, phiDeg, targetThetaDeg, targetPhiDeg, radiusScale, autoRotate };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 380;
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    let camYaw = 0.65;
    let camPitch = 0.35;
    const camDist = 3.5;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lighting
    scene.add(new THREE.AmbientLight(0x94a3b8, 0.9));
    const dirLight = new THREE.DirectionalLight(0xfacc15, 1.4);
    dirLight.position.set(3, 5, 4);
    scene.add(dirLight);
    const rimLight = new THREE.DirectionalLight(0xa78bfa, 0.9);
    rimLight.position.set(-4, -2, -3);
    scene.add(rimLight);

    // Translucent glass Bloch sphere shell
    const sphereGeo = new THREE.SphereGeometry(1, 36, 24);
    const sphereMat = new THREE.MeshPhongMaterial({
      color: 0x1e3a8a,
      transparent: true,
      opacity: 0.14,
      shininess: 90,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(sphereGeo, sphereMat));

    // Latitude / wireframe rings
    const wireMat = new THREE.LineBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.28 });
    const makeRing = (rotX: number, rotY: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
      }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat);
      line.rotation.x = rotX;
      line.rotation.y = rotY;
      return line;
    };
    scene.add(makeRing(Math.PI / 2, 0)); // equator
    scene.add(makeRing(0, 0));
    scene.add(makeRing(0, Math.PI / 2));

    // Colored coordinate axes
    const makeAxis = (dir: THREE.Vector3, color: number) => {
      const pts = [dir.clone().multiplyScalar(-1.18), dir.clone().multiplyScalar(1.18)];
      return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.6 }));
    };
    scene.add(makeAxis(new THREE.Vector3(0, 1, 0), 0xfde047)); // Z
    scene.add(makeAxis(new THREE.Vector3(0, 0, 1), 0xf59e0b)); // X
    scene.add(makeAxis(new THREE.Vector3(1, 0, 0), 0x10b981)); // Y

    // Axis basis labels
    const l0 = makeLabelSprite('|0⟩', '#7dd3fc'); l0.position.set(0, 1.32, 0); scene.add(l0);
    const l1 = makeLabelSprite('|1⟩', '#94a3b8'); l1.position.set(0, -1.32, 0); scene.add(l1);
    const lp = makeLabelSprite('|+⟩', '#fcd34d'); lp.position.set(0, 0, 1.34); scene.add(lp);
    const lm = makeLabelSprite('|-⟩', '#b45309'); lm.position.set(0, 0, -1.34); scene.add(lm);
    const lpi = makeLabelSprite('|+i⟩', '#6ee7b7'); lpi.position.set(1.34, 0, 0); scene.add(lpi);
    const lmi = makeLabelSprite('|-i⟩', '#059669'); lmi.position.set(-1.34, 0, 0); scene.add(lmi);

    // State vector arrow + glowing tip orb
    const currentVec = blochToThree(stateRef.current.thetaDeg, stateRef.current.phiDeg, stateRef.current.radiusScale);
    const arrow = new THREE.ArrowHelper(currentVec.clone().normalize(), new THREE.Vector3(0, 0, 0), Math.max(0.05, currentVec.length()), 0xfde047, 0.16, 0.09);
    scene.add(arrow);

    const tipOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    scene.add(tipOrb);

    const tipHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.35 })
    );
    scene.add(tipHalo);

    // Target ghost marker (violet/emerald ring)
    const targetOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.65, wireframe: true })
    );
    const targetGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xa855f7 })
    );
    const targetGroup = new THREE.Group();
    targetGroup.add(targetOrb, targetGlow);
    scene.add(targetGroup);

    // Drag-to-orbit pointer controls
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      dom.style.cursor = 'grabbing';
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      camYaw -= (e.clientX - lastX) * 0.01;
      camPitch = Math.max(-1.2, Math.min(1.2, camPitch + (e.clientY - lastY) * 0.01));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
      dom.style.cursor = 'grab';
    };
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      const w = container.clientWidth || 380;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', onResize);

    // Smooth animation loop
    const smoothPos = currentVec.clone();
    let rafId = 0;
    let t = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      t += 0.025;
      const st = stateRef.current;

      if (st.autoRotate && !dragging) camYaw += 0.004;
      camera.position.set(
        camDist * Math.cos(camPitch) * Math.sin(camYaw),
        camDist * Math.sin(camPitch),
        camDist * Math.cos(camPitch) * Math.cos(camYaw)
      );
      camera.lookAt(0, 0, 0);

      const desired = blochToThree(st.thetaDeg, st.phiDeg, st.radiusScale);
      smoothPos.lerp(desired, 0.14);
      const len = smoothPos.length();
      if (len > 0.01) {
        arrow.setDirection(smoothPos.clone().normalize());
        arrow.setLength(len, Math.min(0.18, len * 0.35), 0.085);
      }
      tipOrb.position.copy(smoothPos);
      tipHalo.position.copy(smoothPos);
      const pulse = 1 + 0.18 * Math.sin(t * 2.5);
      tipHalo.scale.setScalar(pulse);

      if (st.targetThetaDeg !== undefined && st.targetPhiDeg !== undefined) {
        targetGroup.visible = true;
        targetGroup.position.copy(blochToThree(st.targetThetaDeg, st.targetPhiDeg, 1.0));
        targetOrb.rotation.y += 0.02;
        targetOrb.rotation.x += 0.01;
      } else {
        targetGroup.visible = false;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [height]);

  return (
    <div className="relative rounded-2xl border border-yellow-500/30 bg-gradient-to-b from-slate-950 via-[#070f28] to-[#0b0a26] overflow-hidden">
      <div ref={mountRef} style={{ height }} className="w-full" />
      <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-center justify-between text-[10px] text-slate-400">
        <span>Drag sphere to rotate 3D camera</span>
        <span className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> Qubit</span>
          {targetThetaDeg !== undefined && (
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-purple-400" /> Target</span>
          )}
        </span>
      </div>
    </div>
  );
}
