(function () {
    "use strict";

    if (window.__THE_RUN_PLAYERFIX_INSTALLED__) {
        return;
    }
    window.__THE_RUN_PLAYERFIX_INSTALLED__ = true;

    const SKELETON_GLB_PATHS = [
        "./Skeleton by Quaternius - yq5ATpujSt.glb",
        "Skeleton by Quaternius - yq5ATpujSt.glb",
        "./Skeleton.glb",
        "Skeleton.glb"
    ];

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

    let cachedSkeletonGLB = null;
    let cachedLoadPromise = null;
    let activeCutsceneMixers = [];

    function logInfo(msg, data) {
        if (data !== undefined) console.info("[PlayerFix]", msg, data);
        else console.info("[PlayerFix]", msg);
    }

    function logWarn(msg, err) {
        if (err !== undefined) console.warn("[PlayerFix]", msg, err);
        else console.warn("[PlayerFix]", msg);
    }

    function smoothstep01(x) {
        const t = Math.max(0, Math.min(1, x));
        return t * t * (3 - 2 * t);
    }

    function smootherstep01(x) {
        const t = Math.max(0, Math.min(1, x));
        return t * t * t * (t * (t * 6 - 15) + 10);
    }

    async function fetchSkeletonGLBOnce() {
        if (cachedSkeletonGLB) return cachedSkeletonGLB;
        if (cachedLoadPromise) return cachedLoadPromise;

        cachedLoadPromise = (async () => {
            try {
                const eng = window.__THE_RUN_REALISM_ENGINE__;
                if (eng && eng.playerController && eng.playerController.sourceBuffer) {
                    cachedSkeletonGLB = eng.playerController.sourceBuffer;
                    return cachedSkeletonGLB;
                }
            } catch (e) {}

            for (let i = 0; i < SKELETON_GLB_PATHS.length; i++) {
                const url = SKELETON_GLB_PATHS[i];
                try {
                    const res = await fetch(url);
                    if (!res.ok) continue;
                    const buf = await res.arrayBuffer();
                    if (buf && buf.byteLength > 64) {
                        cachedSkeletonGLB = buf;
                        logInfo("GLB do Esqueleto carregado em cache:", url);
                        return cachedSkeletonGLB;
                    }
                } catch (e) {
                    // Tenta proximo caminho relativo
                }
            }
            logWarn("Nao foi possivel carregar 'Skeleton by Quaternius - yq5ATpujSt.glb'.");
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

    async function buildSkeletonInstance(arrayBuffer) {
        const THREE = window.THREE;
        const view = new DataView(arrayBuffer);
        if (view.getUint32(0, true) !== 0x46546C67 || view.getUint32(4, true) !== 2) {
            throw new Error("Assinatura GLB invalida.");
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

        const gltf = JSON.parse(jsonText);
        const images = gltf.images || [];
        const decodedImages = [];

        for (let i = 0; i < images.length; i++) {
            const imgDef = images[i];
            const bv = gltf.bufferViews[imgDef.bufferView];
            const bytes = new Uint8Array(binBuffer, bv.byteOffset || 0, bv.byteLength);
            const blob = new Blob([bytes], { type: imgDef.mimeType || "image/png" });
            const url = URL.createObjectURL(blob);
            const imgEl = await new Promise((resolve, reject) => {
                const el = new Image();
                el.onload = () => { URL.revokeObjectURL(url); resolve(el); };
                el.onerror = (err) => { URL.revokeObjectURL(url); reject(err); };
                el.src = url;
            });
            decodedImages.push(imgEl);
        }

        const textures = (gltf.textures || []).map((tDef) => {
            const tex = new THREE.Texture(decodedImages[tDef.source]);
            tex.flipY = false;
            tex.encoding = THREE.sRGBEncoding;
            tex.needsUpdate = true;
            return tex;
        });

        const skins = gltf.skins || [];
        const jointSet = new Set();
        for (let s = 0; s < skins.length; s++) {
            const jList = skins[s].joints || [];
            for (let j = 0; j < jList.length; j++) jointSet.add(jList[j]);
        }

        const nodeDefs = gltf.nodes || [];
        const threeNodes = new Array(nodeDefs.length);
        const skinnedEntries = [];

        // Garante nomes unicos para cada bone/no antes de montar as tracks do PropertyBinding
        const usedNames = new Set();
        for (let i = 0; i < nodeDefs.length; i++) {
            const nd = nodeDefs[i];
            let obj;

            if (jointSet.has(i)) {
                obj = new THREE.Bone();
            } else if (nd.mesh !== undefined) {
                const meshDef = gltf.meshes[nd.mesh];
                const prim = meshDef.primitives[0];
                const isSkinned = nd.skin !== undefined;
                const isWeapon = (meshDef.name || "").toLowerCase().includes("weapon")
                    || (meshDef.name || "").toLowerCase().includes("dagger");

                const geo = new THREE.BufferGeometry();
                const a = prim.attributes;
                if (a.POSITION !== undefined) geo.setAttribute("position", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.POSITION).array, 3));
                if (a.NORMAL !== undefined) geo.setAttribute("normal", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.NORMAL).array, 3));
                if (a.TEXCOORD_0 !== undefined) geo.setAttribute("uv", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.TEXCOORD_0).array, 2));
                if (a.JOINTS_0 !== undefined) geo.setAttribute("skinIndex", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.JOINTS_0).array, 4));
                if (a.WEIGHTS_0 !== undefined) geo.setAttribute("skinWeight", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.WEIGHTS_0).array, 4));
                if (prim.indices !== undefined) geo.setIndex(new THREE.BufferAttribute(readAccessor(gltf, binBuffer, prim.indices).array, 1));
                if (a.NORMAL === undefined) geo.computeVertexNormals();

                const matDef = (gltf.materials && gltf.materials[prim.material]) || {};
                const pbr = matDef.pbrMetallicRoughness || {};
                const baseTex = pbr.baseColorTexture ? textures[pbr.baseColorTexture.index] : null;

                const mat = new THREE.MeshStandardMaterial({
                    map: baseTex || null,
                    roughness: isWeapon ? 0.35 : 0.72,
                    metalness: isWeapon ? 0.72 : 0.08,
                    skinning: isSkinned
                });

                if (isSkinned) {
                    obj = new THREE.SkinnedMesh(geo, mat);
                    obj.frustumCulled = false;
                    skinnedEntries.push({ mesh: obj, skinIndex: nd.skin });
                } else {
                    obj = new THREE.Mesh(geo, mat);
                }
                obj.castShadow = true;
                obj.receiveShadow = true;
            } else {
                obj = new THREE.Object3D();
            }

            let safeName = (nd.name || ("Node_" + i)).replace(/[.\[\]:/]/g, "_");
            if (usedNames.has(safeName)) {
                safeName = safeName + "_" + i;
            }
            usedNames.add(safeName);
            obj.name = safeName;

            if (nd.translation) obj.position.fromArray(nd.translation);
            if (nd.rotation) obj.quaternion.fromArray(nd.rotation);
            if (nd.scale) obj.scale.fromArray(nd.scale);
            threeNodes[i] = obj;
        }

        for (let i = 0; i < nodeDefs.length; i++) {
            const ch = nodeDefs[i].children;
            if (!ch) continue;
            for (let c = 0; c < ch.length; c++) threeNodes[i].add(threeNodes[ch[c]]);
        }

        const root = new THREE.Group();
        root.name = "CutsceneSkeletonRoot";
        const sceneDef = gltf.scenes[gltf.scene || 0];
        for (let i = 0; i < sceneDef.nodes.length; i++) {
            root.add(threeNodes[sceneDef.nodes[i]]);
        }
        root.updateMatrixWorld(true);

        for (let i = 0; i < skinnedEntries.length; i++) {
            const entry = skinnedEntries[i];
            const skinDef = skins[entry.skinIndex];
            const bones = skinDef.joints.map((idx) => threeNodes[idx]);
            const invArr = readAccessor(gltf, binBuffer, skinDef.inverseBindMatrices).array;
            const inverses = [];
            for (let b = 0; b < bones.length; b++) {
                const m = new THREE.Matrix4();
                m.fromArray(invArr, b * 16);
                inverses.push(m);
            }
            entry.mesh.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4());
        }

        // Normaliza altura para 2.85m e alinha pes em y = 0, frente voltada para -Z
        const wrapper = new THREE.Group();
        wrapper.add(root);
        wrapper.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scaleFactor = 2.85 / (size.y > 0.01 ? size.y : 1.5);
        root.scale.multiplyScalar(scaleFactor);
        wrapper.updateMatrixWorld(true);

        const scaledBox = new THREE.Box3().setFromObject(root);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);
        root.position.set(-center.x, -scaledBox.min.y, -center.z);
        wrapper.rotation.y = Math.PI;

        const mixer = new THREE.AnimationMixer(root);
        const actions = {};
        const animDefs = gltf.animations || [];

        for (let a = 0; a < animDefs.length; a++) {
            const anim = animDefs[a];
            const tracks = [];
            for (let c = 0; c < anim.channels.length; c++) {
                const ch = anim.channels[c];
                const sampler = anim.samplers[ch.sampler];
                const target = threeNodes[ch.target.node];
                if (!target) continue;
                const times = new Float32Array(readAccessor(gltf, binBuffer, sampler.input).array);
                const values = new Float32Array(readAccessor(gltf, binBuffer, sampler.output).array);
                if (ch.target.path === "translation") {
                    tracks.push(new THREE.VectorKeyframeTrack(target.name + ".position", times, values));
                } else if (ch.target.path === "rotation") {
                    tracks.push(new THREE.QuaternionKeyframeTrack(target.name + ".quaternion", times, values));
                } else if (ch.target.path === "scale") {
                    tracks.push(new THREE.VectorKeyframeTrack(target.name + ".scale", times, values));
                }
            }
            const clip = new THREE.AnimationClip(anim.name, -1, tracks);
            const action = mixer.clipAction(clip);
            const lower = anim.name.toLowerCase();

            if (lower.includes("|run|")) {
                action.setLoop(THREE.LoopRepeat, Infinity);
                actions.run = action;
            } else if (lower.includes("|walk|")) {
                action.setLoop(THREE.LoopRepeat, Infinity);
                actions.walk = action;
            } else if (lower.includes("|idle|")) {
                action.setLoop(THREE.LoopRepeat, Infinity);
                actions.idle = action;
            } else if (lower.includes("|jump_idle")) {
                action.setLoop(THREE.LoopRepeat, Infinity);
                actions.jumpIdle = action;
            } else if (lower.includes("|jump|")) {
                action.setLoop(THREE.LoopOnce, 1);
                action.clampWhenFinished = true;
                actions.jump = action;
            } else if (lower.includes("|wave|")) {
                actions.wave = action;
            }
        }

        // Lanterna acesa na mao direita do esqueleto durante a fuga
        let rHandBone = null;
        root.traverse((o) => {
            if (o.isBone && (o.name.startsWith("LowerArm_R") || o.name.startsWith("Middle1_R"))) {
                rHandBone = o;
            }
        });
        if (rHandBone) {
            const torchLight = new THREE.SpotLight(0xffe9c4, 2.2, 34, Math.PI / 4.5, 0.7, 1.5);
            torchLight.position.set(0, 0.002, 0);
            const targetObj = new THREE.Object3D();
            targetObj.position.set(0, 0.015, 0.01);
            rHandBone.add(targetObj);
            torchLight.target = targetObj;
            rHandBone.add(torchLight);
        }

        return { wrapper, mixer, actions };
    }

    function playSkeletonAnim(rigData, key, fadeSec, timeScale) {
        if (!rigData || !rigData.actions) return;
        const next = rigData.actions[key] || rigData.actions.run || rigData.actions.walk || rigData.actions.idle;
        if (!next) return;

        next.enabled = true;
        next.setEffectiveWeight(1.0);
        if (timeScale !== undefined) {
            next.setEffectiveTimeScale(timeScale);
        }

        if (rigData.currentKey === key && next.isRunning()) {
            return;
        }

        const prev = rigData.currentKey ? rigData.actions[rigData.currentKey] : null;
        next.reset();
        next.play();

        if (prev && prev !== next) {
            prev.crossFadeTo(next, fadeSec !== undefined ? fadeSec : 0.16, false);
        }
        rigData.currentKey = key;
    }

    async function replaceCutsceneActorWithSkeleton(actorGroup, initialState) {
        if (!actorGroup) return null;
        for (let i = 0; i < actorGroup.children.length; i++) {
            actorGroup.children[i].visible = false;
        }

        const buf = await fetchSkeletonGLBOnce();
        if (!buf) {
            for (let i = 0; i < actorGroup.children.length; i++) {
                actorGroup.children[i].visible = true;
            }
            return null;
        }

        try {
            const built = await buildSkeletonInstance(buf);
            while (actorGroup.children.length > 0) {
                actorGroup.remove(actorGroup.children[0]);
            }
            actorGroup.add(built.wrapper);

            const rigData = {
                wrapper: built.wrapper,
                mixer: built.mixer,
                actions: built.actions,
                currentKey: null
            };
            actorGroup.userData.skeletonRig = rigData;
            activeCutsceneMixers.push(built.mixer);

            // Dispara imediatamente a animacao de corrida e avanca 1 tick para evitar pose T inicial
            playSkeletonAnim(rigData, initialState || "run", 0.0, 1.45);
            built.mixer.update(0.016);
            return rigData;
        } catch (err) {
            logWarn("Erro ao substituir ator da cutscene pelo Esqueleto GLB:", err);
            return null;
        }
    }

    function createEpicCliffAtmosphere(world) {
        const THREE = window.THREE;
        if (!world) return {};

        const emberCount = 160;
        const positions = new Float32Array(emberCount * 3);
        const speeds = new Float32Array(emberCount);
        for (let i = 0; i < emberCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 18.0;
            positions[i * 3 + 1] = -28.0 + Math.random() * 44.0;
            positions[i * 3 + 2] = -32.0 + Math.random() * 45.0;
            speeds[i] = 3.5 + Math.random() * 6.5;
        }

        const emberGeo = new THREE.BufferGeometry();
        emberGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        const emberMat = new THREE.PointsMaterial({
            color: 0xff3b2f,
            size: 0.24,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const embers = new THREE.Points(emberGeo, emberMat);
        world.add(embers);

        const rimLight = new THREE.SpotLight(0xff2244, 3.2, 65, Math.PI / 3.2, 0.75, 1.2);
        rimLight.position.set(0, 18, -36);
        const rimTarget = new THREE.Object3D();
        rimTarget.position.set(0, 0, -10);
        world.add(rimTarget);
        rimLight.target = rimTarget;
        world.add(rimLight);

        const shockwave = new THREE.Mesh(
            new THREE.RingGeometry(0.4, 1.2, 32),
            new THREE.MeshBasicMaterial({
                color: 0xff3344,
                transparent: true,
                opacity: 0.0,
                side: THREE.DoubleSide,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            })
        );
        shockwave.rotation.x = -Math.PI / 2;
        shockwave.position.set(0, 0.08, -13.2);
        world.add(shockwave);

        return { embers, emberPositions: positions, emberSpeeds: speeds, rimLight, shockwave };
    }

    function disposeActiveCutsceneMixers() {
        for (let i = 0; i < activeCutsceneMixers.length; i++) {
            try {
                activeCutsceneMixers[i].stopAllAction();
            } catch (e) {}
        }
        activeCutsceneMixers = [];
    }

    const origTriggerCliffEscapeCutscene = typeof window.triggerCliffEscapeCutscene === "function"
        ? window.triggerCliffEscapeCutscene
        : null;

    window.triggerCliffEscapeCutscene = function (forceCoopVisual = false) {
        disposeActiveCutsceneMixers();

        if (origTriggerCliffEscapeCutscene) {
            origTriggerCliffEscapeCutscene(forceCoopVisual);
        }

        if (typeof cliffCutsceneData === "undefined" || !cliffCutsceneData) return;

        cliffCutsceneData.epicFX = createEpicCliffAtmosphere(
            typeof worldGroup !== "undefined" ? worldGroup : null
        );
        cliffCutsceneData.jumpAnimTriggered = false;
        cliffCutsceneData.smoothLookTarget = new window.THREE.Vector3(0, 1.75, 10.5);

        if (cliffCutsceneData.actor1) {
            replaceCutsceneActorWithSkeleton(cliffCutsceneData.actor1, "run");
        }
        if (cliffCutsceneData.actor2) {
            replaceCutsceneActorWithSkeleton(cliffCutsceneData.actor2, "run");
        }
    };

    window.updateCliffEscapeCutscene = function (dt, time) {
        if (typeof cliffCutsceneData === "undefined" || !cliffCutsceneData || !cliffCutsceneData.active) return;
        const THREE = window.THREE;

        cliffCutsceneData.timer += dt;
        const t = cliffCutsceneData.timer;
        const { actor1, actor2, isCoop, epicFX } = cliffCutsceneData;

        const skel1 = actor1 && actor1.userData ? actor1.userData.skeletonRig : null;
        const skel2 = actor2 && actor2.userData ? actor2.userData.skeletonRig : null;
        const bossUserData = (typeof activeWallBoss !== "undefined" && activeWallBoss) ? activeWallBoss.userData : null;
        const spiderCtrl = bossUserData && bossUserData.controller ? bossUserData.controller : null;

        if (!cliffCutsceneData.smoothLookTarget) {
            cliffCutsceneData.smoothLookTarget = new THREE.Vector3(0, 1.75, 10.0);
        }

        // Atualiza brasas ascendentes do abismo
        if (epicFX && epicFX.embers && epicFX.emberPositions) {
            const posArr = epicFX.emberPositions;
            const spdArr = epicFX.emberSpeeds;
            for (let i = 0; i < spdArr.length; i++) {
                posArr[i * 3 + 1] += spdArr[i] * dt;
                posArr[i * 3] += Math.sin(time * 2.5 + i) * 0.4 * dt;
                if (posArr[i * 3 + 1] > 18.0) {
                    posArr[i * 3 + 1] = -28.0;
                }
            }
            epicFX.embers.geometry.attributes.position.needsUpdate = true;
        }

        const animateFallback = (act, speedMult, jumping) => {
            if (!act || !act.userData || act.userData.skeletonRig || !act.userData.lLeg) return;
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

        // FASE 1 (0.0s -> 3.2s): Corrida frenetica pelo penhasco com inclinacao natural de corpo
        if (t < 3.2) {
            const prog = t / 3.2;
            const curZ = THREE.MathUtils.lerp(9.0, -12.4, prog);

            if (actor1) {
                actor1.position.set(isCoop ? -1.05 : 0, 0, curZ);
                actor1.rotation.set(0.08, 0, Math.sin(time * 14) * 0.04);
            }
            if (actor2) {
                actor2.position.set(1.05, 0, curZ + 0.45);
                actor2.rotation.set(0.08, 0, -Math.sin(time * 14) * 0.04);
            }

            if (skel1) {
                playSkeletonAnim(skel1, "run", 0.08, 1.5);
                skel1.mixer.update(dt);
            } else {
                animateFallback(actor1, 18, false);
            }

            if (skel2) {
                playSkeletonAnim(skel2, "run", 0.08, 1.45);
                skel2.mixer.update(dt);
            } else {
                animateFallback(actor2, 18, false);
            }

            if (typeof activeWallBoss !== "undefined" && activeWallBoss) {
                const bossZ = THREE.MathUtils.lerp(19.5, -3.2, prog);
                activeWallBoss.position.set(0, 0, bossZ);
                activeWallBoss.rotation.set(0, Math.PI, 0);
                if (spiderCtrl) {
                    spiderCtrl.playAnimation("SpiderArmature|Spider_Walk", 0.12, 2.0);
                    spiderCtrl.updateMixer(dt);
                }
            }

            if (t > 0.7 && !cliffCutsceneData.screechPlayed) {
                cliffCutsceneData.screechPlayed = true;
                if (typeof AudioSys !== "undefined") AudioSys.playBossScreech();
            }

            const easeCam = smoothstep01(prog);
            const camX = THREE.MathUtils.lerp(2.6, 5.1, easeCam);
            const camY = THREE.MathUtils.lerp(2.1, 3.0, easeCam) + Math.sin(time * 16) * 0.04;
            const camZ = curZ - THREE.MathUtils.lerp(3.2, 4.8, easeCam);

            playerRig.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 12));
            playerRig.rotation.set(0, 0, 0);
            camera.rotation.set(0, 0, 0);
            camera.fov = THREE.MathUtils.lerp(camera.fov, 82, dt * 4.0);
            camera.updateProjectionMatrix();

            const desiredLook = new THREE.Vector3(0, 1.75, curZ + 2.2);
            cliffCutsceneData.smoothLookTarget.lerp(desiredLook, Math.min(1, dt * 10));
            camera.lookAt(cliffCutsceneData.smoothLookTarget);
        }
        // FASE 2 (3.2s -> 5.8s): Salto epico com giro suave no ar e camera cinematografica amortecida
        else if (t < 5.8) {
            const jt = (t - 3.2) / 2.6;
            const jumpZ = THREE.MathUtils.lerp(-12.4, -23.0, smoothstep01(jt));
            const jumpY = Math.sin(jt * Math.PI * 0.68) * 2.45 - (jt * jt * 5.6);

            if (!cliffCutsceneData.jumpAnimTriggered) {
                cliffCutsceneData.jumpAnimTriggered = true;
                if (skel1) playSkeletonAnim(skel1, "jump", 0.12, 0.85);
                if (skel2) playSkeletonAnim(skel2, "jump", 0.12, 0.85);
            }
            if (jt > 0.36) {
                if (skel1 && skel1.actions.jumpIdle) playSkeletonAnim(skel1, "jumpIdle", 0.22, 1.0);
                if (skel2 && skel2.actions.jumpIdle) playSkeletonAnim(skel2, "jumpIdle", 0.22, 1.0);
            }

            // Giro suave no ar (smootherstep elimina qualquer tranco brusco na rotacao)
            const turnProgress = smootherstep01((jt - 0.12) / 0.72);
            const smoothYaw = THREE.MathUtils.lerp(0, Math.PI, turnProgress);
            const smoothPitch = -Math.sin(jt * Math.PI) * 0.22;

            if (actor1) {
                actor1.position.set(isCoop ? -1.15 : 0, jumpY, jumpZ);
                actor1.rotation.set(smoothPitch, smoothYaw, 0);
            }
            if (actor2) {
                const turnProgress2 = smootherstep01((jt - 0.16) / 0.74);
                actor2.position.set(1.15, jumpY - 0.2, jumpZ + 0.45);
                actor2.rotation.set(smoothPitch * 0.9, THREE.MathUtils.lerp(0, Math.PI, turnProgress2), 0);
            }

            if (skel1) skel1.mixer.update(dt);
            else animateFallback(actor1, 10, true);

            if (skel2) skel2.mixer.update(dt);
            else animateFallback(actor2, 10, true);

            if (typeof activeWallBoss !== "undefined" && activeWallBoss) {
                const bossZ = THREE.MathUtils.lerp(-3.2, -16.2, smoothstep01(jt));
                const bossY = Math.sin(jt * Math.PI * 0.72) * 1.45 - Math.max(0, jt - 0.65) * 4.5;
                activeWallBoss.position.set(0, bossY, bossZ);
                activeWallBoss.rotation.x = smootherstep01(jt) * 0.65;
                if (spiderCtrl) {
                    spiderCtrl.playAnimation(jt < 0.55 ? "SpiderArmature|Spider_Jump" : "SpiderArmature|Spider_Attack", 0.1, 1.1);
                    spiderCtrl.updateMixer(dt);
                }
            }

            if (epicFX && epicFX.shockwave && jt < 0.45) {
                const swProg = jt / 0.45;
                const swScale = 1.0 + swProg * 6.5;
                epicFX.shockwave.scale.set(swScale, swScale, 1);
                epicFX.shockwave.material.opacity = (1.0 - swProg) * 0.75;
            }

            if (!cliffCutsceneData.fallRoarPlayed && jt > 0.42) {
                cliffCutsceneData.fallRoarPlayed = true;
                if (typeof AudioSys !== "undefined") AudioSys.playBossScreech();
                if (typeof flashRed === "function") flashRed();
            }

            // Orbita suave da camera sem salto de posicao
            const orbitEase = smootherstep01(jt);
            const orbitX = THREE.MathUtils.lerp(5.1, 3.2, orbitEase);
            const desiredCamPos = new THREE.Vector3(orbitX, jumpY + 1.9, jumpZ - 3.6);
            playerRig.position.lerp(desiredCamPos, Math.min(1, dt * 7.5));
            camera.fov = THREE.MathUtils.lerp(camera.fov, 68, dt * 4.0);
            camera.updateProjectionMatrix();

            const desiredLook = new THREE.Vector3(0, jumpY + 1.25, -16.0);
            cliffCutsceneData.smoothLookTarget.lerp(desiredLook, Math.min(1, dt * 7.5));
            camera.lookAt(cliffCutsceneData.smoothLookTarget);
        }
        // FASE 3 (5.8s -> 10.4s): Queda vertiginosa da aranha nas profundezas do abismo com transicao suave de camera
        else if (t < 10.4) {
            const ft = (t - 5.8) / 4.6;
            const easeFall = smoothstep01(ft);
            const floatY = -4.2 - ft * 2.6;

            if (actor1) {
                actor1.position.set(isCoop ? -1.15 : 0, floatY, -23.8);
                actor1.rotation.set(0.06, Math.PI, 0);
            }
            if (actor2) {
                actor2.position.set(1.15, floatY - 0.25, -23.5);
                actor2.rotation.set(0.06, Math.PI, 0);
            }

            if (skel1) {
                if (skel1.actions.jumpIdle) playSkeletonAnim(skel1, "jumpIdle", 0.2, 0.85);
                skel1.mixer.update(dt);
            }
            if (skel2) {
                if (skel2.actions.jumpIdle) playSkeletonAnim(skel2, "jumpIdle", 0.2, 0.85);
                skel2.mixer.update(dt);
            }

            if (typeof activeWallBoss !== "undefined" && activeWallBoss) {
                const spiderFallY = -1.6 - (ft * ft * 74.0);
                const spiderFallZ = -16.2 - ft * 5.5;
                activeWallBoss.position.set(0, spiderFallY, spiderFallZ);
                activeWallBoss.rotation.x = 0.65 + ft * 3.6;
                activeWallBoss.rotation.z = Math.sin(ft * 11) * 0.7;
                if (spiderCtrl) {
                    spiderCtrl.playAnimation("SpiderArmature|Spider_Death", 0.1, 1.0);
                    spiderCtrl.updateMixer(dt);
                }
            }

            // Interpolacao suave da camera da orbita lateral para o mergulho vertical central
            const desiredCamPos = new THREE.Vector3(
                THREE.MathUtils.lerp(3.2, 0.0, smootherstep01(Math.min(1, ft * 2.2))),
                floatY + 4.6,
                -26.8
            );
            playerRig.position.lerp(desiredCamPos, Math.min(1, dt * 6.0));
            camera.fov = THREE.MathUtils.lerp(camera.fov, 76, dt * 3.0);
            camera.updateProjectionMatrix();

            const desiredLook = new THREE.Vector3(0, floatY - 14.0 * easeFall, -17.5);
            cliffCutsceneData.smoothLookTarget.lerp(desiredLook, Math.min(1, dt * 6.0));
            camera.lookAt(cliffCutsceneData.smoothLookTarget);
        }
        // FASE 4 (>= 10.4s): Encerra cutscene e dispara final epico
        else if (!cliffCutsceneData.finished) {
            cliffCutsceneData.finished = true;
            cliffCutsceneData.active = false;
            disposeActiveCutsceneMixers();
            if (typeof bodyGroup !== "undefined" && bodyGroup) bodyGroup.visible = true;
            camera.fov = 75;
            camera.updateProjectionMatrix();
            camera.rotation.set(0, 0, 0);
            if (typeof triggerEpicEnding === "function") {
                triggerEpicEnding(GameState.isHardMode);
            }
        }
    };

    fetchSkeletonGLBOnce();
})();