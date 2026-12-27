import * as THREE from "./assets/vendor/three.module.js";

/**
 * ONLY — Smoky Architectural Three.js 3D Lines & Nodes Flowing Background
 * Visually demonstrates how multiple input combinations flow through the
 * 797-byte formally proven WASM core into verified settlements, CFO queues,
 * ERP reconciliation locks, or fail-closed exploit deflections.
 */

export const FLOW_SCENARIOS = [
  {
    id: "permit",
    label: "1. Verified Settlement",
    verdict: "PERMIT · R = 0.000000",
    tone: "sage",
    colorHex: 0x67a98c,
    summary: "Storefronts + AI/MCP quotes pass all 5 bitvector laws in 8.60 ns → Live Settlement + SHA-256 Auditor Packet.",
    inNodes: [0, 3],
    outNodes: [0, 3],
    deflect: false,
  },
  {
    id: "deny",
    label: "2. Rogue AI Exploit Blocked",
    verdict: "DENY · FAIL-CLOSED",
    tone: "clay",
    colorHex: 0xc57178,
    summary: "Prompt-injected 95%-off / 200% coupon hits the 797-byte WASM lattice and deflects fail-closed — 0 packets reach checkout.",
    inNodes: [3],
    outNodes: [3],
    deflect: true,
  },
  {
    id: "escalate",
    label: "3. Messy RFQ → CFO Queue",
    verdict: "ESCALATE · AWAITING_HUMAN",
    tone: "sand",
    colorHex: 0xc5a065,
    summary: "Unstructured Email / CSV RFQ verifies clean math over $2,500 cap → routes to native Draft Order for 1-click CFO sign-off.",
    inNodes: [2],
    outNodes: [1, 3],
    deflect: false,
  },
  {
    id: "drift",
    label: "4. ERP Shadow-Drift Lock",
    verdict: "LOCKED · PENDING_RECONCILIATION",
    tone: "sand",
    colorHex: 0xc5a065,
    summary: "SAP/NetSuite price or tax snapshot diverges from storefront → 797-byte core locks affected SKUs before bad invoices fire.",
    inNodes: [0, 1],
    outNodes: [2, 3],
    deflect: false,
  },
];

const LEFT_META = [
  { title: "Storefronts", sub: "Medusa · Vendure · Rust" },
  { title: "ERP & Tax", sub: "SAP · NetSuite · Odoo" },
  { title: "Email / CSV RFQs", sub: "Unstructured B2B" },
  { title: "AI Agents & MCP", sub: "Buying Bots · Support AI" },
];

const RIGHT_META = [
  { title: "Live Settlement", sub: "R = 0.0 Verified" },
  { title: "CFO Draft Queue", sub: "AWAITING_HUMAN" },
  { title: "ERP Drift Lock", sub: "PENDING_RECONCILIATION" },
  { title: "Auditor Packet", sub: "EU AI Act · SOC 2" },
];

