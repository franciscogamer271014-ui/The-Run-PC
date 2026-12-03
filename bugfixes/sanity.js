const SANITY_SYSTEM_CONFIG = {
    hallucinationStartPercent: 10,
    rapidFlashPercent: 3,
    deathPercent: 0,
    imageOpacity: 0.42,

    hallucinationImages: [
        "https://i.postimg.cc/4x6M4kCD/Corredor-VHS-com-Olhos-Vermelhos.png"
    ]
};

(function () {
    "use strict";

    if (window.__THE_RUN_SANITY_DEATH_INSTALLED__) {
        return;
    }
    window.__THE_RUN_SANITY_DEATH_INSTALLED__ = true;

    let overlayEl = null;
    let imgEl = null;
    let isDeadBySanity = false;
    let flashTimer = 0;
    let imageVisibleTimer = 0;
    let propShuffleTimer = 0;
    let lastImageIndex = -1;

    let noiseCtx = null;
    let noiseNode = null;
    let noiseFilter = null;
    let noiseGain = null;
    let noiseStarted = false;

    let trackedProps = [];
    let trackedWorldRef = null;
    let propsShuffled = false;

    function createHallucinationOverlay() {
        if (overlayEl) return;

        overlayEl = document.createElement("div");
        overlayEl.id = "sanity-hallucination-overlay";
        overlayEl.style.cssText = [
            "position: fixed",
            "inset: 0",
            "z-index: 9",
            "pointer-events: none",
            "display: flex",
            "align-items: center",
            "justify-content: center",
            "overflow: hidden",
            "opacity: 0",
            "transition: opacity 0.04s linear"
        ].join(";");

        imgEl = document.createElement("img");
        imgEl.alt = "";
        imgEl.style.cssText = [
            "width: 100%",
            "height: 100%",
            "object-fit: cover",
            "opacity: " + SANITY_SYSTEM_CONFIG.imageOpacity,
            "filter: contrast(1.35) grayscale(0.45)",
            "mix-blend-mode: screen",
            "user-select: none",
            "-webkit-user-select: none"
        ].join(";");

        overlayEl.appendChild(imgEl);
        document.body.appendChild(overlayEl);
    }

    function initStaticNoiseAudio() {
        if (noiseStarted) return;

        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;

            noiseCtx = (typeof AudioSys !== "undefined" && AudioSys.ctx)
                ? AudioSys.ctx
                : new AudioCtx();

            if (noiseCtx.state === "suspended") {
                noiseCtx.resume().catch(() => {});
            }

            const bufferSize = noiseCtx.sampleRate * 2;
            const buffer = noiseCtx.createBuffer(1, bufferSize, noiseCtx.sampleRate);
            const data = buffer.getChannelData(0);

            for (let i = 0; i < bufferSize; i++) {
                data[i] = (Math.random() * 2 - 1) * 0.85;
            }

            noiseNode = noiseCtx.createBufferSource();
            noiseNode.buffer = buffer;
            noiseNode.loop = true;

            noiseFilter = noiseCtx.createBiquadFilter();
            noiseFilter.type = "bandpass";
            noiseFilter.frequency.value = 950;
            noiseFilter.Q.value = 0.75;

            noiseGain = noiseCtx.createGain();
            noiseGain.gain.value = 0.0;

            noiseNode.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(noiseCtx.destination);
            noiseNode.start(0);

            noiseStarted = true;
        } catch (e) {
            // Audio aguardando gesto do usuario
        }
    }

    function updateStaticNoise(sanityValue, isActive) {
        if (!isActive ||
            sanityValue > SANITY_SYSTEM_CONFIG.hallucinationStartPercent ||
            sanityValue <= 0) {

            if (noiseGain && noiseCtx) {
                noiseGain.gain.setTargetAtTime(
                    0.0,
                    noiseCtx.currentTime,
                    0.08
                );
            }
            return;
        }

        if (!noiseStarted) {
            initStaticNoiseAudio();
        }

        if (!noiseGain || !noiseCtx) return;

        if (noiseCtx.state === "suspended") {
            noiseCtx.resume().catch(() => {});
        }

        const seerity = Math.max(
            0,
            Math.min(
                1,
                (SANITY_SYSTEM_CONFIG.hallucinationStartPercent - sanityValue) /
                SANITY_SYSTEM_CONFIG.hallucinationStartPercent
            )
        );

        const targetGain = 0.03 + Math.pow(seerity, 1.45) * 0.31;
        const targetFreq = 700 + seerity * 1650 + (Math.random() - 0.5) * 280;

        noiseGain.gain.setTargetAtTime(
            targetGain,
            noiseCtx.currentTime,
            0.05
        );

        if (noiseFilter) {
            noiseFilter.frequency.setTargetAtTime(
                targetFreq,
                noiseCtx.currentTime,
                0.06
            );
        }
    }

    function scanMovableWorldProps() {
        if (typeof worldGroup === "undefined" || !worldGroup) return;

        if (trackedWorldRef === worldGroup && trackedProps.length > 0) return;

        trackedWorldRef = worldGroup;
        trackedProps = [];
        propsShuffled = false;

        const children = worldGroup.children || [];

        for (let i = 0; i < children.length; i++) {
            const obj = children[i];

            if (!obj || obj.isLight || obj.isPoints) continue;

            if (
                obj.name === "SpiderBossRoot" ||
                obj.name === "CutsceneSkeletonRoot"
            ) continue;

            if (
                obj.userData &&
                (obj.userData.isWallBoss || obj.userData.isIntroFlea)
            ) continue;

            if (obj.geometry && obj.geometry.parameters) {
                const p = obj.geometry.parameters;

                if (
                    (p.width && p.width > 14) ||
                    (p.height && p.height > 14)
                ) continue;
            }

            if (
                Math.abs(obj.position.x) <= 4.95 &&
                obj.position.y >= 0 &&
                obj.position.y <= 6.5
            ) {
                trackedProps.push({
                    obj: obj,
                    origX: obj.position.x,
                    origY: obj.position.y,
                    origZ: obj.position.z,
                    origRotY: obj.rotation.y,
                    origRotZ: obj.rotation.z
                });
            }
        }
    }

    function shuffleWorldProps(seerity) {
        scanMovableWorldProps();

        if (trackedProps.length === 0) return;

        const halfW = (
            typeof LevelConfig !== "undefined"
                ? LevelConfig.corridorWidth
                : 10
        ) * 0.5 - 1.1;

        for (let i = 0; i < trackedProps.length; i++) {
            const item = trackedProps[i];

            if (!item.obj || !item.obj.parent) continue;

            const shiftX = (Math.random() - 0.5) * (3.5 + seerity * 4.5);
            const shiftZ = (Math.random() - 0.5) * (5.0 + seerity * 9.0);

            item.obj.position.x = Math.max(
                -halfW,
                Math.min(halfW, item.origX + shiftX)
            );

            item.obj.position.z = item.origZ + shiftZ;

            item.obj.rotation.y =
                item.origRotY +
                (Math.random() - 0.5) * (0.9 + seerity * 1.8);

            item.obj.rotation.z =
                item.origRotZ +
                (Math.random() - 0.5) * (0.18 * seerity);
        }

        propsShuffled = true;
    }

    function restoreWorldProps() {
        if (!propsShuffled) return;

        for (let i = 0; i < trackedProps.length; i++) {
            const item = trackedProps[i];

            if (!item.obj) continue;

            item.obj.position.set(
                item.origX,
                item.origY,
                item.origZ
            );

            item.obj.rotation.y = item.origRotY;
            item.obj.rotation.z = item.origRotZ;
        }

        propsShuffled = false;
    }

    function pickNextHallucinationImage() {
        const list = SANITY_SYSTEM_CONFIG.hallucinationImages;

        if (!Array.isArray(list) || list.length === 0) return null;

        if (list.length === 1) return list[0];

        let idx = Math.floor(Math.random() * list.length);

        if (idx === lastImageIndex) {
            idx = (idx + 1) % list.length;
        }

        lastImageIndex = idx;

        return list[idx];
    }

    function hideHallucinationImage() {
        if (overlayEl) {
            overlayEl.style.opacity = "0";
        }

        imageVisibleTimer = 0;
    }

    function updateHallucinationVisuals(dt, sanityValue, isActive) {
        createHallucinationOverlay();

        if (
            !isActive ||
            sanityValue > SANITY_SYSTEM_CONFIG.hallucinationStartPercent ||
            sanityValue <= 0
        ) {
            hideHallucinationImage();
            restoreWorldProps();
            return;
        }

        const isRapidMode =
            sanityValue <= SANITY_SYSTEM_CONFIG.rapidFlashPercent;

        const seerity = Math.max(
            0,
            Math.min(
                1,
                (SANITY_SYSTEM_CONFIG.hallucinationStartPercent - sanityValue) /
                SANITY_SYSTEM_CONFIG.hallucinationStartPercent
            )
        );

        propShuffleTimer -= dt;

        if (propShuffleTimer <= 0) {
            shuffleWorldProps(seerity);

            propShuffleTimer = isRapidMode
                ? (0.45 + Math.random() * 0.45)
                : (1.6 + Math.random() * 1.4);
        }

        const imgSrc = pickNextHallucinationImage();

        if (!imgSrc) {
            hideHallucinationImage();
            return;
        }

        if (imageVisibleTimer > 0) {
            imageVisibleTimer -= dt;

            if (imageVisibleTimer <= 0) {
                overlayEl.style.opacity = "0";
            }

            return;
        }

        flashTimer -= dt;

        if (flashTimer <= 0) {
            imgEl.src = imgSrc;

            imgEl.style.opacity =
                String(SANITY_SYSTEM_CONFIG.imageOpacity);

            const scale = 1.0 + Math.random() * 0.14;
            const rot = (Math.random() - 0.5) * (isRapidMode ? 7 : 3);

            imgEl.style.transform =
                `scale(${scale.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;

            overlayEl.style.opacity = "1";

            if (isRapidMode) {
                imageVisibleTimer = 0.045 + Math.random() * 0.045;
                flashTimer = 0.055 + Math.random() * 0.065;
            } else {
                const tNorm =
                    (sanityValue - SANITY_SYSTEM_CONFIG.rapidFlashPercent) /
                    Math.max(
                        0.1,
                        SANITY_SYSTEM_CONFIG.hallucinationStartPercent -
                        SANITY_SYSTEM_CONFIG.rapidFlashPercent
                    );

                imageVisibleTimer = 0.07 + Math.random() * 0.06;
                flashTimer =
                    0.16 + tNorm * 0.75 + Math.random() * 0.25;
            }
        }
    }

    function triggerSanityDeath() {
        if (isDeadBySanity) return;

        isDeadBySanity = true;

        hideHallucinationImage();
        updateStaticNoise(0, false);

        if (typeof GameState !== "undefined") {
            GameState.sanity = 0;
            GameState.inCutscene = true;
            GameState.isBossChaseActive = false;
        }

        const sanityEl = document.getElementById("sanity-display");

        if (sanityEl) {
            sanityEl.innerText = "SANIDADE: 0%";
            sanityEl.style.color = "#ff0000";
        }

        if (typeof AudioSys !== "undefined") {
            AudioSys.stopBGM();

            if (AudioSys.error) {
                AudioSys.error.currentTime = 0;
                AudioSys.error.play().catch(() => {});
            }

            if (typeof AudioSys.playBossScreech === "function") {
                AudioSys.playBossScreech();
            }
        }

        if (typeof flashRed === "function") {
            flashRed();
        }

        if (typeof DialogSys !== "undefined") {
            DialogSys.play([
                "Sua mente colapsou completamente na escuridão...",
                "Você enlouqueceu. O pesadelo consumiu você."
            ]);
        }

        setTimeout(() => {
            if (typeof fadeToBlack === "function") {
                fadeToBlack(() => {
                    restoreWorldProps();

                    if (
                        typeof SaveSys !== "undefined" &&
                        typeof GameState !== "undefined" &&
                        !GameState.isDebug
                    ) {
                        SaveSys.delete();
                    }

                    if (typeof quitToMenu === "function") {
                        quitToMenu();
                    }

                    if (typeof fadeIn === "function") {
                        fadeIn();
                    }

                    isDeadBySanity = false;
                });

            } else if (typeof quitToMenu === "function") {
                restoreWorldProps();
                quitToMenu();
                isDeadBySanity = false;
            }
        }, 1600);
    }

    function attachSanityMonitor() {
        if (
            typeof renderer === "undefined" ||
            !renderer ||
            typeof renderer.render !== "function"
        ) {
            setTimeout(attachSanityMonitor, 250);
            return;
        }

        const prevRender = renderer.render.bind(renderer);
        let lastTime = performance.now();

        renderer.render = function (targetScene, targetCamera) {
            const now = performance.now();

            const dt = Math.min(
                0.1,
                Math.max(0.001, (now - lastTime) / 1000)
            );

            lastTime = now;

            if (typeof GameState !== "undefined") {
                const activeGameplay =
                    GameState.isRunning &&
                    !GameState.isPaused &&
                    !isDeadBySanity;

                if (
                    activeGameplay &&
                    !GameState.inCutscene &&
                    !GameState.debugGodSanity
                ) {
                    if (
                        GameState.sanity <=
                        SANITY_SYSTEM_CONFIG.deathPercent
                    ) {
                        triggerSanityDeath();
                    } else {
                        updateHallucinationVisuals(
                            dt,
                            GameState.sanity,
                            true
                        );

                        updateStaticNoise(GameState.sanity, true);
                    }
                } else {
                    updateHallucinationVisuals(dt, 100, false);
                    updateStaticNoise(100, false);
                }
            }

            return prevRender(targetScene, targetCamera);
        };
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            attachSanityMonitor,
            { once: true }
        );
    } else {
        attachSanityMonitor();
    }
})();