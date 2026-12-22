"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface HeroRoom3DProps {
  /** Optional outer Hero element ref for smooth parallax mouse tracking across the full banner */
  pointerTargetRef?: React.RefObject<HTMLElement | null>;
  className?: string;
}

export function HeroRoom3D({
  pointerTargetRef,
  className = "",
}: HeroRoom3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Skip WebGL setup on mobile viewports (< 768px) to save GPU & memory
    if (window.matchMedia("(max-width: 767px)").matches) {
      return;
    }

    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width === 0 || height === 0) return;

    // --- Renderer ---
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    // --- Scene & Isometric-style Camera ---
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 100);
    camera.position.set(7.6, 5.5, 7.6);
    camera.lookAt(-0.1, 1.05, 0);

    // --- Materials ---
    const mat = (
      color: number,
      roughness = 0.78,
      metalness = 0.04,
      extra?: THREE.MeshStandardMaterialParameters
    ) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        ...extra,
      });

    const woodLight = mat(0xd3ab80, 0.65, 0.02);
    const woodOak = mat(0xb8895a, 0.68, 0.02);
    const woodDark = mat(0x6c4c33, 0.72, 0.02);
    const wallCream = mat(0xefe6d8, 0.9, 0.0);
    const wallOuter = mat(0x1f222a, 0.85, 0.12);
    const baseSlate = mat(0x191c24, 0.82, 0.18);
    const metalBlack = mat(0x1d2026, 0.42, 0.68);
    const metalSilver = mat(0xd4d4d8, 0.28, 0.85);
    const cabinetMat = mat(0x3a3f4a, 0.58, 0.1);
    const counterTop = mat(0xe6e4df, 0.35, 0.05);
    const fabricCream = mat(0xf4efe8, 0.95, 0.0);
    const blanketSlate = mat(0x4a5260, 0.92, 0.0);
    const pillowWarm = mat(0xded3c1, 0.95, 0.0);
    const rugMat = mat(0xcabfae, 0.96, 0.0);
    const potMat = mat(0xe2ddd4, 0.6, 0.04);
    const soilMat = mat(0x3c2c1f, 0.95, 0.0);
    const leafDark = mat(0x2f6b47, 0.72, 0.0);
    const leafMid = mat(0x438a5e, 0.68, 0.0);
    const leafLight = mat(0x62ab76, 0.65, 0.0);
    const windowGlow = mat(0xffdf99, 0.2, 0.0, {
      emissive: 0xffc86b,
      emissiveIntensity: 1.55,
    });
    const lampShadeMat = mat(0xfff1cf, 0.4, 0.0, {
      emissive: 0xffcb6b,
      emissiveIntensity: 1.25,
    });
    const screenGlow = mat(0xc9dfff, 0.25, 0.1, {
      emissive: 0x7aa7ff,
      emissiveIntensity: 0.7,
    });

    // Helper for boxes
    const addBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      material: THREE.Material,
      x: number,
      y: number,
      z: number,
      castShadow = true,
      receiveShadow = true
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      parent.add(mesh);
      return mesh;
    };

    // --- Root Floating Group ---
    const roomGroup = new THREE.Group();
    roomGroup.position.y = -0.15;
    scene.add(roomGroup);

    const W = 3.8;
    const D = 3.4;
    const H = 2.9;
    const wallT = 0.14;

    // 1. Base Slab & Wood Floor
    addBox(roomGroup, W + 0.16, 0.22, D + 0.16, baseSlate, 0, -0.19, 0, true, true);
    addBox(roomGroup, W, 0.08, D, woodOak, 0, -0.04, 0, false, true);

    // Subtle wooden plank strips for warm tactile look
    const plankCount = 8;
    const plankDepth = D / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const shade = i % 2 === 0 ? woodLight : woodOak;
      const plank = addBox(
        roomGroup,
        W - 0.02,
        0.012,
        plankDepth - 0.025,
        shade,
        0,
        0.004,
        -D / 2 + plankDepth * (i + 0.5),
        false,
        true
      );
      plank.receiveShadow = true;
    }

    // 2. Cutaway Walls (Back & Left) + dark outer shell + baseboards
    // Back wall (z = -D/2)
    addBox(roomGroup, W + wallT, H, wallT, wallCream, -wallT / 2, H / 2, -D / 2 - wallT / 2, true, true);
    addBox(roomGroup, W + wallT + 0.02, H + 0.02, 0.04, wallOuter, -wallT / 2, H / 2, -D / 2 - wallT - 0.02, false, false);
    // Left wall (x = -W/2)
    addBox(roomGroup, wallT, H, D, wallCream, -W / 2 - wallT / 2, H / 2, 0, true, true);
    addBox(roomGroup, 0.04, H + 0.02, D + 0.02, wallOuter, -W / 2 - wallT - 0.02, H / 2, 0, false, false);

    // Baseboards (wooden trim)
    addBox(roomGroup, W, 0.1, 0.03, woodDark, 0, 0.05, -D / 2 + 0.015, false, true);
    addBox(roomGroup, 0.03, 0.1, D, woodDark, -W / 2 + 0.015, 0.05, 0, false, true);

    // 3. Glowing Warm Window on Back Wall (right side above desk)
    const winX = 0.92;
    const winY = 1.62;
    const winW = 1.24;
    const winH = 1.12;
    const winZ = -D / 2 + 0.02;

    addBox(roomGroup, winW, winH, 0.03, windowGlow, winX, winY, winZ, false, false);
    // Outer frame
    addBox(roomGroup, winW + 0.14, 0.08, 0.08, woodDark, winX, winY + winH / 2 + 0.02, winZ + 0.01);
    addBox(roomGroup, winW + 0.18, 0.09, 0.13, woodDark, winX, winY - winH / 2 - 0.02, winZ + 0.035);
    addBox(roomGroup, 0.08, winH + 0.08, 0.08, woodDark, winX - winW / 2 - 0.02, winY, winZ + 0.01);
    addBox(roomGroup, 0.08, winH + 0.08, 0.08, woodDark, winX + winW / 2 + 0.02, winY, winZ + 0.01);
    // Mullions
    addBox(roomGroup, 0.04, winH, 0.05, woodDark, winX, winY, winZ + 0.015);
    addBox(roomGroup, winW, 0.04, 0.05, woodDark, winX, winY, winZ + 0.015);

    // Subtle warm window spill on floor
    const spillMat = new THREE.MeshBasicMaterial({
      color: 0xffd27f,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    });
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.35), spillMat);
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(winX + 0.05, 0.014, -D / 2 + 0.92);
    roomGroup.add(spill);

    // 4. Mezzanine Loft Deck (Gác lửng)
    const loftW = 1.92;
    const loftD = 1.72;
    const loftY = 1.46;
    const loftT = 0.1;
    const loftCX = -W / 2 + loftW / 2;
    const loftCZ = -D / 2 + loftD / 2;

    addBox(roomGroup, loftW, loftT, loftD, woodOak, loftCX, loftY - loftT / 2, loftCZ);
    // Dark steel edge fascia
    addBox(roomGroup, loftW + 0.02, 0.09, 0.04, metalBlack, loftCX, loftY - loftT / 2, loftCZ + loftD / 2);
    addBox(roomGroup, 0.04, 0.09, loftD + 0.02, metalBlack, loftCX + loftW / 2, loftY - loftT / 2, loftCZ);
    // Vertical steel support post at front-right corner
    addBox(roomGroup, 0.075, loftY - loftT, 0.075, metalBlack, loftCX + loftW / 2 - 0.04, (loftY - loftT) / 2, loftCZ + loftD / 2 - 0.04);

    // Slender Loft Railings (front edge + partial right edge leaving stair landing)
    const railH = 0.56;
    const railY = loftY + railH;
    // Front railing
    addBox(roomGroup, loftW - 0.06, 0.035, 0.035, metalBlack, loftCX - 0.02, railY, loftCZ + loftD / 2 - 0.02);
    const frontPosts = 6;
    for (let i = 0; i <= frontPosts; i++) {
      const px = -W / 2 + 0.08 + ((loftW - 0.14) / frontPosts) * i;
      addBox(roomGroup, 0.022, railH, 0.022, metalBlack, px, loftY + railH / 2, loftCZ + loftD / 2 - 0.02);
    }
    // Right partial railing (back half)
    const sideRailLen = 0.92;
    const sideRailZStart = -D / 2 + 0.06;
    addBox(roomGroup, 0.035, 0.035, sideRailLen, metalBlack, loftCX + loftW / 2 - 0.02, railY, sideRailZStart + sideRailLen / 2);
    for (let i = 0; i <= 3; i++) {
      const pz = sideRailZStart + (sideRailLen / 3) * i;
      addBox(roomGroup, 0.022, railH, 0.022, metalBlack, loftCX + loftW / 2 - 0.02, loftY + railH / 2, pz);
    }

    // 5. Staircase ascending from right open side onto the loft landing
    const stepCount = 7;
    const stairStartX = 1.15;
    const stairEndX = loftCX + loftW / 2 + 0.02;
    const stairZ = -0.32;
    const stairW = 0.54;
    for (let i = 0; i < stepCount; i++) {
      const t = (i + 1) / stepCount;
      const sx = stairStartX + (stairEndX - stairStartX) * t;
      const sy = (loftY / stepCount) * (i + 0.7);
      addBox(roomGroup, 0.22, 0.045, stairW, woodLight, sx, sy, stairZ);
      // Small riser support bar
      if (i % 2 === 1) {
        addBox(roomGroup, 0.03, sy, 0.03, metalBlack, sx, sy / 2, stairZ - stairW / 2 + 0.05);
      }
    }
    // Angled steel stringers
    const dx = stairEndX - stairStartX;
    const dy = loftY - 0.08;
    const stringerLen = Math.hypot(dx, dy);
    const stringerAngle = Math.atan2(dy, -dx);
    for (const zOff of [-stairW / 2 + 0.05, stairW / 2 - 0.05]) {
      const stringer = new THREE.Mesh(
        new THREE.BoxGeometry(stringerLen, 0.045, 0.04),
        metalBlack
      );
      stringer.position.set(
        (stairStartX + stairEndX) / 2,
        dy / 2 + 0.02,
        stairZ + zOff
      );
      stringer.rotation.z = -stringerAngle;
      stringer.castShadow = true;
      roomGroup.add(stringer);
    }

    // 6. Loft Furniture: Bed + Nightstand + Glowing Bedside Lamp
    const bedX = -1.16;
    const bedZ = -0.96;
    // Wooden bed frame
    addBox(roomGroup, 1.08, 0.14, 1.24, woodDark, bedX, loftY + 0.07, bedZ);
    // Mattress
    addBox(roomGroup, 1.0, 0.15, 1.16, fabricCream, bedX, loftY + 0.215, bedZ);
    // Folded blanket
    addBox(roomGroup, 1.02, 0.165, 0.64, blanketSlate, bedX, loftY + 0.225, bedZ + 0.27);
    // Pillows
    addBox(roomGroup, 0.4, 0.09, 0.26, pillowWarm, bedX - 0.22, loftY + 0.32, bedZ - 0.36);
    addBox(roomGroup, 0.4, 0.09, 0.26, pillowWarm, bedX + 0.22, loftY + 0.32, bedZ - 0.36);

    // Nightstand
    const nsX = -0.34;
    const nsZ = -1.32;
    addBox(roomGroup, 0.34, 0.34, 0.32, woodDark, nsX, loftY + 0.17, nsZ);
    addBox(roomGroup, 0.26, 0.02, 0.02, metalSilver, nsX, loftY + 0.22, nsZ + 0.17);
    // Bedside Lamp
    const lampBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.07, 0.04, 14),
      metalBlack
    );
    lampBase.position.set(nsX, loftY + 0.36, nsZ);
    roomGroup.add(lampBase);
    const lampStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.16, 10),
      metalSilver
    );
    lampStem.position.set(nsX, loftY + 0.45, nsZ);
    roomGroup.add(lampStem);
    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.1, 0.14, 16),
      lampShadeMat
    );
    lampShade.position.set(nsX, loftY + 0.56, nsZ);
    roomGroup.add(lampShade);

    // Minimal framed wall art above loft bed
    addBox(roomGroup, 0.04, 0.46, 0.58, metalBlack, -W / 2 + 0.025, loftY + 0.85, -0.96);
    addBox(roomGroup, 0.05, 0.38, 0.5, fabricCream, -W / 2 + 0.03, loftY + 0.85, -0.96, false, false);
    addBox(roomGroup, 0.055, 0.14, 0.24, woodOak, -W / 2 + 0.032, loftY + 0.78, -0.99, false, false);

    // 7. Ground Floor: Mini Kitchenette (under loft, along back wall)
    const kitX = -0.95;
    const kitZ = -1.36;
    const kitW = 1.46;
    addBox(roomGroup, kitW, 0.68, 0.52, cabinetMat, kitX, 0.34, kitZ);
    addBox(roomGroup, kitW + 0.04, 0.05, 0.56, counterTop, kitX, 0.705, kitZ + 0.01);
    // Sink basin + faucet
    addBox(roomGroup, 0.38, 0.02, 0.3, metalSilver, kitX - 0.32, 0.735, kitZ + 0.01);
    addBox(roomGroup, 0.03, 0.2, 0.03, metalSilver, kitX - 0.32, 0.83, kitZ - 0.14);
    addBox(roomGroup, 0.03, 0.03, 0.12, metalSilver, kitX - 0.32, 0.92, kitZ - 0.08);
    // Mini microwave / stove box
    addBox(roomGroup, 0.36, 0.22, 0.26, metalBlack, kitX + 0.36, 0.84, kitZ - 0.05);
    addBox(roomGroup, 0.22, 0.14, 0.02, screenGlow, kitX + 0.32, 0.84, kitZ + 0.085, false, false);
    // Upper floating shelf under loft
    addBox(roomGroup, 1.15, 0.04, 0.2, woodLight, kitX + 0.05, 1.14, -D / 2 + 0.14);
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.04, 0.085, 12),
      fabricCream
    );
    mug.position.set(kitX - 0.25, 1.2, -D / 2 + 0.15);
    roomGroup.add(mug);

    // 8. Ground Floor: Wardrobe (under loft, along left wall)
    const wardX = -W / 2 + 0.28;
    const wardZ = -0.44;
    addBox(roomGroup, 0.48, 1.26, 0.86, mat(0xd8cfc2, 0.7, 0.02), wardX, 0.63, wardZ);
    addBox(roomGroup, 0.015, 1.16, 0.015, wallOuter, wardX + 0.242, 0.63, wardZ, false, false);
    addBox(roomGroup, 0.025, 0.22, 0.02, metalBlack, wardX + 0.255, 0.68, wardZ - 0.06);
    addBox(roomGroup, 0.025, 0.22, 0.02, metalBlack, wardX + 0.255, 0.68, wardZ + 0.06);

    // 9. Ground Floor: Study Desk + Chair + Open Laptop (by the sunlit window)
    const deskX = 0.96;
    const deskZ = -1.24;
    const deskY = 0.68;
    addBox(roomGroup, 1.12, 0.055, 0.56, woodLight, deskX, deskY, deskZ);
    // Metal legs
    for (const lx of [-0.5, 0.5]) {
      for (const lz of [-0.22, 0.22]) {
        addBox(roomGroup, 0.04, deskY, 0.04, metalBlack, deskX + lx, deskY / 2, deskZ + lz);
      }
    }
    // Open Laptop
    addBox(roomGroup, 0.34, 0.02, 0.24, metalSilver, deskX - 0.12, deskY + 0.038, deskZ + 0.04);
    const laptopScreen = addBox(roomGroup, 0.34, 0.22, 0.018, metalBlack, deskX - 0.12, deskY + 0.145, deskZ - 0.08);
    laptopScreen.rotation.x = -0.22;
    const display = addBox(roomGroup, 0.3, 0.18, 0.008, screenGlow, deskX - 0.12, deskY + 0.145, deskZ - 0.069, false, false);
    display.rotation.x = -0.22;
    // Small stacked books
    addBox(roomGroup, 0.22, 0.04, 0.16, blanketSlate, deskX + 0.3, deskY + 0.048, deskZ - 0.04);
    addBox(roomGroup, 0.18, 0.035, 0.14, pillowWarm, deskX + 0.29, deskY + 0.086, deskZ - 0.03);

    // Desk Chair
    const chX = deskX - 0.06;
    const chZ = deskZ + 0.44;
    addBox(roomGroup, 0.38, 0.045, 0.36, cabinetMat, chX, 0.42, chZ);
    addBox(roomGroup, 0.38, 0.32, 0.045, cabinetMat, chX, 0.6, chZ + 0.16);
    for (const cx of [-0.15, 0.15]) {
      for (const cz of [-0.14, 0.14]) {
        addBox(roomGroup, 0.03, 0.42, 0.03, woodDark, chX + cx, 0.21, chZ + cz);
      }
    }

    // 10. Woven Rug in foreground
    addBox(roomGroup, 1.75, 0.018, 1.15, rugMat, 0.05, 0.018, 0.78, false, true);

    // 11. Ceramic Potted Plant (front-right corner)
    const plantX = 1.38;
    const plantZ = 1.02;
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.14, 0.32, 16),
      potMat
    );
    pot.position.set(plantX, 0.16, plantZ);
    pot.castShadow = true;
    pot.receiveShadow = true;
    roomGroup.add(pot);

    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175, 0.175, 0.02, 16),
      soilMat
    );
    soil.position.set(plantX, 0.31, plantZ);
    roomGroup.add(soil);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.03, 0.52, 8),
      woodDark
    );
    stem.position.set(plantX, 0.52, plantZ);
    roomGroup.add(stem);

    const foliageSpecs: [number, number, number, number, THREE.Material][] = [
      [0, 0.82, 0, 0.2, leafDark],
      [0.14, 0.72, 0.08, 0.16, leafMid],
      [-0.14, 0.7, -0.06, 0.15, leafMid],
      [0.05, 0.96, -0.06, 0.14, leafLight],
      [-0.08, 0.86, 0.12, 0.13, leafLight],
    ];
    for (const [fx, fy, fz, fr, fmat] of foliageSpecs) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(fr, 0), fmat);
      puff.position.set(plantX + fx, fy, plantZ + fz);
      puff.castShadow = true;
      puff.receiveShadow = true;
      roomGroup.add(puff);
    }

    // --- Lighting ---
    const ambient = new THREE.AmbientLight(0xdce2f0, 0.58);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xfff4df, 0x222633, 0.52);
    scene.add(hemi);

    // Key Directional Light (warm daylight from window angle)
    const keyLight = new THREE.DirectionalLight(0xffe6ba, 1.55);
    keyLight.position.set(3.2, 6.4, 2.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    const d = 3.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0012;
    scene.add(keyLight);

    // Cool subtle rim light from back-left to pop against dark #0F1115 hero bg
    const rimLight = new THREE.DirectionalLight(0x9fb8ff, 0.55);
    rimLight.position.set(-5.5, 4.0, -3.5);
    scene.add(rimLight);

    // Warm Window PointLight shining into room
    const windowLight = new THREE.PointLight(0xffcb73, 4.2, 7.5, 1.6);
    windowLight.position.set(winX, winY - 0.1, -D / 2 + 0.55);
    roomGroup.add(windowLight);

    // Soft bedside lamp warm glow
    const lampLight = new THREE.PointLight(0xffcf77, 1.8, 3.8, 1.8);
    lampLight.position.set(nsX, loftY + 0.58, nsZ + 0.08);
    roomGroup.add(lampLight);

    // --- Pointer Parallax & Floating Animation ---
    let targetRotX = 0;
    let targetRotY = 0;
    let currentRotX = 0;
    let currentRotY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const target = pointerTargetRef?.current ?? container;
      const rect = target.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetRotY = THREE.MathUtils.clamp(nx, -1, 1) * 0.22;
      targetRotX = THREE.MathUtils.clamp(ny, -1, 1) * 0.09;
    };

    const handleMouseLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    const eventTarget: HTMLElement = pointerTargetRef?.current ?? container;
    eventTarget.addEventListener("mousemove", handleMouseMove, { passive: true });
    eventTarget.addEventListener("mouseleave", handleMouseLeave, { passive: true });

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = entry.contentRect.width;
      const nextH = entry.contentRect.height;
      if (nextW <= 0 || nextH <= 0) return;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(nextW, nextH);
    });
    resizeObserver.observe(container);

    // Render loop
    const startTime = performance.now();
    let rafId = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = (now - startTime) * 0.001;

      // Gentle vertical floating motion
      roomGroup.position.y = -0.15 + Math.sin(elapsed * 1.15) * 0.085;

      // Smooth parallax rotation via lerp
      currentRotY += (targetRotY - currentRotY) * 0.06;
      currentRotX += (targetRotX - currentRotX) * 0.06;
      roomGroup.rotation.y = currentRotY + Math.sin(elapsed * 0.45) * 0.04;
      roomGroup.rotation.x = currentRotX;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    // --- Cleanup ---
    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      eventTarget.removeEventListener("mousemove", handleMouseMove);
      eventTarget.removeEventListener("mouseleave", handleMouseLeave);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [pointerTargetRef]);

  return (
    <div
      ref={containerRef}
      className={`h-full w-full select-none ${className}`}
      aria-hidden="true"
    />
  );
}
