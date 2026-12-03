(function () {
    "use strict";

    if (window.__THE_RUN_REALISM_ENGINE__) {
        return;
    }

    const ENGINE_CONFIG = Object.freeze({
        version: "1.0.0",
        targetThreeRevision: 128,
        glbCandidatePaths: [
            "./Skeleton by Quaternius - yq5ATpujSt.glb",
            "Skeleton by Quaternius - yq5ATpujSt.glb",
            "./Skeleton.glb",
            "Skeleton.glb"
        ],
        targetPlayerHeight: 2.85,
        firstPersonBackOffset: 0.24,
        firstPersonHeadScale: 0.001,
        ssaoSamples: 10,
        bloomResolutionScale: 0.5,
        dustParticleCount: 220,
        maxShadowMapSize: 2048,
        minFpsThreshold: 34,
        recoveryFpsThreshold: 52,
        fpsSampleWindow: 45
    });

    const GLTF_COMPONENT_TYPES = Object.freeze({
        5120: { ArrayType: Int8Array, bytes: 1 },
        5121: { ArrayType: Uint8Array, bytes: 1 },
        5122: { ArrayType: Int16Array, bytes: 2 },
        5123: { ArrayType: Uint16Array, bytes: 2 },
        5125: { ArrayType: Uint32Array, bytes: 4 },
        5126: { ArrayType: Float32Array, bytes: 4 }
    });

    const GLTF_TYPE_SIZES = Object.freeze({
        SCALAR: 1,
        VEC2: 2,
        VEC3: 3,
        VEC4: 4,
        MAT2: 4,
        MAT3: 9,
        MAT4: 16
    });

    const EngineLogger = {
        prefix: "[TheRunRealism]",
        info(msg, data) {
            if (data !== undefined) {
                console.info(this.prefix, msg, data);
            } else {
                console.info(this.prefix, msg);
            }
        },
        warn(msg, err) {
            if (err !== undefined) {
                console.warn(this.prefix, msg, err);
            } else {
                console.warn(this.prefix, msg);
            }
        },
        error(msg, err) {
            if (err !== undefined) {
                console.error(this.prefix, msg, err);
            } else {
                console.error(this.prefix, msg);
            }
        }
    };

    /**
     * Resolve referencias globais declaradas em The_Run_Organizado.html
     * (variaveis let/const em escopo global de script nao ficam em window).
     */
    function resolveGameContext() {
        const ctx = {};
        try { ctx.THREE = window.THREE; } catch (e) { ctx.THREE = null; }
        try { ctx.renderer = typeof renderer !== "undefined" ? renderer : window.__gameBoostRenderer; } catch (e) { ctx.renderer = window.__gameBoostRenderer || null; }
        try { ctx.scene = typeof scene !== "undefined" ? scene : null; } catch (e) { ctx.scene = null; }
        try { ctx.camera = typeof camera !== "undefined" ? camera : null; } catch (e) { ctx.camera = null; }
        try { ctx.clock = typeof clock !== "undefined" ? clock : null; } catch (e) { ctx.clock = null; }
        try { ctx.playerRig = typeof playerRig !== "undefined" ? playerRig : null; } catch (e) { ctx.playerRig = null; }
        try { ctx.bodyGroup = typeof bodyGroup !== "undefined" ? bodyGroup : null; } catch (e) { ctx.bodyGroup = null; }
        try { ctx.playerFlashlight = typeof playerFlashlight !== "undefined" ? playerFlashlight : null; } catch (e) { ctx.playerFlashlight = null; }
        try { ctx.GameState = typeof GameState !== "undefined" ? GameState : null; } catch (e) { ctx.GameState = null; }
        try { ctx.Player = typeof Player !== "undefined" ? Player : null; } catch (e) { ctx.Player = null; }
        try { ctx.Multiplayer = typeof Multiplayer !== "undefined" ? Multiplayer : null; } catch (e) { ctx.Multiplayer = null; }
        try { ctx.LevelConfig = typeof LevelConfig !== "undefined" ? LevelConfig : null; } catch (e) { ctx.LevelConfig = null; }
        try { ctx.worldGroup = typeof worldGroup !== "undefined" ? worldGroup : null; } catch (e) { ctx.worldGroup = null; }
        try { ctx.corridorLights = typeof corridorLights !== "undefined" ? corridorLights : []; } catch (e) { ctx.corridorLights = []; }
        try { ctx.activeWallBoss = typeof activeWallBoss !== "undefined" ? activeWallBoss : null; } catch (e) { ctx.activeWallBoss = null; }
        try { ctx.cliffCutsceneData = typeof cliffCutsceneData !== "undefined" ? cliffCutsceneData : null; } catch (e) { ctx.cliffCutsceneData = null; }
        return ctx;
    }

    /**
     * Inspeciona capacidades reais do contexto WebGL do renderer.
     */
    class CompatibilityInspector {
        constructor(rendererInstance) {
            this.renderer = rendererInstance;
            this.capabilities = this.inspect();
        }

        inspect() {
            const caps = {
                isWebGL2: false,
                hasDepthTexture: false,
                hasFloatTextures: false,
                hasHalfFloatTextures: false,
                maxAnisotropy: 1,
                maxTextureSize: 1024,
                maxVertexUniforms: 128,
                supports58BoneSkinning: true,
                threeRevision: parseInt((window.THREE && window.THREE.REVISION) || "0", 10)
            };

            if (!this.renderer || !this.renderer.capabilities) {
                return caps;
            }

            const rCaps = this.renderer.capabilities;
            const gl = this.renderer.getContext();

            caps.isWebGL2 = !!rCaps.isWebGL2;
            caps.maxTextureSize = rCaps.maxTextureSize || 1024;
            caps.maxAnisotropy = typeof rCaps.getMaxAnisotropy === "function"
                ? Math.min(8, rCaps.getMaxAnisotropy())
                : 1;

            if (gl) {
                caps.hasDepthTexture = caps.isWebGL2 || !!gl.getExtension("WEBGL_depth_texture");
                caps.hasFloatTextures = caps.isWebGL2 || !!gl.getExtension("OES_texture_float");
                caps.hasHalfFloatTextures = caps.isWebGL2 || !!gl.getExtension("OES_texture_half_float");
                const vUniforms = gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS);
                if (typeof vUniforms === "number" && vUniforms > 0) {
                    caps.maxVertexUniforms = vUniforms;
                }
            }

            // 58 joints * 4 vec4 por matriz = 232 vec4 quando vertex texture nao e usada
            const supportsFloatVertexTextures = !!rCaps.floatVertexTextures;
            caps.supports58BoneSkinning = supportsFloatVertexTextures || caps.maxVertexUniforms >= 256;

            return caps;
        }
    }

    /**
     * Controlador de qualidade adaptativa baseado em FPS real e perfil de dispositivo.
     */
    class AdaptiveQualityController {
        constructor(capabilities) {
            this.capabilities = capabilities;
            this.frameTimes = [];
            this.qualityTier = this.detectInitialTier();
            this.lastAdjustmentTime = 0;
        }

        detectInitialTier() {
            const profile = window.__gameBoostProfile;
            if (profile) {
                if (profile.power === "old") return "low";
                if (profile.power === "strong" && profile.device === "pc") return "high";
                return "medium";
            }
            const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
            if (isMobile) return "medium";
            return this.capabilities.isWebGL2 ? "high" : "medium";
        }

        getSettings() {
            if (this.qualityTier === "high") {
                return {
                    enablePostFX: true,
                    enableSSAO: this.capabilities.hasDepthTexture,
                    enableBloom: true,
                    enableVolumetric: true,
                    enableShadows: true,
                    shadowMapSize: Math.min(2048, this.capabilities.maxTextureSize),
                    pixelRatioCap: 1.5,
                    bloomScale: 0.5,
                    aoScale: 0.75
                };
            }
            if (this.qualityTier === "medium") {
                return {
                    enablePostFX: true,
                    enableSSAO: this.capabilities.hasDepthTexture,
                    enableBloom: true,
                    enableVolumetric: true,
                    enableShadows: true,
                    shadowMapSize: Math.min(1024, this.capabilities.maxTextureSize),
                    pixelRatioCap: 1.1,
                    bloomScale: 0.35,
                    aoScale: 0.5
                };
            }
            return {
                enablePostFX: true,
                enableSSAO: false,
                enableBloom: true,
                enableVolumetric: false,
                enableShadows: false,
                shadowMapSize: 512,
                pixelRatioCap: 0.85,
                bloomScale: 0.25,
                aoScale: 0.5
            };
        }

        recordFrame(dt, nowMs) {
            if (dt <= 0 || dt > 0.25) return false;
            this.frameTimes.push(dt);
            if (this.frameTimes.length < ENGINE_CONFIG.fpsSampleWindow) {
                return false;
            }

            let sum = 0;
            for (let i = 0; i < this.frameTimes.length; i++) {
                sum += this.frameTimes[i];
            }
            const avgFps = this.frameTimes.length / sum;
            this.frameTimes.length = 0;

            if (nowMs - this.lastAdjustmentTime < 6000) {
                return false;
            }

            if (avgFps < ENGINE_CONFIG.minFpsThreshold) {
                if (this.qualityTier === "high") {
                    this.qualityTier = "medium";
                    this.lastAdjustmentTime = nowMs;
                    EngineLogger.info("Qualidade reduzida para MEDIUM (FPS medio: " + avgFps.toFixed(1) + ")");
                    return true;
                }
                if (this.qualityTier === "medium") {
                    this.qualityTier = "low";
                    this.lastAdjustmentTime = nowMs;
                    EngineLogger.info("Qualidade reduzida para LOW (FPS medio: " + avgFps.toFixed(1) + ")");
                    return true;
                }
            } else if (avgFps > ENGINE_CONFIG.recoveryFpsThreshold) {
                if (this.qualityTier === "low") {
                    this.qualityTier = "medium";
                    this.lastAdjustmentTime = nowMs;
                    EngineLogger.info("Qualidade elevada para MEDIUM (FPS medio: " + avgFps.toFixed(1) + ")");
                    return true;
                }
            }
            return false;
        }
    }

    /**
     * Gera mapas de ambiente (IBL) procedurais via THREE.PMREMGenerator (core r128)
     * para reflexos fisicos realistas em pisos, metais e superficies umidas.
     */
    class ProceduralEnvironmentIBL {
        constructor(rendererInstance) {
            this.THREE = window.THREE;
            this.renderer = rendererInstance;
            this.pmrem = new this.THREE.PMREMGenerator(this.renderer);
            this.pmrem.compileEquirectangularShader();
            this.cache = {};
            this.currentTheme = null;
        }

        buildThemeEnvironment(theme) {
            if (this.cache[theme]) {
                return this.cache[theme];
            }

            const THREE = this.THREE;
            const envScene = new THREE.Scene();

            if (theme === "city") {
                envScene.background = new THREE.Color(0x060911);
                const skyDome = new THREE.Mesh(
                    new THREE.SphereGeometry(20, 16, 12),
                    new THREE.MeshBasicMaterial({ color: 0x0c1424, side: THREE.BackSide })
                );
                envScene.add(skyDome);

                const moonGlow = new THREE.Mesh(
                    new THREE.SphereGeometry(2.4, 12, 12),
                    new THREE.MeshBasicMaterial({ color: 0x5c7ca8 })
                );
                moonGlow.position.set(8, 12, -10);
                envScene.add(moonGlow);

                for (let i = 0; i < 4; i++) {
                    const lamp = new THREE.Mesh(
                        new THREE.BoxGeometry(1.6, 0.5, 1.6),
                        new THREE.MeshBasicMaterial({ color: 0xffb36b })
                    );
                    lamp.position.set(i % 2 === 0 ? -9 : 9, 5, -12 + i * 8);
                    envScene.add(lamp);
                }
            } else if (theme === "cute") {
                envScene.background = new THREE.Color(0xffe6f4);
                const topGlow = new THREE.Mesh(
                    new THREE.SphereGeometry(18, 16, 12),
                    new THREE.MeshBasicMaterial({ color: 0xfff5fb, side: THREE.BackSide })
                );
                envScene.add(topGlow);
            } else if (theme === "boss") {
                envScene.background = new THREE.Color(0x120305);
                const crimsonStrip = new THREE.Mesh(
                    new THREE.BoxGeometry(2.2, 0.4, 18),
                    new THREE.MeshBasicMaterial({ color: 0xff2a14 })
                );
                crimsonStrip.position.set(0, 9, 0);
                envScene.add(crimsonStrip);
            } else {
                envScene.background = new THREE.Color(0x050608);
                for (let i = -1; i <= 1; i++) {
                    const strip = new THREE.Mesh(
                        new THREE.BoxGeometry(3.5, 0.35, 1.4),
                        new THREE.MeshBasicMaterial({ color: 0xffe2be })
                    );
                    strip.position.set(0, 9, i * 6.5);
                    envScene.add(strip);
                }
                const floorBounce = new THREE.Mesh(
                    new THREE.PlaneGeometry(24, 24),
                    new THREE.MeshBasicMaterial({ color: 0x12151a, side: THREE.DoubleSide })
                );
                floorBounce.rotation.x = -Math.PI / 2;
                floorBounce.position.y = -8;
                envScene.add(floorBounce);
            }

            const rt = this.pmrem.fromScene(envScene, 0.04);
            envScene.traverse((obj) => {
                if (obj.isMesh) {
                    obj.geometry.dispose();
                    if (obj.material && obj.material.dispose) obj.material.dispose();
                }
            });

            this.cache[theme] = rt.texture;
            return rt.texture;
        }

        applyToScene(targetScene, theme) {
            if (!targetScene || this.currentTheme === theme) return;
            try {
                targetScene.environment = this.buildThemeEnvironment(theme);
                this.currentTheme = theme;
            } catch (err) {
                EngineLogger.warn("Falha ao aplicar IBL procedural:", err);
            }
        }
    }

    /**
     * Gera Normal Maps (filtro Sobel 3x3) e Roughness Maps procedurais
     * a partir das CanvasTextures originais do jogo e aprimora materiais PBR.
     */
    class PBRMaterialEnhancer {
        constructor(capabilities) {
            this.THREE = window.THREE;
            this.capabilities = capabilities;
            this.textureMapCache = new WeakMap();
            this.enhancedMaterials = new WeakSet();
        }

        deriveMapsFromTexture(sourceTexture, strength, invertRoughness) {
            if (!sourceTexture || !sourceTexture.image) return null;
            if (this.textureMapCache.has(sourceTexture)) {
                return this.textureMapCache.get(sourceTexture);
            }

            const img = sourceTexture.image;
            const srcW = img.width || 0;
            const srcH = img.height || 0;
            if (srcW < 8 || srcH < 8) return null;

            const size = Math.min(256, srcW, srcH);
            const sampleCanvas = document.createElement("canvas");
            sampleCanvas.width = size;
            sampleCanvas.height = size;
            const sCtx = sampleCanvas.getContext("2d");

            try {
                sCtx.drawImage(img, 0, 0, size, size);
            } catch (e) {
                return null;
            }

            let srcPixels;
            try {
                srcPixels = sCtx.getImageData(0, 0, size, size).data;
            } catch (e) {
                return null;
            }

            const luma = new Float32Array(size * size);
            for (let i = 0, p = 0; i < luma.length; i++, p += 4) {
                luma[i] = (srcPixels[p] * 0.299 + srcPixels[p + 1] * 0.587 + srcPixels[p + 2] * 0.114) / 255.0;
            }

            const normalCanvas = document.createElement("canvas");
            normalCanvas.width = size;
            normalCanvas.height = size;
            const nCtx = normalCanvas.getContext("2d");
            const nImg = nCtx.createImageData(size, size);
            const nData = nImg.data;

            const roughCanvas = document.createElement("canvas");
            roughCanvas.width = size;
            roughCanvas.height = size;
            const rCtx = roughCanvas.getContext("2d");
            const rImg = rCtx.createImageData(size, size);
            const rData = rImg.data;

            const s = strength || 2.2;
            for (let y = 0; y < size; y++) {
                const yUp = (y - 1 + size) % size;
                const yDn = (y + 1) % size;
                for (let x = 0; x < size; x++) {
                    const xLt = (x - 1 + size) % size;
                    const xRt = (x + 1) % size;

                    const tl = luma[yUp * size + xLt];
                    const t = luma[yUp * size + x];
                    const tr = luma[yUp * size + xRt];
                    const l = luma[y * size + xLt];
                    const c = luma[y * size + x];
                    const r = luma[y * size + xRt];
                    const bl = luma[yDn * size + xLt];
                    const b = luma[yDn * size + x];
                    const br = luma[yDn * size + xRt];

                    const dx = (tr + 2.0 * r + br) - (tl + 2.0 * l + bl);
                    const dy = (bl + 2.0 * b + br) - (tl + 2.0 * t + tr);

                    let nx = -dx * s;
                    let ny = -dy * s;
                    let nz = 1.0;
                    const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
                    nx *= invLen;
                    ny *= invLen;
                    nz *= invLen;

                    const idx = (y * size + x) * 4;
                    nData[idx] = Math.round((nx * 0.5 + 0.5) * 255);
                    nData[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
                    nData[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
                    nData[idx + 3] = 255;

                    const edgeEnergy = Math.min(1.0, Math.abs(dx) + Math.abs(dy));
                    let roughVal = invertRoughness
                        ? (0.92 - c * 0.45 + edgeEnergy * 0.15)
                        : (0.42 + (1.0 - c) * 0.45 + edgeEnergy * 0.12);
                    roughVal = Math.max(0.14, Math.min(0.96, roughVal));
                    const rByte = Math.round(roughVal * 255);
                    rData[idx] = rByte;
                    rData[idx + 1] = rByte;
                    rData[idx + 2] = rByte;
                    rData[idx + 3] = 255;
                }
            }

            nCtx.putImageData(nImg, 0, 0);
            rCtx.putImageData(rImg, 0, 0);

            const THREE = this.THREE;
            const normalMap = new THREE.CanvasTexture(normalCanvas);
            const roughnessMap = new THREE.CanvasTexture(roughCanvas);

            normalMap.wrapS = sourceTexture.wrapS;
            normalMap.wrapT = sourceTexture.wrapT;
            normalMap.repeat.copy(sourceTexture.repeat);
            normalMap.anisotropy = this.capabilities.maxAnisotropy;

            roughnessMap.wrapS = sourceTexture.wrapS;
            roughnessMap.wrapT = sourceTexture.wrapT;
            roughnessMap.repeat.copy(sourceTexture.repeat);
            roughnessMap.anisotropy = this.capabilities.maxAnisotropy;

            const bundle = { normalMap, roughnessMap };
            this.textureMapCache.set(sourceTexture, bundle);
            return bundle;
        }

        enhanceMaterial(mat, isFloorHint) {
            if (!mat || this.enhancedMaterials.has(mat)) return;
            if (!mat.isMeshStandardMaterial) return;

            const THREE = this.THREE;
            if (mat.map) {
                mat.map.anisotropy = this.capabilities.maxAnisotropy;
                const derived = this.deriveMapsFromTexture(mat.map, isFloorHint ? 1.8 : 2.6, isFloorHint);
                if (derived) {
                    if (!mat.normalMap) {
                        mat.normalMap = derived.normalMap;
                        mat.normalScale = new THREE.Vector2(isFloorHint ? 0.45 : 0.75, isFloorHint ? 0.45 : 0.75);
                    }
                    if (!mat.roughnessMap) {
                        mat.roughnessMap = derived.roughnessMap;
                    }
                }
            }

            if (isFloorHint) {
                mat.roughness = Math.min(mat.roughness, 0.58);
                mat.metalness = Math.max(mat.metalness, 0.16);
                mat.envMapIntensity = 1.35;
            } else {
                mat.envMapIntensity = mat.envMapIntensity || 0.95;
            }

            mat.needsUpdate = true;
            this.enhancedMaterials.add(mat);
        }

        processWorldGroup(group, enableShadows) {
            if (!group) return;
            group.traverse((obj) => {
                if (!obj.isMesh || !obj.material) return;
                if (obj.material.visible === false) return;

                const isPlaneFloor = obj.geometry && obj.geometry.type === "PlaneGeometry"
                    && Math.abs(obj.rotation.x + Math.PI / 2) < 0.05;

                if (Array.isArray(obj.material)) {
                    for (let i = 0; i < obj.material.length; i++) {
                        this.enhanceMaterial(obj.material[i], isPlaneFloor);
                    }
                } else {
                    this.enhanceMaterial(obj.material, isPlaneFloor);
                }

                if (enableShadows && !obj.material.transparent) {
                    obj.receiveShadow = true;
                    if (!isPlaneFloor && obj.geometry.type !== "PlaneGeometry") {
                        obj.castShadow = true;
                    }
                }
            });
        }
    }

    /**
     * Iluminacao atmosferica: feixe volumetrico da lanterna, luz de rebote indireta
     * (bounce light via raycast) e particulas de poeira em suspensao reativas a luz.
     */
    class LightingAndAtmosphereSystem {
        constructor(ctx) {
            this.THREE = ctx.THREE;
            this.scene = ctx.scene;
            this.camera = ctx.camera;
            this.playerFlashlight = ctx.playerFlashlight;
            this.volumetricBeam = null;
            this.bounceLight = null;
            this.dustPoints = null;
            this.raycaster = new this.THREE.Raycaster();
            this.rayOrigin = new this.THREE.Vector3();
            this.rayDir = new this.THREE.Vector3();
            this.bounceTargetPos = new this.THREE.Vector3();
            this.lastRaycastTime = 0;

            this.setupFlashlightEnhancements();
            this.setupAtmosphericDust();
        }

        setupFlashlightEnhancements() {
            const THREE = this.THREE;
            if (!this.camera || !this.playerFlashlight) return;

            this.playerFlashlight.penumbra = 0.78;
            this.playerFlashlight.decay = 1.65;
            this.playerFlashlight.angle = Math.PI / 4.0;
            this.playerFlashlight.shadow.bias = -0.00035;
            this.playerFlashlight.shadow.normalBias = 0.035;

            const beamGeo = new THREE.ConeGeometry(3.4, 15.5, 24, 1, true);
            beamGeo.translate(0, -7.75, 0);
            beamGeo.rotateX(Math.PI / 2);

            const beamMat = new THREE.ShaderMaterial({
                uniforms: {
                    uColor: { value: new THREE.Color(0xfff1d6) },
                    uOpacity: { value: 0.085 },
                    uTime: { value: 0 }
                },
                vertexShader: [
                    "varying vec3 vNormalView;",
                    "varying vec3 vViewPos;",
                    "varying vec2 vUv;",
                    "void main() {",
                    "  vUv = uv;",
                    "  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);",
                    "  vViewPos = -mvPosition.xyz;",
                    "  vNormalView = normalize(normalMatrix * normal);",
                    "  gl_Position = projectionMatrix * mvPosition;",
                    "}"
                ].join("\n"),
                fragmentShader: [
                    "uniform vec3 uColor;",
                    "uniform float uOpacity;",
                    "uniform float uTime;",
                    "varying vec3 vNormalView;",
                    "varying vec3 vViewPos;",
                    "varying vec2 vUv;",
                    "void main() {",
                    "  vec3 viewDir = normalize(vViewPos);",
                    "  float fresnel = pow(abs(dot(normalize(vNormalView), viewDir)), 1.85);",
                    "  float longitudinal = smoothstep(0.0, 0.14, vUv.y) * pow(1.0 - vUv.y, 1.85);",
                    "  float dustShimmer = 0.88 + 0.12 * sin(vUv.y * 18.0 - uTime * 2.2 + vUv.x * 12.0);",
                    "  float alpha = fresnel * longitudinal * uOpacity * dustShimmer;",
                    "  gl_FragColor = vec4(uColor, alpha);",
                    "}"
                ].join("\n"),
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
                side: THREE.DoubleSide
            });

            this.volumetricBeam = new THREE.Mesh(beamGeo, beamMat);
            this.volumetricBeam.position.set(0.24, -0.22, -0.35);
            this.volumetricBeam.renderOrder = 5;
            this.camera.add(this.volumetricBeam);

            this.bounceLight = new THREE.PointLight(0xffebd0, 0.35, 11.0, 2.0);
            this.bounceLight.castShadow = false;
            this.scene.add(this.bounceLight);
        }

        setupAtmosphericDust() {
            const THREE = this.THREE;
            const count = ENGINE_CONFIG.dustParticleCount;
            const positions = new Float32Array(count * 3);
            const seeds = new Float32Array(count * 3);

            for (let i = 0; i < count; i++) {
                positions[i * 3] = (Math.random() - 0.5) * 14.0;
                positions[i * 3 + 1] = Math.random() * 7.2 + 0.3;
                positions[i * 3 + 2] = (Math.random() - 0.5) * 26.0;
                seeds[i * 3] = Math.random() * Math.PI * 2;
                seeds[i * 3 + 1] = 0.25 + Math.random() * 0.65;
                seeds[i * 3 + 2] = 0.6 + Math.random() * 1.4;
            }

            const geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
            geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 3));

            const mat = new THREE.ShaderMaterial({
                uniforms: {
                    uTime: { value: 0 },
                    uPlayerPos: { value: new THREE.Vector3() },
                    uFlashDir: { value: new THREE.Vector3(0, 0, -1) },
                    uFlashOn: { value: 1.0 },
                    uTint: { value: new THREE.Color(0xffe9c8) }
                },
                vertexShader: [
                    "attribute vec3 aSeed;",
                    "uniform float uTime;",
                    "uniform vec3 uPlayerPos;",
                    "uniform vec3 uFlashDir;",
                    "uniform float uFlashOn;",
                    "varying float vAlpha;",
                    "void main() {",
                    "  vec3 pos = position;",
                    "  pos.x += sin(uTime * aSeed.y + aSeed.x) * 0.35;",
                    "  pos.y += cos(uTime * aSeed.y * 0.7 + aSeed.x) * 0.22;",
                    "  vec3 worldPos = pos + vec3(uPlayerPos.x, 0.0, uPlayerPos.z);",
                    "  vec3 toParticle = worldPos - uPlayerPos;",
                    "  float dist = length(toParticle);",
                    "  float cone = max(0.0, dot(normalize(toParticle + 0.0001), normalize(uFlashDir)));",
                    "  float lit = smoothstep(0.65, 0.96, cone) * uFlashOn;",
                    "  float fade = smoothstep(16.0, 2.0, dist) * smoothstep(0.6, 2.2, dist);",
                    "  vAlpha = fade * (0.08 + lit * 0.48);",
                    "  vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);",
                    "  gl_PointSize = clamp((16.0 * aSeed.z) / max(1.0, -mvPos.z), 1.5, 6.5);",
                    "  gl_Position = projectionMatrix * mvPos;",
                    "}"
                ].join("\n"),
                fragmentShader: [
                    "uniform vec3 uTint;",
                    "varying float vAlpha;",
                    "void main() {",
                    "  float d = length(gl_PointCoord - vec2(0.5));",
                    "  if (d > 0.5) discard;",
                    "  float soft = smoothstep(0.5, 0.08, d);",
                    "  gl_FragColor = vec4(uTint, soft * vAlpha);",
                    "}"
                ].join("\n"),
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });

            this.dustPoints = new THREE.Points(geo, mat);
            this.dustPoints.frustumCulled = false;
            this.scene.add(this.dustPoints);
        }

        configureShadows(rendererInstance, settings, corridorLightsList) {
            if (!rendererInstance || !rendererInstance.shadowMap) return;
            const THREE = this.THREE;
            rendererInstance.shadowMap.enabled = !!settings.enableShadows;
            rendererInstance.shadowMap.type = settings.enableShadows
                ? THREE.PCFSoftShadowMap
                : THREE.BasicShadowMap;
            rendererInstance.shadowMap.needsUpdate = true;

            if (this.playerFlashlight) {
                this.playerFlashlight.castShadow = !!settings.enableShadows;
                if (this.playerFlashlight.shadow && this.playerFlashlight.shadow.mapSize) {
                    const currentSize = this.playerFlashlight.shadow.mapSize.width;
                    if (currentSize !== settings.shadowMapSize) {
                        this.playerFlashlight.shadow.mapSize.width = settings.shadowMapSize;
                        this.playerFlashlight.shadow.mapSize.height = settings.shadowMapSize;
                        if (this.playerFlashlight.shadow.map) {
                            this.playerFlashlight.shadow.map.dispose();
                            this.playerFlashlight.shadow.map = null;
                        }
                    }
                }
            }

            if (Array.isArray(corridorLightsList)) {
                const pointShadowSize = Math.min(512, settings.shadowMapSize);
                for (let i = 0; i < corridorLightsList.length; i++) {
                    const entry = corridorLightsList[i];
                    if (entry && entry.light) {
                        entry.light.castShadow = !!settings.enableShadows && (i < 2);
                        entry.light.shadow.bias = -0.0012;
                        entry.light.shadow.normalBias = 0.04;
                        entry.light.shadow.mapSize.width = pointShadowSize;
                        entry.light.shadow.mapSize.height = pointShadowSize;
                    }
                }
            }
        }

        update(dt, elapsed, ctx, settings) {
            const flashOn = !!(ctx.Player && ctx.Player.flashlightOn && this.playerFlashlight && this.playerFlashlight.visible);
            const isCute = !!(ctx.GameState && ctx.GameState.isCuteMode);
            const isUv = !!(ctx.GameState && ctx.GameState.perks && ctx.GameState.perks.uvLight);

            if (this.volumetricBeam) {
                this.volumetricBeam.visible = flashOn && settings.enableVolumetric && !isCute;
                this.volumetricBeam.material.uniforms.uTime.value = elapsed;
                this.volumetricBeam.material.uniforms.uColor.value.setHex(isUv ? 0xd9c7ff : 0xfff0d4);
                this.volumetricBeam.material.uniforms.uOpacity.value = isUv ? 0.11 : 0.08;
            }

            if (this.camera) {
                this.camera.getWorldPosition(this.rayOrigin);
                this.camera.getWorldDirection(this.rayDir);
            }

            if (this.dustPoints) {
                this.dustPoints.visible = !isCute && settings.enableVolumetric;
                const u = this.dustPoints.material.uniforms;
                u.uTime.value = elapsed;
                u.uPlayerPos.value.copy(this.rayOrigin);
                u.uFlashDir.value.copy(this.rayDir);
                u.uFlashOn.value = flashOn ? 1.0 : 0.0;
                u.uTint.value.setHex(isUv ? 0xd4c2ff : 0xffe8c6);
            }

            if (this.bounceLight) {
                if (!flashOn || isCute || !ctx.worldGroup) {
                    this.bounceLight.intensity = 0.0;
                    return;
                }
                const now = performance.now();
                if (now - this.lastRaycastTime > 60) {
                    this.lastRaycastTime = now;
                    this.raycaster.set(this.rayOrigin, this.rayDir);
                    this.raycaster.far = 14.0;
                    const hits = this.raycaster.intersectObjects(ctx.worldGroup.children, true);
                    if (hits.length > 0 && hits[0].distance > 0.6) {
                        const hit = hits[0];
                        this.bounceTargetPos.copy(hit.point).addScaledVector(this.rayDir, -0.55);
                        const falloff = 1.0 - Math.min(1.0, hit.distance / 14.0);
                        this.bounceLight.intensity = (0.18 + falloff * 0.52) * (isUv ? 1.25 : 1.0);
                        this.bounceLight.color.setHex(isUv ? 0xd9c7ff : 0xffe4be);
                    } else {
                        this.bounceLight.intensity *= 0.85;
                    }
                }
                this.bounceLight.position.lerp(this.bounceTargetPos, Math.min(1.0, dt * 14.0));
            }
        }
    }

    /**
     * Pipeline de pos-processamento multi-pass real sobre WebGLRenderTarget (core Three.js r128):
     * - Pass 1: Cena HDR-like + DepthTexture
     * - Pass 2: SSAO baseado em profundidade linearizada (amostragem em espiral)
     * - Pass 3: Bright-Pass + Blur separavel (Bloom) em meia resolucao
     * - Pass 4: Composicao final com ACES Filmic, Color Grading, FXAA, Aberracao Cromatica e Vinheta
     */
    class PostProcessingPipeline {
        constructor(rendererInstance, capabilities, originalRenderFn) {
            this.THREE = window.THREE;
            this.renderer = rendererInstance;
            this.capabilities = capabilities;
            this.originalRender = originalRenderFn;
            this.enabled = true;
            this.width = window.innerWidth || 1280;
            this.height = window.innerHeight || 720;

            this.fsScene = new this.THREE.Scene();
            this.fsCamera = new this.THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
            this.fsQuad = new this.THREE.Mesh(new this.THREE.PlaneGeometry(2, 2), null);
            this.fsQuad.frustumCulled = false;
            this.fsScene.add(this.fsQuad);

            this.createRenderTargets(this.width, this.height, 0.5, 0.75);
            this.createMaterials();
        }

        createRenderTargets(w, h, bloomScale, aoScale) {
            const THREE = this.THREE;
            this.disposeTargets();

            const pr = this.renderer.getPixelRatio ? this.renderer.getPixelRatio() : 1;
            const rw = Math.max(2, Math.floor(w * pr));
            const rh = Math.max(2, Math.floor(h * pr));
            const bw = Math.max(2, Math.floor(rw * bloomScale));
            const bh = Math.max(2, Math.floor(rh * bloomScale));
            const aw = Math.max(2, Math.floor(rw * aoScale));
            const ah = Math.max(2, Math.floor(rh * aoScale));

            const texType = this.capabilities.hasHalfFloatTextures
                ? THREE.HalfFloatType
                : THREE.UnsignedByteType;

            this.sceneRT = new THREE.WebGLRenderTarget(rw, rh, {
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter,
                format: THREE.RGBAFormat,
                type: texType,
                depthBuffer: true,
                stencilBuffer: false
            });

            if (this.capabilities.hasDepthTexture) {
                this.sceneRT.depthTexture = new THREE.DepthTexture(rw, rh);
                this.sceneRT.depthTexture.type = THREE.UnsignedShortType;
            }

            this.aoRT = new THREE.WebGLRenderTarget(aw, ah, {
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter,
                format: THREE.RGBAFormat,
                depthBuffer: false,
                stencilBuffer: false
            });

            this.bloomRT1 = new THREE.WebGLRenderTarget(bw, bh, {
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter,
                format: THREE.RGBAFormat,
                type: texType,
                depthBuffer: false,
                stencilBuffer: false
            });

            this.bloomRT2 = new THREE.WebGLRenderTarget(bw, bh, {
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter,
                format: THREE.RGBAFormat,
                type: texType,
                depthBuffer: false,
                stencilBuffer: false
            });

            this.renderWidth = rw;
            this.renderHeight = rh;
            this.bloomWidth = bw;
            this.bloomHeight = bh;
        }

        disposeTargets() {
            if (this.sceneRT) {
                if (this.sceneRT.depthTexture) this.sceneRT.depthTexture.dispose();
                this.sceneRT.dispose();
            }
            if (this.aoRT) this.aoRT.dispose();
            if (this.bloomRT1) this.bloomRT1.dispose();
            if (this.bloomRT2) this.bloomRT2.dispose();
        }

        createMaterials() {
            const THREE = this.THREE;
            const sharedVert = [
                "varying vec2 vUv;",
                "void main() {",
                "  vUv = uv;",
                "  gl_Position = vec4(position.xy, 0.0, 1.0);",
                "}"
            ].join("\n");

            this.ssaoMat = new THREE.ShaderMaterial({
                uniforms: {
                    tDepth: { value: null },
                    uResolution: { value: new THREE.Vector2(this.renderWidth, this.renderHeight) },
                    uCameraNear: { value: 0.1 },
                    uCameraFar: { value: 150.0 },
                    uRadius: { value: 6.5 },
                    uIntensity: { value: 0.62 }
                },
                vertexShader: sharedVert,
                fragmentShader: [
                    "uniform sampler2D tDepth;",
                    "uniform vec2 uResolution;",
                    "uniform float uCameraNear;",
                    "uniform float uCameraFar;",
                    "uniform float uRadius;",
                    "uniform float uIntensity;",
                    "varying vec2 vUv;",
                    "float readLinearDepth(vec2 coord) {",
                    "  float z = texture2D(tDepth, coord).x * 2.0 - 1.0;",
                    "  return (2.0 * uCameraNear * uCameraFar) / (uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear));",
                    "}",
                    "float hash12(vec2 p) {",
                    "  vec3 p3 = fract(vec3(p.xyx) * 0.1031);",
                    "  p3 += dot(p3, p3.yzx + 33.33);",
                    "  return fract((p3.x + p3.y) * p3.z);",
                    "}",
                    "void main() {",
                    "  float centerDepth = readLinearDepth(vUv);",
                    "  if (centerDepth >= uCameraFar * 0.92) {",
                    "    gl_FragColor = vec4(1.0);",
                    "    return;",
                    "  }",
                    "  vec2 texel = 1.0 / uResolution;",
                    "  float noiseAngle = hash12(vUv * uResolution) * 6.2831853;",
                    "  float occ = 0.0;",
                    "  float distScale = clamp(12.0 / max(centerDepth, 1.2), 0.35, 2.2);",
                    "  for (int i = 0; i < 8; i++) {",
                    "    float fi = float(i) + 0.5;",
                    "    float r = sqrt(fi / 8.0) * uRadius * distScale;",
                    "    float a = fi * 2.3999632 + noiseAngle;",
                    "    vec2 offset = vec2(cos(a), sin(a)) * r * texel;",
                    "    float sampleDepth = readLinearDepth(clamp(vUv + offset, 0.001, 0.999));",
                    "    float delta = centerDepth - sampleDepth;",
                    "    float rangeCheck = smoothstep(0.0, 1.0, 1.8 / (abs(delta) + 0.25));",
                    "    occ += smoothstep(0.04, 0.65, delta) * rangeCheck;",
                    "  }",
                    "  occ = clamp(1.0 - (occ / 8.0) * uIntensity * smoothstep(55.0, 6.0, centerDepth), 0.32, 1.0);",
                    "  gl_FragColor = vec4(vec3(occ), 1.0);",
                    "}"
                ].join("\n"),
                depthTest: false,
                depthWrite: false
            });

            this.brightPassMat = new THREE.ShaderMaterial({
                uniforms: {
                    tDiffuse: { value: null },
                    uThreshold: { value: 0.72 },
                    uKnee: { value: 0.28 }
                },
                vertexShader: sharedVert,
                fragmentShader: [
                    "uniform sampler2D tDiffuse;",
                    "uniform float uThreshold;",
                    "uniform float uKnee;",
                    "varying vec2 vUv;",
                    "void main() {",
                    "  vec3 c = texture2D(tDiffuse, vUv).rgb;",
                    "  float br = max(c.r, max(c.g, c.b));",
                    "  float soft = clamp((br - uThreshold + uKnee) / max(0.0001, 2.0 * uKnee), 0.0, 1.0);",
                    "  soft = soft * soft;",
                    "  float contrib = max(soft, step(uThreshold, br)) * max(br - uThreshold * 0.65, 0.0) / max(br, 0.0001);",
                    "  gl_FragColor = vec4(c * contrib, 1.0);",
                    "}"
                ].join("\n"),
                depthTest: false,
                depthWrite: false
            });

            this.blurMat = new THREE.ShaderMaterial({
                uniforms: {
                    tDiffuse: { value: null },
                    uDirection: { value: new THREE.Vector2(1, 0) },
                    uResolution: { value: new THREE.Vector2(this.bloomWidth, this.bloomHeight) }
                },
                vertexShader: sharedVert,
                fragmentShader: [
                    "uniform sampler2D tDiffuse;",
                    "uniform vec2 uDirection;",
                    "uniform vec2 uResolution;",
                    "varying vec2 vUv;",
                    "void main() {",
                    "  vec2 stepUv = (uDirection / uResolution) * 1.35;",
                    "  vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;",
                    "  sum += texture2D(tDiffuse, vUv + stepUv * 1.384615).rgb * 0.316216;",
                    "  sum += texture2D(tDiffuse, vUv - stepUv * 1.384615).rgb * 0.316216;",
                    "  sum += texture2D(tDiffuse, vUv + stepUv * 3.230769).rgb * 0.070270;",
                    "  sum += texture2D(tDiffuse, vUv - stepUv * 3.230769).rgb * 0.070270;",
                    "  gl_FragColor = vec4(sum, 1.0);",
                    "}"
                ].join("\n"),
                depthTest: false,
                depthWrite: false
            });

            this.compositeMat = new THREE.ShaderMaterial({
                uniforms: {
                    tScene: { value: null },
                    tAO: { value: null },
                    tBloom: { value: null },
                    uResolution: { value: new THREE.Vector2(this.renderWidth, this.renderHeight) },
                    uUseAO: { value: 1.0 },
                    uBloomStrength: { value: 0.42 },
                    uExposure: { value: 1.08 },
                    uContrast: { value: 1.07 },
                    uSaturation: { value: 0.94 },
                    uChromatic: { value: 0.0012 },
                    uVignette: { value: 0.34 },
                    uGrain: { value: 0.022 },
                    uTime: { value: 0.0 },
                    uTint: { value: new THREE.Vector3(0.98, 1.0, 1.04) }
                },
                vertexShader: sharedVert,
                fragmentShader: [
                    "uniform sampler2D tScene;",
                    "uniform sampler2D tAO;",
                    "uniform sampler2D tBloom;",
                    "uniform vec2 uResolution;",
                    "uniform float uUseAO;",
                    "uniform float uBloomStrength;",
                    "uniform float uExposure;",
                    "uniform float uContrast;",
                    "uniform float uSaturation;",
                    "uniform float uChromatic;",
                    "uniform float uVignette;",
                    "uniform float uGrain;",
                    "uniform float uTime;",
                    "uniform vec3 uTint;",
                    "varying vec2 vUv;",
                    "vec3 acesFilmic(vec3 x) {",
                    "  float a = 2.51;",
                    "  float b = 0.03;",
                    "  float c = 2.43;",
                    "  float d = 0.59;",
                    "  float e = 0.14;",
                    "  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);",
                    "}",
                    "vec3 sampleFXAA(sampler2D tex, vec2 uv, vec2 invRes) {",
                    "  vec3 rgbNW = texture2D(tex, uv + vec2(-1.0, -1.0) * invRes).rgb;",
                    "  vec3 rgbNE = texture2D(tex, uv + vec2(1.0, -1.0) * invRes).rgb;",
                    "  vec3 rgbSW = texture2D(tex, uv + vec2(-1.0, 1.0) * invRes).rgb;",
                    "  vec3 rgbSE = texture2D(tex, uv + vec2(1.0, 1.0) * invRes).rgb;",
                    "  vec3 rgbM  = texture2D(tex, uv).rgb;",
                    "  vec3 luma = vec3(0.299, 0.587, 0.114);",
                    "  float lumaNW = dot(rgbNW, luma);",
                    "  float lumaNE = dot(rgbNE, luma);",
                    "  float lumaSW = dot(rgbSW, luma);",
                    "  float lumaSE = dot(rgbSE, luma);",
                    "  float lumaM  = dot(rgbM,  luma);",
                    "  float lumaMin = min(lumaM, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));",
                    "  float lumaMax = max(lumaM, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));",
                    "  if (lumaMax - lumaMin < max(0.0312, lumaMax * 0.125)) return rgbM;",
                    "  vec2 dir;",
                    "  dir.x = -((lumaNW + lumaNE) - (lumaSW + lumaSE));",
                    "  dir.y =  ((lumaNW + lumaSW) - (lumaNE + lumaSE));",
                    "  float dirReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) * 0.03125, 0.0078125);",
                    "  float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);",
                    "  dir = clamp(dir * rcpDirMin, vec2(-4.0), vec2(4.0)) * invRes;",
                    "  vec3 rgbA = 0.5 * (texture2D(tex, uv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tex, uv + dir * (2.0 / 3.0 - 0.5)).rgb);",
                    "  vec3 rgbB = rgbA * 0.5 + 0.25 * (texture2D(tex, uv + dir * -0.5).rgb + texture2D(tex, uv + dir * 0.5).rgb);",
                    "  float lumaB = dot(rgbB, luma);",
                    "  return (lumaB < lumaMin || lumaB > lumaMax) ? rgbA : rgbB;",
                    "}",
                    "void main() {",
                    "  vec2 invRes = 1.0 / uResolution;",
                    "  vec2 centered = vUv - 0.5;",
                    "  float radial = dot(centered, centered);",
                    "  vec3 baseColor = sampleFXAA(tScene, vUv, invRes);",
                    "  if (uChromatic > 0.0001) {",
                    "    vec2 caShift = centered * radial * uChromatic * 14.0;",
                    "    baseColor.r = texture2D(tScene, clamp(vUv + caShift, 0.001, 0.999)).r;",
                    "    baseColor.b = texture2D(tScene, clamp(vUv - caShift, 0.001, 0.999)).b;",
                    "  }",
                    "  float ao = mix(1.0, texture2D(tAO, vUv).r, uUseAO);",
                    "  vec3 bloom = texture2D(tBloom, vUv).rgb * uBloomStrength;",
                    "  vec3 col = baseColor * ao + bloom;",
                    "  col *= uExposure;",
                    "  col = acesFilmic(col);",
                    "  col *= uTint;",
                    "  float gray = dot(col, vec3(0.2126, 0.7152, 0.0722));",
                    "  col = mix(vec3(gray), col, uSaturation);",
                    "  col = (col - 0.5) * uContrast + 0.5;",
                    "  float vig = smoothstep(0.92, 0.16, radial * 1.45);",
                    "  col *= mix(1.0 - uVignette, 1.0, vig);",
                    "  float n = fract(sin(dot(vUv * uResolution + uTime * 37.0, vec2(12.9898, 78.233))) * 43758.5453);",
                    "  col += (n - 0.5) * uGrain;",
                    "  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);",
                    "}"
                ].join("\n"),
                depthTest: false,
                depthWrite: false
            });
        }

        resize(w, h, settings) {
            this.width = w;
            this.height = h;
            this.createRenderTargets(w, h, settings.bloomScale, settings.aoScale);
            this.ssaoMat.uniforms.uResolution.value.set(this.renderWidth, this.renderHeight);
            this.blurMat.uniforms.uResolution.value.set(this.bloomWidth, this.bloomHeight);
            this.compositeMat.uniforms.uResolution.value.set(this.renderWidth, this.renderHeight);
        }

        render(targetScene, targetCamera, ctx, settings, elapsed) {
            if (!this.enabled || !settings.enablePostFX) {
                this.originalRender(targetScene, targetCamera);
                return;
            }

            const THREE = this.THREE;
            const prevToneMapping = this.renderer.toneMapping;
            this.renderer.toneMapping = THREE.NoToneMapping;

            // Pass 1: Cena principal -> sceneRT
            this.renderer.setRenderTarget(this.sceneRT);
            this.originalRender(targetScene, targetCamera);

            // Pass 2: SSAO baseado em DepthTexture
            const useAO = settings.enableSSAO && !!this.sceneRT.depthTexture;
            if (useAO) {
                this.ssaoMat.uniforms.tDepth.value = this.sceneRT.depthTexture;
                this.ssaoMat.uniforms.uCameraNear.value = targetCamera.near || 0.1;
                this.ssaoMat.uniforms.uCameraFar.value = targetCamera.far || 150.0;
                this.fsQuad.material = this.ssaoMat;
                this.renderer.setRenderTarget(this.aoRT);
                this.originalRender(this.fsScene, this.fsCamera);
            }

            // Pass 3: Bloom (Bright-Pass + Blur H + Blur V)
            if (settings.enableBloom) {
                this.brightPassMat.uniforms.tDiffuse.value = this.sceneRT.texture;
                this.fsQuad.material = this.brightPassMat;
                this.renderer.setRenderTarget(this.bloomRT1);
                this.originalRender(this.fsScene, this.fsCamera);

                this.blurMat.uniforms.tDiffuse.value = this.bloomRT1.texture;
                this.blurMat.uniforms.uDirection.value.set(1, 0);
                this.fsQuad.material = this.blurMat;
                this.renderer.setRenderTarget(this.bloomRT2);
                this.originalRender(this.fsScene, this.fsCamera);

                this.blurMat.uniforms.tDiffuse.value = this.bloomRT2.texture;
                this.blurMat.uniforms.uDirection.value.set(0, 1);
                this.fsQuad.material = this.blurMat;
                this.renderer.setRenderTarget(this.bloomRT1);
                this.originalRender(this.fsScene, this.fsCamera);
            }

            // Parametros dinamicos por estado de jogo (Sanidade, Boss, Modo Fofo, Cidade vs Casa)
            const gs = ctx.GameState;
            const sanity = gs ? gs.sanity : 100;
            const stress = sanity < 60 ? (60 - sanity) / 60 : 0;
            const isCute = !!(gs && gs.isCuteMode);
            const isBoss = !!(gs && gs.isBossChaseActive);
            const isCity = !!(gs && gs.currentPhase <= 10);

            const u = this.compositeMat.uniforms;
            u.tScene.value = this.sceneRT.texture;
            u.tAO.value = this.aoRT.texture;
            u.tBloom.value = this.bloomRT1.texture;
            u.uUseAO.value = useAO ? 1.0 : 0.0;
            u.uBloomStrength.value = settings.enableBloom ? (isCute ? 0.25 : (isBoss ? 0.58 : 0.42)) : 0.0;
            u.uExposure.value = isCute ? 1.02 : (isCity ? 1.14 : 1.08);
            u.uContrast.value = isCute ? 1.02 : (1.07 + stress * 0.08);
            u.uSaturation.value = isCute ? 1.08 : Math.max(0.68, 0.94 - stress * 0.22);
            u.uChromatic.value = isCute ? 0.0 : (0.001 + stress * 0.0055 + (isBoss ? 0.0022 : 0.0));
            u.uVignette.value = isCute ? 0.12 : (0.30 + stress * 0.22);
            u.uGrain.value = isCute ? 0.006 : (0.02 + stress * 0.028);
            u.uTime.value = elapsed;

            if (isCute) {
                u.uTint.value.set(1.02, 0.99, 1.02);
            } else if (isBoss) {
                u.uTint.value.set(1.08, 0.94, 0.92);
            } else if (isCity) {
                u.uTint.value.set(0.95, 0.99, 1.06);
            } else {
                u.uTint.value.set(1.01, 0.99, 0.96);
            }

            // Pass 4: Composicao final na tela
            this.fsQuad.material = this.compositeMat;
            this.renderer.setRenderTarget(null);
            this.originalRender(this.fsScene, this.fsCamera);

            this.renderer.toneMapping = prevToneMapping;
        }
    }

    /**
     * Parser binario glTF 2.0 (.glb) 100% nativo para Three.js r128.
     * Preserva integralmente hierarquia de nos, 58 bones, inverseBindMatrices,
     * skinning (JOINTS_0/WEIGHTS_0), textura embutida (Atlas_Pirate.png),
     * arma anexada a articulacao (Weapon_Dagger em Middle1.L) e 15 animacoes.
     */
    class NativeGLB2Parser {
        constructor(capabilities, materialEnhancer) {
            this.THREE = window.THREE;
            this.capabilities = capabilities;
            this.materialEnhancer = materialEnhancer;
        }

        async parse(arrayBuffer) {
            const view = new DataView(arrayBuffer);
            const magic = view.getUint32(0, true);
            const version = view.getUint32(4, true);

            if (magic !== 0x46546C67) {
                throw new Error("Assinatura GLB invalida (esperado 'glTF').");
            }
            if (version !== 2) {
                throw new Error("Versao GLB nao suportada: " + version);
            }

            let offset = 12;
            let jsonText = null;
            let binBuffer = null;

            while (offset < arrayBuffer.byteLength) {
                const chunkLength = view.getUint32(offset, true);
                const chunkType = view.getUint32(offset + 4, true);
                const chunkStart = offset + 8;

                if (chunkType === 0x4E4F534A) {
                    const bytes = new Uint8Array(arrayBuffer, chunkStart, chunkLength);
                    jsonText = new TextDecoder("utf-8").decode(bytes);
                } else if (chunkType === 0x004E4942) {
                    binBuffer = arrayBuffer.slice(chunkStart, chunkStart + chunkLength);
                }
                offset = chunkStart + chunkLength;
            }

            if (!jsonText || !binBuffer) {
                throw new Error("Chunks JSON ou BIN ausentes no arquivo GLB.");
            }

            const gltf = JSON.parse(jsonText);
            return this.buildThreeAsset(gltf, binBuffer);
        }

        readAccessor(gltf, binBuffer, accessorIndex) {
            const acc = gltf.accessors[accessorIndex];
            const bv = gltf.bufferViews[acc.bufferView];
            const compInfo = GLTF_COMPONENT_TYPES[acc.componentType];
            const numComps = GLTF_TYPE_SIZES[acc.type];

            if (!compInfo || !numComps) {
                throw new Error("Accessor glTF invalido no indice " + accessorIndex);
            }

            const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
            const elementBytes = compInfo.bytes * numComps;
            const stride = bv.byteStride || elementBytes;

            if (stride === elementBytes) {
                return {
                    array: new compInfo.ArrayType(binBuffer, byteOffset, acc.count * numComps),
                    itemSize: numComps,
                    count: acc.count
                };
            }

            const out = new compInfo.ArrayType(acc.count * numComps);
            const srcView = new DataView(binBuffer);
            for (let i = 0; i < acc.count; i++) {
                const base = byteOffset + i * stride;
                for (let c = 0; c < numComps; c++) {
                    const p = base + c * compInfo.bytes;
                    if (acc.componentType === 5126) out[i * numComps + c] = srcView.getFloat32(p, true);
                    else if (acc.componentType === 5123) out[i * numComps + c] = srcView.getUint16(p, true);
                    else if (acc.componentType === 5121) out[i * numComps + c] = srcView.getUint8(p);
                    else if (acc.componentType === 5125) out[i * numComps + c] = srcView.getUint32(p, true);
                    else if (acc.componentType === 5122) out[i * numComps + c] = srcView.getInt16(p, true);
                    else out[i * numComps + c] = srcView.getInt8(p);
                }
            }
            return { array: out, itemSize: numComps, count: acc.count };
        }

        async decodeTextures(gltf, binBuffer) {
            const THREE = this.THREE;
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
                    el.onload = () => {
                        URL.revokeObjectURL(url);
                        resolve(el);
                    };
                    el.onerror = (err) => {
                        URL.revokeObjectURL(url);
                        reject(err);
                    };
                    el.src = url;
                });
                decodedImages.push(imgEl);
            }

            const textures = [];
            const texDefs = gltf.textures || [];
            for (let i = 0; i < texDefs.length; i++) {
                const srcIdx = texDefs[i].source;
                const tex = new THREE.Texture(decodedImages[srcIdx]);
                tex.flipY = false;
                tex.encoding = THREE.sRGBEncoding;
                tex.anisotropy = this.capabilities.maxAnisotropy;
                tex.needsUpdate = true;
                textures.push(tex);
            }
            return textures;
        }

        buildMaterial(gltf, textures, matIndex, isSkinned, isWeapon) {
            const THREE = this.THREE;
            const def = (gltf.materials && gltf.materials[matIndex]) || {};
            const pbr = def.pbrMetallicRoughness || {};
            const fromFBX = def.extras && def.extras.fromFBX;

            const colorArr = pbr.baseColorFactor || [1, 1, 1, 1];
            const baseTex = pbr.baseColorTexture ? textures[pbr.baseColorTexture.index] : null;

            // Corrige o artefato comum do FBX2glTF (isTruePBR: false) que deixa osso com metalness 0.4 e roughness 0.27
            let roughness = pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.72;
            let metalness = pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0.1;

            if (fromFBX && fromFBX.isTruePBR === false) {
                if (isWeapon) {
                    roughness = 0.34;
                    metalness = 0.72;
                } else {
                    roughness = 0.76;
                    metalness = 0.08;
                }
            }

            const mat = new THREE.MeshStandardMaterial({
                name: def.name || "GLBMaterial",
                color: new THREE.Color(colorArr[0], colorArr[1], colorArr[2]),
                map: baseTex || null,
                roughness: roughness,
                metalness: metalness,
                skinning: !!isSkinned,
                envMapIntensity: isWeapon ? 1.3 : 0.85
            });

            if (baseTex && this.materialEnhancer) {
                const derived = this.materialEnhancer.deriveMapsFromTexture(baseTex, 1.9, false);
                if (derived) {
                    mat.normalMap = derived.normalMap;
                    mat.normalScale = new THREE.Vector2(0.45, 0.45);
                }
            }

            return mat;
        }

        buildGeometry(gltf, binBuffer, primitive) {
            const THREE = this.THREE;
            const geo = new THREE.BufferGeometry();
            const attrs = primitive.attributes;

            if (attrs.POSITION !== undefined) {
                const pos = this.readAccessor(gltf, binBuffer, attrs.POSITION);
                geo.setAttribute("position", new THREE.BufferAttribute(pos.array, 3));
            }
            if (attrs.NORMAL !== undefined) {
                const norm = this.readAccessor(gltf, binBuffer, attrs.NORMAL);
                geo.setAttribute("normal", new THREE.BufferAttribute(norm.array, 3));
            }
            if (attrs.TEXCOORD_0 !== undefined) {
                const uv = this.readAccessor(gltf, binBuffer, attrs.TEXCOORD_0);
                geo.setAttribute("uv", new THREE.BufferAttribute(uv.array, 2));
            }
            if (attrs.JOINTS_0 !== undefined) {
                const joints = this.readAccessor(gltf, binBuffer, attrs.JOINTS_0);
                geo.setAttribute("skinIndex", new THREE.BufferAttribute(joints.array, 4));
            }
            if (attrs.WEIGHTS_0 !== undefined) {
                const weights = this.readAccessor(gltf, binBuffer, attrs.WEIGHTS_0);
                geo.setAttribute("skinWeight", new THREE.BufferAttribute(weights.array, 4));
            }
            if (primitive.indices !== undefined) {
                const idx = this.readAccessor(gltf, binBuffer, primitive.indices);
                geo.setIndex(new THREE.BufferAttribute(idx.array, 1));
            }
            if (attrs.NORMAL === undefined) {
                geo.computeVertexNormals();
            }
            geo.computeBoundingBox();
            geo.computeBoundingSphere();
            return geo;
        }

        async buildThreeAsset(gltf, binBuffer) {
            const THREE = this.THREE;
            const textures = await this.decodeTextures(gltf, binBuffer);

            const jointNodeSet = new Set();
            const skins = gltf.skins || [];
            for (let s = 0; s < skins.length; s++) {
                const jList = skins[s].joints || [];
                for (let j = 0; j < jList.length; j++) {
                    jointNodeSet.add(jList[j]);
                }
            }

            const nodeDefs = gltf.nodes || [];
            const threeNodes = new Array(nodeDefs.length);
            const skinnedEntries = [];

            for (let i = 0; i < nodeDefs.length; i++) {
                const nd = nodeDefs[i];
                let obj;

                if (jointNodeSet.has(i)) {
                    obj = new THREE.Bone();
                } else if (nd.mesh !== undefined) {
                    const meshDef = gltf.meshes[nd.mesh];
                    const prim = meshDef.primitives[0];
                    const isSkinned = nd.skin !== undefined;
                    const isWeapon = (meshDef.name || "").toLowerCase().includes("weapon")
                        || (meshDef.name || "").toLowerCase().includes("dagger");

                    const geo = this.buildGeometry(gltf, binBuffer, prim);
                    const mat = this.buildMaterial(gltf, textures, prim.material, isSkinned, isWeapon);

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

                obj.name = nd.name || ("Node_" + i);
                if (nd.translation) obj.position.fromArray(nd.translation);
                if (nd.rotation) obj.quaternion.fromArray(nd.rotation);
                if (nd.scale) obj.scale.fromArray(nd.scale);

                threeNodes[i] = obj;
            }

            // Reconstroi a hierarquia pai-filho exata
            for (let i = 0; i < nodeDefs.length; i++) {
                const children = nodeDefs[i].children;
                if (!children) continue;
                for (let c = 0; c < children.length; c++) {
                    threeNodes[i].add(threeNodes[children[c]]);
                }
            }

            const rootGroup = new THREE.Group();
            rootGroup.name = "GLB_PlayerRoot";
            const sceneDef = gltf.scenes[gltf.scene || 0];
            for (let i = 0; i < sceneDef.nodes.length; i++) {
                rootGroup.add(threeNodes[sceneDef.nodes[i]]);
            }

            rootGroup.updateMatrixWorld(true);

            // Vincula skins e inverseBindMatrices
            for (let i = 0; i < skinnedEntries.length; i++) {
                const entry = skinnedEntries[i];
                const skinDef = skins[entry.skinIndex];
                const bones = skinDef.joints.map((nodeIdx) => threeNodes[nodeIdx]);
                const invData = this.readAccessor(gltf, binBuffer, skinDef.inverseBindMatrices);
                const boneInverses = [];
                for (let b = 0; b < bones.length; b++) {
                    const m = new THREE.Matrix4();
                    m.fromArray(invData.array, b * 16);
                    boneInverses.push(m);
                }
                const skeleton = new THREE.Skeleton(bones, boneInverses);
                entry.mesh.bind(skeleton, new THREE.Matrix4());
            }

            // Reconstroi todos os AnimationClips embutidos
            const animations = [];
            const animDefs = gltf.animations || [];
            for (let a = 0; a < animDefs.length; a++) {
                const anim = animDefs[a];
                const tracks = [];

                for (let c = 0; c < anim.channels.length; c++) {
                    const ch = anim.channels[c];
                    const sampler = anim.samplers[ch.sampler];
                    const targetNode = threeNodes[ch.target.node];
                    if (!targetNode) continue;

                    const times = this.readAccessor(gltf, binBuffer, sampler.input).array;
                    const values = this.readAccessor(gltf, binBuffer, sampler.output).array;
                    const path = ch.target.path;

                    if (path === "translation") {
                        tracks.push(new THREE.VectorKeyframeTrack(targetNode.name + ".position", times, values));
                    } else if (path === "rotation") {
                        tracks.push(new THREE.QuaternionKeyframeTrack(targetNode.name + ".quaternion", times, values));
                    } else if (path === "scale") {
                        tracks.push(new THREE.VectorKeyframeTrack(targetNode.name + ".scale", times, values));
                    }
                }

                animations.push(new THREE.AnimationClip(anim.name || ("Anim_" + a), -1, tracks));
            }

            return {
                scene: rootGroup,
                animations: animations,
                nodes: threeNodes,
                boneCount: jointNodeSet.size
            };
        }
    }

    /**
     * Controla o modelo GLB do Skeleton como Player Model totalmente articulado,
     * integrando AnimationMixer, transicoes suaves, controle de 1a pessoa e suporte Co-op.
     */
    class SkeletonPlayerController {
        constructor(ctx, capabilities, materialEnhancer) {
            this.THREE = ctx.THREE;
            this.ctx = ctx;
            this.capabilities = capabilities;
            this.parser = new NativeGLB2Parser(capabilities, materialEnhancer);

            this.sourceBuffer = null;
            this.playerAsset = null;
            this.playerWrapper = null;
            this.mixer = null;
            this.actions = {};
            this.activeActionName = null;
            this.bonesByName = {};
            this.isLoaded = false;
            this.oneShotTimer = 0;
            this.lastSanity = 100;

            this.coopAsset = null;
            this.coopMixer = null;
            this.coopActions = {};
            this.coopActiveAction = null;
        }

        async loadFromCandidates() {
            if (!this.capabilities.supports58BoneSkinning) {
                EngineLogger.warn("GPU com poucos uniformes de vertice para 58 bones; mantendo fallback seguro.");
                return false;
            }

            const candidates = [];
            if (typeof window.THE_RUN_PLAYER_GLB_URL === "string" && window.THE_RUN_PLAYER_GLB_URL.trim()) {
                candidates.push(window.THE_RUN_PLAYER_GLB_URL.trim());
            }
            for (let i = 0; i < ENGINE_CONFIG.glbCandidatePaths.length; i++) {
                candidates.push(ENGINE_CONFIG.glbCandidatePaths[i]);
            }

            for (let i = 0; i < candidates.length; i++) {
                const url = candidates[i];
                try {
                    const response = await fetch(url);
                    if (!response.ok) continue;
                    const buffer = await response.arrayBuffer();
                    if (buffer.byteLength < 64) continue;

                    this.sourceBuffer = buffer;
                    this.playerAsset = await this.parser.parse(buffer);
                    this.mountPlayerModel();
                    this.isLoaded = true;
                    EngineLogger.info(
                        "Player Model GLB carregado com sucesso de '" + url + "' (" +
                        this.playerAsset.boneCount + " bones, " +
                        this.playerAsset.animations.length + " animacoes)."
                    );
                    return true;
                } catch (err) {
                    // Tenta proximo caminho candidato
                }
            }

            EngineLogger.warn(
                "Nao foi possivel carregar o arquivo GLB via fetch (verifique se esta rodando em servidor HTTP local e se 'Skeleton by Quaternius - yq5ATpujSt.glb' esta na pasta raiz)."
            );
            return false;
        }

        mapSemanticAnimations(mixerInstance, clips) {
            const mapped = {};
            const findClip = (keyword) => {
                const kw = keyword.toLowerCase();
                for (let i = 0; i < clips.length; i++) {
                    if (clips[i].name.toLowerCase().includes("|" + kw + "|") || clips[i].name.toLowerCase().endsWith("|" + kw)) {
                        return clips[i];
                    }
                }
                for (let i = 0; i < clips.length; i++) {
                    if (clips[i].name.toLowerCase().includes(kw)) {
                        return clips[i];
                    }
                }
                return null;
            };

            const keys = [
                ["idle", "Idle"],
                ["walk", "Walk"],
                ["run", "Run"],
                ["duck", "Duck"],
                ["hit", "HitReact"],
                ["death", "Death"],
                ["sword", "Sword"],
                ["punch", "Punch"],
                ["wave", "Wave"]
            ];

            for (let i = 0; i < keys.length; i++) {
                const clip = findClip(keys[i][1]);
                if (clip) {
                    const action = mixerInstance.clipAction(clip);
                    if (keys[i][0] === "hit" || keys[i][0] === "sword" || keys[i][0] === "punch" || keys[i][0] === "death") {
                        action.setLoop(this.THREE.LoopOnce, 1);
                        action.clampWhenFinished = true;
                    }
                    mapped[keys[i][0]] = action;
                }
            }
            return mapped;
        }

        normalizeWrapperTransform(rootObj, targetHeight) {
            const THREE = this.THREE;
            const wrapper = new THREE.Group();
            wrapper.name = "SkeletonPlayerWrapper";
            wrapper.add(rootObj);
            wrapper.updateMatrixWorld(true);

            const box = new THREE.Box3().setFromObject(rootObj);
            const size = new THREE.Vector3();
            box.getSize(size);
            const height = size.y > 0.01 ? size.y : 1.5;
            const scaleFactor = targetHeight / height;

            rootObj.scale.multiplyScalar(scaleFactor);
            wrapper.updateMatrixWorld(true);

            const scaledBox = new THREE.Box3().setFromObject(rootObj);
            const center = new THREE.Vector3();
            scaledBox.getCenter(center);

            // Alinha pes exatamente em y = 0 local e frente voltada para -Z (padrao da camera Three.js)
            rootObj.position.x -= center.x;
            rootObj.position.z -= center.z;
            rootObj.position.y -= scaledBox.min.y;
            wrapper.rotation.y = Math.PI;

            return wrapper;
        }

        mountPlayerModel() {
            const THREE = this.THREE;
            const body = this.ctx.bodyGroup;
            if (!body || !this.playerAsset) return;

            // Oculta apenas os cilindros primitivos originais sem remove-los (evita erros de referencia no gameLoop)
            for (let i = 0; i < body.children.length; i++) {
                body.children[i].visible = false;
            }

            this.playerWrapper = this.normalizeWrapperTransform(
                this.playerAsset.scene,
                ENGINE_CONFIG.targetPlayerHeight
            );

            // Em 1a pessoa, playerRig fica em y = Player.y (3.0), entao os pes do modelo ficam em y = -3.0
            this.playerWrapper.position.set(0, -3.0, ENGINE_CONFIG.firstPersonBackOffset);
            body.add(this.playerWrapper);

            this.playerAsset.scene.traverse((obj) => {
                if (obj.isBone) {
                    this.bonesByName[obj.name] = obj;
                }
            });

            // Acopla lanterna fisica real a mao direita articulada do esqueleto
            const rightHandBone = this.bonesByName["LowerArm.R"] || this.bonesByName["Middle1.R"];
            if (rightHandBone) {
                const metalMat = new THREE.MeshStandardMaterial({
                    color: 0x1e2024,
                    roughness: 0.32,
                    metalness: 0.85
                });
                const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
                const lampGroup = new THREE.Group();
                lampGroup.scale.set(0.004, 0.004, 0.004);
                lampGroup.position.set(0, 0.0022, 0);

                const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.28, 12), metalMat);
                tube.rotation.x = Math.PI / 2;
                const head = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.07, 12), metalMat);
                head.rotation.x = Math.PI / 2;
                head.position.z = 0.16;
                const lens = new THREE.Mesh(new THREE.CircleGeometry(0.052, 12), lensMat);
                lens.position.z = 0.196;

                lampGroup.add(tube, head, lens);
                rightHandBone.add(lampGroup);
            }

            this.mixer = new THREE.AnimationMixer(this.playerAsset.scene);
            this.actions = this.mapSemanticAnimations(this.mixer, this.playerAsset.animations);
            this.playState("idle", 0.01);
        }

        playState(stateName, fadeSeconds) {
            if (!this.actions[stateName]) return;
            if (this.activeActionName === stateName && this.oneShotTimer <= 0) return;

            const nextAction = this.actions[stateName];
            const prevAction = this.activeActionName ? this.actions[this.activeActionName] : null;

            nextAction.reset();
            nextAction.enabled = true;
            nextAction.fadeIn(fadeSeconds !== undefined ? fadeSeconds : 0.22);
            nextAction.play();

            if (prevAction && prevAction !== nextAction) {
                prevAction.fadeOut(fadeSeconds !== undefined ? fadeSeconds : 0.22);
            }
            this.activeActionName = stateName;
        }

        triggerOneShot(stateName, duration) {
            if (!this.actions[stateName]) return;
            this.oneShotTimer = duration || 0.65;
            this.playState(stateName, 0.1);
        }

        async attachToCoopPlayer(coopMesh) {
            if (!this.sourceBuffer || !coopMesh || coopMesh.userData.__glbAttached) return;
            coopMesh.userData.__glbAttached = true;

            try {
                this.coopAsset = await this.parser.parse(this.sourceBuffer.slice(0));
                for (let i = 0; i < coopMesh.children.length; i++) {
                    if (!coopMesh.children[i].isSpotLight) {
                        coopMesh.children[i].visible = false;
                    }
                }
                const wrapper = this.normalizeWrapperTransform(
                    this.coopAsset.scene,
                    ENGINE_CONFIG.targetPlayerHeight
                );
                coopMesh.add(wrapper);
                this.coopMixer = new this.THREE.AnimationMixer(this.coopAsset.scene);
                this.coopActions = this.mapSemanticAnimations(this.coopMixer, this.coopAsset.animations);
                if (this.coopActions.idle) {
                    this.coopActions.idle.play();
                    this.coopActiveAction = "idle";
                }
            } catch (err) {
                EngineLogger.warn("Falha ao instanciar GLB para jogador Co-op:", err);
            }
        }

        update(dt, ctx) {
            if (!this.isLoaded || !this.mixer) return;

            const p = ctx.Player;
            const gs = ctx.GameState;
            if (!p || !gs) return;

            // Detecta dano subito de sanidade (erro de anomalia) para disparar HitReact
            if (gs.sanity < this.lastSanity - 15 && this.oneShotTimer <= 0) {
                this.triggerOneShot("hit", 0.58);
            }
            this.lastSanity = gs.sanity;

            const isMoving = !!(p.moveF || p.moveB || p.moveL || p.moveR || Math.abs(p.joyX) > 0.1 || Math.abs(p.joyY) > 0.1);

            if (this.oneShotTimer > 0) {
                this.oneShotTimer -= dt;
            } else if (!gs.inCutscene) {
                if (p.isCrouching) {
                    this.playState("duck", 0.2);
                    if (this.actions.duck) this.actions.duck.timeScale = isMoving ? 1.0 : 0.25;
                } else if (isMoving && p.isRunning) {
                    this.playState("run", 0.18);
                    if (this.actions.run) this.actions.run.timeScale = 1.15;
                } else if (isMoving) {
                    this.playState("walk", 0.2);
                    if (this.actions.walk) this.actions.walk.timeScale = 1.05;
                } else {
                    this.playState("idle", 0.28);
                }
            }

            this.mixer.update(dt);

            // Mantem os pes plantados no chao mesmo ao agachar (Player.y varia entre 3.0 e 1.8)
            if (this.playerWrapper) {
                this.playerWrapper.position.y = -p.y;
                this.playerWrapper.position.z = p.isCrouching
                    ? ENGINE_CONFIG.firstPersonBackOffset + 0.15
                    : ENGINE_CONFIG.firstPersonBackOffset;
            }

            // Evita clipping interno do cranio na camera em 1a pessoa, mantendo o rig articulado
            const headBone = this.bonesByName["Head"];
            if (headBone) {
                const inThirdPerson = !!(ctx.cliffCutsceneData && ctx.cliffCutsceneData.active);
                const s = inThirdPerson ? 1.0 : ENGINE_CONFIG.firstPersonHeadScale;
                headBone.scale.set(s, s, s);
            }

            // Inclinacao sutil do tronco acompanhando o pitch da camera
            const torsoBone = this.bonesByName["Torso"];
            if (torsoBone && !gs.inCutscene) {
                torsoBone.rotation.x += p.pitch * 0.16;
            }

            // Atualiza rig do jogador Co-op se ativo
            const mp = ctx.Multiplayer;
            if (mp && mp.mesh && mp.otherPlayerPos && mp.otherPlayerPos.active) {
                if (!mp.mesh.userData.__glbAttached) {
                    this.attachToCoopPlayer(mp.mesh);
                }
                if (this.coopMixer) {
                    const desired = mp.otherPlayerPos.isCrouching
                        ? "duck"
                        : (mp.otherPlayerPos.isMoving ? "walk" : "idle");
                    if (desired !== this.coopActiveAction && this.coopActions[desired]) {
                        const next = this.coopActions[desired];
                        const prev = this.coopActions[this.coopActiveAction];
                        next.reset().fadeIn(0.2).play();
                        if (prev && prev !== next) prev.fadeOut(0.2);
                        this.coopActiveAction = desired;
                    }
                    this.coopMixer.update(dt);
                }
            }
        }
    }

    /**
     * Orquestrador principal: conecta todos os subsistemas ao ciclo de vida
     * de The_Run_Organizado.html sem conflitar com o loop nem com o GameBoost.
     */
    class TheRunRealismEngine {
        constructor(ctx) {
            this.ctx = ctx;
            this.THREE = ctx.THREE;
            this.renderer = ctx.renderer;
            this.scene = ctx.scene;
            this.camera = ctx.camera;

            this.inspector = new CompatibilityInspector(this.renderer);
            this.quality = new AdaptiveQualityController(this.inspector.capabilities);
            this.ibl = new ProceduralEnvironmentIBL(this.renderer);
            this.materials = new PBRMaterialEnhancer(this.inspector.capabilities);
            this.atmosphere = new LightingAndAtmosphereSystem(ctx);
            this.playerController = new SkeletonPlayerController(
                ctx,
                this.inspector.capabilities,
                this.materials
            );

            this.originalRender = this.renderer.render.bind(this.renderer);
            this.postFX = new PostProcessingPipeline(
                this.renderer,
                this.inspector.capabilities,
                this.originalRender
            );

            this.lastWorldGroup = null;
            this.lastWorldChildCount = -1;
            this.lastFrameTimestamp = performance.now();
            this.isInternalRender = false;
            this.startTime = performance.now();

            this.applyQualityProfile();
            this.hookRenderer();
            this.hookEvents();
            this.playerController.loadFromCandidates();

            EngineLogger.info("Pipeline grafico inicializado.", {
                threeRevision: this.inspector.capabilities.threeRevision,
                webgl2: this.inspector.capabilities.isWebGL2,
                depthTexture: this.inspector.capabilities.hasDepthTexture,
                qualityTier: this.quality.qualityTier
            });
        }

        applyQualityProfile() {
            const settings = this.quality.getSettings();
            const dpr = Math.min(window.devicePixelRatio || 1, settings.pixelRatioCap);
            this.renderer.setPixelRatio(dpr);
            this.renderer.outputEncoding = this.THREE.sRGBEncoding;

            const currentCtx = resolveGameContext();
            this.atmosphere.configureShadows(this.renderer, settings, currentCtx.corridorLights);
            this.postFX.resize(window.innerWidth, window.innerHeight, settings);
        }

        resolveSceneTheme(currentCtx) {
            const gs = currentCtx.GameState;
            if (!gs) return "corridor";
            if (gs.isCuteMode) return "cute";
            if (gs.isBossChaseActive) return "boss";
            if (gs.currentPhase <= 10) return "city";
            return "corridor";
        }

        syncWorldEnhancements(currentCtx, settings) {
            const wg = currentCtx.worldGroup;
            if (!wg) return;

            const childCount = wg.children ? wg.children.length : 0;
            if (wg !== this.lastWorldGroup || childCount !== this.lastWorldChildCount) {
                this.lastWorldGroup = wg;
                this.lastWorldChildCount = childCount;
                this.materials.processWorldGroup(wg, settings.enableShadows);
                this.atmosphere.configureShadows(this.renderer, settings, currentCtx.corridorLights);
            }

            const theme = this.resolveSceneTheme(currentCtx);
            this.ibl.applyToScene(currentCtx.scene, theme);
        }

        hookRenderer() {
            const self = this;
            this.renderer.render = function (targetScene, targetCamera) {
                if (self.isInternalRender || targetScene !== self.scene || targetCamera !== self.camera) {
                    return self.originalRender(targetScene, targetCamera);
                }

                self.isInternalRender = true;
                try {
                    const now = performance.now();
                    const dt = Math.min(0.1, Math.max(0.001, (now - self.lastFrameTimestamp) / 1000));
                    self.lastFrameTimestamp = now;
                    const elapsed = (now - self.startTime) / 1000;

                    if (self.quality.recordFrame(dt, now)) {
                        self.applyQualityProfile();
                    }

                    const settings = self.quality.getSettings();
                    const liveCtx = resolveGameContext();

                    self.syncWorldEnhancements(liveCtx, settings);
                    self.atmosphere.update(dt, elapsed, liveCtx, settings);
                    self.playerController.update(dt, liveCtx);

                    self.postFX.render(targetScene, targetCamera, liveCtx, settings, elapsed);
                } catch (err) {
                    EngineLogger.error("Erro no pipeline grafico; revertendo para renderizacao direta:", err);
                    self.postFX.enabled = false;
                    self.originalRender(targetScene, targetCamera);
                } finally {
                    self.isInternalRender = false;
                }
            };
        }

        hookEvents() {
            window.addEventListener("resize", () => {
                const settings = this.quality.getSettings();
                this.postFX.resize(window.innerWidth, window.innerHeight, settings);
            });

            window.addEventListener("keydown", (e) => {
                if (e.code === "KeyE" && this.playerController.isLoaded) {
                    const liveCtx = resolveGameContext();
                    if (liveCtx.GameState && liveCtx.GameState.isRunning && !liveCtx.GameState.isPaused) {
                        this.playerController.triggerOneShot("sword", 0.72);
                    }
                }
            });

            // Reaplica configuracoes se o usuario selecionar perfil no modal GameBoost
            const origApplyCheck = setInterval(() => {
                if (window.__gameBoostProfile) {
                    clearInterval(origApplyCheck);
                    this.quality.qualityTier = this.quality.detectInitialTier();
                    this.applyQualityProfile();
                }
            }, 500);
        }
    }

    /**
     * Inicializacao resiliente: aguarda o motor Three.js de The_Run_Organizado.html
     * concluir initEngine() antes de acoplar o pipeline.
     */
    function bootstrapRealismEngine() {
        let attempts = 0;
        const maxAttempts = 120;

        function tryAttach() {
            attempts++;
            const ctx = resolveGameContext();
            const ready = !!(
                ctx.THREE &&
                ctx.renderer &&
                ctx.scene &&
                ctx.camera &&
                ctx.playerRig &&
                ctx.bodyGroup
            );

            if (ready) {
                try {
                    window.__THE_RUN_REALISM_ENGINE__ = new TheRunRealismEngine(ctx);
                } catch (err) {
                    EngineLogger.error("Falha critica ao iniciar TheRunRealismEngine:", err);
                }
                return;
            }

            if (attempts < maxAttempts) {
                setTimeout(tryAttach, 250);
            } else {
                EngineLogger.error("Tempo limite excedido aguardando inicializacao do Three.js em The_Run_Organizado.html.");
            }
        }

        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", tryAttach, { once: true });
        } else {
            tryAttach();
        }
    }

    bootstrapRealismEngine();
})();