export function initOnlyFlowBackground({
  canvas,
  labelsLayer,
  onScenarioChange,
}) {
  if (!canvas) return null;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0c0c0e, 0.036);

  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 100);
  camera.position.set(-1.3, 0.4, 15.8);

  // Subtle architectural lighting
  scene.add(new THREE.AmbientLight(0xd4d4dc, 0.55));
  const keyLight = new THREE.PointLight(0x9fd0b9, 1.8, 35);
  keyLight.position.set(2.5, 4, 8);
  scene.add(keyLight);

  // Root group shifted slightly right so left hero typography breathes cleanly
  const root = new THREE.Group();
  root.position.set(2.35, -0.15, 0);
  scene.add(root);

  // Smoky subtle background particle field
  const dustCount = 160;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 26;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 12 - 3;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0x626270,
    size: 0.055,
    transparent: true,
    opacity: 0.34,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // Architectural coordinates — compact enough to frame all 9 nodes cleanly from 1280px to 1920px+
  const leftPositions = [
    new THREE.Vector3(-5.1, 2.55, -0.5),
    new THREE.Vector3(-5.35, 0.85, 0.45),
    new THREE.Vector3(-5.35, -0.85, -0.3),
    new THREE.Vector3(-5.1, -2.55, 0.45),
  ];
  const centerPos = new THREE.Vector3(0, 0, 0);
  const rightPositions = [
    new THREE.Vector3(5.1, 2.55, 0.45),
    new THREE.Vector3(5.35, 0.85, -0.4),
    new THREE.Vector3(5.35, -0.85, 0.4),
    new THREE.Vector3(5.1, -2.55, -0.45),
  ];

  // Soft procedural radial glow texture (zero external image dependencies)
  function createGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0.0, "rgba(255,255,255,1)");
    g.addColorStop(0.22, "rgba(255,255,255,0.65)");
    g.addColorStop(0.55, "rgba(255,255,255,0.16)");
    g.addColorStop(1.0, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }
  const glowTex = createGlowTexture();

  // Center 797-Byte WASM Core Sculpture:
  // Outer Translucent Geodesic Sphere -> Precision Glass Cube -> Glowing 8-Bit Byte Nucleus
  const coreGroup = new THREE.Group();
  coreGroup.position.copy(centerPos);
  root.add(coreGroup);

  // 1. Outer Translucent Geodesic Sphere
  const outerWireMat = new THREE.MeshBasicMaterial({
    color: 0x67a98c,
    wireframe: true,
    transparent: true,
    opacity: 0.24,
  });
  const coreOuter = new THREE.Mesh(new THREE.IcosahedronGeometry(1.42, 2), outerWireMat);
  coreGroup.add(coreOuter);

  const sphereShellMat = new THREE.MeshBasicMaterial({
    color: 0x67a98c,
    transparent: true,
    opacity: 0.055,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sphereShell = new THREE.Mesh(new THREE.SphereGeometry(1.4, 28, 20), sphereShellMat);
  coreGroup.add(sphereShell);

  // 2. Inner Precision Rotating Glass Cube (Edges + Faint Translucent Faces)
  const cubeGroup = new THREE.Group();
  coreGroup.add(cubeGroup);

  const cubeBoxGeo = new THREE.BoxGeometry(1.18, 1.18, 1.18);
  const cubeFaceMat = new THREE.MeshBasicMaterial({
    color: 0x67a98c,
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cubeFaces = new THREE.Mesh(cubeBoxGeo, cubeFaceMat);
  cubeGroup.add(cubeFaces);

  const cubeEdgeMat = new THREE.LineBasicMaterial({
    color: 0xa9d5c0,
    transparent: true,
    opacity: 0.72,
  });
  const cubeEdges = new THREE.LineSegments(new THREE.EdgesGeometry(cubeBoxGeo), cubeEdgeMat);
  cubeGroup.add(cubeEdges);

  // 3. Glowing 8-Bit "Byte" Nucleus (2x2x2 Luminous Bit Spheres + Additive Radial Core Glow)
  const byteGroup = new THREE.Group();
  cubeGroup.add(byteGroup);

  const bitGeo = new THREE.SphereGeometry(0.082, 12, 12);
  const bitMat = new THREE.MeshBasicMaterial({
    color: 0xe6f6ee,
    transparent: true,
    opacity: 0.96,
  });
  const bitHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x67a98c,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const byteBits = [];
  const off = 0.21;
  for (const bx of [-off, off]) {
    for (const by of [-off, off]) {
      for (const bz of [-off, off]) {
        const b = new THREE.Mesh(bitGeo, bitMat);
        b.position.set(bx, by, bz);
        const halo = new THREE.Sprite(bitHaloMat);
        halo.scale.set(0.42, 0.42, 1);
        b.add(halo);
        byteGroup.add(b);
        byteBits.push(b);
      }
    }
  }
  // Fine inner byte lattice edges connecting the 8 bits
  const byteEdgeMat = new THREE.LineBasicMaterial({
    color: 0xb5d9c6,
    transparent: true,
    opacity: 0.55,
  });
  byteGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(off * 2, off * 2, off * 2)), byteEdgeMat));

  // Soft radiant smoky heart glow sprite
  const coreGlowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x67a98c,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreGlow = new THREE.Sprite(coreGlowMat);
  coreGlow.scale.set(2.45, 2.45, 1);
  coreGroup.add(coreGlow);

  // Precision orbital rings framing the sphere
  const ringMat1 = new THREE.MeshBasicMaterial({
    color: 0x9c9ca7,
    transparent: true,
    opacity: 0.24,
  });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.011, 8, 72), ringMat1);
  ring1.rotation.x = Math.PI * 0.36;
  coreGroup.add(ring1);

  const ringMat2 = new THREE.MeshBasicMaterial({
    color: 0x67a98c,
    transparent: true,
    opacity: 0.34,
  });
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.009, 8, 72), ringMat2);
  ring2.rotation.y = Math.PI * 0.3;
  ring2.rotation.x = -Math.PI * 0.22;
  coreGroup.add(ring2);

  // Helper: build crisp octahedral wireframe + inner dot node
  function createNodeMesh(pos) {
    const g = new THREE.Group();
    g.position.copy(pos);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x52525e,
      wireframe: true,
      transparent: true,
      opacity: 0.52,
    });
    const shell = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), wireMat);
    const dotMat = new THREE.MeshBasicMaterial({
      color: 0xa1a1ad,
      transparent: true,
      opacity: 0.85,
    });
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), dotMat);
    g.add(shell, inner);
    root.add(g);
    return { group: g, shell, wireMat, dotMat };
  }

  const leftNodes = leftPositions.map(createNodeMesh);
  const rightNodes = rightPositions.map(createNodeMesh);

  // Build 3D Cubic Bezier Curves (4 Left -> Center, 4 Center -> Right)
  function buildCurveLine(p0, p3, isLeft) {
    const midX = (p0.x + p3.x) * 0.5;
    const c1 = new THREE.Vector3(isLeft ? midX + 0.6 : midX - 0.6, p0.y * 0.82, p0.z * 0.7);
    const c2 = new THREE.Vector3(isLeft ? midX - 0.3 : midX + 0.3, p3.y * 0.82, p3.z * 0.7);
    const curve = new THREE.CubicBezierCurve3(p0, c1, c2, p3);
    const pts = curve.getPoints(56);
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: 0x2d2d36,
      transparent: true,
      opacity: 0.42,
    });
    const line = new THREE.Line(geo, mat);
    root.add(line);
    return { curve, line, mat };
  }

  const inLinks = leftPositions.map((p) => buildCurveLine(p, centerPos, true));
  const outLinks = rightPositions.map((p) => buildCurveLine(centerPos, p, false));

  // Subtle cross-mesh architectural hairlines between adjacent input/output nodes for depth
  const scaffoldMat = new THREE.LineBasicMaterial({
    color: 0x202027,
    transparent: true,
    opacity: 0.32,
  });
  for (let i = 0; i < 3; i++) {
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([leftPositions[i], leftPositions[i + 1]]), scaffoldMat));
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([rightPositions[i], rightPositions[i + 1]]), scaffoldMat));
  }

  // Flowing Luminous Sphere Messages (Pass Continuously THROUGH the Sphere, Cube & Glowing 8-Bit Byte!)
  const packetGeo = new THREE.SphereGeometry(0.11, 14, 14);
  const trailGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const packets = [];
  for (let i = 0; i < 18; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xeef8f2, transparent: true, opacity: 0.96 });
    const mesh = new THREE.Mesh(packetGeo, mat);
    const haloMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x67a98c,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(0.62, 0.62, 1);
    mesh.add(halo);

    const trailMat = new THREE.MeshBasicMaterial({ color: 0x67a98c, transparent: true, opacity: 0.38 });
    const trail = new THREE.Mesh(trailGeo, trailMat);
    mesh.visible = false;
    trail.visible = false;
    root.add(mesh, trail);
    packets.push({
      mesh,
      mat,
      halo,
      haloMat,
      trail,
      trailMat,
      slot: i,
      // Continuous progress u in [0, 2]: [0..1] enters from left into center byte, [1..2] exits through right
      u: (i / 18) * 2,
      speed: 0.34 + (i % 3) * 0.065,
    });
  }

  // Deflection Spark Pool (used in Scenario 2: Rogue AI Exploit Blocked)
  const sparks = [];
  const sparkGeo = new THREE.SphereGeometry(0.055, 6, 6);
  for (let i = 0; i < 18; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xc57178, transparent: true, opacity: 0 });
    const mesh = new THREE.Mesh(sparkGeo, mat);
    root.add(mesh);
    sparks.push({
      mesh,
      mat,
      vel: new THREE.Vector3(),
      life: 0,
      maxLife: 1,
    });
  }

  function spawnDeflection(origin) {
    const s = sparks.find((x) => x.life <= 0);
    if (!s) return;
    s.mesh.position.copy(origin);
    s.vel.set(
      -(1.6 + Math.random() * 2.2),
      (Math.random() - 0.5) * 2.6,
      (Math.random() - 0.5) * 2.2
    );
    s.life = 0.9 + Math.random() * 0.45;
    s.maxLife = s.life;
  }

  // Projected 2D Labels (minimalist, subtle, sharp)
  const labelEls = [];
  function makeLabel(text, sub, isCore = false) {
    if (!labelsLayer) return null;
    const el = document.createElement("div");
    el.className = isCore ? "flow-node-tag is-core" : "flow-node-tag";
    el.innerHTML = `<span class="t">${text}</span><span class="s">${sub}</span>`;
    labelsLayer.appendChild(el);
    return el;
  }

  leftPositions.forEach((p, idx) => {
    labelEls.push({ pos: p, el: makeLabel(LEFT_META[idx].title, LEFT_META[idx].sub), kind: "in", idx });
  });
  labelEls.push({
    pos: new THREE.Vector3(0, -1.62, 0),
    el: makeLabel("797-BYTE WASM CORE", "5/5 Laws · 0 Imports", true),
    kind: "core",
    idx: 0,
  });
  rightPositions.forEach((p, idx) => {
    labelEls.push({ pos: p, el: makeLabel(RIGHT_META[idx].title, RIGHT_META[idx].sub), kind: "out", idx });
  });

  // State & Scenario Switching + Smooth Damped 3D Camera Orbit & Zoom
  let activeIndex = 0;
  let autoCycle = true;
  let lastSwitchAt = performance.now();

  const CAM_PRESETS = {
    wide: { yaw: -0.16, pitch: 0.13, dist: 15.8, targetX: -3.65, targetY: -1.35 },
    iso: { yaw: -0.56, pitch: 0.34, dist: 12.8, targetX: -2.85, targetY: -1.15 },
    core: { yaw: 0.32, pitch: -0.10, dist: 6.6, targetX: -1.45, targetY: -0.55 },
  };

  let curCamPreset = "wide";
  let targetYaw = CAM_PRESETS.wide.yaw;
  let targetPitch = CAM_PRESETS.wide.pitch;
  let targetDist = CAM_PRESETS.wide.dist;
  let targetLookX = CAM_PRESETS.wide.targetX;
  let targetLookY = CAM_PRESETS.wide.targetY;

  let curYaw = targetYaw;
  let curPitch = targetPitch;
  let curDist = targetDist;
  let curLookX = targetLookX;
  let curLookY = targetLookY;

  let pointerHoverX = 0;
  let pointerHoverY = 0;
  let dragging = false;
  let lastDragX = 0;
  let lastDragY = 0;

  function setCameraPreset(name) {
    const p = CAM_PRESETS[name] || CAM_PRESETS.wide;
    curCamPreset = name;
    const narrowScale = width < 960 ? 1.24 : width < 1500 ? 1.08 : 1.0;
    targetYaw = p.yaw;
    targetPitch = p.pitch;
    targetDist = p.dist * narrowScale;
    targetLookX = width < 960 ? 0 : p.targetX;
    targetLookY = p.targetY;
  }

  function zoomBy(delta) {
    targetDist = Math.max(4.6, Math.min(24.0, targetDist + delta));
  }

  let corePulse = 0;

  function applyScenarioVisuals(index) {
    activeIndex = index;
    const sc = FLOW_SCENARIOS[activeIndex];
    const activeColor = new THREE.Color(sc.colorHex);
    const brightTint = activeColor.clone().lerp(new THREE.Color(0xffffff), 0.38);
    const dimLine = new THREE.Color(0x282830);
    const dimNode = new THREE.Color(0x464652);

    outerWireMat.color.copy(activeColor);
    sphereShellMat.color.copy(activeColor);
    cubeFaceMat.color.copy(activeColor);
    cubeEdgeMat.color.copy(brightTint);
    bitHaloMat.color.copy(activeColor);
    byteEdgeMat.color.copy(brightTint);
    coreGlowMat.color.copy(activeColor);
    ringMat2.color.copy(activeColor);
    keyLight.color.copy(activeColor);

    inLinks.forEach((lnk, i) => {
      const on = sc.inNodes.includes(i);
      lnk.mat.color.copy(on ? activeColor : dimLine);
      lnk.mat.opacity = on ? 0.72 : 0.24;
      leftNodes[i].wireMat.color.copy(on ? activeColor : dimNode);
      leftNodes[i].wireMat.opacity = on ? 0.92 : 0.38;
      leftNodes[i].dotMat.color.copy(on ? activeColor : new THREE.Color(0x7c7c88));
    });

    outLinks.forEach((lnk, i) => {
      const on = sc.outNodes.includes(i);
      const outColor = sc.deflect && i === 3 ? new THREE.Color(0x9c9ca7) : activeColor;
      lnk.mat.color.copy(on ? outColor : dimLine);
      lnk.mat.opacity = on ? 0.68 : 0.22;
      rightNodes[i].wireMat.color.copy(on ? outColor : dimNode);
      rightNodes[i].wireMat.opacity = on ? 0.92 : 0.36;
      rightNodes[i].dotMat.color.copy(on ? outColor : new THREE.Color(0x7c7c88));
    });

    labelEls.forEach((item) => {
      if (!item.el) return;
      if (item.kind === "core") {
        item.el.dataset.state = sc.tone;
      } else if (item.kind === "in") {
        item.el.dataset.active = sc.inNodes.includes(item.idx) ? "1" : "0";
        item.el.dataset.state = sc.inNodes.includes(item.idx) ? sc.tone : "";
      } else {
        item.el.dataset.active = sc.outNodes.includes(item.idx) ? "1" : "0";
        item.el.dataset.state = sc.outNodes.includes(item.idx) ? sc.tone : "";
      }
    });

    if (typeof onScenarioChange === "function") {
      onScenarioChange(sc, activeIndex, autoCycle);
    }
  }

  // Sizing
  let width = 1200;
  let height = 640;
  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    width = parent.clientWidth || 1200;
    height = parent.clientHeight || 640;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    root.position.x = width < 960 ? 0 : width < 1440 ? 1.85 : 2.35;
    root.position.y = width < 960 ? 0.6 : 1.05;
    root.scale.setScalar(width < 960 ? 0.64 : width < 1440 ? 0.68 : 0.76);
    setCameraPreset(curCamPreset);
  }

  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  const stage = canvas.parentElement || canvas;
  stage.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    stage.setPointerCapture?.(e.pointerId);
  });
  window.addEventListener("pointermove", (e) => {
    pointerHoverX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerHoverY = (e.clientY / window.innerHeight - 0.5) * 2;
    if (!dragging) return;
    const dx = e.clientX - lastDragX;
    const dy = e.clientY - lastDragY;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    targetYaw -= dx * 0.0065;
    targetPitch = Math.max(-0.75, Math.min(0.85, targetPitch + dy * 0.0055));
  });
  window.addEventListener("pointerup", () => {
    dragging = false;
  });
  stage.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && !e.altKey) return;
      e.preventDefault();
      zoomBy(e.deltaY > 0 ? 1.4 : -1.4);
    },
    { passive: false }
  );

  applyScenarioVisuals(0);

  const projVec = new THREE.Vector3();
  const lookAtVec = new THREE.Vector3();
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lastTs = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (autoCycle && !prefersReduced && now - lastSwitchAt > 6500) {
      lastSwitchAt = now;
      applyScenarioVisuals((activeIndex + 1) % FLOW_SCENARIOS.length);
    }

    const sc = FLOW_SCENARIOS[activeIndex];
    const activeColor = new THREE.Color(sc.colorHex);

    // Smoothly damp spherical camera orbit & zoom + serene breathing drift
    const driftYaw = prefersReduced || dragging ? 0 : Math.sin(now * 0.00028) * 0.11 + pointerHoverX * 0.09;
    const driftPitch = prefersReduced || dragging ? 0 : Math.cos(now * 0.00022) * 0.05 - pointerHoverY * 0.05;
    const damp = 1 - Math.exp(-dt * 4.5);
    curYaw += (targetYaw + driftYaw - curYaw) * damp;
    curPitch += (targetPitch + driftPitch - curPitch) * damp;
    curDist += (targetDist - curDist) * damp;
    curLookX += (targetLookX - curLookX) * damp;
    curLookY += (targetLookY - curLookY) * damp;

    const focusX = root.position.x + curLookX;
    const focusY = root.position.y + curLookY;
    camera.position.set(
      focusX + Math.sin(curYaw) * Math.cos(curPitch) * curDist,
      focusY + Math.sin(curPitch) * curDist,
      Math.cos(curYaw) * Math.cos(curPitch) * curDist
    );
    lookAtVec.set(focusX, focusY, 0);
    camera.lookAt(lookAtVec);

    if (!prefersReduced) {
      coreOuter.rotation.y += dt * 0.22;
      coreOuter.rotation.x += dt * 0.11;
      cubeGroup.rotation.y -= dt * 0.38;
      cubeGroup.rotation.x += dt * 0.21;
      byteGroup.rotation.y += dt * 0.72;
      byteGroup.rotation.z += dt * 0.34;
      ring1.rotation.z += dt * 0.22;
      ring2.rotation.z -= dt * 0.18;
      dust.rotation.y += dt * 0.015;

      // Gentle breathing + message-transit glow pulse on the 8-bit byte core
      corePulse = Math.max(0, corePulse - dt * 2.4);
      const breathe = 0.54 + Math.sin(now * 0.0024) * 0.08 + corePulse * 0.34;
      coreGlowMat.opacity = Math.min(0.95, breathe);
      const gScale = 2.35 + Math.sin(now * 0.0024) * 0.14 + corePulse * 0.55;
      coreGlow.scale.set(gScale, gScale, 1);
      bitHaloMat.opacity = Math.min(0.98, 0.62 + corePulse * 0.36);

      leftNodes.forEach((n, idx) => {
        n.shell.rotation.y += dt * (0.4 + idx * 0.05);
        n.shell.rotation.x += dt * 0.2;
      });
      rightNodes.forEach((n, idx) => {
        n.shell.rotation.y -= dt * (0.38 + idx * 0.05);
        n.shell.rotation.x += dt * 0.18;
      });
    }

    // Animate luminous sphere messages flowing continuously THROUGH the sphere, cube & glowing byte!
    packets.forEach((p) => {
      if (sc.inNodes.length === 0) {
        p.mesh.visible = false;
        p.trail.visible = false;
        return;
      }
      const inIdx = sc.inNodes[p.slot % sc.inNodes.length];
      const outIdx = sc.outNodes.length > 0 ? sc.outNodes[p.slot % sc.outNodes.length] : 3;
      const prevU = p.u;
      if (!prefersReduced) p.u += dt * p.speed;

      // In Exploit Deflected mode, rogue packets deflect off the cube wall at u = 0.80 (never enter the byte!)
      if (sc.deflect && p.slot % 3 !== 0) {
        if (p.u >= 0.80) {
          spawnDeflection(inLinks[inIdx].curve.getPoint(0.80));
          corePulse = Math.min(1, corePulse + 0.35);
          p.u = 0;
        }
        const curve = inLinks[inIdx].curve;
        p.mesh.position.copy(curve.getPoint(p.u));
        p.trail.position.copy(curve.getPoint(Math.max(0, p.u - 0.05)));
        p.haloMat.color.copy(activeColor);
        p.trailMat.color.copy(activeColor);
        p.halo.scale.set(0.58, 0.58, 1);
        p.mesh.visible = true;
        p.trail.visible = true;
        return;
      }

      if (p.u >= 2.0) p.u -= 2.0;

      // Pulse the glowing 8-bit byte nucleus as each sphere message transits right through it (u crosses 1.0)
      if (prevU < 1.0 && p.u >= 1.0) {
        corePulse = Math.min(1, corePulse + 0.45);
      }

      const inCore = Math.abs(p.u - 1.0) < 0.22;
      const haloSize = inCore ? 0.88 : 0.56;
      p.halo.scale.set(haloSize, haloSize, 1);

      if (p.u < 1.0) {
        const curve = inLinks[inIdx].curve;
        p.mesh.position.copy(curve.getPoint(p.u));
        p.trail.position.copy(curve.getPoint(Math.max(0, p.u - 0.05)));
        p.haloMat.color.copy(activeColor);
        p.trailMat.color.copy(activeColor);
      } else {
        const tOut = p.u - 1.0;
        const curve = outLinks[outIdx].curve;
        p.mesh.position.copy(curve.getPoint(tOut));
        p.trail.position.copy(curve.getPoint(Math.max(0, tOut - 0.05)));
        const outColor = sc.deflect && outIdx === 3 ? new THREE.Color(0x9c9ca7) : activeColor;
        p.haloMat.color.copy(outColor);
        p.trailMat.color.copy(outColor);
      }
      p.mesh.visible = true;
      p.trail.visible = true;
    });

    // Animate deflection sparks
    sparks.forEach((s) => {
      if (s.life > 0) {
        s.life -= dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.vel.multiplyScalar(0.95);
        s.mat.opacity = Math.max(0, (s.life / s.maxLife) * 0.88);
        s.mesh.visible = true;
      } else {
        s.mesh.visible = false;
      }
    });

    renderer.render(scene, camera);

    // Project 3D node positions to 2D crisp minimal labels
    if (labelsLayer) {
      root.updateMatrixWorld();
      labelEls.forEach((item) => {
        if (!item.el) return;
        projVec.copy(item.pos).applyMatrix4(root.matrixWorld).project(camera);
        const x = (projVec.x * 0.5 + 0.5) * width;
        const y = (-projVec.y * 0.5 + 0.5) * height;
        const onScreen = projVec.z < 1 && x > 40 && x < width - 40 && y > 24 && y < height - 24;
        item.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -145%)`;
        item.el.style.visibility = onScreen ? "visible" : "hidden";
      });
    }
  }

  requestAnimationFrame(animate);

  return {
    setScenario(idx, userSelected = true) {
      if (userSelected) autoCycle = false;
      lastSwitchAt = performance.now();
      applyScenarioVisuals(idx);
    },
    toggleAuto() {
      autoCycle = !autoCycle;
      lastSwitchAt = performance.now();
      if (typeof onScenarioChange === "function") {
        onScenarioChange(FLOW_SCENARIOS[activeIndex], activeIndex, autoCycle);
      }
      return autoCycle;
    },
    setCameraPreset,
    zoomBy,
  };
}
