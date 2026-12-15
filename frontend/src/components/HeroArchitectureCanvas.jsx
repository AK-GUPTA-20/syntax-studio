import React, { useEffect, useRef, useState } from 'react';
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Group,
  IcosahedronGeometry,
  WireframeGeometry,
  LineBasicMaterial,
  LineSegments,
  OctahedronGeometry,
  PointsMaterial,
  Points,
  RingGeometry,
  MeshBasicMaterial,
  Mesh,
  DoubleSide,
  Clock,
} from 'three';

/**
 * Lightweight, lazy-loaded 3D interactive architecture canvas powered by Three.js.
 * - Renders an abstract icosahedron wireframe + orbiting cyan/amber nodes.
 * - Automatically falls back to a clean static SVG architectural mesh on WebGL failure,
 *   reduced-motion preference, or low-power/narrow mobile viewports.
 * - Pauses rendering when scrolled out of view or tab is hidden and disposes all GPU resources cleanly.
 */
export default function HeroArchitectureCanvas({ className = '' }) {
  const mountRef = useRef(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setFallbackMode(true);
      return undefined;
    }

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const isNarrow = window.innerWidth < 768;
    const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2;

    if (prefersReduced || isNarrow || lowCores) {
      setFallbackMode(true);
      return undefined;
    }

    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    let scene;
    let camera;
    let rafId = 0;
    let isVisible = true;
    let pointerX = 0;
    let pointerY = 0;

    try {
      const width = container.clientWidth || 380;
      const height = container.clientHeight || 380;

      scene = new Scene();
      camera = new PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.z = 5.4;

      renderer = new WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(width, height);
      renderer.setClearColor(0x000000, 0);

      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';

      const group = new Group();
      scene.add(group);

      // Outer geodesic wireframe core
      const icoGeo = new IcosahedronGeometry(1.55, 1);
      const wireGeo = new WireframeGeometry(icoGeo);
      const wireMat = new LineBasicMaterial({
        color: 0x5fc8c8,
        transparent: true,
        opacity: 0.38,
      });
      const wireframe = new LineSegments(wireGeo, wireMat);
      group.add(wireframe);

      // Inner amber architectural octahedron
      const innerGeo = new OctahedronGeometry(0.88, 0);
      const innerWire = new WireframeGeometry(innerGeo);
      const innerMat = new LineBasicMaterial({
        color: 0xe8a33d,
        transparent: true,
        opacity: 0.62,
      });
      const innerMesh = new LineSegments(innerWire, innerMat);
      group.add(innerMesh);

      // Vertex nodes (points)
      const pointsMat = new PointsMaterial({
        color: 0xe8a33d,
        size: 0.06,
        transparent: true,
        opacity: 0.85,
      });
      const vertexPoints = new Points(icoGeo, pointsMat);
      group.add(vertexPoints);

      // Subtle orbital ring
      const ringGeo = new RingGeometry(2.05, 2.075, 64);
      const ringMat = new MeshBasicMaterial({
        color: 0x5fc8c8,
        side: DoubleSide,
        transparent: true,
        opacity: 0.22,
      });
      const ring = new Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2.6;
      ring.rotation.y = Math.PI / 7;
      group.add(ring);

      const handlePointerMove = (e) => {
        const rect = container.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.65;
        pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.65;
      };

      const handleResize = () => {
        if (!container || !renderer || !camera) return;
        const w = container.clientWidth || 380;
        const h = container.clientHeight || 380;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      const observer = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0]?.isIntersecting);
        },
        { threshold: 0.05 }
      );
      observer.observe(container);

      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      window.addEventListener('resize', handleResize, { passive: true });

      const clock = new Clock();
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        if (!isVisible || document.hidden) return;

        const elapsed = clock.getElapsedTime();
        group.rotation.y += (pointerX * 0.6 + elapsed * 0.14 - group.rotation.y) * 0.04;
        group.rotation.x += (-pointerY * 0.45 + Math.sin(elapsed * 0.4) * 0.12 - group.rotation.x) * 0.04;
        innerMesh.rotation.y = -elapsed * 0.28;
        innerMesh.rotation.z = elapsed * 0.18;
        ring.rotation.z = elapsed * 0.12;

        renderer.render(scene, camera);
      };

      animate();

      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('resize', handleResize);
        icoGeo.dispose();
        wireGeo.dispose();
        wireMat.dispose();
        innerGeo.dispose();
        innerWire.dispose();
        innerMat.dispose();
        pointsMat.dispose();
        ringGeo.dispose();
        ringMat.dispose();
        renderer.dispose();
      };
    } catch {
      setFallbackMode(true);
      return undefined;
    }
  }, []);

  if (fallbackMode) {
    return (
      <div className={`flex items-center justify-center select-none pointer-events-none ${className}`} aria-hidden="true">
        <svg viewBox="0 0 240 240" className="w-56 h-56 opacity-45">
          <circle cx="120" cy="120" r="88" fill="none" stroke="#5FC8C8" strokeWidth="0.8" strokeDasharray="4 6" />
          <polygon points="120,38 192,80 192,160 120,202 48,160 48,80" fill="none" stroke="#5FC8C8" strokeWidth="1" opacity="0.55" />
          <polygon points="120,66 168,120 120,174 72,120" fill="none" stroke="#E8A33D" strokeWidth="1.2" opacity="0.75" />
          <circle cx="120" cy="38" r="3" fill="#E8A33D" />
          <circle cx="192" cy="160" r="3" fill="#5FC8C8" />
          <circle cx="48" cy="160" r="3" fill="#E8A33D" />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={`w-full h-full pointer-events-none select-none ${className}`}
    />
  );
}
