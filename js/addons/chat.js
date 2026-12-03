(function () {
    const MAX_CONSECUTIVE_ANOMALIES = 2;
    const MAX_PHASE_ANOMALIES = 2;
    const RECENT_HISTORY_LIMIT = 4;

    GameState.consecutiveAnomalies = GameState.consecutiveAnomalies || 0;
    GameState.phaseAnomalyCounts = GameState.phaseAnomalyCounts || {};
    GameState.lastAnomalyType = GameState.lastAnomalyType || null;
    GameState.recentAnomalies = GameState.recentAnomalies || [];

    function resetAnomalyProtection() {
        GameState.consecutiveAnomalies = 0;
        GameState.phaseAnomalyCounts = {};
        GameState.lastAnomalyType = null;
        GameState.recentAnomalies = [];
    }

    function recordAnomalyChoice(phaseIndex, anomalyType) {
        GameState.consecutiveAnomalies = (GameState.consecutiveAnomalies || 0) + 1;
        GameState.phaseAnomalyCounts[phaseIndex] = (GameState.phaseAnomalyCounts[phaseIndex] || 0) + 1;
        GameState.lastAnomalyType = anomalyType;
        GameState.recentAnomalies.push(anomalyType);
        if (GameState.recentAnomalies.length > RECENT_HISTORY_LIMIT) {
            GameState.recentAnomalies.shift();
        }
    }

    function clearPhaseAnomalyCount(phaseIndex) {
        GameState.consecutiveAnomalies = 0;
        GameState.phaseAnomalyCounts[phaseIndex] = 0;
    }

    function pickAnomalyFromPool(pool) {
        if (!Array.isArray(pool) || pool.length === 0) return null;
        let filtered = pool.filter(function (item) {
            return GameState.recentAnomalies.indexOf(item) === -1;
        });
        if (filtered.length === 0) {
            filtered = pool.filter(function (item) {
                return item !== GameState.lastAnomalyType;
            });
        }
        if (filtered.length === 0) {
            filtered = pool.slice();
        }
        return filtered[Math.floor(Math.random() * filtered.length)];
    }

    function selectPhaseAnomaly(phaseIndex, anomalyPool, baseChance) {
        const phaseAttempts = GameState.phaseAnomalyCounts[phaseIndex] || 0;
        const consecutive = GameState.consecutiveAnomalies || 0;

        if (phaseAttempts >= MAX_PHASE_ANOMALIES || consecutive >= MAX_CONSECUTIVE_ANOMALIES) {
            clearPhaseAnomalyCount(phaseIndex);
            return { hasAnom: false, aType: null };
        }

        let adjustedChance = baseChance;
        if (phaseAttempts === 1) {
            adjustedChance = baseChance * 0.55;
        } else if (consecutive === 1) {
            adjustedChance = baseChance * 0.75;
        }

        const shouldGenerate = Math.random() < adjustedChance;
        if (!shouldGenerate) {
            clearPhaseAnomalyCount(phaseIndex);
            return { hasAnom: false, aType: null };
        }

        const chosenType = pickAnomalyFromPool(anomalyPool);
        if (!chosenType) {
            clearPhaseAnomalyCount(phaseIndex);
            return { hasAnom: false, aType: null };
        }

        recordAnomalyChoice(phaseIndex, chosenType);
        return { hasAnom: true, aType: chosenType };
    }

    SaveSys.save = function () {
        if (GameState.isDebug) return;
        localStorage.setItem('TheRunSaveData', JSON.stringify({
            name: GameState.playerName,
            progress: GameState.progressPhase,
            hasGivenName: GameState.hasGivenName,
            isHardMode: GameState.isHardMode,
            coins: GameState.coins,
            perks: GameState.perks,
            consecutiveAnomalies: GameState.consecutiveAnomalies,
            phaseAnomalyCounts: GameState.phaseAnomalyCounts,
            lastAnomalyType: GameState.lastAnomalyType,
            recentAnomalies: GameState.recentAnomalies
        }));
    };

    SaveSys.load = function () {
        try {
            const d = localStorage.getItem('TheRunSaveData');
            if (d) {
                const p = JSON.parse(d);
                GameState.playerName = p.name || "Viajante";
                GameState.progressPhase = p.progress || 1;
                GameState.hasGivenName = !!p.hasGivenName;
                GameState.isHardMode = !!p.isHardMode;
                GameState.coins = p.coins || 0;
                GameState.consecutiveAnomalies = p.consecutiveAnomalies || 0;
                GameState.phaseAnomalyCounts = p.phaseAnomalyCounts || {};
                GameState.lastAnomalyType = p.lastAnomalyType || null;
                GameState.recentAnomalies = Array.isArray(p.recentAnomalies) ? p.recentAnomalies : [];
                if (p.perks) {
                    GameState.perks = Object.assign(
                        { boots: false, uvLight: false, detector: false, shield: 0 },
                        p.perks
                    );
                }
                return true;
            }
        } catch (e) {}
        return false;
    };

    SaveSys.delete = function () {
        if (GameState.isDebug) return;
        localStorage.removeItem('TheRunSaveData');
        GameState.progressPhase = 1;
        GameState.hasGivenName = false;
        GameState.isHardMode = false;
        GameState.coins = 0;
        GameState.perks = { boots: false, uvLight: false, detector: false, shield: 0 };
        GameState.playerName = "Viajante";
        resetAnomalyProtection();
    };

    window.loadPhase = function (phaseIndex, forcedAnomaly, forceCutscene) {
        if (forceCutscene === undefined) forceCutscene = false;
        GameState.currentPhase = phaseIndex;
        GameState.inCutscene = false;
        GameState.sanity = Math.min(100, GameState.sanity + 12);
        updatePhaseHUD();
        clearLevel();
        endCuteMode();
        Player.x = 0;
        Player.z = 15;
        Player.yaw = 0;
        Player.pitch = 0;

        const hasForced = forcedAnomaly !== undefined;

        if (GameState.isHardMode && phaseIndex >= 25 && phaseIndex < 30) {
            GameState.isBossChaseActive = true;
            document.getElementById('boss-warning').classList.remove('hidden');
            AudioSys.setBossMusic();
            scene.fog = GameState.debugFullbright ? null : new THREE.FogExp2(0x0b0503, 0.032);
            scene.background = new THREE.Color(0x0b0503);

            let hasAnom = false;
            let aType = null;

            if (hasForced) {
                aType = forcedAnomaly === 'none' ? null : forcedAnomaly;
                hasAnom = !!aType;
            } else {
                const chaseAnomalies = [
                    'missing_table', 'giant_table', 'missing_paint', 'red_paint', 'redlight',
                    'monster_silhouette', 'long_corridor', 'tilted_room', 'missing_vent',
                    'missing_shelf', 'missing_clock', 'blood_writing', 'watching_statue'
                ];
                const selection = selectPhaseAnomaly(phaseIndex, chaseAnomalies, 0.65);
                hasAnom = selection.hasAnom;
                aType = selection.aType;
            }

            GameState.hasAnomaly = hasAnom;
            GameState.anomalyType = aType;
            maxDoorZ = buildCorridorLevel({ anomalyType: aType });
            activeWallBoss = createWallCrawlerBoss(0, 29);
            activeWallBoss.userData.speed = 7.35 + (phaseIndex - 25) * 0.45;
            updateDoorHintVisuals();

            if (phaseIndex === 25 && (!GameState.bossCutscenePlayed || forceCutscene)) {
                GameState.bossCutscenePlayed = true;
                triggerPhase25BossCutscene();
            } else if (GameState.perks.detector) {
                DialogSys.play([
                    hasAnom
                        ? "Olho de Verity vibra: HA UMA ANOMALIA neste corredor!"
                        : "Olho de Verity esta calmo: Corredor normal."
                ]);
            }

            if (Multiplayer.isActive && Multiplayer.isHost) {
                Multiplayer.sendPhase(aType, phaseIndex);
            }
            fadeIn();
            return;
        }

        GameState.isBossChaseActive = false;
        if (phaseIndex < 25) GameState.bossCutscenePlayed = false;
        document.getElementById('boss-warning').classList.add('hidden');
        if (!GameState.isCuteMode) AudioSys.restoreMainMusic();

        if (phaseIndex === 1 && !GameState.isReturning && !hasForced) {
            scene.fog = GameState.debugFullbright ? null : new THREE.FogExp2(0x04060a, 0.032);
            scene.background = new THREE.Color(0x04060a);
            maxDoorZ = buildCityYardLevel({ anomalyType: null, phaseIndex: 1 });
            GameState.hasAnomaly = false;
            GameState.anomalyType = null;
            clearPhaseAnomalyCount(1);

            const f = createFlea(0, 5);
            f.userData.isIntroFlea = true;

            if (!GameState.hasGivenName) {
                DialogSys.play([
                    "Os portoes estao trancados...",
                    "Aproxime-se da Entidade a sua frente para assinar o pacto (termine com HARD para ativar o Modo Hard)."
                ]);
            }
            if (Multiplayer.isActive && Multiplayer.isHost) {
                Multiplayer.sendPhase(null, phaseIndex);
            }
        } else if ((!GameState.isHardMode && phaseIndex >= 25) || (GameState.isHardMode && phaseIndex >= 30)) {
            triggerCliffEscapeCutscene(false);
            return;
        } else if (phaseIndex <= 10) {
            scene.fog = GameState.debugFullbright ? null : new THREE.FogExp2(0x04060a, 0.032);
            scene.background = new THREE.Color(0x04060a);

            let hasAnom = false;
            let aType = null;

            if (hasForced) {
                aType = forcedAnomaly === 'none' ? null : forcedAnomaly;
                hasAnom = !!aType;
            } else if (!GameState.isReturning) {
                const cityAnomalies = [
                    'cute_mode', 'missing_table', 'giant_table', 'missing_paint', 'red_paint', 'redlight',
                    'monster_silhouette', 'long_corridor', 'tilted_room', 'missing_vent',
                    'missing_shelf', 'missing_clock', 'moving_swing', 'ringing_phone',
                    'blood_writing', 'delayed_shadow', 'watching_statue'
                ];
                if (Multiplayer.isActive) cityAnomalies.push('coop_desync');
                const selection = selectPhaseAnomaly(phaseIndex, cityAnomalies, 0.62);
                hasAnom = selection.hasAnom;
                aType = selection.aType;
            }

            GameState.hasAnomaly = hasAnom;
            GameState.anomalyType = aType;

            const hostVisualAnomaly = aType === 'coop_desync' ? null : aType;
            if (hostVisualAnomaly === 'cute_mode') activateCuteVisuals();

            maxDoorZ = buildCityYardLevel({ anomalyType: hostVisualAnomaly, phaseIndex: phaseIndex });

            if (phaseIndex === 1) {
                const f = createFlea(0, 5);
                f.userData.isIntroFlea = true;
            }
            if (phaseIndex === 2 && !GameState.isReturning && !hasForced) {
                DialogSys.play([
                    "Voce encontrou o Altar do Hollow Knight nesta rua!",
                    "Aproxime-se do pedestal azul a direita e aperte [E] para inspecionar o modelo 3D do Sketchfab."
                ]);
            }
            if (phaseIndex === 10 && !GameState.isReturning && !hasForced) {
                DialogSys.play([
                    "Voce chegou a Fase 10, bem em frente a Casa Abandonada!",
                    "Antes de entrar nos corredores, fale com VERITY (a bola amarela sorridente) para gastar suas moedas!"
                ]);
            }
            if (Multiplayer.isActive && Multiplayer.isHost) {
                Multiplayer.sendPhase(aType, phaseIndex);
            }
        } else {
            scene.fog = GameState.debugFullbright ? null : new THREE.FogExp2(0x020203, 0.038);
            scene.background = new THREE.Color(0x020203);

            let hasAnom = false;
            let aType = null;

            if (hasForced) {
                aType = forcedAnomaly === 'none' ? null : forcedAnomaly;
                hasAnom = !!aType;
            } else if (phaseIndex === 11 && !GameState.isReturning) {
                hasAnom = false;
                clearPhaseAnomalyCount(11);
                DialogSys.play([
                    "Voce entrou nos corredores da Casa Abandonada.",
                    "Grave cada detalhe deste corredor. Apague a lanterna (F) se suspeitar das paredes."
                ]);
            } else if (!GameState.isReturning) {
                const houseAnomalies = [
                    'cute_mode', 'missing_table', 'giant_table', 'missing_paint', 'red_paint', 'redlight',
                    'monster_silhouette', 'long_corridor', 'tilted_room', 'missing_vent',
                    'missing_shelf', 'missing_clock', 'blood_writing', 'delayed_shadow', 'watching_statue'
                ];
                if (Multiplayer.isActive) houseAnomalies.push('coop_desync');
                const selection = selectPhaseAnomaly(phaseIndex, houseAnomalies, 0.62);
                hasAnom = selection.hasAnom;
                aType = selection.aType;
            }

            GameState.hasAnomaly = hasAnom;
            GameState.anomalyType = aType;

            const hostVisualAnomaly = aType === 'coop_desync' ? null : aType;
            if (hostVisualAnomaly === 'cute_mode') activateCuteVisuals();

            maxDoorZ = buildCorridorLevel({ anomalyType: hostVisualAnomaly });

            if (GameState.perks.detector && phaseIndex > 11) {
                DialogSys.play([
                    hasAnom
                        ? "Olho de Verity sussurra: Cuidado! Ha uma ANOMALIA neste corredor!"
                        : "Olho de Verity sussurra: Nenhuma anomalia detectada, siga em frente."
                ]);
            }
            if (Multiplayer.isActive && Multiplayer.isHost) {
                Multiplayer.sendPhase(aType, phaseIndex);
            }
        }

        updateDoorHintVisuals();
        fadeIn();
    };

    window.handleExit = function (exitType, isRemote) {
        if (isRemote === undefined) isRemote = false;
        if (isTransitioning) return;

        if (GameState.isHardMode && exitType === 'back') {
            AudioSys.playError();
            flashRed();
            DialogSys.play([
                "No Modo HARD a porta do fundo esta trancada! Para voltar quando houver anomalia, entre nas PORTAS DOS LADOS!"
            ]);
            return;
        }

        isTransitioning = true;
        if (Multiplayer.isActive && !isRemote) {
            Multiplayer.sendDoor(exitType);
        }

        fadeToBlack(function () {
            const hasA = GameState.hasAnomaly;
            let targetPhase = GameState.progressPhase;
            let returning = GameState.isReturning;
            const resetCheckpoint = GameState.currentPhase >= 25 ? 25 : (GameState.currentPhase >= 11 ? 11 : 1);

            if (exitType === 'front') {
                if (hasA) {
                    if (GameState.perks.shield > 0) {
                        GameState.perks.shield--;
                        AudioSys.playCoinSound();
                        DialogSys.play([
                            "A Bencao Sorridente do Verity protegeu voce da anomalia (" + (GameState.anomalyType || "oculta") + ")!"
                        ]);
                        clearPhaseAnomalyCount(GameState.currentPhase);
                        targetPhase++;
                        returning = false;
                    } else {
                        AudioSys.playError();
                        flashRed();
                        GameState.sanity = Math.max(15, GameState.sanity - 35);
                        DialogSys.play([
                            "Voce ignorou a anomalia (" + (GameState.anomalyType || "oculta") + "). O pesadelo te puxou de volta..."
                        ]);
                        resetAnomalyProtection();
                        targetPhase = resetCheckpoint;
                        returning = false;
                    }
                } else {
                    AudioSys.playArrive();
                    if (!GameState.isReturning) {
                        clearPhaseAnomalyCount(GameState.currentPhase);
                    }
                    targetPhase++;
                    returning = false;
                }
            } else if (exitType === 'side') {
                if (hasA) {
                    AudioSys.playArrive();
                    awardAnomalyCoins();
                    if (GameState.isBossChaseActive) {
                        targetPhase++;
                        returning = false;
                    } else {
                        returning = true;
                        targetPhase = Math.max(resetCheckpoint, targetPhase - 1);
                    }
                } else {
                    if (GameState.perks.shield > 0) {
                        GameState.perks.shield--;
                        AudioSys.playCoinSound();
                        DialogSys.play([
                            "A Bencao Sorridente do Verity evitou que voce perdesse seu progresso!"
                        ]);
                    } else {
                        AudioSys.playError();
                        flashRed();
                        GameState.sanity = Math.max(15, GameState.sanity - 25);
                        DialogSys.play([
                            "Nao havia anomalia! No Modo HARD so entre nas portas laterais quando algo estiver diferente!"
                        ]);
                        resetAnomalyProtection();
                        targetPhase = resetCheckpoint;
                        returning = false;
                    }
                }
            } else if (exitType === 'back') {
                if (hasA) {
                    awardAnomalyCoins();
                    returning = true;
                    targetPhase = Math.max(resetCheckpoint, targetPhase - 1);
                } else {
                    if (GameState.perks.shield > 0) {
                        GameState.perks.shield--;
                        AudioSys.playCoinSound();
                        DialogSys.play([
                            "A Bencao Sorridente do Verity salvou seu progresso! Nao havia anomalia."
                        ]);
                    } else {
                        AudioSys.playError();
                        flashRed();
                        GameState.sanity = Math.max(15, GameState.sanity - 25);
                        DialogSys.play([
                            "O medo cego destroi o progresso... Nao havia anomalia."
                        ]);
                        resetAnomalyProtection();
                        targetPhase = resetCheckpoint;
                        returning = false;
                    }
                }
            }

            GameState.progressPhase = targetPhase;
            GameState.isReturning = returning;
            updateCoinsAndPerksHUD();
            SaveSys.save();

            if (!Multiplayer.isActive || Multiplayer.isHost) {
                loadPhase(targetPhase);
                setTimeout(function () {
                    isTransitioning = false;
                }, 500);
            }
        });
    };

    ['btn-solo', 'btn-debug-mode', 'btn-host'].forEach(function (id) {
        const btn = document.getElementById(id);
        if (btn) {
            btn.addEventListener('click', function () {
                resetAnomalyProtection();
            }, true);
        }
    });
})();