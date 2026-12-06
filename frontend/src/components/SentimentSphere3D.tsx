"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface SentimentSphere3DProps {
  positivePct?: number;
  negativePct?: number;
  neutralPct?: number;
  height?: number;
}

export function SentimentSphere3D({
  positivePct = 50,
  negativePct = 20,
  neutralPct = 30,
  height = 300,
}: SentimentSphere3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 5.2;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Dominant color from live sentiment ratios
    let coreColor = 0x38bdf8; // Neutral cyan
    if (positivePct >= negativePct && positivePct >= neutralPct) {
      coreColor = 0x10b981; // Emerald
    } else if (negativePct > positivePct && negativePct > neutralPct) {
      coreColor = 0xf43f5e; // Rose
    }

    // Inner wireframe icosahedron
    const icoGeo = new THREE.IcosahedronGeometry(1.45, 2);
    const icoMat = new THREE.MeshBasicMaterial({
      color: coreColor,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const icoMesh = new THREE.Mesh(icoGeo, icoMat);
    scene.add(icoMesh);

    // Outer orbital particle cloud
    const particleCount = 650;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const cPos = new THREE.Color(0x10b981);
    const cNeg = new THREE.Color(0xf43f5e);
    const cNeu = new THREE.Color(0x38bdf8);

    for (let i = 0; i < particleCount; i++) {
      const phi = Math.acos(2 * Math.random() - 1);
      const theta = Math.random() * Math.PI * 2;
      const radius = 1.9 + Math.random() * 0.85;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const r = Math.random() * 100;
      const chosen = r < positivePct ? cPos : r < positivePct + negativePct ? cNeg : cNeu;
      colors[i * 3] = chosen.r;
      colors[i * 3 + 1] = chosen.g;
      colors[i * 3 + 2] = chosen.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Glowing ring
    const ringGeo = new THREE.TorusGeometry(2.15, 0.018, 16, 100);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.45,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.6;
    scene.add(ring);

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      icoMesh.rotation.y += 0.004;
      icoMesh.rotation.x += 0.002;
      particles.rotation.y -= 0.0025;
      particles.rotation.z += 0.001;
      ring.rotation.z += 0.003;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const newW = container.clientWidth || 400;
      camera.aspect = newW / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, height);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      icoGeo.dispose();
      icoMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, [positivePct, negativePct, neutralPct, height]);

  return (
    <div
      ref={mountRef}
      style={{ height: `${height}px` }}
      className="w-full relative overflow-hidden rounded-2xl"
      aria-label="3D Real-Time Sentiment Neural Core"
    />
  );
}
