(function () {
    "use strict";

    if (window.__THE_RUN_ANIM_FIX_INSTALLED__) {
        return;
    }
    window.__THE_RUN_ANIM_FIX_INSTALLED__ = true;

    const SKELETON_PATHS = [
        "./Skeleton by Quaternius - yq5ATpujSt.glb",
        "Skeleton by Quaternius - yq5ATpujSt.glb",
        "./Skeleton.glb",
        "Skeleton.glb"
    ];

    const SPIDER_PATHS = [
        "./Spider by Quaternius - yRYJiAJyiM.glb",
        "Spider by Quaternius - yRYJiAJyiM.glb"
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

    let skelBufferCache = null;
    let skelPromiseCache = null;
    let spiderBufferCache = null;
    let spiderPromiseCache = null;
    const activeMixers = new Set();

    async function fetchBufferOnce(paths, getCache, setCache, getProm, setProm) {
        if (getCache()) return getCache();
        if (getProm()) return getProm();

        const prom = (async () => {
            for (let i = 0; i < paths.length; i++) {
                try {
                    const res = await fetch(paths[i]);
                    if (!res.ok) continue;
                    const buf = await res.arrayBuffer();
                    if (buf && buf.byteLength > 64) {
                        setCache(buf);
                        return buf;
                    }
                } catch (e) {}
            }
            return null;
        })();

        setProm(prom);
        return prom;
    }

    function getSkeletonBuffer() {
        try {
            const eng = window.__THE_RUN_REALISM_ENGINE__;
            if (eng && eng.playerController && eng.playerController.sourceBuffer) {
                skelBufferCache = eng.playerController.sourceBuffer;
            }
        } catch (e) {}
        return fetchBufferOnce(
            SKELETON_PATHS,
            () => skelBufferCache,
            (v) => { skelBufferCache = v; },
            () => skelPromiseCache,
            (v) => { skelPromiseCache = v; }
        );
    }

    function getSpiderBuffer() {
        return fetchBufferOnce(
            SPIDER_PATHS,
            () => spiderBufferCache,
            (v) => { spiderBufferCache = v; },
            () => spiderPromiseCache,
            (v) => { spiderPromiseCache = v; }
        );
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

    async function parseGLBAsset(arrayBuffer, options) {
        const THREE = window.THREE;
        const buf = arrayBuffer.slice(0);
        const view = new DataView(buf);
        if (view.getUint32(0, true) !== 0x46546C67 || view.getUint32(4, true) !== 2) {
            throw new Error("GLB invalido.");
        }

        let offset = 12;
        let jsonText = null;
        let binBuffer = null;
        while (offset < buf.byteLength) {
            const chunkLen = view.getUint32(offset, true);
            const chunkType = view.getUint32(offset + 4, true);
            const chunkStart = offset + 8;
            if (chunkType === 0x4E4F534A) {
                jsonText = new TextDecoder("utf-8").decode(new Uint8Array(buf, chunkStart, chunkLen));
            } else if (chunkType === 0x004E4942) {
                binBuffer = buf.slice(chunkStart, chunkStart + chunkLen);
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

        const materials = (gltf.materials || []).map((matDef, idx) => {
            const pbr = matDef.pbrMetallicRoughness || {};
            const baseTex = pbr.baseColorTexture ? textures[pbr.baseColorTexture.index] : null;
            const cf = pbr.baseColorFactor || [1, 1, 1, 1];
            const isSpiderEyes = options.isSpider && (idx === 1 || matDef.name === "Material.001");

            return new THREE.MeshStandardMaterial({
                name: matDef.name || ("Mat_" + idx),
                map: baseTex || null,
                color: baseTex ? new THREE.Color(0xffffff) : new THREE.Color(cf[0], cf[1], cf[2]),
                roughness: isSpiderEyes ? 0.22 : (options.isSpider ? 0.52 : 0.72),
                metalness: isSpiderEyes ? 0.15 : (options.isSpider ? 0.22 : 0.1),
                emissive: isSpiderEyes ? new THREE.Color(0xaa0808) : new THREE.Color(0x000000),
                emissiveIntensity: isSpiderEyes ? 0.85 : 0.0,
                skinning: true
            });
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
        const usedNames = new Set();

        for (let i = 0; i < nodeDefs.length; i++) {
            const nd = nodeDefs[i];
            let obj;

            if (jointSet.has(i)) {
                obj = new THREE.Bone();
            } else if (nd.mesh !== undefined) {
                const meshDef = gltf.meshes[nd.mesh];
                const prims = meshDef.primitives || [];
                const isSkinned = nd.skin !== undefined;
                const container = new THREE.Group();

                for (let p = 0; p < prims.length; p++) {
                    const prim = prims[p];
                    const geo = new THREE.BufferGeometry();
                    const a = prim.attributes;

                    if (a.POSITION !== undefined) geo.setAttribute("position", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.POSITION).array, 3));
                    if (a.NORMAL !== undefined) geo.setAttribute("normal", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.NORMAL).array, 3));
                    if (a.TEXCOORD_0 !== undefined) geo.setAttribute("uv", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.TEXCOORD_0).array, 2));
                    if (a.JOINTS_0 !== undefined) geo.setAttribute("skinIndex", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.JOINTS_0).array, 4));
                    if (a.WEIGHTS_0 !== undefined) geo.setAttribute("skinWeight", new THREE.BufferAttribute(readAccessor(gltf, binBuffer, a.WEIGHTS_0).array, 4));
                    if (prim.indices !== undefined) geo.setIndex(new THREE.BufferAttribute(readAccessor(gltf, binBuffer, prim.indices).array, 1));
                    if (a.NORMAL === undefined) geo.computeVertexNormals();

                    const mat = materials[prim.material] || materials[0] || new THREE.MeshStandardMaterial({ skinning: isSkinned });
                    const meshObj = isSkinned ? new THREE.SkinnedMesh(geo, mat) : new THREE.Mesh(geo, mat);
                    meshObj.frustumCulled = false;
                    meshObj.castShadow = true;
                    meshObj.receiveShadow = true;

                    if (isSkinned) {
                        skinnedEntries.push({ mesh: meshObj, skinIndex: nd.skin });
                    }
                    container.add(meshObj);
                }
                obj = container;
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
        root.name = options.isSpider ? "AnimFixSpiderRoot" : "AnimFixSkeletonRoot";
        const sceneDef = gltf.scenes[gltf.scene || 0];
        for (let i = 0; i < sceneDef.nodes.length; i++) {
            root.add(threeNodes[sceneDef.nodes[i]]);
        }
        root.updateMatrixWorld(true);

        const builtSkeletons = {};
        for (let i = 0; i < skinnedEntries.length; i++) {
            const entry = skinnedEntries[i];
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
            actions[anim.name] = action;

            const low = anim.name.toLowerCase();
            if (low.includes("run") && !actions.run) actions.run = action;
            if (low.includes("walk") && !actions.walk) actions.walk = action;
            if (low.includes("idle") && !low.includes("jump") && !actions.idle) actions.idle = action;
            if (low.includes("jump_idle") && !actions.jumpIdle) actions.jumpIdle = action;
            if (low.includes("jump") && !low.includes("idle") && !actions.jump) actions.jump = action;
            if (low.includes("attack") && !actions.attack) actions.attack = action;
            if (low.includes("death") && !actions.death) actions.death = action;
        }

        if (actions.jump) {
            actions.jump.setLoop(THREE.LoopOnce, 1);
            actions.jump.clampWhenFinished = true;
        }
        if (actions.attack) {
            actions.attack.setLoop(THREE.LoopOnce, 1);
            actions.attack.clampWhenFinished = true;
        }
        if (actions.death) {
            actions.death.setLoop(THREE.LoopOnce, 1);
            actions.death.clampWhenFinished = true;
        }

        return { root, mixer, actions };
    }

    function playClip(rig, key, fadeSec, timeScale) {
        if (!rig || !rig.actions || !rig.mixer) return;
        const next = rig.actions[key] || rig.actions.run || rig.actions.walk || rig.actions.idle;
        if (!next) return;

        next.enabled = true;
        next.setEffectiveWeight(1.0);
        if (timeScale !== undefined) next.setEffectiveTimeScale(timeScale);

        if (rig.currentKey === key && next.isRunning()) {
            return;
        }

        const prev = rig.currentKey ? rig.actions[rig.currentKey] : null;
        next.reset();
        next.play();
        if (prev && prev !== next) {
            prev.crossFadeTo(next, fadeSec !== undefined ? fadeSec : 0.14, false);
        }
        rig.currentKey = key;
    }

    async function mountAnimatedSkeleton(actorGroup) {
        if (!actorGroup || actorGroup.userData.__animFixMounting) return;
        actorGroup.userData.__animFixMounting = true;

        const buf = await getSkeletonBuffer();
        if (!buf) {
            actorGroup.userData.__animFixMounting = false;
            return;
        }

        try {
            const parsed = await parseGLBAsset(buf, { isSpider: false });
            const wrapper = new window.THREE.Group();
            wrapper.add(parsed.root);
            wrapper.updateMatrixWorld(true);

            const box = new window.THREE.Box3().setFromObject(parsed.root);
            const size = new window.THREE.Vector3();
            box.getSize(size);
            const scale = 2.85 / (size.y > 0.01 ? size.y : 1.5);
            parsed.root.scale.multiplyScalar(scale);
            wrapper.updateMatrixWorld(true);

            const scaledBox = new window.THREE.Box3().setFromObject(parsed.root);
            const center = new window.THREE.Vector3();
            scaledBox.getCenter(center);
            parsed.root.position.set(-center.x, -scaledBox.min.y, -center.z);
            wrapper.rotation.y = Math.PI;

            while (actorGroup.children.length > 0) {
                actorGroup.remove(actorGroup.children[0]);
            }
            actorGroup.add(wrapper);

            const rig = {
                mixer: parsed.mixer,
                actions: parsed.actions,
                currentKey: null
            };
            actorGroup.userData.__animFixRig = rig;
            actorGroup.userData.skeletonRig = rig;
            activeMixers.add(parsed.mixer);

            playClip(rig, "run", 0.0, 1.55);
            parsed.mixer.update(0.02);
        } catch (e) {
            actorGroup.userData.__animFixMounting = false;
        }
    }

    async function mountAnimatedSpider(bossGroup) {
        if (!bossGroup || bossGroup.userData.__animFixSpiderMounting) return;
        const existingCtrl = bossGroup.userData.controller;
        if (existingCtrl && existingCtrl.isReady && existingCtrl.mixer) {
            bossGroup.userData.__animFixSpiderRig = {
                mixer: existingCtrl.mixer,
                actions: existingCtrl.actions,
                currentKey: existingCtrl.currentAnim
            };
            return;
        }

        bossGroup.userData.__animFixSpiderMounting = true;
        const buf = await getSpiderBuffer();
        if (!buf) {
            bossGroup.userData.__animFixSpiderMounting = false;
            return;
        }

        try {
            const parsed = await parseGLBAsset(buf, { isSpider: true });
            const container = new window.THREE.Group();
            container.add(parsed.root);
            container.updateMatrixWorld(true);

            const box = new window.THREE.Box3().setFromObject(parsed.root);
            const size = new window.THREE.Vector3();
            const center = new window.THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);

            const reqScale = (typeof SPIDER_CONFIG !== "undefined" && SPIDER_CONFIG.scale) ? SPIDER_CONFIG.scale : 2.1;
            const fitScale = Math.min(reqScale, 8.8 / Math.max(0.1, size.x), 7.0 / Math.max(0.1, size.y));
            container.scale.set(fitScale, fitScale, fitScale);
            parsed.root.position.set(-center.x, -box.min.y, -center.z);

            const toRemove = [];
            bossGroup.children.forEach((ch) => {
                if (!ch.isLight) toRemove.push(ch);
            });
            toRemove.forEach((ch) => bossGroup.remove(ch));
            bossGroup.add(container);

            const rig = {
                mixer: parsed.mixer,
                actions: parsed.actions,
                currentKey: null
            };
            bossGroup.userData.__animFixSpiderRig = rig;
            activeMixers.add(parsed.mixer);

            playClip(rig, "walk", 0.0, 1.95);
            parsed.mixer.update(0.02);
        } catch (e) {
            bossGroup.userData.__animFixSpiderMounting = false;
        }
    }

    function getSpiderRig(bossGroup) {
        if (!bossGroup || !bossGroup.userData) return null;
        if (bossGroup.userData.__animFixSpiderRig) {
            return bossGroup.userData.__animFixSpiderRig;
        }
        const ctrl = bossGroup.userData.controller;
        if (ctrl && ctrl.isReady && ctrl.mixer) {
            bossGroup.userData.__animFixSpiderRig = {
                mixer: ctrl.mixer,
                actions: {
                    walk: ctrl.actions["SpiderArmature|Spider_Walk"],
                    jump: ctrl.actions["SpiderArmature|Spider_Jump"],
                    attack: ctrl.actions["SpiderArmature|Spider_Attack"],
                    death: ctrl.actions["SpiderArmature|Spider_Death"],
                    idle: ctrl.actions["SpiderArmature|Spider_Idle"]
                },
                currentKey: null,
                nativeController: ctrl
            };
            return bossGroup.userData.__animFixSpiderRig;
        }
        return null;
    }

    function clearMixers() {
        activeMixers.forEach((m) => {
            try { m.stopAllAction(); } catch (e) {}
        });
        activeMixers.clear();
    }

    let lastTimerValue = -1;
    let lastFallbackStamp = performance.now();

    function syncEscapeCutsceneAnimations() {
        if (typeof cliffCutsceneData === "undefined" || !cliffCutsceneData || !cliffCutsceneData.active) {
            if (lastTimerValue !== -1) {
                lastTimerValue = -1;
                clearMixers();
            }
            return;
        }

        const now = performance.now();
        const t = Number(cliffCutsceneData.timer) || 0;
        let dt = 0;

        if (lastTimerValue >= 0 && t >= lastTimerValue) {
            dt = Math.min(0.1, t - lastTimerValue);
        } else {
            dt = Math.min(0.1, (now - lastFallbackStamp) * 0.001);
        }
        lastTimerValue = t;
        lastFallbackStamp = now;

        const { actor1, actor2 } = cliffCutsceneData;

        if (actor1 && !actor1.userData.__animFixRig && !actor1.userData.skeletonRig) {
            mountAnimatedSkeleton(actor1);
        }
        if (actor2 && !actor2.userData.__animFixRig && !actor2.userData.skeletonRig) {
            mountAnimatedSkeleton(actor2);
        }

        const boss = (typeof activeWallBoss !== "undefined") ? activeWallBoss : null;
        if (boss) {
            const sRig = getSpiderRig(boss);
            if (!sRig) {
                mountAnimatedSpider(boss);
            }
        }

        let skelState = "run";
        let skelSpeed = 1.55;
        let spiderState = "walk";
        let spiderSpeed = 2.0;

        if (t >= 3.2 && t < 5.8) {
            const jt = (t - 3.2) / 2.6;
            skelState = jt > 0.36 ? "jumpIdle" : "jump";
            skelSpeed = 0.95;
            spiderState = jt < 0.55 ? "jump" : "attack";
            spiderSpeed = 1.15;
        } else if (t >= 5.8) {
            skelState = "jumpIdle";
            skelSpeed = 0.85;
            spiderState = "death";
            spiderSpeed = 1.0;
        }

        [actor1, actor2].forEach((act) => {
            if (!act || !act.userData) return;
            const rig = act.userData.__animFixRig || act.userData.skeletonRig;
            if (rig && rig.mixer) {
                playClip(rig, skelState, 0.12, skelSpeed);
                if (dt > 0) rig.mixer.update(dt);
            }
        });

        if (boss) {
            const sRig = getSpiderRig(boss);
            if (sRig && sRig.mixer) {
                playClip(sRig, spiderState, 0.1, spiderSpeed);
                if (dt > 0) sRig.mixer.update(dt);
            }
        }
    }

    function hookCliffFunctions() {
        if (typeof window.triggerCliffEscapeCutscene === "function" && !window.triggerCliffEscapeCutscene.__animFixWrapped) {
            const prevTrigger = window.triggerCliffEscapeCutscene;
            const wrappedTrigger = function (forceCoopVisual) {
                clearMixers();
                lastTimerValue = 0;
                lastFallbackStamp = performance.now();
                const res = prevTrigger.apply(this, arguments);
                if (typeof cliffCutsceneData !== "undefined" && cliffCutsceneData) {
                    if (cliffCutsceneData.actor1 && !cliffCutsceneData.actor1.userData.skeletonRig) {
                        mountAnimatedSkeleton(cliffCutsceneData.actor1);
                    }
                    if (cliffCutsceneData.actor2 && !cliffCutsceneData.actor2.userData.skeletonRig) {
                        mountAnimatedSkeleton(cliffCutsceneData.actor2);
                    }
                }
                if (typeof activeWallBoss !== "undefined" && activeWallBoss && !getSpiderRig(activeWallBoss)) {
                    mountAnimatedSpider(activeWallBoss);
                }
                return res;
            };
            wrappedTrigger.__animFixWrapped = true;
            window.triggerCliffEscapeCutscene = wrappedTrigger;
        }

        if (typeof window.updateCliffEscapeCutscene === "function" && !window.updateCliffEscapeCutscene.__animFixWrapped) {
            const prevUpdate = window.updateCliffEscapeCutscene;
            const wrappedUpdate = function (dt, time) {
                const res = prevUpdate.apply(this, arguments);
                syncEscapeCutsceneAnimations();
                return res;
            };
            wrappedUpdate.__animFixWrapped = true;
            window.updateCliffEscapeCutscene = wrappedUpdate;
        }
    }

    function tickMonitor() {
        hookCliffFunctions();
        syncEscapeCutsceneAnimations();
        requestAnimationFrame(tickMonitor);
    }

    getSkeletonBuffer();
    getSpiderBuffer();
    hookCliffFunctions();
    requestAnimationFrame(tickMonitor);
})();
