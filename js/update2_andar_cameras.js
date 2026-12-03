(function () {
  "use strict";

  if (window.TheRunUpdate2 && window.TheRunUpdate2.__loaded) {
    return;
  }

  const FLOOR_Y = 6.4;
  const CEIL_Y = 12.6;
  const ROOM_H = CEIL_Y - FLOOR_Y;
  const STAIR_Z_START = 6.0;
  const STAIR_Z_END = -2.0;
  const PLAYER_R = 0.55;

  const WALKABLE_ZONES = [
    { minX: -5.0 + PLAYER_R, maxX: 5.0 - PLAYER_R, minZ: 6.0, maxZ: 17.0 - PLAYER_R },
    { minX: -2.4 + PLAYER_R, maxX: 2.4 - PLAYER_R, minZ: -2.0, maxZ: 6.0 },
    { minX: -3.2 + PLAYER_R, maxX: 3.2 - PLAYER_R, minZ: -22.0 + PLAYER_R, maxZ: -2.0 },
    { minX: -14.0 + PLAYER_R, maxX: 14.0 - PLAYER_R, minZ: -13.5 + PLAYER_R, maxZ: -8.5 - PLAYER_R },
    { minX: -14.0 + PLAYER_R, maxX: -4.2 - PLAYER_R, minZ: -8.5 + PLAYER_R, maxZ: 1.5 - PLAYER_R },
    { minX: -9.8 + PLAYER_R, maxX: -7.2 - PLAYER_R, minZ: -9.3, maxZ: -7.7 },
    { minX: 4.2 + PLAYER_R, maxX: 14.0 - PLAYER_R, minZ: -8.5 + PLAYER_R, maxZ: 1.5 - PLAYER_R },
    { minX: 7.2 + PLAYER_R, maxX: 9.8 - PLAYER_R, minZ: -9.3, maxZ: -7.7 },
    { minX: -14.0 + PLAYER_R, maxX: -4.2 - PLAYER_R, minZ: -22.0 + PLAYER_R, maxZ: -13.5 - PLAYER_R },
    { minX: -9.8 + PLAYER_R, maxX: -7.2 - PLAYER_R, minZ: -14.3, maxZ: -12.7 },
    { minX: 4.2 + PLAYER_R, maxX: 14.0 - PLAYER_R, minZ: -22.0 + PLAYER_R, maxZ: -13.5 - PLAYER_R },
    { minX: 7.2 + PLAYER_R, maxX: 9.8 - PLAYER_R, minZ: -14.3, maxZ: -12.7 }
  ];

  const OBSTACLES = [
    { minX: -13.4, maxX: -10.2, minZ: -5.8, maxZ: -1.2, floor: 2 },
    { minX: -13.8, maxX: -12.2, minZ: -0.8, maxZ: 1.2, floor: 2 },
    { minX: 9.2, maxX: 13.6, minZ: -4.8, maxZ: -1.4, floor: 2 },
    { minX: 12.2, maxX: 13.7, minZ: -1.1, maxZ: 1.1, floor: 2 },
    { minX: 4.5, maxX: 6.2, minZ: -2.0, maxZ: 1.1, floor: 2 },
    { minX: -13.5, maxX: -9.8, minZ: -19.8, maxZ: -17.4, floor: 2 },
    { minX: -13.8, maxX: -12.6, minZ: -21.6, maxZ: -14.5, floor: 2 },
    { minX: -5.6, maxX: -4.4, minZ: -21.6, maxZ: -16.2, floor: 2 },
    { minX: 9.8, maxX: 13.6, minZ: -21.4, maxZ: -18.0, floor: 2 },
    { minX: 4.6, maxX: 6.4, minZ: -21.4, maxZ: -19.2, floor: 2 },
    { minX: -4.7, maxX: -3.2, minZ: 10.5, maxZ: 13.5, floor: 0 }
  ];

  const CAM_DEFS = [
    {
      id: "CAM-01",
      name: "CORREDOR SUPERIOR",
      pos: [2.65, CEIL_Y - 0.75, -21.1],
      lookAt: [0.0, FLOOR_Y + 1.8, -3.5],
      panAmp: 0.22,
      panSpeed: 0.35
    },
    {
      id: "CAM-02",
      name: "QUARTO PRINCIPAL",
      pos: [13.2, CEIL_Y - 0.75, 0.8],
      lookAt: [8.0, FLOOR_Y + 1.6, -7.2],
      panAmp: 0.16,
      panSpeed: 0.28
    },
    {
      id: "CAM-03",
      name: "ARQUIVO / ESCRITÓRIO",
      pos: [-13.2, CEIL_Y - 0.75, -21.1],
      lookAt: [-7.8, FLOOR_Y + 1.6, -14.0],
      panAmp: 0.18,
      panSpeed: 0.31
    },
    {
      id: "CAM-04",
      name: "SALA DE SEGURANÇA",
      pos: [-4.8, CEIL_Y - 0.75, 0.85],
      lookAt: [-11.5, FLOOR_Y + 2.1, -3.5],
      panAmp: 0.1,
      panSpeed: 0.22
    }
  ];

  const ANOMALY_SPOTS = [
    { camIndex: 0, pos: [0.0, FLOOR_Y, -11.5], rotY: 0, label: "Movimento detectado no Corredor Superior" },
    { camIndex: 0, pos: [-0.8, FLOOR_Y, -4.8], rotY: 0.3, label: "Silhueta próxima ao topo da escada" },
    { camIndex: 1, pos: [8.5, FLOOR_Y, -6.2], rotY: 2.6, label: "Presença no Quarto Principal" },
    { camIndex: 2, pos: [-8.2, FLOOR_Y, -15.4], rotY: -0.7, label: "Intruso no Arquivo / Escritório" },
    { camIndex: 3, pos: [-7.6, FLOOR_Y, -3.4], rotY: -1.57, label: "ALERTA: Entidade atrás do operador" }
  ];

  const state = {
    active: false,
    builtWorldGroup: null,
    rootGroup: null,
    cctvOpen: false,
    activeCamIndex: 0,
    roundRobinIdx: 0,
    cameras: [],
    renderTargets: [],
    monitorMats: [],
    ledMeshes: [],
    flickerLights: [],
    anomalyEntity: null,
    anomalyActive: false,
    anomalyCamIndex: -1,
    anomalyTimer: 0,
    anomalyNextTrigger: 10,
    glitchTimer: 0,
    glitchDuration: 0,
    nextGlitchIn: 6,
    lastValidX: 0,
    lastValidZ: 14.5,
    savedCorridorWidth: null,
    savedHeightNorm: null,
    savedHeightCrouch: null,
    previousEnv: null,
    rafId: null,
    lastFrameTime: 0,
    uiInjected: false,
    listenersBound: false,
    cctvOverlay: null,
    staticCanvas: null,
    staticCtx: null,
    btnTest2F: null,
    btnReturnPrev: null
  };

  function getFloorHeight(x, z) {
    if (Math.abs(x) <= 2.6 && z > STAIR_Z_END && z < STAIR_Z_START) {
      const t = (STAIR_Z_START - z) / (STAIR_Z_START - STAIR_Z_END);
      return FLOOR_Y * Math.max(0, Math.min(1, t));
    }
    if (Math.abs(x) <= 5.2 && z >= STAIR_Z_START) {
      return 0.0;
    }
    return FLOOR_Y;
  }

  function isPointWalkable(x, z) {
    let insideZone = false;
    for (let i = 0; i < WALKABLE_ZONES.length; i++) {
      const zRect = WALKABLE_ZONES[i];
      if (x >= zRect.minX && x <= zRect.maxX && z >= zRect.minZ && z <= zRect.maxZ) {
        insideZone = true;
        break;
      }
    }
    if (!insideZone) return false;

    const curFloor = getFloorHeight(x, z) > 3.2 ? 2 : 0;
    for (let i = 0; i < OBSTACLES.length; i++) {
      const ob = OBSTACLES[i];
      if (ob.floor !== curFloor) continue;
      if (
        x >= ob.minX - PLAYER_R &&
        x <= ob.maxX + PLAYER_R &&
        z >= ob.minZ - PLAYER_R &&
        z <= ob.maxZ + PLAYER_R
      ) {
        return false;
      }
    }
    return true;
  }

  function resolvePlayerCollision() {
    if (!state.active || typeof Player === "undefined" || typeof GameState === "undefined") return;
    if (GameState.debugNoclip) {
      state.lastValidX = Player.x;
      state.lastValidZ = Player.z;
    } else {
      const targetX = Player.x;
      const targetZ = Player.z;
      if (isPointWalkable(targetX, targetZ)) {
        state.lastValidX = targetX;
        state.lastValidZ = targetZ;
      } else if (isPointWalkable(targetX, state.lastValidZ)) {
        Player.z = state.lastValidZ;
        state.lastValidX = targetX;
      } else if (isPointWalkable(state.lastValidX, targetZ)) {
        Player.x = state.lastValidX;
        state.lastValidZ = targetZ;
      } else {
        Player.x = state.lastValidX;
        Player.z = state.lastValidZ;
      }
    }

    const baseNorm = state.savedHeightNorm !== null ? state.savedHeightNorm : 3.0;
    const baseCrouch = state.savedHeightCrouch !== null ? state.savedHeightCrouch : 1.8;
    const floorY = getFloorHeight(Player.x, Player.z);
    Player.heightNorm = baseNorm + floorY;
    Player.heightCrouch = baseCrouch + floorY;

    if (typeof playerRig !== "undefined" && playerRig) {
      playerRig.position.x = Player.x;
      playerRig.position.z = Player.z;
    }
  }

  function makeFallbackTexture(baseHex, lineHex) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 2;
    for (let i = 0; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createMaterials() {
    const wTex = typeof texWall !== "undefined" && texWall ? texWall : makeFallbackTexture("#1b1918", "#121010");
    const fTex = typeof texFloor !== "undefined" && texFloor ? texFloor : makeFallbackTexture("#1f1712", "#140e0a");
    const wdTex = typeof texWood !== "undefined" && texWood ? texWood : makeFallbackTexture("#2c1d13", "#1b110b");

    return {
      wall: new THREE.MeshStandardMaterial({ map: wTex, color: 0x6b645c, roughness: 0.92, metalness: 0.04 }),
      darkWall: new THREE.MeshStandardMaterial({ map: wTex, color: 0x3b3d42, roughness: 0.88, metalness: 0.1 }),
      floor: new THREE.MeshStandardMaterial({ map: fTex, color: 0x5c4a3c, roughness: 0.85, metalness: 0.05 }),
      ceil: new THREE.MeshStandardMaterial({ color: 0x111012, roughness: 0.95 }),
      wood: new THREE.MeshStandardMaterial({ map: wdTex, color: 0x6e4f38, roughness: 0.78, metalness: 0.05 }),
      darkWood: new THREE.MeshStandardMaterial({ map: wdTex, color: 0x332218, roughness: 0.8, metalness: 0.08 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.42, metalness: 0.78 }),
      darkMetal: new THREE.MeshStandardMaterial({ color: 0x111417, roughness: 0.35, metalness: 0.85 }),
      carpet: new THREE.MeshStandardMaterial({ color: 0x381214, roughness: 0.95 }),
      fabric: new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.92 }),
      paper: new THREE.MeshBasicMaterial({ color: 0xdccfb8, side: THREE.DoubleSide }),
      ledGreen: new THREE.MeshBasicMaterial({ color: 0x1eff8e }),
      ledRed: new THREE.MeshBasicMaterial({ color: 0xff2222 }),
      ledAmber: new THREE.MeshBasicMaterial({ color: 0xffaa22 }),
      bulbWarm: new THREE.MeshBasicMaterial({ color: 0xffd7a1 }),
      bulbRed: new THREE.MeshBasicMaterial({ color: 0xff2a1a }),
      brass: new THREE.MeshStandardMaterial({ color: 0xa68536, roughness: 0.3, metalness: 0.85 }),
      invisible: new THREE.MeshBasicMaterial({ visible: false })
    };
  }

  function addBox(parent, w, h, d, x, y, z, mat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  function addWallWithDoorway(parent, x1, x2, z, baseY, height, doorMinX, doorMaxX, doorH, mat, frameMat) {
    const thick = 0.28;
    const leftW = doorMinX - x1;
    if (leftW > 0.05) {
      addBox(parent, leftW, height, thick, x1 + leftW / 2, baseY + height / 2, z, mat);
    }
    const rightW = x2 - doorMaxX;
    if (rightW > 0.05) {
      addBox(parent, rightW, height, thick, doorMaxX + rightW / 2, baseY + height / 2, z, mat);
    }
    const doorW = doorMaxX - doorMinX;
    const topH = height - doorH;
    if (topH > 0.05) {
      addBox(parent, doorW, topH, thick, doorMinX + doorW / 2, baseY + doorH + topH / 2, z, mat);
    }
    addBox(parent, 0.16, doorH, 0.36, doorMinX + 0.08, baseY + doorH / 2, z, frameMat);
    addBox(parent, 0.16, doorH, 0.36, doorMaxX - 0.08, baseY + doorH / 2, z, frameMat);
    addBox(parent, doorW + 0.1, 0.18, 0.38, doorMinX + doorW / 2, baseY + doorH - 0.09, z, frameMat);

    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.28, doorH - 0.16, 0.1), frameMat);
    doorLeaf.position.set(doorMinX + 0.9, baseY + (doorH - 0.16) / 2, z + (z < -10 ? -0.95 : 0.95));
    doorLeaf.rotation.y = z < -10 ? -1.15 : 1.15;
    parent.add(doorLeaf);
  }

  function addCeilingFixture(parent, x, y, z, colorHex, intensity, distance, mats) {
    addBox(parent, 1.3, 0.12, 0.45, x, y - 0.06, z, mats.darkMetal);
    const bulbMat = colorHex === 0xff2211 ? mats.bulbRed : mats.bulbWarm;
    addBox(parent, 1.05, 0.08, 0.16, x, y - 0.15, z, bulbMat);
    const light = new THREE.PointLight(colorHex, intensity, distance, 1.7);
    light.position.set(x, y - 0.45, z);
    parent.add(light);
    state.flickerLights.push({
      light: light,
      baseIntensity: intensity,
      seed: Math.random() * 100
    });
    if (typeof corridorLights !== "undefined" && Array.isArray(corridorLights)) {
      corridorLights.push({ light: light, baseIntensity: intensity, seed: Math.random() * 100 });
    }
    return light;
  }

  function addLorePaper(parent, x, y, z, title, text, mats) {
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.68), mats.paper);
    paper.rotation.x = -Math.PI / 2;
    paper.rotation.z = 0.18;
    paper.position.set(x, y, z);
    parent.add(paper);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), mats.invisible);
    hit.position.set(x, y + 0.3, z);
    hit.userData = {
      isLoreNote: true,
      loreTitle: title,
      loreText: text,
      interactMsg: "Ler " + title + " [E]"
    };
    parent.add(hit);
    if (typeof interactables !== "undefined" && Array.isArray(interactables)) {
      interactables.push(hit);
    }
  }

  function addWallCameraProp(parent, camDef, mats) {
    const g = new THREE.Group();
    g.position.set(camDef.pos[0], camDef.pos[1], camDef.pos[2]);

    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.35, 8), mats.darkMetal);
    mount.position.y = 0.28;
    g.add(mount);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.52), mats.metal);
    g.add(body);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 10), mats.darkMetal);
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.28;
    g.add(lens);

    const led = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), mats.ledRed);
    led.position.set(0.09, 0.07, 0.27);
    g.add(led);
    state.ledMeshes.push(led);

    g.lookAt(camDef.lookAt[0], camDef.lookAt[1], camDef.lookAt[2]);
    parent.add(g);
    return g;
  }

  function createAnomalyEntity(parent) {
    const group = new THREE.Group();
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.95 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1100 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 1.85, 10), darkMat);
    torso.position.y = 1.65;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 12), darkMat);
    head.position.y = 2.75;
    group.add(head);

    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 1.45, 8), darkMat);
    armL.position.set(-0.44, 1.75, 0);
    armL.rotation.z = 0.14;
    group.add(armL);

    const armR = armL.clone();
    armR.position.x = 0.44;
    armR.rotation.z = -0.14;
    group.add(armR);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), eyeMat);
    eyeL.position.set(-0.09, 2.78, 0.23);
    group.add(eyeL);

    const eyeR = eyeL.clone();
    eyeR.position.x = 0.09;
    group.add(eyeR);

    const aura = new THREE.PointLight(0xff1100, 0.8, 7);
    aura.position.set(0, 2.5, 0.4);
    group.add(aura);

    group.visible = false;
    parent.add(group);
    return group;
  }

  function buildSecondFloorWorld() {
    if (typeof scene === "undefined" || typeof THREE === "undefined") return;

    disposeSecondFloorResources();

    const mats = createMaterials();
    const root = new THREE.Group();
    root.name = "TheRunUpdate2_SecondFloor";

    const hemi = new THREE.HemisphereLight(0x202633, 0x060608, 0.24);
    root.add(hemi);

    addBox(root, 10.2, 0.25, 11.4, 0, -0.125, 11.5, mats.floor);
    addBox(root, 10.2, 0.25, 11.4, 0, 6.525, 11.5, mats.ceil);
    addBox(root, 0.28, 6.6, 11.4, -5.0, 3.3, 11.5, mats.wall);
    addBox(root, 0.28, 6.6, 11.4, 5.0, 3.3, 11.5, mats.wall);
    addBox(root, 10.2, 6.6, 0.28, 0, 3.3, 17.0, mats.wall);
    addBox(root, 2.6, 6.6, 0.28, -3.7, 3.3, 6.0, mats.wall);
    addBox(root, 2.6, 6.6, 0.28, 3.7, 3.3, 6.0, mats.wall);

    addBox(root, 0.24, 5.6, 0.32, -1.65, 2.8, 16.82, mats.darkWood);
    addBox(root, 0.24, 5.6, 0.32, 1.65, 2.8, 16.82, mats.darkWood);
    addBox(root, 3.55, 0.24, 0.32, 0, 5.5, 16.82, mats.darkWood);
    addBox(root, 3.1, 5.38, 0.14, 0, 2.7, 16.82, mats.wood);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), mats.brass);
    knob.position.set(1.15, 2.45, 16.68);
    root.add(knob);

    const returnHit = new THREE.Mesh(new THREE.BoxGeometry(3.3, 5.5, 0.9), mats.invisible);
    returnHit.position.set(0, 2.75, 16.5);
    returnHit.userData = {
      isUpdate2Interactable: true,
      u2Action: "return_prev",
      interactMsg: "Voltar ao Ambiente Anterior [E]"
    };
    root.add(returnHit);
    if (typeof interactables !== "undefined") interactables.push(returnHit);

    addBox(root, 1.1, 1.5, 2.6, -4.1, 0.75, 12.0, mats.darkWood);
    addLorePaper(
      root,
      -4.05,
      1.52,
      12.0,
      "Registro do Andar Superior",
      "A escada para o segundo andar foi selada após o vigia relatar movimentos nas câmeras da ala oeste. Ninguém deveria subir sem monitorar os quatro setores.",
      mats
    );
    addCeilingFixture(root, 0, 6.38, 12.0, 0xffd299, 0.95, 24, mats);

    const stepCount = 16;
    const stepDepth = (STAIR_Z_START - STAIR_Z_END) / stepCount;
    const stepRise = FLOOR_Y / stepCount;
    for (let i = 0; i < stepCount; i++) {
      const sy = (i + 1) * stepRise;
      const sz = STAIR_Z_START - (i + 0.5) * stepDepth;
      addBox(root, 4.8, sy, stepDepth + 0.04, 0, sy / 2, sz, mats.darkWood);
      addBox(root, 4.84, 0.06, stepDepth + 0.06, 0, sy + 0.01, sz, mats.wood);
    }
    addBox(root, 0.28, CEIL_Y + 0.4, 8.2, -2.54, CEIL_Y / 2, 2.0, mats.wall);
    addBox(root, 0.28, CEIL_Y + 0.4, 8.2, 2.54, CEIL_Y / 2, 2.0, mats.wall);
    addBox(root, 5.4, 0.28, 8.4, 0, CEIL_Y + 0.14, 2.0, mats.ceil);
    for (let s = -1; s <= 1; s += 2) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 10.2), mats.wood);
      rail.position.set(s * 2.25, FLOOR_Y / 2 + 1.25, 2.0);
      rail.rotation.x = Math.atan2(FLOOR_Y, STAIR_Z_START - STAIR_Z_END);
      root.add(rail);
    }
    addCeilingFixture(root, 0, CEIL_Y - 0.1, 2.0, 0xffb366, 0.8, 22, mats);

    addBox(root, 6.6, 0.24, 20.2, 0, FLOOR_Y - 0.12, -12.0, mats.floor);
    addBox(root, 28.4, 0.24, 5.2, 0, FLOOR_Y - 0.12, -11.0, mats.floor);
    addBox(root, 10.0, 0.24, 10.2, -9.1, FLOOR_Y - 0.12, -3.5, mats.floor);
    addBox(root, 10.0, 0.24, 10.2, 9.1, FLOOR_Y - 0.12, -3.5, mats.floor);
    addBox(root, 10.0, 0.24, 8.8, -9.1, FLOOR_Y - 0.12, -17.75, mats.floor);
    addBox(root, 10.0, 0.24, 8.8, 9.1, FLOOR_Y - 0.12, -17.75, mats.floor);

    addBox(root, 28.6, 0.28, 24.4, 0, CEIL_Y + 0.14, -10.2, mats.ceil);

    addBox(root, 28.4, ROOM_H, 0.28, 0, FLOOR_Y + ROOM_H / 2, -22.0, mats.wall);
    addBox(root, 0.28, ROOM_H, 23.8, -14.0, FLOOR_Y + ROOM_H / 2, -10.25, mats.wall);
    addBox(root, 0.28, ROOM_H, 23.8, 14.0, FLOOR_Y + ROOM_H / 2, -10.25, mats.wall);
    addBox(root, 10.0, ROOM_H, 0.28, -9.1, FLOOR_Y + ROOM_H / 2, 1.5, mats.wall);
    addBox(root, 10.0, ROOM_H, 0.28, 9.1, FLOOR_Y + ROOM_H / 2, 1.5, mats.wall);

    addBox(root, 0.85, ROOM_H, 0.28, -2.82, FLOOR_Y + ROOM_H / 2, -2.0, mats.wall);
    addBox(root, 0.85, ROOM_H, 0.28, 2.82, FLOOR_Y + ROOM_H / 2, -2.0, mats.wall);
    addBox(root, 0.28, ROOM_H, 6.7, -3.2, FLOOR_Y + ROOM_H / 2, -5.25, mats.wall);
    addBox(root, 0.28, ROOM_H, 6.7, 3.2, FLOOR_Y + ROOM_H / 2, -5.25, mats.wall);
    addBox(root, 0.28, ROOM_H, 8.7, -3.2, FLOOR_Y + ROOM_H / 2, -17.75, mats.wall);
    addBox(root, 0.28, ROOM_H, 8.7, 3.2, FLOOR_Y + ROOM_H / 2, -17.75, mats.wall);

    addBox(root, 0.28, ROOM_H, 10.2, -4.2, FLOOR_Y + ROOM_H / 2, -3.5, mats.darkWall);
    addBox(root, 0.28, ROOM_H, 10.2, 4.2, FLOOR_Y + ROOM_H / 2, -3.5, mats.wall);
    addBox(root, 0.28, ROOM_H, 8.7, -4.2, FLOOR_Y + ROOM_H / 2, -17.75, mats.wall);
    addBox(root, 0.28, ROOM_H, 8.7, 4.2, FLOOR_Y + ROOM_H / 2, -17.75, mats.wall);

    addWallWithDoorway(root, -14.0, -4.2, -8.5, FLOOR_Y, ROOM_H, -9.8, -7.2, 4.4, mats.darkWall, mats.darkWood);
    addWallWithDoorway(root, 4.2, 14.0, -8.5, FLOOR_Y, ROOM_H, 7.2, 9.8, 4.4, mats.wall, mats.darkWood);
    addWallWithDoorway(root, -14.0, -4.2, -13.5, FLOOR_Y, ROOM_H, -9.8, -7.2, 4.4, mats.wall, mats.darkWood);
    addWallWithDoorway(root, 4.2, 14.0, -13.5, FLOOR_Y, ROOM_H, 7.2, 9.8, 4.4, mats.wall, mats.darkWood);

    addBox(root, 2.2, 0.03, 18.0, 0, FLOOR_Y + 0.015, -12.0, mats.carpet);
    addBox(root, 25.0, 0.03, 2.0, 0, FLOOR_Y + 0.015, -11.0, mats.carpet);
    addCeilingFixture(root, 0, CEIL_Y - 0.05, -5.5, 0xffd299, 0.85, 22, mats);
    addCeilingFixture(root, 0, CEIL_Y - 0.05, -16.5, 0xffd299, 0.8, 22, mats);
    addCeilingFixture(root, -9.0, CEIL_Y - 0.05, -11.0, 0xffd299, 0.72, 18, mats);
    addCeilingFixture(root, 9.0, CEIL_Y - 0.05, -11.0, 0xffd299, 0.72, 18, mats);

    addBox(root, 0.1, 2.6, 2.0, -3.02, FLOOR_Y + 3.1, -17.0, mats.darkWood);
    addBox(root, 0.12, 2.2, 1.6, -3.0, FLOOR_Y + 3.1, -17.0, mats.carpet);
    addBox(root, 0.1, 2.6, 2.0, 3.02, FLOOR_Y + 3.1, -5.2, mats.darkWood);
    addBox(root, 0.12, 2.2, 1.6, 3.0, FLOOR_Y + 3.1, -5.2, mats.darkWall);

    addBox(root, 1.9, 0.16, 4.4, -11.8, FLOOR_Y + 1.55, -3.5, mats.darkMetal);
    addBox(root, 0.18, 1.55, 4.2, -12.6, FLOOR_Y + 0.775, -3.5, mats.metal);
    addBox(root, 0.18, 1.55, 0.2, -10.95, FLOOR_Y + 0.775, -5.4, mats.metal);
    addBox(root, 0.18, 1.55, 0.2, -10.95, FLOOR_Y + 0.775, -1.6, mats.metal);
    addBox(root, 0.55, 0.08, 1.25, -11.15, FLOOR_Y + 1.67, -3.5, mats.darkMetal);

    addBox(root, 1.25, 3.8, 1.4, -13.1, FLOOR_Y + 1.9, 0.3, mats.darkMetal);
    for (let r = 0; r < 5; r++) {
      addBox(root, 0.06, 0.32, 1.1, -12.45, FLOOR_Y + 0.8 + r * 0.65, 0.3, mats.metal);
      const sLed = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.08), r % 2 === 0 ? mats.ledGreen : mats.ledRed);
      sLed.position.set(-12.42, FLOOR_Y + 0.8 + r * 0.65, 0.72);
      root.add(sLed);
      state.ledMeshes.push(sLed);
    }

    const chairSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 12), mats.fabric);
    chairSeat.position.set(-9.5, FLOOR_Y + 0.95, -3.5);
    root.add(chairSeat);
    const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.95, 8), mats.metal);
    chairStem.position.set(-9.5, FLOOR_Y + 0.47, -3.5);
    root.add(chairStem);
    addBox(root, 0.12, 0.95, 0.75, -9.12, FLOOR_Y + 1.42, -3.5, mats.fabric);

    const crtGlow = new THREE.PointLight(0x22ff99, 0.95, 13, 1.8);
    crtGlow.position.set(-10.8, FLOOR_Y + 2.7, -3.5);
    root.add(crtGlow);
    const secRedLight = new THREE.PointLight(0xff1a1a, 0.55, 11, 1.8);
    secRedLight.position.set(-12.2, FLOOR_Y + 3.6, 0.3);
    root.add(secRedLight);

    state.cameras = [];
    state.renderTargets = [];
    state.monitorMats = [];

    for (let i = 0; i < CAM_DEFS.length; i++) {
      const def = CAM_DEFS[i];
      addWallCameraProp(root, def, mats);

      const cam = new THREE.PerspectiveCamera(62, 4 / 3, 0.15, 75);
      cam.position.set(def.pos[0], def.pos[1], def.pos[2]);
      cam.lookAt(def.lookAt[0], def.lookAt[1], def.lookAt[2]);
      const baseRotY = cam.rotation.y;

      const rt = new THREE.WebGLRenderTarget(256, 192, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBFormat
      });

      const screenMat = new THREE.MeshBasicMaterial({ map: rt.texture });
      state.cameras.push({
        def: def,
        camera: cam,
        baseRotY: baseRotY
      });
      state.renderTargets.push(rt);
      state.monitorMats.push(screenMat);

      const mz = -5.0 + i * 1.0;
      const housing = addBox(root, 0.42, 0.74, 0.88, -12.15, FLOOR_Y + 2.1, mz, mats.darkMetal);
      housing.rotation.y = 0.0;
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.58), screenMat);
      screen.position.set(-11.93, FLOOR_Y + 2.1, mz);
      screen.rotation.y = Math.PI / 2;
      root.add(screen);

      const mLed = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.05), mats.ledGreen);
      mLed.position.set(-11.93, FLOOR_Y + 1.77, mz + 0.34);
      root.add(mLed);
    }

    const consoleHit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 4.6), mats.invisible);
    consoleHit.position.set(-11.4, FLOOR_Y + 2.0, -3.5);
    consoleHit.userData = {
      isUpdate2Interactable: true,
      u2Action: "cctv",
      interactMsg: "Acessar Sistema de Câmeras de Segurança [E]"
    };
    root.add(consoleHit);
    if (typeof interactables !== "undefined") interactables.push(consoleHit);

    addBox(root, 4.0, 0.55, 2.8, 11.4, FLOOR_Y + 0.45, -3.1, mats.darkWood);
    addBox(root, 3.7, 0.35, 2.5, 11.4, FLOOR_Y + 0.86, -3.1, mats.fabric);
    addBox(root, 0.85, 0.22, 1.35, 12.6, FLOOR_Y + 1.12, -3.1, mats.paper);
    addBox(root, 0.25, 1.7, 2.9, 13.45, FLOOR_Y + 0.95, -3.1, mats.darkWood);
    addBox(root, 1.2, 1.15, 1.2, 12.9, FLOOR_Y + 0.575, 0.0, mats.wood);
    addBox(root, 1.3, 3.9, 2.6, 5.2, FLOOR_Y + 1.95, -0.4, mats.darkWood);
    addCeilingFixture(root, 9.1, CEIL_Y - 0.05, -3.5, 0xffc688, 0.72, 18, mats);
    addLorePaper(
      root,
      12.85,
      FLOOR_Y + 1.17,
      0.0,
      "Anotação do Quarto Principal",
      "A câmera 02 sempre falha às 03:00. Quando o sinal volta, a porta do guarda-roupa está mais aberta do que antes.",
      mats
    );

    addBox(root, 3.2, 0.16, 1.8, -11.6, FLOOR_Y + 1.45, -18.6, mats.darkWood);
    addBox(root, 0.2, 1.45, 1.6, -13.0, FLOOR_Y + 0.725, -18.6, mats.darkWood);
    addBox(root, 0.2, 1.45, 1.6, -10.2, FLOOR_Y + 0.725, -18.6, mats.darkWood);
    addBox(root, 0.9, 4.1, 6.2, -13.3, FLOOR_Y + 2.05, -18.0, mats.wood);
    addBox(root, 0.9, 3.4, 4.4, -4.9, FLOOR_Y + 1.7, -18.8, mats.metal);
    addCeilingFixture(root, -9.1, CEIL_Y - 0.05, -17.8, 0xffd299, 0.72, 18, mats);
    addLorePaper(
      root,
      -11.4,
      FLOOR_Y + 1.55,
      -18.6,
      "Pasta Confidencial — Câmeras",
      "As quatro câmeras do segundo andar transmitem em circuito fechado para a ala oeste. Se notar uma figura estática na CAM-04, não olhe para trás imediatamente.",
      mats
    );

    addBox(root, 1.6, 1.6, 1.6, 11.8, FLOOR_Y + 0.8, -20.2, mats.wood);
    addBox(root, 1.3, 1.3, 1.3, 11.6, FLOOR_Y + 2.25, -20.0, mats.darkWood);
    addBox(root, 1.5, 1.5, 1.5, 10.3, FLOOR_Y + 0.75, -19.2, mats.wood);
    addBox(root, 1.3, 2.8, 1.5, 5.4, FLOOR_Y + 1.4, -20.4, mats.metal);
    addCeilingFixture(root, 9.1, CEIL_Y - 0.05, -17.8, 0xff2211, 0.65, 17, mats);

    state.anomalyEntity = createAnomalyEntity(root);

    if (typeof worldGroup !== "undefined" && worldGroup) {
      worldGroup.add(root);
      state.builtWorldGroup = worldGroup;
    } else {
      scene.add(root);
      state.builtWorldGroup = null;
    }

    state.rootGroup = root;
  }

  function disposeSecondFloorResources() {
    for (let i = 0; i < state.renderTargets.length; i++) {
      try {
        state.renderTargets[i].dispose();
      } catch (e) {}
    }
    for (let i = 0; i < state.monitorMats.length; i++) {
      try {
        state.monitorMats[i].dispose();
      } catch (e) {}
    }
    state.renderTargets = [];
    state.monitorMats = [];
    state.cameras = [];
    state.ledMeshes = [];
    state.flickerLights = [];
    state.anomalyEntity = null;
    state.anomalyActive = false;
    state.anomalyCamIndex = -1;
  }

  function restoreGameGlobals() {
    if (state.savedCorridorWidth !== null && typeof LevelConfig !== "undefined") {
      LevelConfig.corridorWidth = state.savedCorridorWidth;
      state.savedCorridorWidth = null;
    }
    if (state.savedHeightNorm !== null && typeof Player !== "undefined") {
      Player.heightNorm = state.savedHeightNorm;
      state.savedHeightNorm = null;
    }
    if (state.savedHeightCrouch !== null && typeof Player !== "undefined") {
      Player.heightCrouch = state.savedHeightCrouch;
      state.savedHeightCrouch = null;
    }
  }

  function deactivateSecondFloor(silent) {
    if (state.cctvOpen) closeCCTV();
    state.active = false;
    state.builtWorldGroup = null;
    state.rootGroup = null;
    disposeSecondFloorResources();
    restoreGameGlobals();
    updateDebugButtons();
    if (!silent && typeof logDebug === "function") {
      logDebug("[UPDATE 2] Segundo andar desativado e recursos liberados.");
    }
  }

  function enterSecondFloor() {
    if (typeof GameState === "undefined" || typeof Player === "undefined" || typeof clearLevel !== "function") {
      return;
    }

    if (!state.active) {
      state.previousEnv = {
        phase: GameState.currentPhase,
        progressPhase: GameState.progressPhase,
        anomalyType: GameState.anomalyType,
        hasAnomaly: GameState.hasAnomaly,
        isReturning: GameState.isReturning
      };
      if (typeof LevelConfig !== "undefined") {
        state.savedCorridorWidth = LevelConfig.corridorWidth;
      }
      state.savedHeightNorm = Player.heightNorm;
      state.savedHeightCrouch = Player.heightCrouch;
    }

    if (state.cctvOpen) closeCCTV();

    if (GameState.isDebugOpen && typeof toggleDebugPanel === "function") {
      toggleDebugPanel();
    }

    GameState.inCutscene = false;
    GameState.isBossChaseActive = false;
    const bossWarn = document.getElementById("boss-warning");
    if (bossWarn) bossWarn.classList.add("hidden");

    const endLimit = GameState.isHardMode ? 30 : 25;
    if (GameState.currentPhase >= endLimit) {
      GameState.currentPhase = 11;
    }

    clearLevel();

    if (typeof scene !== "undefined" && scene) {
      scene.background = new THREE.Color(0x030406);
      scene.fog = GameState.debugFullbright ? null : new THREE.FogExp2(0x030406, 0.036);
    }

    if (typeof LevelConfig !== "undefined") {
      LevelConfig.corridorWidth = 44;
    }

    buildSecondFloorWorld();

    Player.x = 0;
    Player.z = 14.5;
    Player.y = state.savedHeightNorm !== null ? state.savedHeightNorm : 3.0;
    Player.yaw = 0;
    Player.pitch = 0;
    state.lastValidX = 0;
    state.lastValidZ = 14.5;
    state.active = true;
    state.anomalyNextTrigger = 9 + Math.random() * 7;
    state.anomalyTimer = 0;

    const phaseEl = document.getElementById("phase-display");
    if (phaseEl) {
      phaseEl.innerText = "FASE: 2º ANDAR (CASA - UPDATE 2)";
    }

    updateDebugButtons();

    if (typeof DialogSys !== "undefined" && typeof DialogSys.play === "function") {
      DialogSys.play([
        "Você entrou no acesso ao Segundo Andar da Casa.",
        "Suba a escada e explore a Sala de Monitoramento na ala oeste para acessar as câmeras [E]."
      ]);
    }
    if (typeof logDebug === "function") {
      logDebug("[UPDATE 2] Segundo andar carregado com 4 câmeras ativas.");
    }
  }

  function returnToPreviousEnvironment() {
    const prev = state.previousEnv || { phase: 11, progressPhase: 11, anomalyType: null };
    deactivateSecondFloor(true);
    if (typeof GameState !== "undefined") {
      GameState.progressPhase = prev.progressPhase || prev.phase || 11;
      GameState.isReturning = !!prev.isReturning;
    }
    if (typeof loadPhase === "function") {
      loadPhase(prev.phase || 11, prev.anomalyType ? prev.anomalyType : "none");
    }
    if (typeof logDebug === "function") {
      logDebug("[UPDATE 2] Retornou ao ambiente anterior (Fase " + (prev.phase || 11) + ").");
    }
  }

  function ensureCCTVStyles() {
    if (document.getElementById("u2-cctv-style")) return;
    const style = document.createElement("style");
    style.id = "u2-cctv-style";
    style.textContent = [
      "#u2-cctv-overlay{position:fixed;inset:0;z-index:25;pointer-events:auto;font-family:'Courier New',monospace;color:#8cffc1;display:flex;flex-direction:column;justify-content:space-between;background:radial-gradient(circle at center,rgba(0,0,0,0) 52%,rgba(0,12,6,0.72) 100%);}",
      "#u2-cctv-overlay.hidden{display:none!important;}",
      "#u2-cctv-scanlines{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,0.22) 0px,rgba(0,0,0,0.22) 1px,transparent 2px,transparent 4px);opacity:0.75;}",
      "#u2-cctv-static{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0.08;mix-blend-mode:screen;}",
      ".u2-cctv-top{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:flex-start;padding:18px 24px;text-shadow:0 0 8px rgba(34,255,153,0.65);}",
      ".u2-cctv-rec{display:inline-flex;align-items:center;gap:8px;font-weight:bold;font-size:1rem;color:#ff4444;letter-spacing:2px;}",
      ".u2-cctv-dot{width:11px;height:11px;border-radius:50%;background:#ff2222;box-shadow:0 0 10px #ff2222;animation:u2Blink 1s infinite;}",
      "@keyframes u2Blink{0%,49%{opacity:1;}50%,100%{opacity:0.15;}}",
      ".u2-cctv-meta{text-align:right;font-size:0.9rem;line-height:1.4;}",
      "#u2-cctv-alert{position:relative;z-index:2;align-self:center;padding:6px 14px;border:1px solid #ff3333;background:rgba(40,0,0,0.72);color:#ff8888;font-size:0.9rem;letter-spacing:2px;display:none;}",
      ".u2-cctv-bottom{position:relative;z-index:2;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding:16px 24px;background:linear-gradient(0deg,rgba(0,10,6,0.88),rgba(0,10,6,0));}",
      ".u2-cam-btns{display:flex;flex-wrap:wrap;gap:8px;}",
      ".u2-cam-btn{background:rgba(6,24,16,0.82);border:1px solid #2e8b57;color:#a8ffd2;padding:8px 14px;cursor:pointer;font-family:inherit;font-size:0.85rem;letter-spacing:1px;transition:all 0.15s;}",
      ".u2-cam-btn:hover,.u2-cam-btn.active{background:#1eff8e;color:#02140a;font-weight:bold;border-color:#8cffc1;}",
      ".u2-close-btn{background:rgba(45,8,8,0.86);border:1px solid #ff4444;color:#ffaaaa;padding:8px 16px;cursor:pointer;font-family:inherit;font-size:0.85rem;letter-spacing:1px;}",
      ".u2-close-btn:hover{background:#ff3333;color:#fff;}"
    ].join("");
    document.head.appendChild(style);
  }

  function createCCTVOverlay() {
    ensureCCTVStyles();
    if (state.cctvOverlay) return state.cctvOverlay;

    const wrap = document.createElement("div");
    wrap.id = "u2-cctv-overlay";
    wrap.className = "overlay hidden";

    const scan = document.createElement("div");
    scan.id = "u2-cctv-scanlines";
    wrap.appendChild(scan);

    const stCanvas = document.createElement("canvas");
    stCanvas.id = "u2-cctv-static";
    stCanvas.width = 160;
    stCanvas.height = 90;
    wrap.appendChild(stCanvas);
    state.staticCanvas = stCanvas;
    state.staticCtx = stCanvas.getContext("2d");

    const top = document.createElement("div");
    top.className = "u2-cctv-top";
    top.innerHTML =
      '<div>' +
      '<div class="u2-cctv-rec"><span class="u2-cctv-dot"></span>REC ● AO VIVO</div>' +
      '<div id="u2-cctv-cam-label" style="font-size:1.15rem;margin-top:4px;letter-spacing:2px;">CAM-01 // CORREDOR SUPERIOR</div>' +
      '</div>' +
      '<div class="u2-cctv-meta">' +
      '<div id="u2-cctv-clock">--:--:--</div>' +
      '<div id="u2-cctv-signal">SINAL: ESTÁVEL [98%]</div>' +
      '</div>';
    wrap.appendChild(top);

    const alertBox = document.createElement("div");
    alertBox.id = "u2-cctv-alert";
    alertBox.textContent = "⚠ INTERFERÊNCIA / ANOMALIA DETECTADA";
    wrap.appendChild(alertBox);

    const bottom = document.createElement("div");
    bottom.className = "u2-cctv-bottom";

    const btnGroup = document.createElement("div");
    btnGroup.className = "u2-cam-btns";
    for (let i = 0; i < CAM_DEFS.length; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "u2-cam-btn" + (i === 0 ? " active" : "");
      btn.setAttribute("data-cam-idx", String(i));
      btn.textContent = "[" + (i + 1) + "] " + CAM_DEFS[i].id + " - " + CAM_DEFS[i].name;
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        selectCamera(i);
      });
      btnGroup.appendChild(btn);
    }

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "8px";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "u2-close-btn";
    closeBtn.textContent = "FECHAR MONITOR [E / ESC]";
    closeBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      closeCCTV();
    });
    actions.appendChild(closeBtn);

    bottom.appendChild(btnGroup);
    bottom.appendChild(actions);
    wrap.appendChild(bottom);

    wrap.addEventListener("mousedown", function (ev) {
      ev.stopPropagation();
    });
    wrap.addEventListener("click", function (ev) {
      ev.stopPropagation();
    });

    document.body.appendChild(wrap);
    state.cctvOverlay = wrap;
    return wrap;
  }

  function selectCamera(index) {
    if (!state.cameras.length) return;
    state.activeCamIndex = ((index % state.cameras.length) + state.cameras.length) % state.cameras.length;
    state.glitchDuration = 0.24;
    state.glitchTimer = 0.24;

    if (typeof AudioSys !== "undefined" && typeof AudioSys.playClick === "function") {
      try {
        AudioSys.playClick();
      } catch (e) {}
    }

    const labelEl = document.getElementById("u2-cctv-cam-label");
    const def = CAM_DEFS[state.activeCamIndex];
    if (labelEl && def) {
      labelEl.textContent = def.id + " // " + def.name;
    }

    if (state.cctvOverlay) {
      const btns = state.cctvOverlay.querySelectorAll(".u2-cam-btn");
      for (let i = 0; i < btns.length; i++) {
        btns[i].classList.toggle("active", i === state.activeCamIndex);
      }
    }
  }

  function openCCTV() {
    if (!state.active || state.cctvOpen || !state.cameras.length) return;
    createCCTVOverlay();
    state.cctvOpen = true;
    state.cctvOverlay.classList.remove("hidden");

    if (typeof Player !== "undefined") {
      Player.moveF = false;
      Player.moveB = false;
      Player.moveL = false;
      Player.moveR = false;
      Player.joyX = 0;
      Player.joyY = 0;
    }

    if (typeof safeExitPointerLock === "function") {
      safeExitPointerLock();
    }

    setTimeout(function () {
      if (state.cctvOpen && typeof GameState !== "undefined" && GameState.isPaused) {
        GameState.isPaused = false;
        const pauseMenu = document.getElementById("menu-pause");
        if (pauseMenu) pauseMenu.classList.add("hidden");
      }
    }, 60);

    selectCamera(state.activeCamIndex);
  }

  function closeCCTV() {
    if (!state.cctvOpen) return;
    state.cctvOpen = false;
    if (state.cctvOverlay) {
      state.cctvOverlay.classList.add("hidden");
    }
    if (
      typeof GameState !== "undefined" &&
      !GameState.mobile &&
      GameState.isRunning &&
      !GameState.isPaused &&
      typeof isAnyModalOpen === "function" &&
      !isAnyModalOpen() &&
      typeof safeRequestPointerLock === "function"
    ) {
      safeRequestPointerLock();
    }
  }

  function drawStaticNoise(intensity) {
    if (!state.staticCtx || !state.staticCanvas) return;
    const w = state.staticCanvas.width;
    const h = state.staticCanvas.height;
    const img = state.staticCtx.createImageData(w, h);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() * 255;
      data[i] = v * 0.7;
      data[i + 1] = v;
      data[i + 2] = v * 0.75;
      data[i + 3] = 255;
    }
    state.staticCtx.putImageData(img, 0, 0);
    state.staticCanvas.style.opacity = String(intensity);
  }

  function updateAnomaliesAndGlitches(dt, elapsed) {
    if (!state.active) return;

    state.anomalyTimer += dt;
    if (!state.anomalyActive && state.anomalyTimer >= state.anomalyNextTrigger) {
      state.anomalyActive = true;
      state.anomalyTimer = 0;
      const spot = ANOMALY_SPOTS[Math.floor(Math.random() * ANOMALY_SPOTS.length)];
      state.anomalyCamIndex = spot.camIndex;
      if (state.anomalyEntity) {
        state.anomalyEntity.position.set(spot.pos[0], spot.pos[1], spot.pos[2]);
        state.anomalyEntity.rotation.y = spot.rotY;
        state.anomalyEntity.visible = true;
      }
      state.glitchTimer = 0.45;
      state.glitchDuration = 0.45;
    } else if (state.anomalyActive && state.anomalyTimer >= 11.0) {
      state.anomalyActive = false;
      state.anomalyCamIndex = -1;
      state.anomalyTimer = 0;
      state.anomalyNextTrigger = 12 + Math.random() * 14;
      if (state.anomalyEntity) {
        state.anomalyEntity.visible = false;
      }
    }

    if (state.anomalyActive && state.anomalyEntity) {
      state.anomalyEntity.position.y = FLOOR_Y + Math.sin(elapsed * 2.5) * 0.04;
    }

    state.nextGlitchIn -= dt;
    if (state.nextGlitchIn <= 0) {
      state.glitchDuration = 0.25 + Math.random() * 0.45;
      state.glitchTimer = state.glitchDuration;
      state.nextGlitchIn = 5 + Math.random() * 9;
    }
    if (state.glitchTimer > 0) {
      state.glitchTimer = Math.max(0, state.glitchTimer - dt);
    }

    for (let i = 0; i < state.ledMeshes.length; i++) {
      state.ledMeshes[i].visible = Math.sin(elapsed * 4.5 + i) > -0.25;
    }
  }

  function renderSecurityCameras(elapsed) {
    if (
      !state.active ||
      !state.cameras.length ||
      typeof renderer === "undefined" ||
      !renderer ||
      typeof scene === "undefined" ||
      !scene
    ) {
      return;
    }

    const nativeRender = THREE.WebGLRenderer.prototype.render;

    for (let i = 0; i < state.cameras.length; i++) {
      const entry = state.cameras[i];
      entry.camera.rotation.y = entry.baseRotY + Math.sin(elapsed * entry.def.panSpeed + i) * entry.def.panAmp;
    }

    const prevTarget = renderer.getRenderTarget();

    if (!state.cctvOpen) {
      const idx = state.roundRobinIdx % state.cameras.length;
      state.roundRobinIdx = (state.roundRobinIdx + 1) % state.cameras.length;
      const entry = state.cameras[idx];
      const rt = state.renderTargets[idx];
      if (entry && rt) {
        entry.camera.aspect = 4 / 3;
        entry.camera.updateProjectionMatrix();
        renderer.setRenderTarget(rt);
        nativeRender.call(renderer, scene, entry.camera);
        renderer.setRenderTarget(prevTarget);
      }
    } else {
      const activeEntry = state.cameras[state.activeCamIndex];
      if (activeEntry) {
        activeEntry.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
        activeEntry.camera.updateProjectionMatrix();
        renderer.setRenderTarget(null);
        nativeRender.call(renderer, scene, activeEntry.camera);
      }

      const clockEl = document.getElementById("u2-cctv-clock");
      if (clockEl) {
        const now = new Date();
        clockEl.textContent = now.toLocaleDateString("pt-BR") + " " + now.toLocaleTimeString("pt-BR");
      }

      const seeingAnomaly = state.anomalyActive && state.anomalyCamIndex === state.activeCamIndex;
      const isGlitching = state.glitchTimer > 0 || (seeingAnomaly && Math.sin(elapsed * 26) > 0.72);
      drawStaticNoise(isGlitching ? 0.42 : 0.08);

      const sigEl = document.getElementById("u2-cctv-signal");
      if (sigEl) {
        if (seeingAnomaly) {
          sigEl.textContent = "SINAL: INSTÁVEL [ANOMALIA]";
          sigEl.style.color = "#ff5555";
        } else if (isGlitching) {
          sigEl.textContent = "SINAL: INTERFERÊNCIA [41%]";
          sigEl.style.color = "#ffaa44";
        } else {
          sigEl.textContent = "SINAL: ESTÁVEL [98%]";
          sigEl.style.color = "#8cffc1";
        }
      }

      const alertEl = document.getElementById("u2-cctv-alert");
      if (alertEl) {
        alertEl.style.display = seeingAnomaly || isGlitching ? "block" : "none";
        alertEl.textContent = seeingAnomaly
          ? "⚠ PRESENÇA ANÔMALA DETECTADA NESTA CÂMERA"
          : "⚠ INTERFERÊNCIA NO SINAL DE VÍDEO";
      }
    }
  }

  function updateDebugButtons() {
    if (state.btnReturnPrev) {
      state.btnReturnPrev.style.display = state.active ? "inline-block" : "none";
    }
  }

  function injectDebugControls() {
    if (state.uiInjected) return true;
    const debugPanel = document.getElementById("debug-panel");
    if (!debugPanel) return false;

    const existing = document.getElementById("u2-debug-section");
    if (existing) {
      state.uiInjected = true;
      return true;
    }

    const sec = document.createElement("div");
    sec.id = "u2-debug-section";
    sec.className = "dbg-section";

    const title = document.createElement("div");
    title.className = "dbg-title";
    title.textContent = "Update 2 — Segundo Andar & Câmeras";
    sec.appendChild(title);

    const row = document.createElement("div");
    row.className = "dbg-row";

    const btnTest = document.createElement("button");
    btnTest.type = "button";
    btnTest.id = "u2-dbg-test-2f";
    btnTest.className = "dbg-btn";
    btnTest.style.borderColor = "#22ff99";
    btnTest.style.color = "#8cffc1";
    btnTest.textContent = "🏚️ TESTAR SEGUNDO ANDAR";
    btnTest.addEventListener("click", function () {
      enterSecondFloor();
    });
    row.appendChild(btnTest);

    const btnReturn = document.createElement("button");
    btnReturn.type = "button";
    btnReturn.id = "u2-dbg-return-prev";
    btnReturn.className = "dbg-btn";
    btnReturn.style.borderColor = "#ffaa44";
    btnReturn.style.color = "#ffd288";
    btnReturn.style.display = "none";
    btnReturn.textContent = "↩️ VOLTAR AO AMBIENTE ANTERIOR";
    btnReturn.addEventListener("click", function () {
      returnToPreviousEnvironment();
    });
    row.appendChild(btnReturn);

    sec.appendChild(row);

    const firstSection = debugPanel.querySelector(".dbg-section");
    if (firstSection && firstSection.parentNode) {
      firstSection.parentNode.insertBefore(sec, firstSection.nextSibling);
    } else {
      debugPanel.appendChild(sec);
    }

    state.btnTest2F = btnTest;
    state.btnReturnPrev = btnReturn;
    state.uiInjected = true;
    return true;
  }

  function handleCustomInteraction() {
    if (!state.active || typeof currentInteractable === "undefined" || !currentInteractable) return false;
    const ud = currentInteractable.userData;
    if (!ud || !ud.isUpdate2Interactable) return false;

    if (ud.u2Action === "cctv") {
      openCCTV();
      return true;
    }
    if (ud.u2Action === "return_prev") {
      returnToPreviousEnvironment();
      return true;
    }
    return false;
  }

  function onKeyDownCapture(e) {
    if (!state.active) return;

    if (state.cctvOpen) {
      if (e.code === "KeyE" || e.code === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeCCTV();
        return;
      }
      if (e.code === "Digit1") {
        e.stopImmediatePropagation();
        selectCamera(0);
        return;
      }
      if (e.code === "Digit2") {
        e.stopImmediatePropagation();
        selectCamera(1);
        return;
      }
      if (e.code === "Digit3") {
        e.stopImmediatePropagation();
        selectCamera(2);
        return;
      }
      if (e.code === "Digit4") {
        e.stopImmediatePropagation();
        selectCamera(3);
        return;
      }
      if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.stopImmediatePropagation();
        selectCamera(state.activeCamIndex + 1);
        return;
      }
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.stopImmediatePropagation();
        selectCamera(state.activeCamIndex - 1);
        return;
      }
      if (e.code === "KeyW" || e.code === "KeyS") {
        e.stopImmediatePropagation();
        return;
      }
      return;
    }

    if (e.code === "KeyE") {
      if (
        typeof GameState !== "undefined" &&
        GameState.isRunning &&
        !GameState.isPaused &&
        !GameState.inCutscene &&
        typeof isAnyModalOpen === "function" &&
        !isAnyModalOpen()
      ) {
        if (handleCustomInteraction()) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      }
    }
  }

  function onPointerLockChange() {
    if (!state.cctvOpen) return;
    const locked = !!(
      document.pointerLockElement ||
      document.webkitPointerLockElement ||
      document.mozPointerLockElement
    );
    if (!locked && typeof GameState !== "undefined" && GameState.isPaused) {
      GameState.isPaused = false;
      const pauseMenu = document.getElementById("menu-pause");
      if (pauseMenu) pauseMenu.classList.add("hidden");
    }
  }

  function bindEvents() {
    if (state.listenersBound) return;
    window.addEventListener("keydown", onKeyDownCapture, true);
    document.addEventListener("pointerlockchange", onPointerLockChange);

    const mobileInteract = document.getElementById("btn-interact");
    if (mobileInteract) {
      mobileInteract.addEventListener(
        "touchstart",
        function (e) {
          if (state.active && !state.cctvOpen && handleCustomInteraction()) {
            e.preventDefault();
            e.stopImmediatePropagation();
          }
        },
        true
      );
    }

    state.listenersBound = true;
  }

  function tick(now) {
    state.rafId = window.requestAnimationFrame(tick);

    if (!state.uiInjected) {
      injectDebugControls();
    }

    const dt = state.lastFrameTime ? Math.min(0.1, (now - state.lastFrameTime) / 1000) : 0.016;
    state.lastFrameTime = now;
    const elapsed = now * 0.001;

    if (!state.active) return;

    if (typeof worldGroup !== "undefined" && state.builtWorldGroup && worldGroup !== state.builtWorldGroup) {
      deactivateSecondFloor(true);
      return;
    }

    if (typeof GameState !== "undefined" && !GameState.isRunning) {
      deactivateSecondFloor(true);
      return;
    }

    if (state.cctvOpen && typeof Player !== "undefined") {
      Player.moveF = false;
      Player.moveB = false;
      Player.moveL = false;
      Player.moveR = false;
      Player.joyX = 0;
      Player.joyY = 0;
    }

    resolvePlayerCollision();
    updateAnomaliesAndGlitches(dt, elapsed);
    renderSecurityCameras(elapsed);
  }

  function destroy() {
    deactivateSecondFloor(true);
    if (state.rafId) {
      window.cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (state.listenersBound) {
      window.removeEventListener("keydown", onKeyDownCapture, true);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
      state.listenersBound = false;
    }
    if (state.cctvOverlay && state.cctvOverlay.parentNode) {
      state.cctvOverlay.parentNode.removeChild(state.cctvOverlay);
      state.cctvOverlay = null;
    }
    const sec = document.getElementById("u2-debug-section");
    if (sec && sec.parentNode) sec.parentNode.removeChild(sec);
    state.uiInjected = false;
    window.TheRunUpdate2.__loaded = false;
  }

  function init() {
    bindEvents();
    injectDebugControls();
    state.rafId = window.requestAnimationFrame(tick);
  }

  window.TheRunUpdate2 = {
    __loaded: true,
    enterSecondFloor: enterSecondFloor,
    returnToPreviousEnvironment: returnToPreviousEnvironment,
    openCCTV: openCCTV,
    closeCCTV: closeCCTV,
    selectCamera: selectCamera,
    destroy: destroy,
    getState: function () {
      return {
        active: state.active,
        cctvOpen: state.cctvOpen,
        activeCamIndex: state.activeCamIndex,
        anomalyActive: state.anomalyActive,
        anomalyCamIndex: state.anomalyCamIndex
      };
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();