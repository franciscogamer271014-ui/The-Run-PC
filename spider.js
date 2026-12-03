const SPIDER_CONFIG = {
    scale: 4.2
};

(function () {
    "use strict";

    if (window.__THE_RUN_SPIDER_BOSS_INSTALLED__) {
        return;
    }
    window.__THE_RUN_SPIDER_BOSS_INSTALLED__ = true;

    const SPIDER_GLB_PATHS = [
        "./Spider by Quaternius - yRYJiAJyiM.glb",
        "Spider by Quaternius - yRYJiAJyiM.glb"
    ];

    const SPIDER_ANIM_NAMES = Object.freeze({
        idle: "SpiderArmature|Spider_Idle",
        walk: "SpiderArmature|Spider_Walk",
        jump: "SpiderArmature|Spider_Jump",
        attack: "SpiderArmature|Spider_Attack",
        death: "SpiderArmature|Spider_Death"
    });

    const GLTF_COMP = Object.freeze({
        5120: { Ctor: Int8Array, bytes: 1 },
        5121: { Ctor: Uint8Array, bytes: 1 },
        5122: { Ctor: Int16Array, bytes: 2 },
        5123: { Ctor: Uint16Array, bytes: 2 },
        5125: { Ctor: Uint32Array, bytes: 4 },
        5126: { Ctor: Float32Array, bytes: 4 }
    });

    const GLTF_SIZES = Object.freeze({
        SCALAR: 1,
        VEC2: 2,
        VEC3: 3,
        VEC4: 4,
        MAT2: 4,
        MAT3: 9,
        MAT4: 16
    });

    let cachedGLBBuffer = null;
    let cachedLoadPromise = null;
    let activeSpiderController = null;

    function logInfo(msg, data) {
        if (data !== undefined) console.info("[SpiderBoss]", msg, data);
        else console.info("[SpiderBoss]", msg);
    }

    function logWarn(msg, err) {
        if (err !== undefined) console.warn("[SpiderBoss]", msg, err);
        else console.warn("[SpiderBoss]", msg);
    }

    function getCorridorBounds() {
        const cfg = typeof LevelConfig !== "undefined"
            ? LevelConfig
            : { corridorWidth: 10, wallHeight: 8, corridorLength: 80 };
        // Desconta pilares laterais (largura 1.4m cada lado) e viga superior (0.9m)
        return {
            fullWidth: cfg.corridorWidth,
            usableWidth: Math.max(4.0, cfg.corridorWidth - 1.2),
            usableHeight: Math.max(3.5, cfg.wallHeight - 0.9),
            halfWallX: cfg.corridorWidth / 2
        };
    }

    async function fetchSpiderGLBOnce() {
        if (cachedGLBBuffer) return cachedGLBBuffer;
        if (cachedLoadPromise) return cachedLoadPromise;

        cachedLoadPromise = (async () => {
            for (let i = 0; i < SPIDER_GLB_PATHS.length; i++) {
                const path = SPIDER_GLB_PATHS[i];
                try {
                    const res = await fetch(path);
                    if (!res.ok) continue;
                    const buf = await res.arrayBuffer();
                    if (buf && buf.byteLength > 64) {
                        cachedGLBBuffer = buf;
                        logInfo("GLB da aranha carregado em cache:", path);
                        return cachedGLBBuffer;
                    }
                } catch (err) {
                    // Tenta o proximo caminho relativo
                }
            }
            logWarn("Nao foi possivel carregar 'Spider by Quaternius - yRYJiAJyiM.glb'. Verifique se o jogo esta rodando em servidor HTTP local e se o GLB esta na mesma pasta do HTML.");
            return null;
        })();

        return cachedLoadPromise;
    }

    function readAccessor(gltf, binBuffer, accIdx) {
        const acc = gltf.accessors[accIdx];
        const bv = gltf.bufferViews[acc.bufferView];
        const comp = GLTF_COMP[acc.componentType];
        const num = GLTF_SIZES[acc.type];
        const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
        const elemBytes = comp.bytes * num;
        const stride = bv.byteStride || elemBytes;

        if (stride === elemBytes) {
            return {
                array: new comp.Ctor(binBuffer, byteOffset, acc.count * num),
                itemSize: num,
                count: acc.count
            };
        }

        const out = new comp.Ctor(acc.count * num);
        const dv = new DataView(binBuffer);
        for (let i = 0; i < acc.count; i++) {
            const base = byteOffset + i * stride;
            for (let c = 0; c < num; c++) {
                const p = base + c * comp.bytes;
                if (acc.componentType === 5126) out[i * num + c] = dv.getFloat32(p, true);
                else if (acc.componentType === 5123) out[i * num + c] = dv.getUint16(p, true);
                else if (acc.componentType === 5121) out[i * num + c] = dv.getUint8(p);
                else if (acc.componentType === 5125) out[i * num + c] = dv.getUint32(p, true);
                else if (acc.componentType === 5122) out[i * num + c] = dv.getInt16(p, true);
                else out[i * num + c] = dv.getInt8(p);
            }
        }
        return { array: out, itemSize: num, count: acc.count };
    }

    function parseSpiderGLB(arrayBuffer) {
        const THREE = window.THREE;
        const view = new DataView(arrayBuffer);
        if (view.getUint32(0, true) !== 0x46546C67 || view.getUint32(4, true) !== 2) {
            throw new Error("Arquivo GLB invalido ou versao nao suportada.");
        }

        let offset = 12;
        let jsonText = null;
        let binBuffer = null;
        while (offset < arrayBuffer.byteLength) {
            const chunkLen = view.getUint32(offset, true);
            const chunkType = view.getUint32(offset + 4, true);
            const chunkStart = offset + 8;
            if (chunkType === 0x4E4F534A) {
                jsonText = new TextDecoder("utf-8").decode(new Uint8Array(arrayBuffer, chunkStart, chunkLen));
            } else if (chunkType === 0x004E4942) {
                binBuffer = arrayBuffer.slice(chunkStart, chunkStart + chunkLen);
            }
            offset = chunkStart + chunkLen;
        }

        if (!jsonText || !binBuffer) {
            throw new Error("Chunks JSON/BIN ausentes no GLB da aranha.");
        }

        const gltf = JSON.parse(jsonText);
        const skins = gltf.skins || [];
        const jointSet = new Set();
        for (let s = 0; s < skins.length; s++) {
            const joints = skins[s].joints || [];
            for (let j = 0; j < joints.length; j++) jointSet.add(joints[j]);
        }

        // Constroi materiais PBR corrigidos (Material = carapaca escura, Material.001 = olhos vermelhos)
        const materials = (gltf.materials || []).map((matDef, idx) => {
            const pbr = matDef.pbrMetallicRoughness || {};
            const cf = pbr.baseColorFactor || [0.1, 0.1, 0.1, 1.0];
            const isEyes = idx === 1 || (matDef.name === "Material.001");
            return new THREE.MeshStandardMaterial({
                name: matDef.name || ("SpiderMat_" + idx),
                color: new THREE.Color(cf[0], cf[1], cf[2]),
                roughness: isEyes ? 0.22 : 0.52,
                metalness: isEyes ? 0.15 : 0.22,
                emissive: isEyes ? new THREE.Color(0xaa0808) : new THREE.Color(0x000000),
                emissiveIntensity: isEyes ? 0.85 : 0.0,
                skinning: true
            });
        });

        const nodeDefs = gltf.nodes || [];
        const threeNodes = new Array(nodeDefs.length);
        const skinnedMeshesToBind = [];

        for (let i = 0; i < nodeDefs.length; i++) {
            const nd = nodeDefs[i];
            let obj;

            if (jointSet.has(i)) {
                obj = new THREE.Bone();
            } else if (nd.mesh !== undefined) {
                const meshDef = gltf.meshes[nd.mesh];
                const prims = meshDef.primitives || [];
                const isSkinned = nd.skin !== undefined;

                // Cube possui 2 primitivas (corpo + olhos), entao agrupa ambas sob o mesmo no
                const container = new THREE.Group();
                for (let p = 0; p < prims.length; p++) {
                    const prim = prims[p];
                    const geo = new THREE.BufferGeometry();
                    const a = prim.attributes;

                    if (a.POSITION !== undefined) {
                        geo.setAttribute("position", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.POSITION).array, 3));
                    }
                    if (a.NORMAL !== undefined) {
                        geo.setAttribute("normal", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.NORMAL).array, 3));
                    }
                    if (a.JOINTS_0 !== undefined) {
                        geo.setAttribute("skinIndex", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.JOINTS_0).array, 4));
                    }
                    if (a.WEIGHTS_0 !== undefined) {
                        geo.setAttribute("skinWeight", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.WEIGHTS_0).array, 4));
                    }
                    if (prim.indices !== undefined) {
                        geo.setIndex(new THREE.BufferAttribute(readAccessor(gltf, binBuffer, prim.indices).array, 1));
                    }
                    if (a.NORMAL === undefined) geo.computeVertexNormals();
                    geo.computeBoundingBox();
                    geo.computeBoundingSphere();

                    const mat = materials[prim.material] || materials[0];
                    const meshObj = isSkinned
                        ? new THREE.SkinnedMesh(geo, mat)
                        : new THREE.Mesh(geo, mat);
                    meshObj.name = (meshDef.name || "SpiderMesh") + "_prim" + p;
                    meshObj.castShadow = true;
                    meshObj.receiveShadow = true;
                    meshObj.frustumCulled = false;

                    if (isSkinned) {
                        skinnedMeshesToBind.push({ mesh: meshObj, skinIndex: nd.skin });
                    }
                    container.add(meshObj);
                }
                obj = container;
            } else {
                obj = new THREE.Object3D();
            }

            obj.name = nd.name || ("Node_" + i);
            if (nd.translation) obj.position.fromArray(nd.translation);
            if (nd.rotation) obj.quaternion.fromArray(nd.rotation);
            if (nd.scale) obj.scale.fromArray(nd.scale);
            threeNodes[i] = obj;
        }

        for (let i = 0; i < nodeDefs.length; i++) {
            const ch = nodeDefs[i].children;
            if (!ch) continue;
            for (let c = 0; c < ch.length; c++) {
                threeNodes[i].add(threeNodes[ch[c]]);
            }
        }

        const root = new THREE.Group();
        root.name = "SpiderGLBRoot";
        const sceneDef = gltf.scenes[gltf.scene || 0];
        for (let i = 0; i < sceneDef.nodes.length; i++) {
            root.add(threeNodes[sceneDef.nodes[i]]);
        }
        root.updateMatrixWorld(true);

        // Vincula o mesmo Skeleton a todas as primitivas skinned da aranha
        const builtSkeletons = {};
        for (let i = 0; i < skinnedMeshesToBind.length; i++) {
            const entry = skinnedMeshesToBind[i];
            if (!builtSkeletons[entry.skinIndex]) {
                const skinDef = skins[entry.skinIndex];
                const bones = skinDef.joints.map((idx) => threeNodes[idx]);
                const invArr = readAccessor(gltf, binBuffer, skinDef.inverseBindMatrices).array;
                const inverses = [];
                for (let b = 0; b < bones.length; b++) {
                    const m = new THREE.Matrix4();
                    m.fromArray(invArr, b * 16);
                    inverses.push(m);
                }
                builtSkeletons[entry.skinIndex] = new THREE.Skeleton(bones, inverses);
            }
            entry.mesh.bind(builtSkeletons[entry.skinIndex], new THREE.Matrix4());
        }

        const animations = [];
        const animDefs = gltf.animations || [];
        for (let a = 0; a < animDefs.length; a++) {
            const anim = animDefs[a];
            const tracks = [];
            for (let c = 0; c < anim.channels.length; c++) {
                const ch = anim.channels[c];
                const sampler = anim.samplers[ch.sampler];
                const target = threeNodes[ch.target.node];
                if (!target) continue;

                const times = readAccessor(gltf, binBuffer, sampler.input).array;
                const values = readAccessor(gltf, binBuffer, sampler.output).array;
                if (ch.target.path === "translation") {
                    tracks.push(new THREE.VectorKeyframeTrack(target.name + ".position", times, values));
                } else if (ch.target.path === "rotation") {
                    tracks.push(new THREE.QuaternionKeyframeTrack(target.name + ".quaternion", times, values));
                } else if (ch.target.path === "scale") {
                    tracks.push(new THREE.VectorKeyframeTrack(target.name + ".scale", times, values));
                }
            }
            animations.push(new THREE.AnimationClip(anim.name, -1, tracks));
        }

        return { root, animations, boneCount: jointSet.size };
    }

    class SpiderBossController {
        constructor(rootGroup) {
            this.THREE = window.THREE;
            this.root = rootGroup;
            this.modelContainer = new this.THREE.Group();
            this.modelContainer.name = "SpiderModelContainer";
            this.root.add(this.modelContainer);

            this.mixer = null;
            this.actions = {};
            this.currentAnim = null;
            this.isReady = false;
            this.isDisposed = false;

            // Dimensoes reais medidas do GLB em scale = 1.0 (atualizadas via Box3 ao carregar)
            this.baseDimensions = {
                width: 5.9368,
                height: 1.9492,
                length: 5.2697
            };

            this.lastAppliedScale = null;
            this.effectiveScale = 1.0;
            this.dimensions = { width: 5.94, height: 1.95, length: 5.27 };
            this.hitbox = new this.THREE.Box3();
            this.colliderRadiusX = 2.97;
            this.colliderRadiusZ = 2.63;
            this.attackDistance = 2.55;
            this.jumpMinDistance = 7.5;
            this.jumpMaxDistance = 16.5;

            // Estado de salto e ataque
            this.isJumping = false;
            this.jumpTimer = 0;
            this.jumpDuration = 0.708;
            this.jumpCooldown = 2.8;
            this.jumpStartPos = new this.THREE.Vector3();
            this.jumpTargetPos = new this.THREE.Vector3();
            this.isAttacking = false;
            this.attackTimer = 0;

            this.syncScaleAndPhysics(true);
        }

        async attachModel() {
            const buf = await fetchSpiderGLBOnce();
            if (!buf || this.isDisposed) return false;

            try {
                const parsed = parseSpiderGLB(buf.slice(0));
                if (this.isDisposed) return false;

                // Mede a Box3 real do modelo em escala 1.0 para alinhar os pes em y = 0
                parsed.root.updateMatrixWorld(true);
                const rawBox = new this.THREE.Box3().setFromObject(parsed.root);
                const rawSize = new this.THREE.Vector3();
                const rawCenter = new this.THREE.Vector3();
                rawBox.getSize(rawSize);
                rawBox.getCenter(rawCenter);

                if (rawSize.x > 0.05 && rawSize.y > 0.05 && rawSize.z > 0.05) {
                    this.baseDimensions.width = rawSize.x;
                    this.baseDimensions.height = rawSize.y;
                    this.baseDimensions.length = rawSize.z;
                }

                parsed.root.position.set(-rawCenter.x, -rawBox.min.y, -rawCenter.z);
                this.modelContainer.add(parsed.root);

                this.mixer = new this.THREE.AnimationMixer(parsed.root);
                for (let i = 0; i < parsed.animations.length; i++) {
                    const clip = parsed.animations[i];
                    const action = this.mixer.clipAction(clip);
                    if (clip.name === SPIDER_ANIM_NAMES.attack || clip.name === SPIDER_ANIM_NAMES.jump || clip.name === SPIDER_ANIM_NAMES.death) {
                        action.setLoop(this.THREE.LoopOnce, 1);
                        action.clampWhenFinished = true;
                    }
                    this.actions[clip.name] = action;
                }

                this.isReady = true;
                this.syncScaleAndPhysics(true);
                this.playAnimation(SPIDER_ANIM_NAMES.idle, 0.05);
                logInfo("Aranha 3D articulada integrada ao boss (" + parsed.boneCount + " bones, " + parsed.animations.length + " animacoes).");
                return true;
            } catch (err) {
                logWarn("Erro ao montar modelo GLB da aranha:", err);
                return false;
            }
        }

        syncScaleAndPhysics(force) {
            const requestedScale = Math.max(0.15, Number(SPIDER_CONFIG.scale) || 1.0);
            const bounds = getCorridorBounds();

            // Adapta a escala efetiva ao espaco fisico do corredor sem alterar SPIDER_CONFIG.scale
            const maxScaleByWidth = bounds.usableWidth / this.baseDimensions.width;
            const maxScaleByHeight = bounds.usableHeight / this.baseDimensions.height;
            const corridorMaxScale = Math.min(maxScaleByWidth, maxScaleByHeight);
            const finalScale = Math.min(requestedScale, corridorMaxScale);

            if (!force && Math.abs(finalScale - this.effectiveScale) < 0.0005 && this.lastAppliedScale === requestedScale) {
                return;
            }

            this.lastAppliedScale = requestedScale;
            this.effectiveScale = finalScale;
            this.modelContainer.scale.set(finalScale, finalScale, finalScale);

            this.dimensions.width = this.baseDimensions.width * finalScale;
            this.dimensions.height = this.baseDimensions.height * finalScale;
            this.dimensions.length = this.baseDimensions.length * finalScale;

            this.colliderRadiusX = this.dimensions.width * 0.48;
            this.colliderRadiusZ = this.dimensions.length * 0.48;
            // Distancia de contato/ataque proporcional ao comprimento fisico real da aranha
            this.attackDistance = Math.max(1.85, this.colliderRadiusZ + 0.65);

            if (this.root.userData && this.root.userData.monsterAura) {
                this.root.userData.monsterAura.position.set(0, this.dimensions.height * 0.85, this.colliderRadiusZ * 0.45);
            }

            this.updateHitbox();
        }

        updateHitbox() {
            const p = this.root.position;
            const halfW = this.dimensions.width * 0.46;
            const halfL = this.dimensions.length * 0.46;
            this.hitbox.min.set(p.x - halfW, p.y, p.z - halfL);
            this.hitbox.max.set(p.x + halfW, p.y + this.dimensions.height, p.z + halfL);
        }

        clampToCorridor(xVal) {
            const bounds = getCorridorBounds();
            const maxX = Math.max(0, bounds.halfWallX - this.colliderRadiusX - 0.15);
            return Math.max(-maxX, Math.min(maxX, xVal));
        }

        playAnimation(clipName, fadeDuration, timeScale) {
            if (!this.isReady || !this.mixer) return;
            const nextAction = this.actions[clipName];
            if (!nextAction) return;

            if (timeScale !== undefined) {
                nextAction.timeScale = timeScale;
            }

            if (this.currentAnim === clipName) {
                return;
            }

            const prevAction = this.currentAnim ? this.actions[this.currentAnim] : null;
            nextAction.reset();
            nextAction.enabled = true;
            nextAction.fadeIn(fadeDuration !== undefined ? fadeDuration : 0.18);
            nextAction.play();

            if (prevAction && prevAction !== nextAction) {
                prevAction.fadeOut(fadeDuration !== undefined ? fadeDuration : 0.18);
            }
            this.currentAnim = clipName;
        }

        updateMixer(dt) {
            if (this.mixer && this.isReady) {
                this.mixer.update(dt);
            }
        }

        dispose() {
            this.isDisposed = true;
            if (this.mixer) {
                this.mixer.stopAllAction();
                this.mixer = null;
            }
            this.actions = {};
        }
    }

    /**
     * Substitui diretamente createWallCrawlerBoss do jogo original.
     * Nao cria nem esconde o modelo antigo; instancia apenas a nova aranha 3D.
     */
    function createSpiderWallBoss(startX, startZ) {
        const THREE = window.THREE;
        if (activeSpiderController) {
            activeSpiderController.dispose();
            activeSpiderController = null;
        }

        const root = new THREE.Group();
        root.name = "SpiderBossRoot";
        root.position.set(startX, 0, startZ);

        const monsterAura = new THREE.PointLight(0xff0900, 2.4, 26);
        monsterAura.position.set(0, 1.8, 1.0);
        root.add(monsterAura);

        const controller = new SpiderBossController(root);
        activeSpiderController = controller;

        root.userData = {
            isWallBoss: true,
            isSpiderGLBBoss: true,
            controller: controller,
            monsterAura: monsterAura,
            stepPhase: 0,
            lastStepTrig: 0,
            speed: 7.65,
            isJumpscaring: false
        };

        controller.attachModel();

        if (typeof worldGroup !== "undefined" && worldGroup) {
            worldGroup.add(root);
        }
        return root;
    }

    /**
     * Substitui updateWallCrawlerBoss preservando toda a logica original
     * (perseguicao, escudo do Verity, tremor de camera, jumpscare, cutscene da fase 25)
     * e integrando animacoes reais, salto em direcao ao jogador e colisao de corredor.
     */
    function updateSpiderWallBoss(dt, time) {
        if (typeof activeWallBoss === "undefined" || !activeWallBoss || !activeWallBoss.userData) return;
        const b = activeWallBoss.userData;
        const ctrl = b.controller;
        if (!ctrl) return;

        ctrl.syncScaleAndPhysics(false);

        if (b.isJumpscaring) {
            ctrl.playAnimation(SPIDER_ANIM_NAMES.attack, 0.08, 1.25);
            ctrl.updateMixer(dt);
            return;
        }

        if (typeof bossCutsceneData !== "undefined" && bossCutsceneData && bossCutsceneData.active) {
            updateSpiderPhase25Cutscene(dt, time);
            return;
        }

        const dx = Player.x - activeWallBoss.position.x;
        const dz = Player.z - activeWallBoss.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (ctrl.jumpCooldown > 0) {
            ctrl.jumpCooldown -= dt;
        }

        // Salto em direcao ao jogador quando em distancia media
        if (!ctrl.isJumping && !ctrl.isAttacking && ctrl.jumpCooldown <= 0 && dist > ctrl.jumpMinDistance && dist < ctrl.jumpMaxDistance) {
            ctrl.isJumping = true;
            ctrl.jumpTimer = 0;
            ctrl.jumpCooldown = 4.2;
            ctrl.jumpStartPos.copy(activeWallBoss.position);
            const lungeRatio = 0.58;
            ctrl.jumpTargetPos.set(
                ctrl.clampToCorridor(activeWallBoss.position.x + dx * lungeRatio),
                0,
                activeWallBoss.position.z + dz * lungeRatio
            );
            ctrl.playAnimation(SPIDER_ANIM_NAMES.jump, 0.1, 1.0);
            if (typeof AudioSys !== "undefined") AudioSys.playBossStomp(0.85);
        }

        if (ctrl.isJumping) {
            ctrl.jumpTimer += dt;
            const prog = Math.min(1.0, ctrl.jumpTimer / ctrl.jumpDuration);
            // Acompanha suavemente o jogador durante o salto sem atravessar paredes
            ctrl.jumpTargetPos.x = ctrl.clampToCorridor(THREE.MathUtils.lerp(ctrl.jumpTargetPos.x, Player.x, dt * 3.0));
            activeWallBoss.position.x = THREE.MathUtils.lerp(ctrl.jumpStartPos.x, ctrl.jumpTargetPos.x, prog);
            activeWallBoss.position.z = THREE.MathUtils.lerp(ctrl.jumpStartPos.z, ctrl.jumpTargetPos.z, prog);
            const jumpArcHeight = Math.min(2.4, ctrl.dimensions.height * 0.9);
            activeWallBoss.position.y = Math.sin(prog * Math.PI) * jumpArcHeight;
            activeWallBoss.rotation.y = Math.atan2(Player.x - activeWallBoss.position.x, Player.z - activeWallBoss.position.z);

            if (prog >= 1.0) {
                ctrl.isJumping = false;
                activeWallBoss.position.y = 0;
                if (typeof AudioSys !== "undefined") AudioSys.playBossStomp(0.95);
            }
        } else {
            const targetX = ctrl.clampToCorridor(Player.x);
            activeWallBoss.position.x = THREE.MathUtils.lerp(activeWallBoss.position.x, targetX, dt * 3.8);
            activeWallBoss.rotation.y = Math.atan2((Player.x - activeWallBoss.position.x) * 0.5, dz);

            const chaseSpeed = dist > 22 ? b.speed * 1.28 : b.speed;
            if (dist > ctrl.attackDistance * 0.85) {
                activeWallBoss.position.z += Math.sign(dz) * chaseSpeed * dt;
                // Sincroniza velocidade da animacao de caminhada com a velocidade real e escala
                const walkRate = Math.max(0.85, Math.min(2.6, (chaseSpeed / 4.2) / Math.max(0.55, ctrl.effectiveScale)));
                ctrl.playAnimation(SPIDER_ANIM_NAMES.walk, 0.16, walkRate);

                b.stepPhase += dt * (8.5 * walkRate);
                const s = Math.sin(b.stepPhase);
                if ((b.lastStepTrig < 0 && s >= 0) || (b.lastStepTrig > 0 && s <= 0)) {
                    const prox = Math.max(0, 1 - dist / 45);
                    if (typeof AudioSys !== "undefined") AudioSys.playBossStomp(prox);
                }
                b.lastStepTrig = s;
            } else {
                ctrl.playAnimation(SPIDER_ANIM_NAMES.attack, 0.1, 1.15);
            }
        }

        ctrl.updateHitbox();
        ctrl.updateMixer(dt);

        if (dist < 22 && typeof camera !== "undefined") {
            const intensity = (1 - dist / 22) * 0.15;
            camera.position.x += (Math.random() - 0.5) * intensity;
            camera.position.y += (Math.random() - 0.5) * intensity;
        }

        if (dist < ctrl.attackDistance && !GameState.debugNoclip && !isTransitioning && !GameState.inCutscene) {
            if (GameState.perks.shield > 0) {
                GameState.perks.shield--;
                updateCoinsAndPerksHUD();
                SaveSys.save();
                ctrl.isJumping = false;
                activeWallBoss.position.y = 0;
                activeWallBoss.position.z += 16;
                AudioSys.playCoinSound();
                DialogSys.play(["🛡️ A Bênção Sorridente do Verity repeliu a Aranha! Corra!"]);
                return;
            }
            triggerSpiderJumpscare();
        }
    }

    function updateSpiderPhase25Cutscene(dt, time) {
        if (!bossCutsceneData || !bossCutsceneData.active || !activeWallBoss) return;
        bossCutsceneData.timer += dt;
        const t = bossCutsceneData.timer;
        const ctrl = activeWallBoss.userData.controller;

        if (!bossCutsceneData.lightsBlackout) {
            bossCutsceneData.lightsBlackout = true;
            corridorLights.forEach((cl) => {
                cl.light.color.setHex(0xff1100);
                cl.baseIntensity = 0.55;
            });
        }

        if (t < 1.3) {
            Player.yaw = THREE.MathUtils.lerp(Player.yaw, Math.PI, dt * 8.0);
            Player.pitch = THREE.MathUtils.lerp(Player.pitch, 0.12, dt * 6.5);
            activeWallBoss.position.y = THREE.MathUtils.lerp(activeWallBoss.position.y, 0.0, dt * 5.2);
            activeWallBoss.position.z = THREE.MathUtils.lerp(activeWallBoss.position.z, 22.8, dt * 4.0);
            camera.fov = THREE.MathUtils.lerp(camera.fov, 88, dt * 5);
            camera.updateProjectionMatrix();
            if (ctrl) ctrl.playAnimation(SPIDER_ANIM_NAMES.jump, 0.12, 0.9);
        } else if (t < 3.6) {
            Player.yaw = THREE.MathUtils.lerp(Player.yaw, Math.PI, dt * 10);
            Player.pitch = THREE.MathUtils.lerp(Player.pitch, 0.04, dt * 8);
            camera.fov = THREE.MathUtils.lerp(camera.fov, 60, dt * 6);
            camera.updateProjectionMatrix();
            activeWallBoss.position.z = THREE.MathUtils.lerp(activeWallBoss.position.z, 20.5, dt * 2.2);
            if (!bossCutsceneData.roared) {
                bossCutsceneData.roared = true;
                AudioSys.playBossScreech();
                flashRed();
            }
            if (ctrl) ctrl.playAnimation(SPIDER_ANIM_NAMES.attack, 0.12, 1.1);
            camera.position.x = (Math.random() - 0.5) * 0.24;
            camera.position.y = (Math.random() - 0.5) * 0.24;
        } else if (t < bossCutsceneData.duration) {
            Player.yaw = THREE.MathUtils.lerp(Player.yaw, 0, dt * 9.5);
            Player.pitch = THREE.MathUtils.lerp(Player.pitch, 0, dt * 9.5);
            camera.fov = THREE.MathUtils.lerp(camera.fov, 75, dt * 8);
            camera.updateProjectionMatrix();
            if (ctrl) ctrl.playAnimation(SPIDER_ANIM_NAMES.walk, 0.15, 1.3);
        } else {
            Player.yaw = 0;
            Player.pitch = 0;
            camera.fov = 75;
            camera.updateProjectionMatrix();
            bossCutsceneData.active = false;
            GameState.inCutscene = false;
        }

        if (ctrl) ctrl.updateMixer(dt);
    }

    function triggerSpiderJumpscare() {
        if (!activeWallBoss || GameState.inCutscene) return;
        const b = activeWallBoss.userData;
        const ctrl = b.controller;
        b.isJumpscaring = true;
        GameState.inCutscene = true;

        AudioSys.playBossScreech();
        AudioSys.playError();
        flashRed();

        const lookDir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, Player.yaw, 0));
        const frontDist = ctrl ? Math.max(1.8, ctrl.colliderRadiusZ * 0.85) : 2.0;
        const eyeOffsetY = ctrl ? Math.max(0.6, Player.y - ctrl.dimensions.height * 0.72) : (Player.y - 1.4);

        activeWallBoss.position.set(
            Player.x + lookDir.x * frontDist,
            eyeOffsetY,
            Player.z + lookDir.z * frontDist
        );
        activeWallBoss.lookAt(Player.x, activeWallBoss.position.y, Player.z);
        Player.pitch = 0.04;

        if (ctrl) ctrl.playAnimation(SPIDER_ANIM_NAMES.attack, 0.05, 1.35);

        DialogSys.play(["A ARANHA TE ALCANÇOU! Observe o corredor mais rápido e use as portas laterais se houver anomalia!"]);
        setTimeout(() => {
            fadeToBlack(() => {
                GameState.inCutscene = false;
                GameState.progressPhase = 25;
                GameState.isReturning = false;
                SaveSys.save();
                loadPhase(25);
                setTimeout(() => { isTransitioning = false; }, 500);
            });
        }, 1350);
    }

    function updateSpiderCliffCutscene(dt, time) {
        if (!cliffCutsceneData || !cliffCutsceneData.active) return;
        cliffCutsceneData.timer += dt;
        const t = cliffCutsceneData.timer;
        const { actor1, actor2, isCoop } = cliffCutsceneData;
        const ctrl = activeWallBoss && activeWallBoss.userData ? activeWallBoss.userData.controller : null;

        const animateActorRun = (act, speedMult, jumping) => {
            if (!act || !act.userData) return;
            const rig = act.userData;
            if (jumping) {
                rig.lArm.rotation.x = -2.2 + Math.sin(time * 8) * 0.25;
                rig.rArm.rotation.x = -2.1 + Math.cos(time * 8) * 0.25;
                rig.lLeg.rotation.x = 0.45;
                rig.rLeg.rotation.x = -0.35;
            } else {
                const sw = Math.sin(time * speedMult) * 0.75;
                rig.lLeg.rotation.x = -sw;
                rig.rLeg.rotation.x = sw;
                rig.lArm.rotation.x = sw * 0.8;
                rig.rArm.rotation.x = -sw * 0.8;
            }
        };

        if (t < 3.2) {
            const prog = t / 3.2;
            const curZ = THREE.MathUtils.lerp(8.0, -12.6, prog);
            actor1.position.set(isCoop ? -0.95 : 0, 0, curZ);
            if (actor2) actor2.position.set(0.95, 0, curZ + 0.35);
            animateActorRun(actor1, 18, false);
            animateActorRun(actor2, 18, false);
            if (activeWallBoss) {
                activeWallBoss.position.set(0, 0, THREE.MathUtils.lerp(18.5, -3.5, prog));
                if (ctrl) ctrl.playAnimation(SPIDER_ANIM_NAMES.walk, 0.12, 1.8);
            }
            if (t > 0.8 && !cliffCutsceneData.screechPlayed) {
                cliffCutsceneData.screechPlayed = true;
                AudioSys.playBossScreech();
            }
            playerRig.position.set(4.8, 3.2, curZ - 4.5);
            playerRig.rotation.set(0, 0, 0);
            camera.rotation.set(0, 0, 0);
            camera.lookAt(0, 1.8, curZ + 2.5);
        } else if (t < 5.4) {
            const jt = (t - 3.2) / 2.2;
            const jumpZ = THREE.MathUtils.lerp(-12.6, -22.5, jt);
            const jumpY = Math.sin(jt * Math.PI * 0.65) * 1.8 - (jt * jt * 6.5);
            actor1.position.set(isCoop ? -1.05 : 0, jumpY, jumpZ);
            actor1.rotation.x = -jt * 0.45;
            actor1.rotation.y = Math.PI;
            if (actor2) {
                actor2.position.set(1.05, jumpY - 0.25, jumpZ + 0.4);
                actor2.rotation.x = -jt * 0.42;
                actor2.rotation.y = Math.PI;
            }
            animateActorRun(actor1, 10, true);
            animateActorRun(actor2, 10, true);
            if (activeWallBoss) {
                const bossZ = THREE.MathUtils.lerp(-3.5, -15.8, jt);
                const bossY = Math.sin(jt * Math.PI * 0.7) * 1.2;
                activeWallBoss.position.set(0, bossY, bossZ);
                activeWallBoss.rotation.x = jt * 0.55;
                if (ctrl) ctrl.playAnimation(SPIDER_ANIM_NAMES.jump, 0.1, 1.0);
            }
            if (!cliffCutsceneData.fallRoarPlayed && jt > 0.45) {
                cliffCutsceneData.fallRoarPlayed = true;
                AudioSys.playBossScreech();
                flashRed();
            }
            playerRig.position.set(5.6, jumpY + 1.8, jumpZ - 3.2);
            camera.lookAt(0, jumpY + 1.6, -14.5);
        } else if (t < 9.8) {
            const ft = (t - 5.4) / 4.4;
            const floatY = -4.5 - ft * 3.0;
            actor1.position.set(isCoop ? -1.1 : 0, floatY, -23.5);
            if (actor2) actor2.position.set(1.1, floatY - 0.3, -23.2);
            if (activeWallBoss) {
                const spiderFallY = -0.4 - (ft * ft * 68.0);
                const spiderFallZ = -15.8 - ft * 6.5;
                activeWallBoss.position.set(0, spiderFallY, spiderFallZ);
                activeWallBoss.rotation.x = 0.55 + ft * 3.2;
                activeWallBoss.rotation.z = Math.sin(ft * 10) * 0.65;
                if (ctrl) ctrl.playAnimation(SPIDER_ANIM_NAMES.death, 0.12, 1.0);
            }
            playerRig.position.set(0, floatY + 4.8, -26.5);
            camera.lookAt(0, floatY - 12.0 * ft, -17.0);
        } else if (!cliffCutsceneData.finished) {
            cliffCutsceneData.finished = true;
            cliffCutsceneData.active = false;
            if (bodyGroup) bodyGroup.visible = true;
            camera.rotation.set(0, 0, 0);
            triggerEpicEnding(GameState.isHardMode);
        }

        if (ctrl) ctrl.updateMixer(dt);
    }

    // Substitui diretamente as funcoes globais do boss definidas em The_Run_Organizado.html
    window.createWallCrawlerBoss = createSpiderWallBoss;
    window.updateWallCrawlerBoss = updateSpiderWallBoss;
    window.updatePhase25BossCutscene = updateSpiderPhase25Cutscene;
    window.triggerBossJumpscare = triggerSpiderJumpscare;
    window.updateCliffEscapeCutscene = updateSpiderCliffCutscene;

    // Pre-carrega o GLB da aranha uma unica vez ao abrir o jogo
    fetchSpiderGLBOnce();
})();