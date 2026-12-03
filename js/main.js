
   const LINK_MUSICA_PRINCIPAL = "https://ia601405.us.archive.org/14/items/revision-mixdown-final-video_20261028/revision-mixdown-final-video.mp3";

// pega o áudio que já existe e abaixa pra 0.4
setTimeout(() => {
  document.querySelectorAll('audio').forEach(a => {
    if(a.src.includes(LINK_MUSICA_PRINCIPAL) || a.src.includes('revision-mixdown')) a.volume = 0.2;
  });
}, 500); 
(() => {
    const TEMPO_CARREGAMENTO = 10000;

    const dicas = [
        "Observe bem os cenários. Nem tudo é o que parece.",
        "Se perceber algo estranho, confie nos seus instintos.",
        "Use a lanterna para investigar o ambiente.",
        "Algumas mensagens só aparecem quando a lanterna está apagada.",
        "Na dúvida, observe os detalhes antes de continuar.",
        "O Modo HARD é muito mais perigoso. Você foi avisado.",
        "Explore com cuidado. Algumas descobertas podem surpreender."
    ];

    const estilo = document.createElement("style");
    estilo.textContent = `
        #run-loading {
            position: fixed;
            inset: 0;
            z-index: 999999;
            background: #030405;
            color: #e0e0e0;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            box-sizing: border-box;
            font-family: 'Courier New', monospace;
            text-align: center;
            transition: opacity .5s ease;
        }

        #run-loading * {
            box-sizing: border-box;
        }

        #run-loading-card {
            width: 100%;
            max-width: 520px;
        }

        #run-loading h1 {
            color: #b30000;
            font-size: clamp(30px, 7vw, 52px);
            letter-spacing: 5px;
            margin: 0 0 12px;
            text-shadow: 0 0 18px #650000;
        }

        #run-loading .dev-warning {
            border: 2px solid #ff9900;
            background: rgba(100, 35, 0, .25);
            color: #ffbd66;
            padding: 15px;
            margin: 22px 0;
            line-height: 1.6;
            font-size: 14px;
            box-shadow: 0 0 18px rgba(255, 100, 0, .12);
        }

        #run-loading .dev-warning strong {
            display: block;
            font-size: 17px;
            color: #ff9900;
            margin-bottom: 5px;
        }

        #run-loading .tip {
            min-height: 65px;
            color: #aaa;
            line-height: 1.6;
            margin: 20px 0;
        }

        #run-loading .progress-track {
            height: 12px;
            background: #191919;
            border: 1px solid #444;
            overflow: hidden;
            margin-top: 12px;
        }

        #run-loading .progress-fill {
            width: 0%;
            height: 100%;
            background: #a30000;
            box-shadow: 0 0 12px #b30000;
            transition: width .12s linear;
        }

        #run-loading .percent {
            color: #ff7777;
            margin-top: 10px;
            font-size: 14px;
        }

        #run-loading .status {
            color: #777;
            font-size: 12px;
            margin-top: 12px;
        }
    `;
    document.head.appendChild(estilo);

    const tela = document.createElement("div");
    tela.id = "run-loading";
    tela.innerHTML = `
        <div id="run-loading-card">
            <h1>THE RUN</h1>
            <div>PREPARANDO O PESADELO...</div>

            <div class="dev-warning">
                <strong>⚠ JOGO EM DESENVOLVIMENTO</strong>
                THE RUN ainda está sendo desenvolvido.
                Podem ocorrer bugs, falhas visuais, problemas
                de desempenho ou mecânicas incompletas.
                Obrigado por testar!
            </div>

            <div class="tip">
                <strong style="color:#b30000">DICA DE SOBREVIVÊNCIA</strong>
                <p id="run-tip"></p>
            </div>

            <div class="progress-track">
                <div class="progress-fill" id="run-progress"></div>
            </div>

            <div class="percent" id="run-percent">0%</div>
            <div class="status" id="run-status">Inicializando...</div>
        </div>
    `;

    function iniciar() {
        if (document.getElementById("run-loading")) return;

        document.body.appendChild(tela);

        const barra = document.getElementById("run-progress");
        const porcentagem = document.getElementById("run-percent");
        const status = document.getElementById("run-status");
        const dica = document.getElementById("run-tip");

        let inicio = performance.now();
        let recursosProntos = false;
        let tempoConcluido = false;

        dica.textContent =
            dicas[Math.floor(Math.random() * dicas.length)];

        const verificarRecursos = () => {
            const threePronto =
                typeof window.THREE !== "undefined" ||
                !document.querySelector('script[src*="three"]');

            const documentosProntos =
                document.readyState === "complete";

            recursosProntos = threePronto && documentosProntos;
        };

        window.addEventListener("load", verificarRecursos);
        verificarRecursos();

        function atualizar(agora) {
            const decorrido = agora - inicio;
            const progressoTempo = Math.min(
                decorrido / TEMPO_CARREGAMENTO, 1
            );

            const progresso = recursosProntos
                ? progressoTempo
                : Math.min(progressoTempo, 0.94);

            barra.style.width = (progresso * 100) + "%";
            porcentagem.textContent =
                Math.floor(progresso * 100) + "%";

            if (decorrido < 3000) {
                status.textContent = "Inicializando sistemas...";
            } else if (decorrido < 6500) {
                status.textContent = "Preparando o ambiente...";
            } else if (!recursosProntos) {
                status.textContent = "Aguardando recursos do jogo...";
            } else {
                status.textContent = "Finalizando carregamento...";
            }

            tempoConcluido = decorrido >= TEMPO_CARREGAMENTO;

            if (tempoConcluido && recursosProntos) {
                barra.style.width = "100%";
                porcentagem.textContent = "100%";
                status.textContent = "Tudo pronto. Boa sorte.";

                tela.style.opacity = "0";

                setTimeout(() => {
                    tela.remove();
                    estilo.remove();
                }, 500);

                return;
            }

            requestAnimationFrame(atualizar);
        }

        requestAnimationFrame(atualizar);
    }

    if (document.body) {
        iniciar();
    } else {
        document.addEventListener("DOMContentLoaded", iniciar, {
            once: true
        });
    }
})();
         
const GameState = {             
isRunning: false, isPaused: false, inCutscene: false, isReadingLore: false,
isInspectingSketchfab: false, isShoppingVerity: false,
isDebug: false, isDebugOpen: false, isCuteMode: false,
isHardMode: false, isBossChaseActive: false, bossCutscenePlayed: false,
debugFullbright: false, debugNoclip: false, debugGodSanity: false, debugSuperSpeed: false,
debugShowDoor: false,
playerName: "Viajante", hasGivenName: false, sanity: 100,
coins: 0,
perks: {
boots: false,
uvLight: false,
detector: false,
shield: 0
},
progressPhase: 1, currentPhase: 1, isReturning: false, hasAnomaly: false, anomalyType: null,             
mobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && typeof document.body?.requestPointerLock !== 'function')         
};         
function isAnyModalOpen() {
return GameState.isReadingLore || GameState.isInspectingSketchfab || GameState.isShoppingVerity || GameState.isDebugOpen;
}
function safeRequestPointerLock() {
try {
const el = document.body;
if (!el) return;
const req = el.requestPointerLock || el.webkitRequestPointerLock || el.mozRequestPointerLock;
if (typeof req === 'function') {
const res = req.call(el);
if (res && typeof res.catch === 'function') res.catch(() => {});
}
} catch (e) {}
}
function safeExitPointerLock() {
try {
const exit = document.exitPointerLock || document.webkitExitPointerLock || document.mozExitPointerLock;
if (typeof exit === 'function') exit.call(document);
} catch (e) {}
}
const LevelConfig = { corridorLength: 80, corridorWidth: 10, wallHeight: 8 };         
let currentInteractable = null; let isTransitioning = false;          
let currentHostId = ""; 
let corridorLights = [];
let footprints = [];
let playerHistory = [];
let dynamicAnomalyObjects = {};
let debugAmbientLight = null;
let cuteParticles = [];
let activeWallBoss = null;
let doorHintVisuals = [];
let bossCutsceneData = null;
let cliffCutsceneData = null;
const ALL_ANOMALIES = [
'cute_mode', 'missing_table', 'giant_table', 'missing_paint', 'red_paint', 'redlight', 
'monster_silhouette', 'long_corridor', 'tilted_room', 'missing_vent', 
'missing_shelf', 'missing_clock', 'moving_swing', 'ringing_phone', 
'blood_writing', 'delayed_shadow', 'watching_statue', 'coop_desync'
];
const LORE_NOTES = [
{ title: "Bilhete Amassado #1", text: "Se você encontrou este papel no quintal, escute: nunca confie apenas nos seus olhos. Algumas mensagens escritas nas paredes só brilham quando você apaga a lanterna (Tecla F)." },
{ title: "Relíquia do Cavaleiro (Fase 2)", text: "Logo na segunda rua, um pequeno altar azul guarda a efígie do Cavaleiro Vazio (Hollow Knight). Toque no pedestal para abrir a visão dimensional do Sketchfab." },
{ title: "Página de Diário Rasgada", text: "Cada vez que você percebe uma anomalia e dá meia-volta com sucesso, fragmentos dourados se materializam no seu bolso. Guarde essas moedas!" },
{ title: "O Mercador Sorridente", text: "Antes de entrar na Casa Abandonada na Fase 10, procure por Verity — uma esfera amarela sorridente. Ele vende itens preciosos em troca das moedas que você ganhou nas anomalias." },
{ title: "Relato de Sobrevivente", text: "O balanço enferrujado perto do muro nunca se mexe porque não há vento neste lugar. Se ele estiver balançando sozinho, algo invisível está sentado nele." },
{ title: "Carta Inacabada", text: "Estou quase chegando à Fase 10. Já juntei moedas suficientes passando pelas anomalias para comprar o Olho de Verity antes de entrar nos corredores!" },
{ title: "Registro Médico", text: "A exposição prolongada à escuridão deteriora a mente. Quando a sanidade cai abaixo de 50%, os ouvidos pregam peças e o coração bate tão forte que a visão distorce." },
{ title: "Anotação na Casa", text: "Consegui entrar na casa! As Botas de Vento e a Bateria UV que comprei do Verity lá fora estão salvando a minha vida aqui dentro." },
{ title: "Nota sobre o Modo Hard", text: "Nunca assine 'HARD' no pacto da Entidade. Se fizer isso, a porta de trás estará selada e uma criatura aracnídea que agarra nas paredes aguardará na Fase 25 para caçar você!" },
{ title: "Último Testamento", text: "Quando o Monstro das Paredes te perseguir na Fase 25, continue reparando no corredor! Se estiver normal, corra para a porta da FRENTE. Se houver anomalia, entre nas portas dos LADOS!" }
];
function updateCoinsAndPerksHUD() {
const coinsEl = document.getElementById('coins-display');
if (coinsEl) coinsEl.innerText = `🪙 MOEDAS: ${GameState.coins}`;
const shopBalEl = document.getElementById('shop-coins-balance');
if (shopBalEl) shopBalEl.innerText = `🪙 ${GameState.coins}`;
const activeList = [];
if (GameState.perks.boots) activeList.push("👢 Botas (+30% Vel)");
if (GameState.perks.uvLight) activeList.push("🔦 Luz UV");
if (GameState.perks.detector) activeList.push("🧿 Olho de Erity");
if (GameState.perks.shield > 0) activeList.push(`🛡️ Escudo x${GameState.perks.shield}`);
const perksEl = document.getElementById('perks-display');
if (perksEl) {
perksEl.innerText = activeList.length > 0 ? "ITENS: " + activeList.join(" | ") : "";
}
const btnBoots = document.getElementById('btn-buy-boots');
if (btnBoots) {
btnBoots.disabled = GameState.perks.boots;
btnBoots.innerText = GameState.perks.boots ? "Adquirido ✓" : "Comprar (25 🪙)";
}
const btnUv = document.getElementById('btn-buy-uv');
if (btnUv) {
btnUv.disabled = GameState.perks.uvLight;
btnUv.innerText = GameState.perks.uvLight ? "Adquirido ✓" : "Comprar (30 🪙)";
}
const btnDet = document.getElementById('btn-buy-detector');
if (btnDet) {
btnDet.disabled = GameState.perks.detector;
btnDet.innerText = GameState.perks.detector ? "Adquirido ✓" : "Comprar (45 🪙)";
}
}
function awardAnomalyCoins() {
const earned = Math.floor(Math.random() * 31) + 15;
GameState.coins += earned;
updateCoinsAndPerksHUD();
AudioSys.playCoinSound();
const toast = document.getElementById('coin-reward-toast');
if (toast) {
toast.innerText = `🪙 +${earned} MOEDAS! (Anomalia Superada)`;
toast.classList.remove('hidden');
setTimeout(() => { toast.classList.add('hidden'); }, 3200);
}
}
const Multiplayer = {
peer: null, conn: null, isHost: false, isActive: false,
otherPlayerPos: { x:0, y:3, z:20, yaw:0, pitch:0, isMoving: false, isCrouching: false, flashlightOn: true, active: false },
mesh: null,
initHost() {
this.isHost = true; this.isActive = true;
const shortId = Math.random().toString(36).substring(2, 7).toUpperCase();
this.peer = new Peer(shortId);
this.peer.on('open', id => {
currentHostId = id;
document.getElementById('my-id-display').innerText = "CÓDIGO: " + id;
});
this.peer.on('connection', c => {
this.conn = c;
this.setupConn();
this.conn.on('open', () => {
document.getElementById('mp-host-status').innerText = "Vítima conectada! O pesadelo vai começar...";
setTimeout(() => { startGame(true, false); }, 2000);
});
});
},
join(hostId) {
this.isHost = false; this.isActive = true;
this.peer = new Peer();
this.peer.on('open', () => {
this.conn = this.peer.connect(hostId.toUpperCase());
this.setupConn();
this.conn.on('open', () => {
document.getElementById('mp-join-status').innerText = "Conectado. Aguardando o Host...";
document.getElementById('mp-join-status').classList.remove('hidden');
});
});
},
setupConn() {
this.conn.on('data', data => {
if(data.type === 'pos') {
this.otherPlayerPos.x = data.x;
this.otherPlayerPos.y = data.y;
this.otherPlayerPos.z = data.z;
this.otherPlayerPos.yaw = data.yaw;
this.otherPlayerPos.pitch = data.pitch || 0;
this.otherPlayerPos.isMoving = !!data.isMoving;
this.otherPlayerPos.isCrouching = !!data.isCrouching;
this.otherPlayerPos.flashlightOn = data.flashlightOn !== undefined ? data.flashlightOn : true;
this.otherPlayerPos.active = true;
}
if(data.type === 'pactSealed') {
GameState.hasGivenName = true;
GameState.playerName = data.name || "Viajante";
GameState.isHardMode = !!data.isHardMode;
updateHardModeUI();
}
if(data.type === 'phaseStart') {
if(!this.isHost) {
GameState.hasAnomaly = !!data.anomaly;
GameState.anomalyType = data.anomaly;
GameState.currentPhase = data.phase;
GameState.isHardMode = !!data.isHardMode;
updateHardModeUI();
updatePhaseHUD();
clearLevel();
Player.x = 0; Player.z = 15; Player.yaw = 0; Player.pitch = 0;
const visualAnomaly = data.anomaly === 'coop_desync' ? 'redlight' : data.anomaly;
if(visualAnomaly === 'cute_mode') activateCuteVisuals();
else endCuteMode();
if(GameState.isHardMode && data.phase >= 25 && data.phase < 30) {
GameState.isBossChaseActive = true;
document.getElementById('boss-warning').classList.remove('hidden');
AudioSys.setBossMusic();
maxDoorZ = buildCorridorLevel({ anomalyType: visualAnomaly });
activeWallBoss = createWallCrawlerBoss(0, 29);
updateDoorHintVisuals();
if(data.phase === 25) triggerPhase25BossCutscene();
} else {
GameState.isBossChaseActive = false;
document.getElementById('boss-warning').classList.add('hidden');
if(!GameState.isCuteMode) AudioSys.restoreMainMusic();
if(data.phase <= 10) {
maxDoorZ = buildCityYardLevel({ anomalyType: visualAnomaly, phaseIndex: data.phase });
if(data.phase === 1) {
const f = createFlea(0, 5); f.userData.isIntroFlea = true;
}
} else {
maxDoorZ = buildCorridorLevel({ anomalyType: visualAnomaly });
}
updateDoorHintVisuals();
}
if(!GameState.isRunning) startGame(false, false); 
fadeIn();
setTimeout(() => { isTransitioning = false; }, 500);
}
}
if(data.type === 'door') {
handleExit(data.exit, true); 
}
if(data.type === 'cliffCutscene') {
triggerCliffEscapeCutscene(true);
}
});
},
sendPos(isMoving) {
if(this.isActive && this.conn && this.conn.open) {
this.conn.send({ 
type: 'pos', 
x: Player.x, y: Player.y, z: Player.z, 
yaw: Player.yaw, pitch: Player.pitch,
isMoving: isMoving, isCrouching: Player.isCrouching,
flashlightOn: Player.flashlightOn
});
}
},
sendPact(name, isHard) {
if(this.isActive && this.conn && this.conn.open) {
this.conn.send({ type: 'pactSealed', name: name, isHardMode: isHard });
}
},
sendDoor(exitType) {
if(this.isActive && this.conn && this.conn.open) {
this.conn.send({ type: 'door', exit: exitType });
}
},
sendPhase(anomaly, phase) {
if(this.isHost && this.isActive && this.conn && this.conn.open) {
this.conn.send({ type: 'phaseStart', anomaly: anomaly, phase: phase, isHardMode: GameState.isHardMode });
}
},
reset() {
if(this.conn) this.conn.close();
if(this.peer) this.peer.destroy();
if(this.mesh) { scene.remove(this.mesh); this.mesh = null; }
this.isActive = false; this.isHost = false; this.otherPlayerPos.active = false;
currentHostId = "";
}
};
const AudioSys = {             
bgm: new Audio(AUDIO_CONFIG.LINK_MUSICA_PRINCIPAL),
bossBgm: new Audio(AUDIO_CONFIG.LINK_MUSICA_BOSS_HARD),
arrive: new Audio(AUDIO_CONFIG.LINK_MUSICA_CHEGADA),             
step: new Audio(AUDIO_CONFIG.LINK_SOM_PASSO),
phantomStep: new Audio(AUDIO_CONFIG.LINK_SOM_PASSO),
error: new Audio(AUDIO_CONFIG.LINK_SOM_ANOMALIA_ERRO),
ctx: null,
cuteMusicActive: false,
bossMusicActive: false,
cuteBoxTimer: null,
bossPulseTimer: null,
cuteNoteIdx: 0,
cuteNotes: [523.25, 659.25, 783.99, 1046.50, 880.00, 783.99, 659.25, 587.33],
init() {
this.bgm.loop = true; this.bgm.volume = 0.4;
this.bossBgm.loop = true; this.bossBgm.volume = 0.72;
this.step.volume = 0.6;
this.phantomStep.volume = 0.22;
},
playBGM() {
if(this.bossMusicActive) {
this.bossBgm.play().catch(()=>{});
} else {
this.bgm.play().catch(()=>{});
}
},
stopBGM() { 
this.bgm.pause(); 
this.bossBgm.pause();
if(this.cuteBoxTimer) { clearInterval(this.cuteBoxTimer); this.cuteBoxTimer = null; }
if(this.bossPulseTimer) { clearInterval(this.bossPulseTimer); this.bossPulseTimer = null; }
},
setBossMusic() {
if(this.cuteBoxTimer) { clearInterval(this.cuteBoxTimer); this.cuteBoxTimer = null; }
this.cuteMusicActive = false;
if(this.bossMusicActive) return;
this.bossMusicActive = true;
this.bgm.pause();
const bossUrl = AUDIO_CONFIG.LINK_MUSICA_BOSS_HARD;
if(bossUrl && bossUrl.trim() !== "") {
if(this.bossBgm.src !== bossUrl) {
this.bossBgm.src = bossUrl;
this.bossBgm.load();
}
this.bossBgm.currentTime = 0;
this.bossBgm.play().catch(() => {
this.startProceduralBossPulse();
});
} else {
this.startProceduralBossPulse();
}
},
startProceduralBossPulse() {
if(this.bossPulseTimer) clearInterval(this.bossPulseTimer);
let step = 0;
const bassNotes = [55, 55, 65.41, 49, 55, 61.74, 46.25, 51.91];
this.bossPulseTimer = setInterval(() => {
if(!GameState.isBossChaseActive || GameState.isPaused || !GameState.isRunning) return;
try {
if(!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
if(this.ctx.state === 'suspended') this.ctx.resume();
const osc = this.ctx.createOscillator();
const gain = this.ctx.createGain();
osc.type = step % 2 === 0 ? 'sawtooth' : 'square';
osc.frequency.setValueAtTime(bassNotes[step % bassNotes.length], this.ctx.currentTime);
gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.18);
osc.connect(gain); gain.connect(this.ctx.destination);
osc.start(); osc.stop(this.ctx.currentTime + 0.18);
step++;
} catch(e) {}
}, 200);
},
playBossStomp(proximityFactor = 0.5) {
try {
if(!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
if(this.ctx.state === 'suspended') this.ctx.resume();
const osc = this.ctx.createOscillator();
const gain = this.ctx.createGain();
osc.type = 'sine';
osc.frequency.setValueAtTime(95, this.ctx.currentTime);
osc.frequency.exponentialRampToValueAtTime(28, this.ctx.currentTime + 0.16);
const vol = Math.min(0.28, Math.max(0.03, proximityFactor * 0.25));
gain.gain.setValueAtTime(vol, this.ctx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.17);
osc.connect(gain); gain.connect(this.ctx.destination);
osc.start(); osc.stop(this.ctx.currentTime + 0.17);
} catch(e) {}
},
playBossScreech() {
try {
if(!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
if(this.ctx.state === 'suspended') this.ctx.resume();
const now = this.ctx.currentTime;
[320, 475, 690, 940].forEach((freq) => {
const osc = this.ctx.createOscillator();
const gain = this.ctx.createGain();
osc.type = 'sawtooth';
osc.frequency.setValueAtTime(freq, now);
osc.frequency.linearRampToValueAtTime(freq * 0.65, now + 0.55);
gain.gain.setValueAtTime(0.07, now);
gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
osc.connect(gain); gain.connect(this.ctx.destination);
osc.start(now); osc.stop(now + 0.55);
});
} catch(e) {}
},
playCoinSound() {
try {
if(!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
if(this.ctx.state === 'suspended') this.ctx.resume();
const now = this.ctx.currentTime;
[987.77, 1318.51].forEach((freq, idx) => {
const osc = this.ctx.createOscillator();
const gain = this.ctx.createGain();
osc.type = 'sine';
osc.frequency.setValueAtTime(freq, now + idx * 0.08);
gain.gain.setValueAtTime(0.09, now + idx * 0.08);
gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.28);
osc.connect(gain); gain.connect(this.ctx.destination);
osc.start(now + idx * 0.08); osc.stop(now + idx * 0.08 + 0.28);
});
} catch(e) {}
},
playCuteChime(freq, dur = 0.3, vol = 0.04) {
try {
if(!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
if(this.ctx.state === 'suspended') this.ctx.resume();
const osc = this.ctx.createOscillator();
const gain = this.ctx.createGain();
osc.type = 'sine';
osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
gain.gain.setValueAtTime(vol, this.ctx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.0008, this.ctx.currentTime + dur);
osc.connect(gain); gain.connect(this.ctx.destination);
osc.start(); osc.stop(this.ctx.currentTime + dur);
} catch(e) {}
},
setCuteMusic() {
if(this.cuteMusicActive) return;
this.cuteMusicActive = true;
this.bossBgm.pause();
const url = AUDIO_CONFIG.LINK_MUSICA_FOFA;
if(url && url !== "COLE_AQUI_A_URL_DA_MUSICA_FOFA") {
this.bgm.pause();
this.bgm.src = url;
this.bgm.load();
this.bgm.play().catch(()=>{});
} else {
this.bgm.pause();
this.cuteNoteIdx = 0;
if(this.cuteBoxTimer) clearInterval(this.cuteBoxTimer);
this.cuteBoxTimer = setInterval(() => {
if(!GameState.isCuteMode || GameState.isPaused || !GameState.isRunning) return;
this.playCuteChime(this.cuteNotes[this.cuteNoteIdx % this.cuteNotes.length], 0.34, 0.045);
this.cuteNoteIdx++;
}, 380);
}
},
restoreMainMusic() {
if(this.cuteBoxTimer) { clearInterval(this.cuteBoxTimer); this.cuteBoxTimer = null; }
if(this.bossPulseTimer) { clearInterval(this.bossPulseTimer); this.bossPulseTimer = null; }
this.bossBgm.pause();
this.bossMusicActive = false;
this.cuteMusicActive = false;
if(this.bgm.src !== AUDIO_CONFIG.LINK_MUSICA_PRINCIPAL) {
this.bgm.pause();
this.bgm.src = AUDIO_CONFIG.LINK_MUSICA_PRINCIPAL;
this.bgm.load();
}
if(GameState.isRunning && !GameState.isPaused) this.bgm.play().catch(()=>{});
},             
playStep() { if(this.step.paused || this.step.currentTime > 0.3) { this.step.currentTime = 0; this.step.play().catch(()=>{}); } },             
playPhantomStep() { 
this.phantomStep.currentTime = 0; this.phantomStep.play().catch(()=>{}); 
setTimeout(() => { this.phantomStep.currentTime = 0; this.phantomStep.play().catch(()=>{}); }, 280);
},
playError() { this.error.currentTime = 0; this.error.play().catch(()=>{}); },             
playArrive() { this.arrive.currentTime = 0; this.arrive.play().catch(()=>{}); setTimeout(() => { this.arrive.pause(); }, 4000); },
playClick() {
try {
if(!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
const osc = this.ctx.createOscillator(); const gain = this.ctx.createGain();
osc.type = 'triangle'; osc.frequency.setValueAtTime(900, this.ctx.currentTime);
gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);
osc.connect(gain); gain.connect(this.ctx.destination);
osc.start(); osc.stop(this.ctx.currentTime + 0.04);
} catch(e) {}
},
playPhoneRing() {
try {
if(!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
const osc = this.ctx.createOscillator(); const gain = this.ctx.createGain();
osc.type = 'sine'; osc.frequency.setValueAtTime(680, this.ctx.currentTime);
osc.frequency.setValueAtTime(880, this.ctx.currentTime + 0.08);
gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);
osc.connect(gain); gain.connect(this.ctx.destination);
osc.start(); osc.stop(this.ctx.currentTime + 0.25);
} catch(e) {}
}
};         
const SaveSys = {             
save() { 
if(GameState.isDebug) return;
localStorage.setItem('TheRunSaveData', JSON.stringify({
name: GameState.playerName,
progress: GameState.progressPhase,
hasGivenName: GameState.hasGivenName,
isHardMode: GameState.isHardMode,
coins: GameState.coins,
perks: GameState.perks
})); 
},             
load() { 
try { 
const d = localStorage.getItem('TheRunSaveData'); 
if(d) { 
const p = JSON.parse(d); 
GameState.playerName = p.name || "Viajante"; 
GameState.progressPhase = p.progress || 1; 
GameState.hasGivenName = !!p.hasGivenName;
GameState.isHardMode = !!p.isHardMode;
GameState.coins = p.coins || 0;
if (p.perks) GameState.perks = Object.assign({ boots: false, uvLight: false, detector: false, shield: 0 }, p.perks);
return true; 
} 
} catch(e) {} 
return false; 
},             
delete() { 
if(GameState.isDebug) return;
localStorage.removeItem('TheRunSaveData');
GameState.progressPhase = 1;
GameState.hasGivenName = false;
GameState.isHardMode = false;
GameState.coins = 0;
GameState.perks = { boots: false, uvLight: false, detector: false, shield: 0 };
GameState.playerName = "Viajante"; 
}         
};         
const DialogSys = {             
queue: [], isSpeaking: false,             
play(texts, onComplete = null) { this.queue = texts; this.onComplete = onComplete; if(!this.isSpeaking) this.next(); },             
next() {                 
if(this.queue.length === 0) { this.isSpeaking = false; document.getElementById('subtitle-container').style.display = 'none'; if(this.onComplete) this.onComplete(); return; }                 
this.isSpeaking = true; document.getElementById('subtitle').innerText = this.queue.shift();                 
document.getElementById('subtitle-container').style.display = 'block';                 
const subEl = document.getElementById('subtitle'); subEl.style.animation = 'none'; void subEl.offsetWidth; subEl.style.animation = 'fadeInText 0.3s ease-in-out';                 
setTimeout(() => this.next(), 4300);             
}         
};         
let scene, camera, renderer, clock;         
let worldGroup = null, playerRig, bodyGroup, lArmPivot, rArmPivot, lLegPivot, rLegPivot, playerFlashlight;         
let animatedEntities = [];                  
function generateFloorTexture() {             
const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512; const ctx = canvas.getContext('2d');             
ctx.fillStyle = '#0a0a0a'; ctx.fillRect(0, 0, 512, 512);
for(let x=0; x<8; x++) { 
for(let y=0; y<8; y++) { 
ctx.fillStyle = (x+y)%2 === 0 ? '#141517' : '#1c1d20'; 
ctx.fillRect(x*64 + 2, y*64 + 2, 60, 60); 
ctx.strokeStyle = 'rgba(255,255,255,0.03)';
ctx.strokeRect(x*64 + 3, y*64 + 3, 58, 58);
} 
}             
for(let i=0; i<8000; i++) { 
ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.02)'; 
ctx.fillRect(Math.random()*512, Math.random()*512, Math.random()*3, Math.random()*3); 
}             
if(!window.THREE) return null; 
const tex = new THREE.CanvasTexture(canvas); 
tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 30); 
return tex;         
}         
function generateStreetFloorTexture() {
const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512; const ctx = canvas.getContext('2d');
ctx.fillStyle = '#121314'; ctx.fillRect(0, 0, 512, 512);
ctx.fillStyle = '#1b1917'; ctx.fillRect(0, 0, 95, 512);
ctx.fillStyle = '#1b1917'; ctx.fillRect(417, 0, 95, 512);
ctx.fillStyle = '#0b0b0c'; ctx.fillRect(95, 0, 6, 512);
ctx.fillStyle = '#0b0b0c'; ctx.fillRect(411, 0, 6, 512);
for(let i=0; i<12000; i++) {
ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.5)' : 'rgba(120,115,105,0.04)';
ctx.fillRect(Math.random()*512, Math.random()*512, Math.random()*4, Math.random()*4);
}
const tex = new THREE.CanvasTexture(canvas);
tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 16);
return tex;
}
function generateWallTexture() {             
const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512; const ctx = canvas.getContext('2d');             
const grad = ctx.createLinearGradient(0, 0, 0, 512);
grad.addColorStop(0, '#161618');
grad.addColorStop(0.5, '#242426');
grad.addColorStop(0.85, '#1a191b');
grad.addColorStop(1, '#09090a');
ctx.fillStyle = grad; ctx.fillRect(0,0,512,512); 
ctx.fillStyle = '#0d0d0e'; ctx.fillRect(0, 455, 512, 57);
ctx.fillStyle = '#2d1f18'; ctx.fillRect(0, 448, 512, 7);
for(let i=0; i<45; i++) {
const rx = Math.random()*512, ry = Math.random()*440, rr = 15 + Math.random()*45;
const rGrad = ctx.createRadialGradient(rx, ry, 2, rx, ry, rr);
rGrad.addColorStop(0, 'rgba(10, 8, 6, 0.35)');
rGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
ctx.fillStyle = rGrad; ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI*2); ctx.fill();
}
for(let i=0; i<9000; i++) { 
ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.25)'; 
ctx.fillRect(Math.random()*512, Math.random()*256, 3, 2); 
}             
if(!window.THREE) return null; 
const tex = new THREE.CanvasTexture(canvas); 
tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(12, 1); 
return tex;         
}         
function generateCityBuildingTexture() {
const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512; const ctx = canvas.getContext('2d');
ctx.fillStyle = '#151416'; ctx.fillRect(0, 0, 512, 512);
for(let wy = 40; wy < 360; wy += 95) {
for(let wx = 35; wx < 480; wx += 115) {
ctx.fillStyle = '#050507';
ctx.fillRect(wx, wy, 65, 60);
ctx.strokeStyle = '#242220';
ctx.lineWidth = 4;
ctx.strokeRect(wx, wy, 65, 60);
if((wx + wy) % 3 === 0) {
ctx.fillStyle = '#2a1c12';
ctx.fillRect(wx - 4, wy + 22, 73, 10);
}
}
}
ctx.fillStyle = '#1f1916'; ctx.fillRect(0, 390, 512, 122);
ctx.fillStyle = '#0c0a09'; ctx.fillRect(0, 385, 512, 6);
for(let i=0; i<9000; i++) {
ctx.fillStyle = 'rgba(0,0,0,0.35)';
ctx.fillRect(Math.random()*512, Math.random()*512, 3, 3);
}
const tex = new THREE.CanvasTexture(canvas);
tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 1);
return tex;
}
function generateWoodTexture() {
const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256; const ctx = canvas.getContext('2d');
ctx.fillStyle = '#26170e'; ctx.fillRect(0, 0, 256, 256);
for(let i=0; i<400; i++) {
ctx.fillStyle = i % 2 === 0 ? 'rgba(15, 8, 4, 0.35)' : 'rgba(60, 38, 22, 0.2)';
ctx.fillRect(0, Math.random()*256, 256, 1 + Math.random()*4);
}
const tex = new THREE.CanvasTexture(canvas);
tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
return tex;
}
function generateBloodWritingTexture() {
const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 256; const ctx = canvas.getContext('2d');
ctx.clearRect(0, 0, 512, 256);
ctx.font = 'bold 54px Creepster, serif';
ctx.fillStyle = '#ff0000';
ctx.textAlign = 'center';
ctx.shadowColor = '#ff0000';
ctx.shadowBlur = 15;
ctx.fillText("DESVIE AGORA", 256, 110);
ctx.font = '32px Special Elite, monospace';
ctx.fillText("A LUZ ESCONDE A MENTIRA", 256, 175);
return new THREE.CanvasTexture(canvas);
}
function generateMonsterSkinTexture() {
const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512; const ctx = canvas.getContext('2d');
const grad = ctx.createLinearGradient(0, 0, 512, 512);
grad.addColorStop(0, '#140d10');
grad.addColorStop(0.5, '#261419');
grad.addColorStop(1, '#0c0709');
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 512, 512);
for(let i = 0; i < 85; i++) {
ctx.strokeStyle = i % 3 === 0 ? 'rgba(180, 15, 30, 0.38)' : 'rgba(5, 2, 4, 0.6)';
ctx.lineWidth = 1.5 + Math.random() * 3.5;
ctx.beginPath();
const sx = Math.random() * 512, sy = Math.random() * 512;
ctx.moveTo(sx, sy);
ctx.bezierCurveTo(sx + (Math.random() - 0.5) * 120, sy + (Math.random() - 0.5) * 120, sx + (Math.random() - 0.5) * 120, sy + (Math.random() - 0.5) * 120, sx + (Math.random() - 0.5) * 160, sy + (Math.random() - 0.5) * 160);
ctx.stroke();
}
for(let i = 0; i < 5000; i++) {
ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 0, 0, 0.35)' : 'rgba(140, 20, 35, 0.12)';
ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
}
const tex = new THREE.CanvasTexture(canvas);
tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
return tex;
}
function generateVerityFaceTexture() {
const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512; const ctx = canvas.getContext('2d');
const grad = ctx.createRadialGradient(220, 190, 30, 256, 256, 256);
grad.addColorStop(0, '#fff799');
grad.addColorStop(0.55, '#ffd700');
grad.addColorStop(1, '#d49b00');
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 512, 512);
ctx.fillStyle = 'rgba(255, 105, 97, 0.45)';
ctx.beginPath(); ctx.arc(140, 295, 36, 0, Math.PI * 2); ctx.fill();
ctx.beginPath(); ctx.arc(372, 295, 36, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = '#1a1200';
ctx.beginPath(); ctx.ellipse(185, 215, 22, 34, 0, 0, Math.PI * 2); ctx.fill();
ctx.beginPath(); ctx.ellipse(327, 215, 22, 34, 0, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = '#ffffff';
ctx.beginPath(); ctx.arc(178, 202, 8, 0, Math.PI * 2); ctx.fill();
ctx.beginPath(); ctx.arc(320, 202, 8, 0, Math.PI * 2); ctx.fill();
ctx.strokeStyle = '#1a1200';
ctx.lineWidth = 16;
ctx.lineCap = 'round';
ctx.beginPath();
ctx.arc(256, 255, 95, 0.15 * Math.PI, 0.85 * Math.PI);
ctx.stroke();
return new THREE.CanvasTexture(canvas);
}
function drawCanvasHeart(ctx, cx, cy, size, color) {
ctx.save();
ctx.fillStyle = color;
ctx.beginPath();
ctx.moveTo(cx, cy + size * 0.35);
ctx.bezierCurveTo(cx - size, cy - size * 0.4, cx - size * 0.5, cy - size, cx, cy - size * 0.35);
ctx.bezierCurveTo(cx + size * 0.5, cy - size, cx + size, cy - size * 0.4, cx, cy + size * 0.35);
ctx.fill();
ctx.restore();
}
function generateCuteStreetTexture() {
const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512; const ctx = canvas.getContext('2d');
ctx.fillStyle = '#c8f7dc'; ctx.fillRect(0, 0, 512, 512);
ctx.fillStyle = '#ffd6eb'; ctx.fillRect(35, 0, 75, 512); ctx.fillRect(402, 0, 75, 512);
ctx.strokeStyle = '#ffb3d9'; ctx.lineWidth = 2;
for(let y=0; y<512; y+=32) { ctx.strokeRect(35, y, 75, 32); ctx.strokeRect(402, y, 75, 32); }
for(let y=0; y<512; y+=32) {
ctx.fillStyle = (y/32)%2 === 0 ? '#ffffff' : '#ff73bd';
ctx.fillRect(106, y, 8, 32); ctx.fillRect(398, y, 8, 32);
}
ctx.fillStyle = '#f6e8f8'; ctx.fillRect(114, 0, 284, 512);
for(let y=32; y<512; y+=64) {
drawCanvasHeart(ctx, 256, y, 16, '#ff85c2');
drawCanvasHeart(ctx, 175, y + 32, 9, '#ffb8df');
drawCanvasHeart(ctx, 337, y + 32, 9, '#ffb8df');
}
const tex = new THREE.CanvasTexture(canvas);
tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 12);
return tex;
}
function generateCuteBuildingTexture() {
const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512; const ctx = canvas.getContext('2d');
const colors = ['#ffe0f0', '#dffaf0', '#efe3ff', '#fff6d6'];
for(let i=0; i<4; i++) {
ctx.fillStyle = colors[i]; ctx.fillRect(i * 128, 0, 128, 512);
ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.strokeRect(i * 128, 0, 128, 512);
}
for(let wy=55; wy<380; wy+=105) {
for(let wx=24; wx<490; wx+=128) {
ctx.fillStyle = '#fff6b8'; ctx.fillRect(wx, wy, 80, 65);
drawCanvasHeart(ctx, wx + 40, wy + 34, 14, '#ff94cc');
ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.strokeRect(wx, wy, 80, 65);
for(let s=0; s<5; s++) {
ctx.fillStyle = s%2 === 0 ? '#ff6bb5' : '#ffffff';
ctx.fillRect(wx - 4 + s * 17.6, wy - 15, 17.6, 15);
}
ctx.fillStyle = '#ffa6d6'; ctx.fillRect(wx - 4, wy + 63, 88, 12);
}
}
ctx.fillStyle = '#ffc2e2'; ctx.fillRect(0, 410, 512, 102);
ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 402, 512, 10);
for(let x=64; x<512; x+=128) drawCanvasHeart(ctx, x, 458, 22, '#ffffff');
const tex = new THREE.CanvasTexture(canvas);
tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 1);
return tex;
}
function generateCuteWallTexture() {
const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512; const ctx = canvas.getContext('2d');
for(let x=0; x<512; x+=32) {
ctx.fillStyle = (x/32)%2 === 0 ? '#ffe6f3' : '#fff9fc';
ctx.fillRect(x, 0, 32, 512);
}
ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 395, 512, 117);
ctx.fillStyle = '#ff85c2'; ctx.fillRect(0, 383, 512, 14); ctx.fillRect(0, 22, 512, 10);
for(let y=65; y<365; y+=75) {
for(let x=32; x<500; x+=64) drawCanvasHeart(ctx, x, y, 12, '#ffa8d8');
}
const tex = new THREE.CanvasTexture(canvas);
tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(10, 1);
return tex;
}
function generateCuteFloorTexture() {
const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 512; const ctx = canvas.getContext('2d');
for(let x=0; x<8; x++) {
for(let y=0; y<8; y++) {
ctx.fillStyle = (x+y)%2 === 0 ? '#fff7fb' : '#ffd1ea';
ctx.fillRect(x*64, y*64, 64, 64);
if((x+y)%2 !== 0) drawCanvasHeart(ctx, x*64 + 32, y*64 + 34, 11, '#ffb3d9');
}
}
const tex = new THREE.CanvasTexture(canvas);
tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 22);
return tex;
}
let texWall, texFloor, texStreet, texBuilding, texWood, texBloodWriting, texMonsterSkin, texVerityFace, matDoor;
let texCuteStreet, texCuteBuilding, texCuteWall, texCuteFloor;         
function initEngine() {             
if(!window.threejsLoaded || !window.THREE || typeof Peer === 'undefined') { setTimeout(initEngine, 500); return; }             
if(!ATIVAR_MODO_DEBUG) {
document.getElementById('btn-debug-mode').classList.add('hidden');
}
texFloor = generateFloorTexture(); 
texStreet = generateStreetFloorTexture();
texWall = generateWallTexture();
texBuilding = generateCityBuildingTexture();
texWood = generateWoodTexture();
texBloodWriting = generateBloodWritingTexture();
texMonsterSkin = generateMonsterSkinTexture();
texVerityFace = generateVerityFaceTexture();
texCuteStreet = generateCuteStreetTexture();
texCuteBuilding = generateCuteBuildingTexture();
texCuteWall = generateCuteWallTexture();
texCuteFloor = generateCuteFloorTexture();
matDoor = new THREE.MeshStandardMaterial({map: texWood, bumpMap: texWood, bumpScale: 0.03, roughness: 0.75, metalness: 0.05});             
const container = document.getElementById('game-canvas');             
scene = new THREE.Scene(); scene.background = new THREE.Color(0x020203); scene.fog = new THREE.FogExp2(0x020203, 0.038);             
playerRig = new THREE.Group(); scene.add(playerRig);             
camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 150); playerRig.add(camera);                           
debugAmbientLight = new THREE.AmbientLight(0xffffff, 0.0);
scene.add(debugAmbientLight);
playerFlashlight = new THREE.SpotLight(0xfff4e0, 1.8, 45, Math.PI / 4.2, 0.65, 1.5);
playerFlashlight.position.set(0.25, -0.2, 0);
playerFlashlight.castShadow = true;
playerFlashlight.shadow.mapSize.width = 1024;
playerFlashlight.shadow.mapSize.height = 1024;
playerFlashlight.shadow.bias = -0.0005;
const flashTarget = new THREE.Object3D();
flashTarget.position.set(0, 0, -10);
camera.add(flashTarget);
playerFlashlight.target = flashTarget;
camera.add(playerFlashlight);
createPlayerBody();             
window.__gameBoostRenderer = renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", alpha: false, stencil: false, depth: true }); 
renderer.setSize(window.innerWidth, window.innerHeight);             
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 0.85)); 
renderer.shadowMap.enabled = false; 
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
container.appendChild(renderer.domElement);             
clock = new THREE.Clock();             
document.getElementById('loading-text').classList.add('hidden'); 
document.getElementById('main-menu-buttons').classList.remove('hidden');             
window.addEventListener('resize', onWindowResize); renderer.setAnimationLoop(gameLoop);                          
AudioSys.init();         
}         
function createPlayerBody() {             
const jacketMat = new THREE.MeshStandardMaterial({color: 0x182229, roughness: 0.85, bumpMap: texWall, bumpScale: 0.01});             
const shirtMat = new THREE.MeshStandardMaterial({color: 0x2c2c2c, roughness: 0.9});
const pantsMat = new THREE.MeshStandardMaterial({color: 0x0e1116, roughness: 0.85});             
const bootMat = new THREE.MeshStandardMaterial({color: 0x1a120b, roughness: 0.5, metalness: 0.1});
const skinMat = new THREE.MeshStandardMaterial({color: 0xc99683, roughness: 0.65});             
const metalMat = new THREE.MeshStandardMaterial({color: 0x222222, roughness: 0.3, metalness: 0.8});
bodyGroup = new THREE.Group(); playerRig.add(bodyGroup);             
const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 1.25, 12), jacketMat);             
torso.scale.set(1.1, 1, 0.65);
torso.position.set(0, -1.55, -0.2); torso.castShadow = true; bodyGroup.add(torso);             
const innerShirt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 1.26, 8), shirtMat);
innerShirt.scale.set(0.5, 1, 0.68);
innerShirt.position.set(0, -1.54, -0.18); bodyGroup.add(innerShirt);
lArmPivot = new THREE.Group(); lArmPivot.position.set(-0.48, -1.0, -0.18);             
const lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), jacketMat); lArmPivot.add(lShoulder);
const lUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.5, 10), jacketMat); lUpperArm.position.y = -0.25; lArmPivot.add(lUpperArm);
const lForeArm = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.45, 10), skinMat); lForeArm.position.set(0, -0.68, 0.05); lForeArm.rotation.x = 0.25; lArmPivot.add(lForeArm);
const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), skinMat); lHand.scale.set(0.8, 1.2, 1.1); lHand.position.set(0, -0.92, 0.12); lArmPivot.add(lHand);             
bodyGroup.add(lArmPivot);             
rArmPivot = new THREE.Group(); rArmPivot.position.set(0.48, -1.0, -0.18);             
const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), jacketMat); rArmPivot.add(rShoulder);
const rUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.5, 10), jacketMat); rUpperArm.position.y = -0.25; rArmPivot.add(rUpperArm);
const rForeArm = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.45, 10), skinMat); rForeArm.position.set(0, -0.62, -0.12); rForeArm.rotation.x = -0.55; rArmPivot.add(rForeArm);
const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), skinMat); rHand.position.set(0, -0.80, -0.26); rArmPivot.add(rHand);             
const fLightBody = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.28, 12), metalMat);
fLightBody.rotation.x = Math.PI / 2; fLightBody.position.set(0, -0.80, -0.34);
const fLightLens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.06, 12), metalMat);
fLightLens.rotation.x = Math.PI / 2; fLightLens.position.set(0, -0.80, -0.49);
rArmPivot.add(fLightBody); rArmPivot.add(fLightLens);
bodyGroup.add(rArmPivot);             
lLegPivot = new THREE.Group(); lLegPivot.position.set(-0.22, -2.15, -0.2);             
const lThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.75, 10), pantsMat); lThigh.position.y = -0.38; lLegPivot.add(lThigh);
const lCalf = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.75, 10), pantsMat); lCalf.position.y = -1.1; lLegPivot.add(lCalf);
const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.45), bootMat); lBoot.position.set(0, -1.48, -0.08); lLegPivot.add(lBoot);
bodyGroup.add(lLegPivot);             
rLegPivot = new THREE.Group(); rLegPivot.position.set(0.22, -2.15, -0.2);             
const rThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.75, 10), pantsMat); rThigh.position.y = -0.38; rLegPivot.add(rThigh);
const rCalf = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.75, 10), pantsMat); rCalf.position.y = -1.1; rLegPivot.add(rCalf);
const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.45), bootMat); rBoot.position.set(0, -1.48, -0.08); rLegPivot.add(rBoot);
bodyGroup.add(rLegPivot);         
}         
function createOtherPlayerMesh() {
const group = new THREE.Group();
const jacketMat = new THREE.MeshStandardMaterial({color: 0x2b363e, roughness: 0.8});
const pantsMat = new THREE.MeshStandardMaterial({color: 0x14171a, roughness: 0.85});
const skinMat = new THREE.MeshStandardMaterial({color: 0xd1a392, roughness: 0.6});
const hairMat = new THREE.MeshStandardMaterial({color: 0x110d0a, roughness: 0.9});
const packMat = new THREE.MeshStandardMaterial({color: 0x3b2d22, roughness: 0.85});
const bootMat = new THREE.MeshStandardMaterial({color: 0x15100c, roughness: 0.5});
const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.30, 1.15, 12), jacketMat);
torso.scale.set(1.1, 1, 0.65); torso.position.y = 1.45; torso.castShadow = true; group.add(torso);
const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 0.32), packMat);
backpack.position.set(0, 1.5, 0.28); backpack.castShadow = true; group.add(backpack);
const headPivot = new THREE.Group();
headPivot.position.set(0, 2.15, 0);
const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.2, 10), skinMat);
neck.position.y = -0.08; headPivot.add(neck);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), skinMat);
head.scale.set(0.92, 1.08, 0.98); head.position.y = 0.14; head.castShadow = true; headPivot.add(head);
const hair = new THREE.Mesh(new THREE.SphereGeometry(0.275, 14, 14), hairMat);
hair.position.set(0, 0.20, 0.03); hair.scale.set(0.95, 0.95, 1.02); headPivot.add(hair);
const eyeMat = new THREE.MeshBasicMaterial({color: 0x111111});
const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeMat); eyeL.position.set(-0.09, 0.16, -0.23); headPivot.add(eyeL);
const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eyeMat); eyeR.position.set(0.09, 0.16, -0.23); headPivot.add(eyeR);
group.add(headPivot);
const lArm = new THREE.Group(); lArm.position.set(-0.46, 1.92, 0);
const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.85, 10), jacketMat);
lArmMesh.position.y = -0.38; lArmMesh.castShadow = true; lArm.add(lArmMesh);
const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), skinMat); lHand.position.y = -0.82; lArm.add(lHand);
group.add(lArm);
const rArm = new THREE.Group(); rArm.position.set(0.46, 1.92, 0);
const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.75, 10), jacketMat);
rArmMesh.position.set(0, -0.32, -0.15); rArmMesh.rotation.x = 0.5; rArmMesh.castShadow = true; rArm.add(rArmMesh);
const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), skinMat); rHand.position.set(0, -0.62, -0.35); rArm.add(rHand);
const coopFlashMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.25, 10), new THREE.MeshStandardMaterial({color: 0x222222, metalness: 0.8}));
coopFlashMesh.rotation.x = Math.PI / 2; coopFlashMesh.position.set(0, -0.62, -0.45); rArm.add(coopFlashMesh);
const coopLight = new THREE.SpotLight(0xffe8c2, 1.2, 32, Math.PI / 5, 0.6, 1.5);
coopLight.position.set(0, -0.62, -0.55);
const coopTarget = new THREE.Object3D(); coopTarget.position.set(0, -0.62, -8);
rArm.add(coopTarget); coopLight.target = coopTarget; rArm.add(coopLight);
group.add(rArm);
const lLeg = new THREE.Group(); lLeg.position.set(-0.18, 0.9, 0);
const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.85, 10), pantsMat);
lLegMesh.position.y = -0.42; lLegMesh.castShadow = true; lLeg.add(lLegMesh);
const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.36), bootMat); lBoot.position.set(0, -0.82, -0.06); lLeg.add(lBoot);
group.add(lLeg);
const rLeg = new THREE.Group(); rLeg.position.set(0.18, 0.9, 0);
const rLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.85, 10), pantsMat);
rLegMesh.position.y = -0.42; rLegMesh.castShadow = true; rLeg.add(rLegMesh);
const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.36), bootMat); rBoot.position.set(0, -0.82, -0.06); rLeg.add(rBoot);
group.add(rLeg);
group.userData = { headPivot, lArm, rArm, lLeg, rLeg, coopLight };
scene.add(group);
return group;
}
function createHollowKnightShrine(x, z) {
const shrineGroup = new THREE.Group();
shrineGroup.position.set(x, 0, z);
const stoneMat = new THREE.MeshStandardMaterial({ color: 0x1e2631, roughness: 0.75, metalness: 0.2 });
const glowBlueMat = new THREE.MeshBasicMaterial({ color: 0x1CAAD9 });
const maskMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.3 });
const cloakMat = new THREE.MeshStandardMaterial({ color: 0x1f2836, roughness: 0.8 });
const voidEyeMat = new THREE.MeshBasicMaterial({ color: 0x050507 });
const nailMat = new THREE.MeshStandardMaterial({ color: 0xb0bec5, roughness: 0.25, metalness: 0.85 });
const baseStep = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 0.35, 16), stoneMat);
baseStep.position.y = 0.18; baseStep.castShadow = true; shrineGroup.add(baseStep);
const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 1.25, 16), stoneMat);
pillar.position.y = 0.95; pillar.castShadow = true; shrineGroup.add(pillar);
const runeRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.05, 10, 28), glowBlueMat);
runeRing.rotation.x = Math.PI / 2; runeRing.position.y = 1.56; shrineGroup.add(runeRing);
const knightPivot = new THREE.Group();
knightPivot.position.set(0, 1.65, 0);
shrineGroup.add(knightPivot);
const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.15, 14), cloakMat);
cloak.position.y = 0.62; cloak.castShadow = true; knightPivot.add(cloak);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 16), maskMat);
head.scale.set(1.08, 0.95, 0.92);
head.position.y = 1.38; head.castShadow = true; knightPivot.add(head);
const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), voidEyeMat);
eyeL.scale.set(0.85, 1.35, 0.5); eyeL.position.set(-0.16, 1.35, 0.37); knightPivot.add(eyeL);
const eyeR = eyeL.clone(); eyeR.position.x = 0.16; knightPivot.add(eyeR);
const hornL = new THREE.Group();
hornL.position.set(-0.24, 1.68, 0);
const hBaseL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.62, 10), maskMat);
hBaseL.rotation.z = 0.35; hBaseL.position.set(-0.1, 0.25, 0); hornL.add(hBaseL);
const hTipL = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.45, 10), maskMat);
hTipL.rotation.z = -0.25; hTipL.position.set(-0.16, 0.68, 0); hornL.add(hTipL);
knightPivot.add(hornL);
const hornR = new THREE.Group();
hornR.position.set(0.24, 1.68, 0);
const hBaseR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.62, 10), maskMat);
hBaseR.rotation.z = -0.35; hBaseR.position.set(0.1, 0.25, 0); hornR.add(hBaseR);
const hTipR = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.45, 10), maskMat);
hTipR.rotation.z = 0.25; hTipR.position.set(0.16, 0.68, 0); hornR.add(hTipR);
knightPivot.add(hornR);
const nail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 1.45, 6), nailMat);
nail.rotation.z = 0.45; nail.position.set(0.28, 0.9, -0.32); knightPivot.add(nail);
const soulLight = new THREE.PointLight(0x1CAAD9, 1.6, 14);
soulLight.position.set(0, 3.2, 0.6);
shrineGroup.add(soulLight);
const hitBox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.0, 2.6), new THREE.MeshBasicMaterial({ visible: false }));
hitBox.position.set(x, 2.0, z);
hitBox.userData = {
isHollowKnightShrine: true,
interactMsg: "🗡️ Inspecionar Relíquia: Hollow Knight (Sketchfab 3D) [E]"
};
interactables.push(hitBox);
worldGroup.add(hitBox);
shrineGroup.userData = { isHKShrine: true, knightPivot, runeRing };
animatedEntities.push(shrineGroup);
worldGroup.add(shrineGroup);
}
function createVerityShopkeeper(x, z) {
const shopGroup = new THREE.Group();
shopGroup.position.set(x, 0, z);
const woodMat = new THREE.MeshStandardMaterial({ map: texWood, roughness: 0.7 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, roughness: 0.25, metalness: 0.85, emissive: 0x664400, emissiveIntensity: 0.25 });
const clothMat = new THREE.MeshStandardMaterial({ color: 0x4a154b, roughness: 0.6 });
const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.15, 1.4), woodMat);
counter.position.set(0, 0.58, 0); counter.castShadow = true; shopGroup.add(counter);
const tableCloth = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.18, 1.5), clothMat);
tableCloth.position.set(0, 1.18, 0); shopGroup.add(tableCloth);
const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), woodMat);
postL.position.set(-1.3, 2.2, -0.55); shopGroup.add(postL);
const postR = postL.clone(); postR.position.x = 1.3; shopGroup.add(postR);
const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.1, 4), clothMat);
roof.rotation.y = Math.PI / 4; roof.position.set(0, 4.1, 0); shopGroup.add(roof);
for (let c = 0; c < 4; c++) {
const coinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12), goldMat);
coinMesh.position.set(-0.9 + c * 0.25, 1.3 + (c % 2) * 0.04, 0.35);
shopGroup.add(coinMesh);
}
const erityPivot = new THREE.Group();
erityPivot.position.set(0, 2.35, 0);
shopGroup.add(erityPivot);
const sphereMat = new THREE.MeshStandardMaterial({
map: texVerityFace,
roughness: 0.25,
metalness: 0.1,
emissive: 0xffb700,
emissiveIntensity: 0.18
});
const eritySphere = new THREE.Mesh(new THREE.SphereGeometry(0.82, 28, 28), sphereMat);
eritySphere.rotation.y = -Math.PI / 2;
eritySphere.castShadow = true;
erityPivot.add(eritySphere);
const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 20), clothMat);
hatBrim.position.y = 0.78; erityPivot.add(hatBrim);
const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.55, 20), clothMat);
hatTop.position.y = 1.08; erityPivot.add(hatTop);
const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.12, 20), goldMat);
hatBand.position.y = 0.88; erityPivot.add(hatBand);
const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 8), goldMat);
bowL.rotation.z = Math.PI / 2; bowL.position.set(-0.14, -0.78, 0.35); erityPivot.add(bowL);
const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 8), goldMat);
bowR.rotation.z = -Math.PI / 2; bowR.position.set(0.14, -0.78, 0.35); erityPivot.add(bowR);
const shopLight = new THREE.PointLight(0xffd700, 1.9, 18);
shopLight.position.set(0, 3.3, 1.2);
shopGroup.add(shopLight);
const hitBox = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.2, 3.0), new THREE.MeshBasicMaterial({ visible: false }));
hitBox.position.set(x, 2.1, z);
hitBox.userData = {
isVerityShop: true,
interactMsg: "😊 Falar com Verity - Abrir Loja (Moedas: " + GameState.coins + ") [E]"
};
interactables.push(hitBox);
worldGroup.add(hitBox);
shopGroup.userData = { isVerityEntity: true, erityPivot, hitBox };
animatedEntities.push(shopGroup);
worldGroup.add(shopGroup);
}
function createWallCrawlerBoss(startX, startZ) {
const root = new THREE.Group();
root.position.set(startX, 0, startZ);
const carapaceMat = new THREE.MeshStandardMaterial({
map: texMonsterSkin,
bumpMap: texMonsterSkin,
bumpScale: 0.05,
color: 0x2b151a,
roughness: 0.45,
metalness: 0.35
});
const jointMat = new THREE.MeshStandardMaterial({
map: texMonsterSkin,
color: 0x4a121b,
roughness: 0.55,
metalness: 0.2
});
const clawMat = new THREE.MeshStandardMaterial({
color: 0x0a0506,
roughness: 0.25,
metalness: 0.8
});
const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff1100 });
const toothMat = new THREE.MeshStandardMaterial({ color: 0xd8cbb8, roughness: 0.3 });
const monsterAura = new THREE.PointLight(0xff1a00, 1.8, 22);
monsterAura.position.set(0, 4.4, 0.8);
root.add(monsterAura);
const bodyPivot = new THREE.Group();
bodyPivot.position.set(0, 4.2, 0);
root.add(bodyPivot);
const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 14), carapaceMat);
thorax.scale.set(1.15, 0.88, 1.55);
thorax.castShadow = true;
bodyPivot.add(thorax);
for (let s = 0; s < 5; s++) {
const spineSpike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 8), clawMat);
spineSpike.position.set(0, 0.55, -0.5 + s * 0.28);
spineSpike.rotation.x = -0.45;
bodyPivot.add(spineSpike);
}
const abdomenPivot = new THREE.Group();
abdomenPivot.position.set(0, 0.15, -0.95);
bodyPivot.add(abdomenPivot);
const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 14), carapaceMat);
abdomen.scale.set(0.95, 0.85, 1.45);
abdomen.position.set(0, 0.1, -0.55);
abdomen.castShadow = true;
abdomenPivot.add(abdomen);
const neckPivot = new THREE.Group();
neckPivot.position.set(0, -0.1, 0.85);
bodyPivot.add(neckPivot);
const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.75, 12), jointMat);
neckMesh.rotation.x = Math.PI / 2 + 0.3;
neckMesh.position.set(0, -0.1, 0.32);
neckPivot.add(neckMesh);
const headPivot = new THREE.Group();
headPivot.position.set(0, -0.22, 0.68);
neckPivot.add(headPivot);
const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 16), carapaceMat);
cranium.scale.set(0.95, 0.85, 1.25);
cranium.castShadow = true;
headPivot.add(cranium);
const eyePositions = [
[-0.18, 0.12, 0.48, 0.055], [0.18, 0.12, 0.48, 0.055],
[-0.30, 0.22, 0.36, 0.042], [0.30, 0.22, 0.36, 0.042],
[-0.10, 0.26, 0.44, 0.036], [0.10, 0.26, 0.44, 0.036]
];
eyePositions.forEach(([ex, ey, ez, er]) => {
const eye = new THREE.Mesh(new THREE.SphereGeometry(er, 8, 8), eyeGlowMat);
eye.position.set(ex, ey, ez);
headPivot.add(eye);
});
const lowerJaw = new THREE.Group();
lowerJaw.position.set(0, -0.18, 0.15);
headPivot.add(lowerJaw);
const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.58), jointMat);
jawMesh.position.set(0, -0.05, 0.22);
lowerJaw.add(jawMesh);
for (let t = -3; t <= 3; t++) {
const fangU = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.15, 6), toothMat);
fangU.rotation.x = Math.PI;
fangU.position.set(t * 0.06, -0.18, 0.46);
headPivot.add(fangU);
const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.14, 6), toothMat);
fangL.position.set(t * 0.055, 0.06, 0.42);
lowerJaw.add(fangL);
}
const leftMandible = new THREE.Group();
leftMandible.position.set(-0.32, -0.1, 0.35);
const mandMeshL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 8), clawMat);
mandMeshL.rotation.x = Math.PI / 2;
mandMeshL.rotation.z = -0.35;
mandMeshL.position.set(-0.08, 0, 0.22);
leftMandible.add(mandMeshL);
headPivot.add(leftMandible);
const rightMandible = new THREE.Group();
rightMandible.position.set(0.32, -0.1, 0.35);
const mandMeshR = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 8), clawMat);
mandMeshR.rotation.x = Math.PI / 2;
mandMeshR.rotation.z = 0.35;
mandMeshR.position.set(0.08, 0, 0.22);
rightMandible.add(mandMeshR);
headPivot.add(rightMandible);
function createWallGrippingLimb(sideSign, zOffset, yOffset, limbIndex) {
const shoulderPivot = new THREE.Group();
shoulderPivot.position.set(sideSign * 0.55, yOffset, zOffset);
bodyPivot.add(shoulderPivot);
const shoulderSocket = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), jointMat);
shoulderPivot.add(shoulderSocket);
const upperLen = 2.45;
const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.095, upperLen, 10), carapaceMat);
upperArm.rotation.z = -sideSign * (Math.PI / 2 - 0.32);
upperArm.position.set(sideSign * (upperLen * 0.46), 0.38, 0);
upperArm.castShadow = true;
shoulderPivot.add(upperArm);
const elbowPivot = new THREE.Group();
elbowPivot.position.set(sideSign * (upperLen * 0.92), 0.75, 0);
shoulderPivot.add(elbowPivot);
const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), jointMat);
elbowPivot.add(elbowJoint);
const elbowSpike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.38, 6), clawMat);
elbowSpike.position.set(0, 0.22, -0.08);
elbowPivot.add(elbowSpike);
const foreLen = 2.45;
const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.06, foreLen, 10), carapaceMat);
foreArm.rotation.z = -sideSign * (Math.PI / 2 + 0.28);
foreArm.position.set(sideSign * (foreLen * 0.45), -0.32, 0.12);
foreArm.castShadow = true;
elbowPivot.add(foreArm);
const clawPivot = new THREE.Group();
clawPivot.position.set(sideSign * (foreLen * 0.90), -0.62, 0.22);
elbowPivot.add(clawPivot);
const palm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), jointMat);
clawPivot.add(palm);
[-0.18, 0, 0.18].forEach((fz, idx) => {
const talon = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.48, 6), clawMat);
talon.rotation.z = -sideSign * (Math.PI / 2 + 0.45);
talon.position.set(sideSign * 0.18, (idx - 1) * 0.08, fz);
clawPivot.add(talon);
});
return { shoulderPivot, elbowPivot, clawPivot, sideSign, limbIndex, baseZ: zOffset };
}
const limbs = [
createWallGrippingLimb(-1, 0.55, 0.15, 0),
createWallGrippingLimb(1, 0.55, 0.15, 1),
createWallGrippingLimb(-1, -0.05, 0.28, 2),
createWallGrippingLimb(1, -0.05, 0.28, 3),
createWallGrippingLimb(-1, -0.65, 0.05, 4),
createWallGrippingLimb(1, -0.65, 0.05, 5)
];
root.userData = {
isWallBoss: true,
bodyPivot,
abdomenPivot,
neckPivot,
headPivot,
lowerJaw,
leftMandible,
rightMandible,
limbs,
monsterAura,
stepPhase: 0,
lastStepTrig: 0,
speed: 7.45,
isJumpscaring: false
};
worldGroup.add(root);
return root;
}
function updateWallCrawlerBoss(dt, time) {
if (!activeWallBoss || !activeWallBoss.userData) return;
const b = activeWallBoss.userData;
if (b.isJumpscaring) return;
if (bossCutsceneData && bossCutsceneData.active) {
updatePhase25BossCutscene(dt, time);
return;
}
const dx = Player.x - activeWallBoss.position.x;
const dz = Player.z - activeWallBoss.position.z;
const dist = Math.sqrt(dx * dx + dz * dz);
activeWallBoss.position.x = THREE.MathUtils.lerp(activeWallBoss.position.x, 0, dt * 5.0);
activeWallBoss.rotation.y = Math.atan2(dx * 0.35, dz);
const chaseSpeed = dist > 22 ? b.speed * 1.28 : b.speed;
if (dist > 1.75) {
activeWallBoss.position.z += Math.sign(dz) * chaseSpeed * dt;
}
const climbFreq = 10.5;
b.stepPhase += dt * climbFreq;
const s = Math.sin(b.stepPhase);
if ((b.lastStepTrig < 0 && s >= 0) || (b.lastStepTrig > 0 && s <= 0)) {
const prox = Math.max(0, 1 - dist / 45);
AudioSys.playBossStomp(prox);
}
b.lastStepTrig = s;
b.bodyPivot.position.x = Math.sin(b.stepPhase * 0.5) * 0.55;
b.bodyPivot.position.y = 3.95 + Math.abs(s) * 0.45;
b.bodyPivot.rotation.z = Math.sin(b.stepPhase * 0.5) * 0.18;
b.bodyPivot.rotation.x = 0.18 + Math.cos(b.stepPhase) * 0.08;
b.abdomenPivot.rotation.x = Math.sin(time * 9) * 0.16;
b.abdomenPivot.rotation.y = Math.cos(time * 7) * 0.14;
b.neckPivot.rotation.y = THREE.MathUtils.clamp(dx * 0.25, -0.5, 0.5);
b.headPivot.rotation.z = Math.sin(time * 5.5) * 0.18;
const jawOpen = Math.abs(Math.sin(time * 8.5));
b.lowerJaw.rotation.x = 0.12 + jawOpen * 0.42;
b.leftMandible.rotation.y = -0.15 - jawOpen * 0.45;
b.rightMandible.rotation.y = 0.15 + jawOpen * 0.45;
b.limbs.forEach((limb) => {
const phaseOffset = limb.limbIndex * 1.15;
const reach = Math.sin(b.stepPhase + phaseOffset);
const lift = Math.cos(b.stepPhase + phaseOffset);
limb.shoulderPivot.rotation.y = limb.sideSign * reach * 0.52;
limb.shoulderPivot.rotation.z = limb.sideSign * Math.max(0, lift) * 0.26;
limb.elbowPivot.rotation.y = -limb.sideSign * reach * 0.38;
limb.elbowPivot.rotation.z = -limb.sideSign * Math.sin(b.stepPhase + phaseOffset) * 0.25;
limb.clawPivot.rotation.z = limb.sideSign * (0.3 + reach * 0.35);
});
if (dist < 22) {
const intensity = (1 - dist / 22) * 0.15;
camera.position.x += (Math.random() - 0.5) * intensity;
camera.position.y += (Math.random() - 0.5) * intensity;
}
if (dist < 2.35 && !GameState.debugNoclip && !isTransitioning && !GameState.inCutscene) {
if (GameState.perks.shield > 0) {
GameState.perks.shield--;
updateCoinsAndPerksHUD();
SaveSys.save();
activeWallBoss.position.z += 16; 
AudioSys.playCoinSound();
DialogSys.play(["🛡️ A Bênção Sorridente do Verity repeliu o Monstro das Paredes! Corra!"]);
return;
}
triggerBossJumpscare();
}
}
function triggerPhase25BossCutscene() {
if (!activeWallBoss) return;
GameState.inCutscene = true;
AudioSys.setBossMusic();
activeWallBoss.position.set(0, 2.2, 27.5);
activeWallBoss.rotation.y = Math.PI;
bossCutsceneData = {
active: true,
timer: 0,
duration: 4.1,
roared: false
};
DialogSys.play([
"⚠️ ALGO ESTÁ ESCALANDO AS PAREDES ATRÁS DE VOCÊ!",
"MODO HARD (FASE 25): Corra! Se o corredor estiver IGUAL, vá em FRENTE. Se tiver ANOMALIA, entre nas PORTAS DOS LADOS!"
]);
}
function updatePhase25BossCutscene(dt, time) {
if (!bossCutsceneData || !bossCutsceneData.active || !activeWallBoss) return;
bossCutsceneData.timer += dt;
const t = bossCutsceneData.timer;
const b = activeWallBoss.userData;
if (t < 1.1) {
Player.yaw = THREE.MathUtils.lerp(Player.yaw, Math.PI, dt * 7.5);
Player.pitch = THREE.MathUtils.lerp(Player.pitch, 0.22, dt * 6.0);
activeWallBoss.position.y = THREE.MathUtils.lerp(activeWallBoss.position.y, 0.0, dt * 4.5);
activeWallBoss.position.z = THREE.MathUtils.lerp(activeWallBoss.position.z, 24.0, dt * 3.5);
}
else if (t < 3.1) {
Player.yaw = THREE.MathUtils.lerp(Player.yaw, Math.PI, dt * 10);
Player.pitch = THREE.MathUtils.lerp(Player.pitch, 0.12, dt * 8);
if (!bossCutsceneData.roared) {
bossCutsceneData.roared = true;
AudioSys.playBossScreech();
flashRed();
}
b.lowerJaw.rotation.x = 0.65 + Math.sin(time * 28) * 0.15;
b.leftMandible.rotation.y = -0.75;
b.rightMandible.rotation.y = 0.75;
camera.position.x = (Math.random() - 0.5) * 0.22;
camera.position.y = (Math.random() - 0.5) * 0.22;
}
else if (t < bossCutsceneData.duration) {
Player.yaw = THREE.MathUtils.lerp(Player.yaw, 0, dt * 9.5);
Player.pitch = THREE.MathUtils.lerp(Player.pitch, 0, dt * 9.5);
} else {
Player.yaw = 0;
Player.pitch = 0;
bossCutsceneData.active = false;
GameState.inCutscene = false;
}
b.limbs.forEach((limb, idx) => {
const wave = Math.sin(time * 12 + idx);
limb.shoulderPivot.rotation.y = limb.sideSign * wave * 0.45;
limb.elbowPivot.rotation.z = -limb.sideSign * 0.25;
});
}
function triggerBossJumpscare() {
if (!activeWallBoss || GameState.inCutscene) return;
const b = activeWallBoss.userData;
b.isJumpscaring = true;
GameState.inCutscene = true;
AudioSys.playBossScreech();
AudioSys.playError();
flashRed();
const lookDir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, Player.yaw, 0));
activeWallBoss.position.set(
Player.x + lookDir.x * 1.65,
Player.y - 3.85,
Player.z + lookDir.z * 1.65
);
activeWallBoss.lookAt(Player.x, activeWallBoss.position.y, Player.z);
Player.pitch = 0.05;
b.lowerJaw.rotation.x = 0.65;
b.leftMandible.rotation.y = -0.7;
b.rightMandible.rotation.y = 0.7;
DialogSys.play(["O PREDADOR DAS PAREDES TE ALCANÇOU! Observe o corredor mais rápido e use as portas laterais se houver anomalia!"]);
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
function updateDoorHintVisuals() {
const correctExit = GameState.hasAnomaly
? (GameState.isHardMode ? 'side' : 'back')
: 'front';
doorHintVisuals.forEach(item => {
const shouldHighlight = GameState.debugShowDoor && (item.exitType === correctExit);
if (item.hintGroup) {
item.hintGroup.visible = shouldHighlight;
}
if (item.doorLeaf && item.doorLeaf.material) {
if (shouldHighlight) {
item.doorLeaf.material.emissive = new THREE.Color(0xff0000);
item.doorLeaf.material.emissiveIntensity = 0.75;
} else {
item.doorLeaf.material.emissive = new THREE.Color(0x000000);
item.doorLeaf.material.emissiveIntensity = 0.0;
}
}
});
const hintBtn = document.getElementById('dbg-toggle-door-hint');
if (hintBtn) hintBtn.classList.toggle('active-toggle', GameState.debugShowDoor);
}
function updateHardModeUI() {
const badge = document.getElementById('hard-mode-badge');
if (GameState.isHardMode) {
badge.classList.remove('hidden');
} else {
badge.classList.add('hidden');
document.getElementById('boss-warning').classList.add('hidden');
}
const dbgBtn = document.getElementById('dbg-toggle-hard');
if (dbgBtn) dbgBtn.classList.toggle('active-toggle', GameState.isHardMode);
}
let stepDistAccum = 0; let stepSide = 1;
function spawnFootprint(x, z, yaw, isAnomalous = false) {
if(!worldGroup) return;
const fpGeo = new THREE.PlaneGeometry(0.22, 0.48);
const fpColor = GameState.isCuteMode ? 0xff73bd : (isAnomalous ? 0x4a0000 : 0x050505);
const fpMat = new THREE.MeshBasicMaterial({
color: fpColor, 
transparent: true, 
opacity: GameState.isCuteMode ? 0.55 : (isAnomalous ? 0.65 : 0.38),
depthWrite: false
});
const fp = new THREE.Mesh(fpGeo, fpMat);
fp.rotation.x = -Math.PI / 2;
fp.rotation.z = yaw;
const offsetX = Math.cos(yaw) * 0.2 * stepSide;
const offsetZ = -Math.sin(yaw) * 0.2 * stepSide;
fp.position.set(x + offsetX, 0.02, z + offsetZ);
stepSide *= -1;
worldGroup.add(fp);
footprints.push(fp);
if(footprints.length > 35) {
const old = footprints.shift();
worldGroup.remove(old);
}
}
function onWindowResize() { if(!camera || !renderer) return; camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); }         
const Player = {             
x: 0, y: 3.0, z: 25, yaw: 0, pitch: 0, speed: 10, runMult: 1.6, crouchMult: 0.5,             
isCrouching: false, isRunning: false, flashlightOn: true,
heightNorm: 3.0, heightCrouch: 1.8, radius: 1.5,             
moveF: false, moveB: false, moveL: false, moveR: false, joyX: 0, joyY: 0         
};         
function toggleFlashlight() {
Player.flashlightOn = !Player.flashlightOn;
AudioSys.playClick();
if(playerFlashlight) playerFlashlight.visible = Player.flashlightOn;
}
let pointerLocked = false; const interactRay = new THREE.Raycaster();         
window.addEventListener('keydown', (e) => {             
if(!GameState.isRunning) return;
if(document.activeElement === document.getElementById('dbg-cmd-input') || document.activeElement === document.getElementById('dbg-phase-input')) {
if(e.code === 'Enter') executeDebugCommand();
return;
}
if(ATIVAR_MODO_DEBUG && GameState.isDebug && (e.code === 'KeyP' || e.code === 'Backquote')) {
e.preventDefault();
toggleDebugPanel();
return;
}
if(GameState.isDebugOpen || GameState.isPaused || GameState.inCutscene) return;
if(GameState.isReadingLore && (e.code === 'KeyE' || e.code === 'Escape')) {
closeLoreModal();
return;
}
if(GameState.isInspectingSketchfab && (e.code === 'KeyE' || e.code === 'Escape')) {
closeSketchfabModal();
return;
}
if(GameState.isShoppingVerity && (e.code === 'KeyE' || e.code === 'Escape')) {
closeVerityShopModal();
return;
}
switch(e.code) {                 
case 'KeyW': Player.moveF = true; break; case 'KeyS': Player.moveB = true; break; case 'KeyA': Player.moveL = true; break; case 'KeyD': Player.moveR = true; break;                 
case 'ShiftLeft': Player.isRunning = true; break; case 'KeyC': case 'ControlLeft': Player.isCrouching = true; break; 
case 'KeyF': toggleFlashlight(); break;
case 'KeyE': tryInteract(); break; case 'Escape': togglePause(); break;             
}         
});         
window.addEventListener('keyup', (e) => {             
switch(e.code) {                 
case 'KeyW': Player.moveF = false; break; case 'KeyS': Player.moveB = false; break; case 'KeyA': Player.moveL = false; break; case 'KeyD': Player.moveR = false; break;                 
case 'ShiftLeft': Player.isRunning = false; break; case 'KeyC': case 'ControlLeft': Player.isCrouching = false; break;             
}         
});         
let isMouseDragging = false;
let lastMouseX = 0, lastMouseY = 0;
document.body.addEventListener('click', (e) => { 
if(e.target.closest('#debug-panel') || e.target.closest('#debug-hud-badge') || e.target.closest('#sketchfab-modal') || e.target.closest('#erity-shop-modal') || e.target.closest('#lore-modal') || e.target.closest('.overlay')) return;
if(GameState.isRunning && !GameState.isPaused && !isAnyModalOpen() && !GameState.mobile && !pointerLocked) {
safeRequestPointerLock(); 
}
});         
document.addEventListener('pointerlockchange', () => { 
pointerLocked = !!(document.pointerLockElement || document.webkitPointerLockElement || document.mozPointerLockElement); 
if(!pointerLocked && GameState.isRunning && !isAnyModalOpen() && !GameState.isPaused) {
togglePause(); 
}
});         
document.addEventListener('mousedown', (e) => {
if(e.target.closest('#debug-panel') || e.target.closest('#debug-hud-badge') || e.target.closest('#sketchfab-modal') || e.target.closest('#erity-shop-modal') || e.target.closest('#lore-modal') || e.target.closest('.overlay')) return;
isMouseDragging = true; lastMouseX = e.clientX; lastMouseY = e.clientY;
});
window.addEventListener('mouseup', () => { isMouseDragging = false; });
document.addEventListener('mousemove', (e) => { 
if(GameState.inCutscene || isAnyModalOpen() || GameState.isPaused) return;
if(pointerLocked) { 
Player.yaw -= e.movementX * 0.002; 
Player.pitch -= e.movementY * 0.002; 
Player.pitch = Math.max(-Math.PI/1.3, Math.min(Math.PI/1.5, Player.pitch)); 
} else if(isMouseDragging && GameState.isRunning) {
const dx = e.clientX - lastMouseX;
const dy = e.clientY - lastMouseY;
lastMouseX = e.clientX; lastMouseY = e.clientY;
Player.yaw -= dx * 0.004;
Player.pitch -= dy * 0.004;
Player.pitch = Math.max(-Math.PI/1.3, Math.min(Math.PI/1.5, Player.pitch));
}
});         
const joyZone = document.getElementById('joystick-zone'), lookZone = document.getElementById('look-zone'), joyBase = document.getElementById('joystick-base'), joyStick = document.getElementById('joystick-stick');         
let joyTouchId = null, lookTouchId = null; let joyStartX = 0, joyStartY = 0, lastLookX = 0, lastLookY = 0;         
joyZone.addEventListener('touchstart', (e) => {             
if(!GameState.isRunning || GameState.isPaused || GameState.inCutscene || isAnyModalOpen()) return; e.preventDefault(); const touch = e.changedTouches[0]; joyTouchId = touch.identifier; joyStartX = touch.clientX; joyStartY = touch.clientY;             
joyBase.style.display = 'block'; joyBase.style.left = (joyStartX - 50) + 'px'; joyBase.style.top = (joyStartY - 50) + 'px'; joyStick.style.transform = `translate(0px, 0px)`;         
});         
joyZone.addEventListener('touchmove', (e) => {             
e.preventDefault(); for(let i=0; i<e.changedTouches.length; i++) {                 
if(e.changedTouches[i].identifier === joyTouchId) {                     
let dx = e.changedTouches[i].clientX - joyStartX; let dy = e.changedTouches[i].clientY - joyStartY; let dist = Math.sqrt(dx*dx + dy*dy); if(dist > 40) { dx = (dx/dist)*40; dy = (dy/dist)*40; }                     
joyStick.style.transform = `translate(${dx}px, ${dy}px)`; Player.joyX = dx / 40; Player.joyY = dy / 40;                 
}             
}         
});         
joyZone.addEventListener('touchend', (e) => { e.preventDefault(); for(let i=0; i<e.changedTouches.length; i++) { if(e.changedTouches[i].identifier === joyTouchId) { joyTouchId = null; Player.joyX = 0; Player.joyY = 0; joyBase.style.display = 'none'; } } });         
lookZone.addEventListener('touchstart', (e) => { if(!GameState.isRunning || GameState.isPaused || GameState.inCutscene || isAnyModalOpen()) return; e.preventDefault(); const touch = e.changedTouches[0]; lookTouchId = touch.identifier; lastLookX = touch.clientX; lastLookY = touch.clientY; });         
lookZone.addEventListener('touchmove', (e) => {             
e.preventDefault(); for(let i=0; i<e.changedTouches.length; i++) {                 
if(e.changedTouches[i].identifier === lookTouchId) {                     
Player.yaw -= (e.changedTouches[i].clientX - lastLookX) * 0.005; Player.pitch -= (e.changedTouches[i].clientY - lastLookY) * 0.005; Player.pitch = Math.max(-Math.PI/1.3, Math.min(Math.PI/1.5, Player.pitch));                     
lastLookX = e.changedTouches[i].clientX; lastLookY = e.changedTouches[i].clientY;                 
}             
}         
});         
lookZone.addEventListener('touchend', (e) => { for(let i=0; i<e.changedTouches.length; i++) { if(e.changedTouches[i].identifier === lookTouchId) lookTouchId = null; } });         
const btnRun = document.getElementById('btn-run'), btnCrouch = document.getElementById('btn-crouch'), btnFlash = document.getElementById('btn-flashlight'), btnInteract = document.getElementById('btn-interact'), btnPauseMobile = document.getElementById('btn-pause-mobile');         
btnRun.addEventListener('touchstart', (e) => { e.preventDefault(); Player.isRunning = true; btnRun.style.background = 'rgba(255,255,255,0.5)'; }); btnRun.addEventListener('touchend', (e) => { e.preventDefault(); Player.isRunning = false; btnRun.style.background = 'rgba(255,255,255,0.1)'; });         
btnCrouch.addEventListener('touchstart', (e) => { e.preventDefault(); Player.isCrouching = true; btnCrouch.style.background = 'rgba(255,255,255,0.5)'; }); btnCrouch.addEventListener('touchend', (e) => { e.preventDefault(); Player.isCrouching = false; btnCrouch.style.background = 'rgba(255,255,255,0.1)'; });         
btnFlash.addEventListener('touchstart', (e) => { e.preventDefault(); toggleFlashlight(); });
btnInteract.addEventListener('touchstart', (e) => { e.preventDefault(); tryInteract(); }); btnPauseMobile.addEventListener('touchstart', (e) => { e.preventDefault(); togglePause(); });         
let interactables = [];                  
function clearLevel() {             
if(worldGroup) { scene.remove(worldGroup); worldGroup.traverse((child) => { if(child.isMesh) { child.geometry.dispose(); if(child.material.dispose) child.material.dispose(); } }); }             
worldGroup = new THREE.Group(); scene.add(worldGroup); 
interactables = []; animatedEntities = []; corridorLights = []; footprints = []; playerHistory = [];
dynamicAnomalyObjects = {}; cuteParticles = []; activeWallBoss = null; doorHintVisuals = []; bossCutsceneData = null; cliffCutsceneData = null;
if (bodyGroup) bodyGroup.visible = true;
}         
function createCuteHeart3D(size = 0.35, color = 0xff5ca8) {
const group = new THREE.Group();
const mat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.3, emissive: color, emissiveIntensity: 0.25 });
const s1 = new THREE.Mesh(new THREE.SphereGeometry(size * 0.6, 12, 12), mat);
s1.position.set(-size * 0.38, size * 0.2, 0);
const s2 = new THREE.Mesh(new THREE.SphereGeometry(size * 0.6, 12, 12), mat);
s2.position.set(size * 0.38, size * 0.2, 0);
const cone = new THREE.Mesh(new THREE.ConeGeometry(size * 0.88, size * 1.2, 12), mat);
cone.rotation.x = Math.PI;
cone.position.set(0, -size * 0.35, 0);
group.add(s1, s2, cone);
return group;
}
function spawnCuteFloatingParticles(cLen) {
const petalGeo = new THREE.SphereGeometry(0.11, 8, 8);
for(let i=0; i<75; i++) {
const mat = new THREE.MeshBasicMaterial({
color: i % 3 === 0 ? 0xffffff : (i % 2 === 0 ? 0xff73bd : 0xffb8df)
});
const p = new THREE.Mesh(petalGeo, mat);
p.scale.set(1.4, 0.45, 1.0);
p.position.set((Math.random() - 0.5) * 9.0, 0.8 + Math.random() * 7.2, 20 - Math.random() * (cLen + 10));
p.userData = { speedY: 0.45 + Math.random() * 0.55, phase: Math.random() * Math.PI * 2 };
worldGroup.add(p);
cuteParticles.push(p);
}
}
function createHollowKnightShrine(x, z) {
const shrineGroup = new THREE.Group();
shrineGroup.position.set(x, 0, z);
const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x141923, roughness: 0.8, metalness: 0.25 });
const carvedStoneMat = new THREE.MeshStandardMaterial({ color: 0x222b3a, roughness: 0.65, metalness: 0.3 });
const glowBlueMat = new THREE.MeshBasicMaterial({ color: 0x5ce1ff });
const soulAuraMat = new THREE.MeshBasicMaterial({ color: 0x1CAAD9, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
const maskMat = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.22, metalness: 0.05 });
const voidBlackMat = new THREE.MeshStandardMaterial({ color: 0x040507, roughness: 0.9, metalness: 0.1 });
const cloakOuterMat = new THREE.MeshStandardMaterial({ color: 0x2a364b, roughness: 0.75, side: THREE.DoubleSide });
const cloakInnerMat = new THREE.MeshStandardMaterial({ color: 0x18202c, roughness: 0.85, side: THREE.DoubleSide });
const pureNailMat = new THREE.MeshStandardMaterial({ color: 0xd0dce5, roughness: 0.18, metalness: 0.92 });
const nailDarkMat = new THREE.MeshStandardMaterial({ color: 0x37474f, roughness: 0.4, metalness: 0.8 });
const step1 = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 0.28, 24), darkStoneMat);
step1.position.y = 0.14; step1.castShadow = true; shrineGroup.add(step1);
const step2 = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.32, 24), carvedStoneMat);
step2.position.y = 0.44; step2.castShadow = true; shrineGroup.add(step2);
const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.12, 1.05, 20), darkStoneMat);
pillar.position.y = 1.12; pillar.castShadow = true; shrineGroup.add(pillar);
[-1.35, 1.35].forEach((px) => {
const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 3.2, 12), carvedStoneMat);
post.position.set(px, 1.8, -0.35); post.castShadow = true; shrineGroup.add(post);
const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), glowBlueMat);
lantern.position.set(px, 3.5, -0.35); shrineGroup.add(lantern);
const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 8, 1, true), darkStoneMat);
cage.position.set(px, 3.5, -0.35); shrineGroup.add(cage);
});
const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.035, 12, 36), glowBlueMat);
runeRing.rotation.x = Math.PI / 2; runeRing.position.y = 1.66; shrineGroup.add(runeRing);
const innerSeal = new THREE.Mesh(new THREE.CircleGeometry(0.92, 24), soulAuraMat);
innerSeal.rotation.x = -Math.PI / 2; innerSeal.position.y = 1.665; shrineGroup.add(innerSeal);
const knightPivot = new THREE.Group();
knightPivot.position.set(0, 1.72, 0);
shrineGroup.add(knightPivot);
const torsoVoid = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.72, 14), voidBlackMat);
torsoVoid.position.y = 0.68; knightPivot.add(torsoVoid);
const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.035, 0.48, 10), voidBlackMat);
legL.position.set(-0.11, 0.24, 0.02); legL.rotation.z = 0.05; knightPivot.add(legL);
const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.035, 0.48, 10), voidBlackMat);
legR.position.set(0.11, 0.24, -0.02); legR.rotation.z = -0.05; knightPivot.add(legR);
const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.08, 12, 24), cloakOuterMat);
collar.rotation.x = Math.PI / 2; collar.position.y = 0.98; knightPivot.add(collar);
const cloakFolds = 9;
for (let i = 0; i < cloakFolds; i++) {
const angle = (i / cloakFolds) * Math.PI * 2;
const foldGroup = new THREE.Group();
foldGroup.position.set(0, 0.98, 0);
foldGroup.rotation.y = angle;
const foldCurve = new THREE.CatmullRomCurve3([
new THREE.Vector3(0, 0, 0.20),
new THREE.Vector3(0, -0.32, 0.30),
new THREE.Vector3((i % 2 === 0 ? 0.04 : -0.04), -0.68, 0.38)
]);
const foldGeo = new THREE.TubeGeometry(foldCurve, 12, 0.085, 6, false);
foldGeo.scale(1.45, 1.0, 0.35);
const foldMesh = new THREE.Mesh(foldGeo, i % 2 === 0 ? cloakOuterMat : cloakInnerMat);
foldMesh.castShadow = true;
foldGroup.add(foldMesh);
knightPivot.add(foldGroup);
}
const headGroup = new THREE.Group();
headGroup.position.set(0, 1.38, 0);
knightPivot.add(headGroup);
const skullMain = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 24), maskMat);
skullMain.scale.set(1.06, 0.96, 0.90);
skullMain.castShadow = true;
headGroup.add(skullMain);
const jawMask = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.29, 0.36, 24), maskMat);
jawMask.scale.set(1.04, 1.0, 0.86);
jawMask.position.y = -0.14;
headGroup.add(jawMask);
[-1, 1].forEach((side) => {
const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 16), voidBlackMat);
eyeSocket.scale.set(0.88, 1.32, 0.45);
eyeSocket.position.set(side * 0.165, -0.04, 0.335);
eyeSocket.rotation.y = side * 0.22;
eyeSocket.rotation.z = -side * 0.08;
headGroup.add(eyeSocket);
});
[-1, 1].forEach((side) => {
const hornCurve = new THREE.CatmullRomCurve3([
new THREE.Vector3(side * 0.18, 0.24, 0.0),
new THREE.Vector3(side * 0.36, 0.52, -0.02),
new THREE.Vector3(side * 0.42, 0.86, -0.04),
new THREE.Vector3(side * 0.31, 1.16, -0.02),
new THREE.Vector3(side * 0.16, 1.34, 0.0)
]);
const points = hornCurve.getPoints(18);
for (let p = 0; p < points.length - 1; p++) {
const p1 = points[p];
const p2 = points[p + 1];
const t1 = p / (points.length - 1);
const t2 = (p + 1) / (points.length - 1);
const r1 = 0.095 * (1 - t1 * 0.72);
const r2 = 0.095 * (1 - t2 * 0.72);
const segLen = p1.distanceTo(p2);
const segMesh = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, segLen + 0.015, 12), maskMat);
segMesh.position.copy(p1).lerp(p2, 0.5);
segMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
segMesh.castShadow = true;
headGroup.add(segMesh);
}
const innerProng = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.24, 10), maskMat);
innerProng.position.set(side * 0.25, 1.05, -0.02);
innerProng.rotation.z = side * 0.55;
headGroup.add(innerProng);
});
const nailGroup = new THREE.Group();
nailGroup.position.set(0.42, 0.75, 0.18);
nailGroup.rotation.set(0.15, -0.2, -0.28);
knightPivot.add(nailGroup);
const bladeUpper = new THREE.Mesh(new THREE.ConeGeometry(0.095, 1.15, 4), pureNailMat);
bladeUpper.scale.set(1.0, 1.0, 0.35);
bladeUpper.position.y = 0.35;
bladeUpper.castShadow = true;
nailGroup.add(bladeUpper);
const runeLine = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.85, 0.075), glowBlueMat);
runeLine.position.y = 0.22;
nailGroup.add(runeLine);
const crossGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.07, 8), nailDarkMat);
crossGuard.scale.set(1.2, 1.0, 0.6);
crossGuard.position.y = -0.22;
nailGroup.add(crossGuard);
const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.28, 10), nailDarkMat);
hilt.position.y = -0.38;
nailGroup.add(hilt);
const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), pureNailMat);
pommel.position.y = -0.53;
nailGroup.add(pommel);
const soulOrbs = new THREE.Group();
for (let o = 0; o < 5; o++) {
const orb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), glowBlueMat);
const oa = (o / 5) * Math.PI * 2;
orb.position.set(Math.cos(oa) * 0.85, 0.6 + (o % 3) * 0.45, Math.sin(oa) * 0.85);
soulOrbs.add(orb);
}
knightPivot.add(soulOrbs);
const soulLight = new THREE.PointLight(0x1CAAD9, 1.85, 15);
soulLight.position.set(0, 3.4, 0.8);
shrineGroup.add(soulLight);
const hitBox = new THREE.Mesh(new THREE.BoxGeometry(3.0, 4.4, 3.0), new THREE.MeshBasicMaterial({ visible: false }));
hitBox.position.set(x, 2.2, z);
hitBox.userData = {
isHollowKnightShrine: true,
interactMsg: "🗡️ Inspecionar Relíquia: Hollow Knight (Sketchfab 3D) [E]"
};
interactables.push(hitBox);
worldGroup.add(hitBox);
shrineGroup.userData = { isHKShrine: true, knightPivot, runeRing, soulOrbs };
animatedEntities.push(shrineGroup);
worldGroup.add(shrineGroup);
}
function createWallCrawlerBoss(startX, startZ) {
const root = new THREE.Group();
root.position.set(startX, 0, startZ);
root.scale.set(1.38, 1.38, 1.38);
const carapaceMat = new THREE.MeshStandardMaterial({
map: texMonsterSkin,
bumpMap: texMonsterSkin,
bumpScale: 0.08,
color: 0x1a080c,
roughness: 0.38,
metalness: 0.45
});
const fleshMat = new THREE.MeshStandardMaterial({
map: texMonsterSkin,
color: 0x420b14,
roughness: 0.5,
metalness: 0.25
});
const boneMat = new THREE.MeshStandardMaterial({
color: 0xc2b29f,
roughness: 0.4,
metalness: 0.15
});
const clawMat = new THREE.MeshStandardMaterial({
color: 0x050203,
roughness: 0.18,
metalness: 0.88
});
const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
const paleEyeMat = new THREE.MeshBasicMaterial({ color: 0xffaa88 });
const monsterAura = new THREE.PointLight(0xff0900, 2.6, 28);
monsterAura.position.set(0, 3.6, 1.2);
root.add(monsterAura);
const bodyPivot = new THREE.Group();
bodyPivot.position.set(0, 3.25, 0);
root.add(bodyPivot);
const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.82, 20, 18), carapaceMat);
thorax.scale.set(1.22, 0.95, 1.65);
thorax.castShadow = true;
bodyPivot.add(thorax);
for (let r = -2; r <= 2; r++) {
const ribCage = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.055, 8, 20, Math.PI * 1.35), boneMat);
ribCage.position.set(0, -0.05, r * 0.34);
ribCage.rotation.x = 0.25;
ribCage.rotation.z = Math.PI * 0.32;
bodyPivot.add(ribCage);
}
for (let s = 0; s < 7; s++) {
const spineSpike = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.85, 8), clawMat);
spineSpike.position.set((s % 2 === 0 ? -0.08 : 0.08), 0.72, -0.8 + s * 0.28);
spineSpike.rotation.x = -0.55;
bodyPivot.add(spineSpike);
}
const abdomenPivot = new THREE.Group();
abdomenPivot.position.set(0, 0.25, -1.15);
bodyPivot.add(abdomenPivot);
const abdomen = new THREE.Mesh(new THREE.SphereGeometry(1.05, 22, 20), carapaceMat);
abdomen.scale.set(1.15, 1.05, 1.55);
abdomen.position.set(0, 0.22, -0.95);
abdomen.castShadow = true;
abdomenPivot.add(abdomen);
[[-0.55, 0.55, -0.8, -0.5], [0.55, 0.45, -1.1, 0.5], [0, 0.85, -1.35, 0]].forEach(([mx, my, mz, ry]) => {
const trappedFace = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), boneMat);
trappedFace.scale.set(0.85, 1.15, 0.6);
trappedFace.position.set(mx, my, mz);
trappedFace.rotation.y = ry;
const hollowMouth = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), clawMat);
hollowMouth.scale.set(0.8, 1.4, 0.5);
hollowMouth.position.set(0, -0.08, 0.22);
trappedFace.add(hollowMouth);
abdomenPivot.add(trappedFace);
});
const neckPivot = new THREE.Group();
neckPivot.position.set(0, -0.12, 1.05);
bodyPivot.add(neckPivot);
const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.95, 14), fleshMat);
neckMesh.rotation.x = Math.PI / 2 + 0.28;
neckMesh.position.set(0, -0.12, 0.38);
neckPivot.add(neckMesh);
const headPivot = new THREE.Group();
headPivot.position.set(0, -0.26, 0.82);
neckPivot.add(headPivot);
const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.58, 18, 18), carapaceMat);
cranium.scale.set(1.08, 0.95, 1.35);
cranium.castShadow = true;
headPivot.add(cranium);
const eyeCluster = [
[-0.18, 0.12, 0.62, 0.075, true], [0.18, 0.12, 0.62, 0.075, true],
[-0.34, 0.22, 0.50, 0.058, true], [0.34, 0.22, 0.50, 0.058, true],
[-0.10, 0.30, 0.58, 0.048, false], [0.10, 0.30, 0.58, 0.048, false],
[-0.44, 0.05, 0.42, 0.052, true], [0.44, 0.05, 0.42, 0.052, true],
[-0.24, 0.38, 0.46, 0.040, false], [0.24, 0.38, 0.46, 0.040, false],
[0.0, 0.22, 0.65, 0.062, true]
];
eyeCluster.forEach(([ex, ey, ez, er, isRed]) => {
const eye = new THREE.Mesh(new THREE.SphereGeometry(er, 10, 10), isRed ? eyeGlowMat : paleEyeMat);
eye.position.set(ex, ey, ez);
headPivot.add(eye);
});
const lowerJaw = new THREE.Group();
lowerJaw.position.set(0, -0.22, 0.18);
headPivot.add(lowerJaw);
const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.78), fleshMat);
jawMesh.position.set(0, -0.08, 0.28);
lowerJaw.add(jawMesh);
for (let t = -4; t <= 4; t++) {
const fangU = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.26, 6), boneMat);
fangU.rotation.x = Math.PI - 0.15;
fangU.position.set(t * 0.068, -0.22, 0.58 - Math.abs(t) * 0.03);
headPivot.add(fangU);
const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.24, 6), boneMat);
fangL.rotation.x = 0.2;
fangL.position.set(t * 0.062, 0.09, 0.55 - Math.abs(t) * 0.03);
lowerJaw.add(fangL);
}
const leftMandible = new THREE.Group();
leftMandible.position.set(-0.42, -0.1, 0.42);
const mandMeshL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 8), clawMat);
mandMeshL.rotation.x = Math.PI / 2;
mandMeshL.rotation.z = -0.38;
mandMeshL.position.set(-0.12, 0, 0.32);
leftMandible.add(mandMeshL);
headPivot.add(leftMandible);
const rightMandible = new THREE.Group();
rightMandible.position.set(0.42, -0.1, 0.42);
const mandMeshR = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 8), clawMat);
mandMeshR.rotation.x = Math.PI / 2;
mandMeshR.rotation.z = 0.38;
mandMeshR.position.set(0.12, 0, 0.32);
rightMandible.add(mandMeshR);
headPivot.add(rightMandible);
function createWallGrippingLimb(sideSign, zOffset, yOffset, limbIndex) {
const shoulderPivot = new THREE.Group();
shoulderPivot.position.set(sideSign * 0.65, yOffset, zOffset);
bodyPivot.add(shoulderPivot);
const shoulderSocket = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), fleshMat);
shoulderPivot.add(shoulderSocket);
const upperLen = 2.65;
const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, upperLen, 10), carapaceMat);
upperArm.rotation.z = -sideSign * (Math.PI / 2 - 0.42);
upperArm.position.set(sideSign * (upperLen * 0.44), 0.52, 0);
upperArm.castShadow = true;
shoulderPivot.add(upperArm);
const elbowPivot = new THREE.Group();
elbowPivot.position.set(sideSign * (upperLen * 0.88), 1.02, 0);
shoulderPivot.add(elbowPivot);
const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), fleshMat);
elbowPivot.add(elbowJoint);
const elbowSpike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 6), clawMat);
elbowSpike.position.set(0, 0.32, -0.08);
elbowPivot.add(elbowSpike);
const foreLen = 2.85;
const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.055, foreLen, 10), carapaceMat);
foreArm.rotation.z = -sideSign * (Math.PI / 2 + 0.38);
foreArm.position.set(sideSign * (foreLen * 0.43), -0.52, 0.14);
foreArm.castShadow = true;
elbowPivot.add(foreArm);
const clawPivot = new THREE.Group();
clawPivot.position.set(sideSign * (foreLen * 0.86), -1.02, 0.24);
elbowPivot.add(clawPivot);
const palm = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), fleshMat);
clawPivot.add(palm);
[-0.22, 0, 0.22].forEach((fz, idx) => {
const talon = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.68, 6), clawMat);
talon.rotation.z = -sideSign * (Math.PI / 2 + 0.52);
talon.position.set(sideSign * 0.24, (idx - 1) * 0.1, fz);
clawPivot.add(talon);
});
return { shoulderPivot, elbowPivot, clawPivot, sideSign, limbIndex, baseZ: zOffset };
}
const limbs = [
createWallGrippingLimb(-1, 0.75, 0.08, 0),
createWallGrippingLimb(1, 0.75, 0.08, 1),
createWallGrippingLimb(-1, 0.25, 0.26, 2),
createWallGrippingLimb(1, 0.25, 0.26, 3),
createWallGrippingLimb(-1, -0.30, 0.22, 4),
createWallGrippingLimb(1, -0.30, 0.22, 5),
createWallGrippingLimb(-1, -0.85, 0.05, 6),
createWallGrippingLimb(1, -0.85, 0.05, 7)
];
root.userData = {
isWallBoss: true,
bodyPivot,
abdomenPivot,
neckPivot,
headPivot,
lowerJaw,
leftMandible,
rightMandible,
limbs,
monsterAura,
stepPhase: 0,
lastStepTrig: 0,
speed: 7.65,
isJumpscaring: false
};
worldGroup.add(root);
return root;
}
function triggerPhase25BossCutscene() {
if (!activeWallBoss) return;
GameState.inCutscene = true;
AudioSys.setBossMusic();
activeWallBoss.position.set(0, 4.2, 26.8);
activeWallBoss.rotation.y = Math.PI;
bossCutsceneData = {
active: true,
timer: 0,
duration: 4.8,
roared: false,
lightsBlackout: false
};
DialogSys.play([
"⚠️ AS LUZES ESTÃO MORRENDO... ALGO COLOSSAL DESCEU PELO TETO!",
"MODO HARD (FASE 25): Corra sem hesitar! Corredor normal = FRENTE | Anomalia = PORTAS DOS LADOS!"
]);
}
function updatePhase25BossCutscene(dt, time) {
if (!bossCutsceneData || !bossCutsceneData.active || !activeWallBoss) return;
bossCutsceneData.timer += dt;
const t = bossCutsceneData.timer;
const b = activeWallBoss.userData;
if (!bossCutsceneData.lightsBlackout) {
bossCutsceneData.lightsBlackout = true;
corridorLights.forEach(cl => {
cl.light.color.setHex(0xff1100);
cl.baseIntensity = 0.55;
});
}
if (t < 1.3) {
Player.yaw = THREE.MathUtils.lerp(Player.yaw, Math.PI, dt * 8.0);
Player.pitch = THREE.MathUtils.lerp(Player.pitch, 0.28, dt * 6.5);
activeWallBoss.position.y = THREE.MathUtils.lerp(activeWallBoss.position.y, 0.0, dt * 5.2);
activeWallBoss.position.z = THREE.MathUtils.lerp(activeWallBoss.position.z, 22.8, dt * 4.0);
camera.fov = THREE.MathUtils.lerp(camera.fov, 88, dt * 5);
camera.updateProjectionMatrix();
}
else if (t < 3.6) {
Player.yaw = THREE.MathUtils.lerp(Player.yaw, Math.PI, dt * 10);
Player.pitch = THREE.MathUtils.lerp(Player.pitch, 0.14, dt * 8);
camera.fov = THREE.MathUtils.lerp(camera.fov, 60, dt * 6);
camera.updateProjectionMatrix();
activeWallBoss.position.z = THREE.MathUtils.lerp(activeWallBoss.position.z, 20.5, dt * 2.2);
if (!bossCutsceneData.roared) {
bossCutsceneData.roared = true;
AudioSys.playBossScreech();
flashRed();
}
b.lowerJaw.rotation.x = 0.78 + Math.sin(time * 32) * 0.18;
b.leftMandible.rotation.y = -0.88;
b.rightMandible.rotation.y = 0.88;
camera.position.x = (Math.random() - 0.5) * 0.28;
camera.position.y = (Math.random() - 0.5) * 0.28;
}
else if (t < bossCutsceneData.duration) {
Player.yaw = THREE.MathUtils.lerp(Player.yaw, 0, dt * 9.5);
Player.pitch = THREE.MathUtils.lerp(Player.pitch, 0, dt * 9.5);
camera.fov = THREE.MathUtils.lerp(camera.fov, 75, dt * 8);
camera.updateProjectionMatrix();
} else {
Player.yaw = 0;
Player.pitch = 0;
camera.fov = 75;
camera.updateProjectionMatrix();
bossCutsceneData.active = false;
GameState.inCutscene = false;
}
b.limbs.forEach((limb, idx) => {
const wave = Math.sin(time * 15 + idx * 0.9);
limb.shoulderPivot.rotation.y = limb.sideSign * wave * 0.55;
limb.elbowPivot.rotation.z = -limb.sideSign * (0.28 + Math.abs(wave) * 0.2);
});
}
function createFlea(x, z, scale = 1, isFinal = false) {
if(GameState.isCuteMode) {
const cuteGroup = new THREE.Group();
cuteGroup.position.set(x, 0, z);
cuteGroup.scale.set(scale, scale, scale);
const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffcce6, roughness: 0.35 });
const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
const bowMat = new THREE.MeshStandardMaterial({ color: 0xff2e88, roughness: 0.25 });
const blushMat = new THREE.MeshBasicMaterial({ color: 0xff6bb5 });
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2b1020 });
const base = new THREE.Mesh(new THREE.SphereGeometry(1.05, 20, 20), bodyMat);
base.scale.set(1.1, 0.95, 1.0); base.position.y = 1.05; base.castShadow = true; cuteGroup.add(base);
const tummy = new THREE.Mesh(new THREE.SphereGeometry(0.78, 16, 16), whiteMat);
tummy.position.set(0, 1.0, 0.42); tummy.scale.set(0.9, 0.85, 0.5); cuteGroup.add(tummy);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.92, 20, 20), bodyMat);
head.position.y = 2.38; head.castShadow = true; cuteGroup.add(head);
const earL = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), bodyMat);
earL.scale.set(0.8, 1.8, 0.6); earL.position.set(-0.52, 3.35, 0); earL.rotation.z = 0.25;
const earR = earL.clone(); earR.position.x = 0.52; earR.rotation.z = -0.25;
cuteGroup.add(earL, earR);
const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), bowMat);
bowCenter.position.set(0, 3.2, 0.55);
const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.45, 10), bowMat);
bowL.rotation.z = Math.PI / 2; bowL.position.set(-0.24, 3.2, 0.55);
const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.45, 10), bowMat);
bowR.rotation.z = -Math.PI / 2; bowR.position.set(0.24, 3.2, 0.55);
cuteGroup.add(bowCenter, bowL, bowR);
const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), eyeMat);
eyeL.position.set(-0.34, 2.48, 0.82);
const shineL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), whiteMat);
shineL.position.set(-0.30, 2.53, 0.93);
const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), eyeMat);
eyeR.position.set(0.34, 2.48, 0.82);
const shineR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), whiteMat);
shineR.position.set(0.38, 2.53, 0.93);
cuteGroup.add(eyeL, shineL, eyeR, shineR);
const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), blushMat);
cheekL.scale.set(1.2, 0.65, 0.4); cheekL.position.set(-0.54, 2.3, 0.76);
const cheekR = cheekL.clone(); cheekR.position.x = 0.54;
cuteGroup.add(cheekL, cheekR);
const floatingHeart = createCuteHeart3D(0.36, 0xff4fa3);
floatingHeart.position.set(0, 4.1, 0);
cuteGroup.add(floatingHeart);
cuteGroup.userData = { isFlea: true, isCuteEntity: true, floatingHeart: floatingHeart, interactMsg: "♡ Entidade Fofa ♡", mesh: cuteGroup, baseScale: scale, isFinal: isFinal };
if(!isFinal) {
const hitBox = new THREE.Mesh(new THREE.BoxGeometry(3*scale,3.8*scale,3*scale), new THREE.MeshBasicMaterial({visible:false}));
hitBox.position.set(x, 1.9 * scale, z);
hitBox.userData = cuteGroup.userData;
interactables.push(hitBox);
worldGroup.add(hitBox);
}
animatedEntities.push(cuteGroup);
worldGroup.add(cuteGroup);
return cuteGroup;
}
const entityGroup = new THREE.Group();
entityGroup.position.set(x, isFinal ? -2 : 1 * scale, z);
entityGroup.scale.set(scale, scale, scale);
const ghostGlitchMaterial = new THREE.ShaderMaterial({
uniforms: { time: { value: 0 } },
vertexShader: `
uniform float time;
void main() {
vec3 newPosition = position;
newPosition.x += sin(time * 10.0 + position.y * 5.0) * 0.03;
newPosition.z += cos(time * 8.0 + position.x * 5.0) * 0.03;
gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
}
`,
fragmentShader: `
uniform float time;
void main() {
float scanline = sin(gl_FragCoord.y * 0.5 + time * 15.0) * 0.15;
vec3 color = vec3(0.15, 0.0, 0.02) + scanline;
gl_FragColor = vec4(color, 0.28); 
}
`,
transparent: true, depthWrite: false, side: THREE.DoubleSide
});
const mesh_1 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), ghostGlitchMaterial);
mesh_1.position.set(0.000, 0.250, 0.000); mesh_1.scale.set(3.200, 0.550, 2.600); entityGroup.add(mesh_1);
const mesh_2 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), ghostGlitchMaterial);
mesh_2.position.set(0.000, 1.950, 0.000); mesh_2.scale.set(1.850, 2.650, 1.450); entityGroup.add(mesh_2);
const mesh_3 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 12), ghostGlitchMaterial);
mesh_3.position.set(0.000, 3.250, 0.050); mesh_3.scale.set(0.800, 0.140, 0.650); entityGroup.add(mesh_3);
const mesh_4 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 12), ghostGlitchMaterial);
mesh_4.position.set(0.000, 3.650, 0.050); mesh_4.scale.set(0.120, 0.700, 0.120); entityGroup.add(mesh_4);
const mesh_5 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 12), ghostGlitchMaterial);
mesh_5.position.set(-0.320, 3.550, 0.050); mesh_5.rotation.set(0.000, 0.000, 0.350); mesh_5.scale.set(0.100, 0.600, 0.100); entityGroup.add(mesh_5);
const mesh_6 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 12), ghostGlitchMaterial);
mesh_6.position.set(0.320, 3.550, 0.050); mesh_6.rotation.set(0.000, 0.000, -0.350); mesh_6.scale.set(0.100, 0.600, 0.100); entityGroup.add(mesh_6);
const mesh_7 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 12), ghostGlitchMaterial);
mesh_7.position.set(-0.440, 3.820, 0.050); mesh_7.scale.set(0.150, 0.150, 0.150); entityGroup.add(mesh_7);
const mesh_8 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 12), ghostGlitchMaterial);
mesh_8.position.set(0.440, 3.820, 0.050); mesh_8.scale.set(0.150, 0.150, 0.150); entityGroup.add(mesh_8);
const mesh_eye = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 12), ghostGlitchMaterial);
mesh_eye.position.set(0.000, 2.650, 0.760); mesh_eye.scale.set(0.380, 0.180, 0.120); entityGroup.add(mesh_eye);
entityGroup.userData = { isFlea: true, interactMsg: "Assinar Pacto com a Entidade (Obrigatório)", mesh: entityGroup, baseScale: scale, isFinal: isFinal, glitchMat: ghostGlitchMaterial };
if(isFinal) { const auraLight = new THREE.PointLight(0xff0000, 2, 40); auraLight.position.set(0, 5, 0); entityGroup.add(auraLight); }
if(!isFinal) { const hitBox = new THREE.Mesh(new THREE.BoxGeometry(3*scale,3.5*scale,3*scale), new THREE.MeshBasicMaterial({visible:false})); hitBox.position.copy(entityGroup.position); hitBox.userData = entityGroup.userData; interactables.push(hitBox); worldGroup.add(hitBox); }
animatedEntities.push(entityGroup); worldGroup.add(entityGroup);
return entityGroup;
}
function createLoreNote(x, y, z, phaseIdx) {
const noteGroup = new THREE.Group();
noteGroup.position.set(x, y, z);
const paperMat = new THREE.MeshBasicMaterial({color: 0xe6dcc8, side: THREE.DoubleSide});
const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.7), paperMat);
paper.rotation.x = -Math.PI / 2;
paper.rotation.z = 0.35;
noteGroup.add(paper);
const noteLight = new THREE.PointLight(0xffeedd, 0.4, 4);
noteLight.position.set(0, 0.3, 0);
noteGroup.add(noteLight);
const noteData = LORE_NOTES[(phaseIdx - 1) % LORE_NOTES.length];
const hitBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshBasicMaterial({visible: false}));
hitBox.position.copy(noteGroup.position);
hitBox.userData = { isLoreNote: true, interactMsg: "Ler Bilhete [E]", loreTitle: noteData.title, loreText: noteData.text };
interactables.push(hitBox);
worldGroup.add(hitBox);
worldGroup.add(noteGroup);
}
function createDetailedDoor(zPos, rotY, exitType, customMsg = "Abrir Porta", xPos = 0, isHardSideDoor = false) {
const doorGroup = new THREE.Group();
doorGroup.position.set(xPos, 0, zPos);
doorGroup.rotation.y = rotY;
const isCute = GameState.isCuteMode;
const frameColor = isHardSideDoor ? 0x3b1508 : (isCute ? 0xffffff : 0x120b07);
const frameMat = new THREE.MeshStandardMaterial({color: frameColor, roughness: isCute ? 0.35 : 0.8});
const leafMat = isCute
? new THREE.MeshStandardMaterial({color: 0xff9ed2, roughness: 0.35})
: (isHardSideDoor ? new THREE.MeshStandardMaterial({map: texWood, color: 0x8a3b1b, roughness: 0.65}) : matDoor);
const brassMat = new THREE.MeshStandardMaterial({color: isCute ? 0xffe066 : 0xb5943b, roughness: 0.25, metalness: 0.85});
const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 6.7, 0.35), frameMat); frameL.position.set(-1.85, 3.35, 0); doorGroup.add(frameL);
const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.25, 6.7, 0.35), frameMat); frameR.position.set(1.85, 3.35, 0); doorGroup.add(frameR);
const frameT = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.25, 0.35), frameMat); frameT.position.set(0, 6.6, 0); doorGroup.add(frameT);
const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(3.5, 6.5, 0.14), leafMat);
doorLeaf.position.set(0, 3.25, 0);
doorLeaf.castShadow = true; doorLeaf.receiveShadow = true;
doorLeaf.userData = { isDoor: true, exit: exitType, interactMsg: customMsg };
interactables.push(doorLeaf);
doorGroup.add(doorLeaf);
const panelGeo = new THREE.BoxGeometry(1.2, 2.2, 0.18);
[[-0.8, 4.7], [0.8, 4.7], [-0.8, 1.8], [0.8, 1.8]].forEach(([px, py]) => {
const p = new THREE.Mesh(panelGeo, frameMat);
p.position.set(px, py, 0); doorGroup.add(p);
});
if(isHardSideDoor) {
const sideBeacon = new THREE.PointLight(0xff8800, 0.85, 11);
sideBeacon.position.set(0, 6.8, 0.8);
doorGroup.add(sideBeacon);
const signLamp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.2), new THREE.MeshBasicMaterial({color: 0xff7700}));
signLamp.position.set(0, 6.9, 0.25);
doorGroup.add(signLamp);
}
if(isCute) {
const doorHeart = createCuteHeart3D(0.5, 0xffffff);
doorHeart.position.set(0, 4.2, 0.14);
doorGroup.add(doorHeart);
}
const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), brassMat);
knob.position.set(1.4, 3.1, 0.16); doorGroup.add(knob);
const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.04), brassMat);
plate.position.set(1.4, 3.1, 0.08); doorGroup.add(plate);
const hintGroup = new THREE.Group();
const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.58, side: THREE.DoubleSide });
const redOverlay = new THREE.Mesh(new THREE.BoxGeometry(3.85, 6.8, 0.32), redGlowMat);
redOverlay.position.set(0, 3.35, 0);
hintGroup.add(redOverlay);
const redBeacon = new THREE.PointLight(0xff0000, 3.2, 16);
redBeacon.position.set(0, 4.0, 1.2);
hintGroup.add(redBeacon);
hintGroup.visible = false;
doorGroup.add(hintGroup);
doorHintVisuals.push({ exitType: exitType, hintGroup: hintGroup, doorLeaf: doorLeaf });
worldGroup.add(doorGroup);
}
function createHardModeSideExits(zPos) {
if(!GameState.isHardMode) return;
const halfW = LevelConfig.corridorWidth / 2;
createDetailedDoor(
zPos,
Math.PI / 2,
'side',
"⬅️ Virar para Saída Lateral Esquerda (Anomalia) [E]",
-halfW + 0.12,
true
);
createDetailedDoor(
zPos,
-Math.PI / 2,
'side',
"➡️ Virar para Saída Lateral Direita (Anomalia) [E]",
halfW - 0.12,
true
);
}
function createIronGate(zPos, rotY, exitType) {
const gateGroup = new THREE.Group();
gateGroup.position.set(0, 0, zPos);
gateGroup.rotation.y = rotY;
const isCute = GameState.isCuteMode;
const rustMat = new THREE.MeshStandardMaterial({color: isCute ? 0xffffff : 0x1e1815, roughness: isCute ? 0.3 : 0.6, metalness: isCute ? 0.2 : 0.7});
const brickMat = new THREE.MeshStandardMaterial({map: isCute ? null : texWall, color: isCute ? 0xffb3d9 : 0x2b221e, roughness: isCute ? 0.45 : 0.9});
const colL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.5, 1.4), brickMat); colL.position.set(-2.6, 3.75, 0); colL.castShadow = true; gateGroup.add(colL);
const colR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.5, 1.4), brickMat); colR.position.set(2.6, 3.75, 0); colR.castShadow = true; gateGroup.add(colR);
const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(3.5, 6.5, 0.8), brickMat); sideWallL.position.set(-4.8, 3.25, 0); gateGroup.add(sideWallL);
const sideWallR = new THREE.Mesh(new THREE.BoxGeometry(3.5, 6.5, 0.8), brickMat); sideWallR.position.set(4.8, 3.25, 0); gateGroup.add(sideWallR);
for(let x = -1.75; x <= 1.75; x += 0.35) {
const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 6.5, 8), rustMat);
bar.position.set(x, 3.25, 0); gateGroup.add(bar);
}
const crossBar1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.15, 0.15), rustMat); crossBar1.position.set(0, 5.5, 0); gateGroup.add(crossBar1);
const crossBar2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.15, 0.15), rustMat); crossBar2.position.set(0, 1.5, 0); gateGroup.add(crossBar2);
if(isCute) {
const gateHeart = createCuteHeart3D(0.65, 0xff4fa3);
gateHeart.position.set(0, 6.2, 0);
gateGroup.add(gateHeart);
}
const hitBox = new THREE.Mesh(new THREE.BoxGeometry(3.8, 6.5, 0.5), new THREE.MeshBasicMaterial({visible: false}));
hitBox.position.set(0, 3.25, 0);
const backMsg = GameState.isHardMode
? "🔒 Portão do Fundo Trancado no Modo HARD (Use as Portas Laterais!)"
: "Voltar pelo Portão de Ferro";
hitBox.userData = { isDoor: true, exit: exitType, interactMsg: exitType === 'front' ? "Atravessar Portão do Quintal" : backMsg };
interactables.push(hitBox);
gateGroup.add(hitBox);
const hintGroup = new THREE.Group();
const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
const redOverlay = new THREE.Mesh(new THREE.BoxGeometry(4.0, 6.7, 0.45), redGlowMat);
redOverlay.position.set(0, 3.25, 0);
hintGroup.add(redOverlay);
const redBeacon = new THREE.PointLight(0xff0000, 3.2, 16);
redBeacon.position.set(0, 4.2, 1.2);
hintGroup.add(redBeacon);
hintGroup.visible = false;
gateGroup.add(hintGroup);
doorHintVisuals.push({ exitType: exitType, hintGroup: hintGroup, doorLeaf: null });
worldGroup.add(gateGroup);
}
function createAbandonedHouseFacade(zPos) {
const houseGroup = new THREE.Group();
houseGroup.position.set(0, 0, zPos);
const isCute = GameState.isCuteMode;
const wallMat = new THREE.MeshStandardMaterial({map: isCute ? null : texWood, color: isCute ? 0xffe6f2 : 0x2c221b, roughness: isCute ? 0.5 : 0.9});
const roofMat = new THREE.MeshStandardMaterial({color: isCute ? 0xff73bd : 0x0d0b0a, roughness: isCute ? 0.45 : 0.95});
const frontWall = new THREE.Mesh(new THREE.BoxGeometry(12, 11, 1.2), wallMat);
frontWall.position.set(0, 5.5, -0.6); frontWall.receiveShadow = true; houseGroup.add(frontWall);
const roof = new THREE.Mesh(new THREE.ConeGeometry(9.5, 5, 4), roofMat);
roof.position.set(0, 13.5, -0.6); roof.rotation.y = Math.PI / 4; houseGroup.add(roof);
const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 2.5), roofMat);
porchRoof.position.set(0, 7.2, 0.8); houseGroup.add(porchRoof);
const porchLight = new THREE.PointLight(isCute ? 0xffa8dc : 0xff4422, 1.2, 20);
porchLight.position.set(0, 6.8, 1.2); houseGroup.add(porchLight);
worldGroup.add(houseGroup);
createDetailedDoor(zPos + 0.1, 0, 'front', "Entrar na Casa Abandonada (Corredores)");
}
function createCuteProp(type, x, z) {
const group = new THREE.Group();
group.position.set(x, 0, z);
if(type === 'dead_tree') {
const trunkMat = new THREE.MeshStandardMaterial({ color: 0xc48b78, roughness: 0.6 });
const blossomMat = new THREE.MeshStandardMaterial({ color: 0xff9ed2, roughness: 0.4, emissive: 0xff6bb5, emissiveIntensity: 0.15 });
const blossomLight = new THREE.MeshStandardMaterial({ color: 0xffd6ec, roughness: 0.4 });
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 3.8, 12), trunkMat);
trunk.position.y = 1.9; group.add(trunk);
[[0, 4.3, 0, 1.65], [-1.05, 3.8, 0.5, 1.2], [1.05, 3.9, -0.4, 1.25], [0.3, 5.0, 0.4, 1.15], [-0.5, 4.7, -0.6, 1.2]].forEach(([px, py, pz, r], idx) => {
const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 14), idx % 2 === 0 ? blossomMat : blossomLight);
puff.position.set(px, py, pz); group.add(puff);
});
const h1 = createCuteHeart3D(0.26, 0xff3b93); h1.position.set(-0.9, 2.9, 0.5);
const h2 = createCuteHeart3D(0.26, 0xff3b93); h2.position.set(0.9, 3.0, -0.3);
group.add(h1, h2);
}
else if(type === 'dumpster') {
const boxMat = new THREE.MeshStandardMaterial({ color: 0xffe0f0, roughness: 0.4 });
const ribMat = new THREE.MeshStandardMaterial({ color: 0xff4fa3, roughness: 0.3 });
const box = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), boxMat); box.position.set(0, 0.9, -0.6);
const r1 = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.86, 0.32), ribMat); r1.position.set(0, 0.9, -0.6);
const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.86, 1.86), ribMat); r2.position.set(0, 0.9, -0.6);
const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.52, 1.1, 16), new THREE.MeshStandardMaterial({ color: 0xffb8df, roughness: 0.5 }));
cupBase.position.set(0, 0.55, 1.1);
const frost = new THREE.Mesh(new THREE.SphereGeometry(0.78, 16, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
frost.position.set(0, 1.25, 1.1);
const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), new THREE.MeshStandardMaterial({ color: 0xff2468, roughness: 0.2 }));
cherry.position.set(0, 2.05, 1.1);
group.add(box, r1, r2, cupBase, frost, cherry);
}
else if(type === 'old_well') {
const stoneMat = new THREE.MeshStandardMaterial({ color: 0xfff0f8, roughness: 0.4 });
const waterMat = new THREE.MeshStandardMaterial({ color: 0x8ceeff, roughness: 0.15, emissive: 0x5cd6ff, emissiveIntensity: 0.35 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0xff80c4, roughness: 0.4 });
const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 1.1, 18), stoneMat); ring.position.y = 0.55;
const water = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 1.14, 18), waterMat); water.position.y = 0.56;
const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), stoneMat); p1.position.set(0, 1.8, -1.1);
const p2 = p1.clone(); p2.position.z = 1.1;
const roof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.15, 6), roofMat); roof.position.y = 3.4;
const heart = createCuteHeart3D(0.36, 0xff4fa3); heart.position.set(0, 1.65, 0);
group.add(ring, water, p1, p2, roof, heart);
}
else if(type === 'park_bench') {
const whiteWood = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
const pinkCushion = new THREE.MeshStandardMaterial({ color: 0xff8fcf, roughness: 0.45 });
const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 3.2), pinkCushion); seat.position.y = 1.0;
const back = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1, 3.2), whiteWood); back.position.set(x > 0 ? 0.48 : -0.48, 1.55, 0);
const leg1 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 0.2), whiteWood); leg1.position.set(0, 0.5, -1.3);
const leg2 = leg1.clone(); leg2.position.z = 1.3;
const bunnyMat = new THREE.MeshStandardMaterial({ color: 0xfff0f6, roughness: 0.4 });
const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), bunnyMat); bBody.position.set(0, 1.35, -0.4);
const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), bunnyMat); bHead.position.set(0, 1.75, -0.4);
const ear1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8), bunnyMat); ear1.position.set(-0.1, 2.1, -0.4);
const ear2 = ear1.clone(); ear2.position.x = 0.1;
group.add(seat, back, leg1, leg2, bBody, bHead, ear1, ear2);
}
else if(type === 'street_sign') {
const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 10), new THREE.MeshStandardMaterial({ color: 0xffffff }));
stick.position.y = 1.8;
const candy = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.22, 24), new THREE.MeshStandardMaterial({ color: 0xff6bb5, roughness: 0.25 }));
candy.rotation.z = Math.PI / 2; candy.position.y = 3.9;
const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 20), new THREE.MeshStandardMaterial({ color: 0xffffff }));
inner.rotation.z = Math.PI / 2; inner.position.y = 3.9;
group.add(stick, candy, inner);
}
else if(type === 'swing_set') {
const frameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
const barTop = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 10), frameMat); barTop.rotation.x = Math.PI / 2; barTop.position.y = 3.8;
const legA = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.0, 10), frameMat); legA.position.set(0, 1.9, -1.25);
const legB = legA.clone(); legB.position.z = 1.25;
const pivot = new THREE.Group(); pivot.position.set(0, 3.8, 0);
const ropeMat = new THREE.MeshStandardMaterial({ color: 0xff80c4 });
const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.5, 8), ropeMat); c1.position.set(0, -1.25, -0.4);
const c2 = c1.clone(); c2.position.z = 0.4;
const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 1.05), new THREE.MeshStandardMaterial({ color: 0xffe066 })); seat.position.set(0, -2.5, 0);
const bearMat = new THREE.MeshStandardMaterial({ color: 0xf4a6c8, roughness: 0.5 });
const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), bearMat); bBody.position.set(0, -2.2, 0);
const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), bearMat); bHead.position.set(0, -1.8, 0);
pivot.add(c1, c2, seat, bBody, bHead);
group.add(barTop, legA, legB, pivot);
dynamicAnomalyObjects.swingPivot = pivot;
}
else if(type === 'phone_booth') {
const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff85c2, roughness: 0.35 });
const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff5fa, roughness: 0.4 });
const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 1.5), creamMat); base.position.y = 0.1;
const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.4, 1.4), creamMat); backWall.position.set(x > 0 ? 0.65 : -0.65, 1.8, 0);
const roof = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), pinkMat); roof.scale.set(1.0, 0.6, 1.0); roof.position.y = 3.6;
const heartIn = createCuteHeart3D(0.35, 0xff3b93); heartIn.position.set(0, 2.1, 0);
group.add(base, backWall, roof, heartIn);
}
else if(type === 'table') {
const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
const clothMat = new THREE.MeshStandardMaterial({ color: 0xffb3d9, roughness: 0.45 });
const cakeMat = new THREE.MeshStandardMaterial({ color: 0xfff5fa, roughness: 0.35 });
const top = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.18, 24), whiteMat); top.position.y = 2.0;
const cloth = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.92, 0.28, 24), clothMat); cloth.position.y = 1.94;
const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.48, 2.0, 14), whiteMat); pillar.position.y = 1.0;
const cake1 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.38, 18), cakeMat); cake1.position.set(0, 2.28, 0);
const cake2 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.32, 18), clothMat); cake2.position.set(0, 2.6, 0);
const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshStandardMaterial({ color: 0xff2a6d })); cherry.position.set(0, 2.82, 0);
const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.22, 12), whiteMat); cup1.position.set(0.85, 2.2, 0.4);
const cup2 = cup1.clone(); cup2.position.set(-0.85, 2.2, -0.4);
group.add(top, cloth, pillar, cake1, cake2, cherry, cup1, cup2);
}
else if(type === 'painting') {
const frame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.5, 2.7), new THREE.MeshStandardMaterial({ color: 0xffe082, roughness: 0.3, metalness: 0.25 }));
frame.position.y = 4.5;
const art = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.1, 2.3), new THREE.MeshStandardMaterial({ color: 0xffeef7, roughness: 0.4 }));
art.position.y = 4.5;
const heart = createCuteHeart3D(0.58, 0xff4fa3);
heart.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
heart.position.set(x > 0 ? -0.12 : 0.12, 4.5, 0);
group.add(frame, art, heart);
}
else if(type === 'vent') {
const cloudFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, 2.2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
cloudFrame.position.y = 5.0;
const skyPane = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.4, 1.9), new THREE.MeshBasicMaterial({ color: 0xb8f2ff }));
skyPane.position.y = 5.0;
const sun = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
sun.position.set(x > 0 ? -0.1 : 0.1, 5.2, 0);
group.add(cloudFrame, skyPane, sun);
}
else if(type === 'shelf') {
const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 3.4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }));
shelf.position.y = 4.0; group.add(shelf);
const colors = [0xff80c4, 0x8ceeff, 0xffe066, 0xc9b3ff];
[-1.1, -0.35, 0.4, 1.1].forEach((oz, idx) => {
const plush = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), new THREE.MeshStandardMaterial({ color: colors[idx], roughness: 0.35 }));
plush.position.set(0, 4.35, oz);
const earL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), plush.material); earL.position.set(0, 4.62, oz - 0.14);
const earR = earL.clone(); earR.position.z = oz + 0.14;
group.add(plush, earL, earR);
});
}
else if(type === 'clock') {
const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff73bd, roughness: 0.3 });
const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }));
disc.rotation.z = Math.PI / 2; disc.position.y = 5.4;
const rim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.09, 12, 24), pinkMat);
rim.rotation.y = Math.PI / 2; rim.position.y = 5.4;
const ear1 = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.4, 8), pinkMat); ear1.position.set(0, 6.1, -0.4);
const ear2 = ear1.clone(); ear2.position.z = 0.4;
const heart = createCuteHeart3D(0.22, 0xff4fa3);
heart.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
heart.position.set(x > 0 ? -0.1 : 0.1, 5.4, 0);
group.add(disc, rim, ear1, ear2, heart);
}
worldGroup.add(group);
}
function createProp(type, x, z, anomalyParam = null) {             
if(GameState.isCuteMode) {
createCuteProp(type, x, z);
return;
}
let mesh;             
if(type === 'table') {                 
if(anomalyParam === 'missing') return;                 
mesh = new THREE.Group(); mesh.position.set(x, 2, z);
const mat = new THREE.MeshStandardMaterial({map: texWood, bumpMap: texWood, bumpScale: 0.02, roughness: 0.65});                 
const top = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 2.2), mat); top.castShadow = true; top.receiveShadow = true; mesh.add(top);
const apron = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.25, 1.8), mat); apron.position.y = -0.18; mesh.add(apron);
const legGeo = new THREE.CylinderGeometry(0.12, 0.08, 2, 10); 
[[-1.8,-1,-0.8],[1.8,-1,-0.8],[-1.8,-1,0.8],[1.8,-1,0.8]].forEach(p => { 
const l = new THREE.Mesh(legGeo, mat); l.position.set(...p); l.castShadow = true; mesh.add(l); 
});                 
const book = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.8), new THREE.MeshStandardMaterial({color: 0x3a1212, roughness: 0.8}));
book.position.set(-0.6, 0.17, 0.2); book.rotation.y = 0.4; book.castShadow = true; mesh.add(book);
if(anomalyParam === 'giant') mesh.scale.set(2,2,2);              
}             
if(type === 'painting') {                 
if(anomalyParam === 'missing') return;                 
mesh = new THREE.Group(); mesh.position.set(x, 4.5, z);
const frameMat = new THREE.MeshStandardMaterial({map: texWood, roughness: 0.5, metalness: 0.2});
const frame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.7, 2.7), frameMat); frame.castShadow = true; mesh.add(frame);
const canvasColor = anomalyParam === 'red' ? 0x8b0000 : 0x1c2226;
const artMat = new THREE.MeshStandardMaterial({color: canvasColor, bumpMap: texWall, bumpScale: 0.03, roughness: 0.5});                  
const art = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.3, 2.3), artMat); mesh.add(art);             
}
if(type === 'vent') {
if(anomalyParam === 'missing') return;
const mat = new THREE.MeshStandardMaterial({color: 0x2b2d2f, roughness: 0.4, metalness: 0.7});
mesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 1.5), mat); mesh.position.set(x, 5, z); mesh.castShadow = true;
const stripeMat = new THREE.MeshStandardMaterial({color: 0x080808, roughness: 0.9});
for(let i=-0.5; i<=0.5; i+=0.25) {
const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.3), stripeMat);
stripe.position.set(x > 0 ? -0.04 : 0.04, i, 0); stripe.rotation.z = 0.2; mesh.add(stripe);
}
}
if(type === 'shelf') {
if(anomalyParam === 'missing') return;
const mat = new THREE.MeshStandardMaterial({map: texWood, roughness: 0.75});
mesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 3.2), mat); mesh.position.set(x, 4, z); mesh.castShadow = true; mesh.receiveShadow = true;
const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshStandardMaterial({color: 0x3d352e, roughness: 0.85}));
box.position.set(x > 0 ? -0.15 : 0.15, 0.33, -0.4); box.rotation.y = 0.25; box.castShadow = true; mesh.add(box);
const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 12), new THREE.MeshStandardMaterial({color: 0x2a3b3c, roughness: 0.2, metalness: 0.3}));
jar.position.set(x > 0 ? -0.15 : 0.15, 0.28, 0.6); jar.castShadow = true; mesh.add(jar);
}
if(type === 'clock') {
if(anomalyParam === 'missing') return;
const mat = new THREE.MeshStandardMaterial({color: 0xdcd8cc, roughness: 0.3});
mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.12, 24), mat);
mesh.rotation.z = Math.PI / 2; mesh.position.set(x, 5.5, z); mesh.castShadow = true;
const border = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.07, 12, 24), new THREE.MeshStandardMaterial({color: 0x1a1410, roughness: 0.4, metalness: 0.6}));
border.rotation.x = Math.PI / 2; mesh.add(border);
const pMat = new THREE.MeshBasicMaterial({color: 0x050505});
const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), pMat);
p1.position.set(x > 0 ? -0.07 : 0.07, 0.2, 0); mesh.add(p1);
const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.35, 0.05), pMat);
p2.position.set(x > 0 ? -0.07 : 0.07, 0, 0.15); p2.rotation.x = Math.PI/2; mesh.add(p2);
}
if(type === 'dead_tree') {
if(anomalyParam === 'missing') return;
mesh = new THREE.Group(); mesh.position.set(x, 0, z);
const barkMat = new THREE.MeshStandardMaterial({map: texWood, color: 0x1f1712, roughness: 0.95});
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.55, 5.5, 8), barkMat);
trunk.position.y = 2.75; trunk.castShadow = true; mesh.add(trunk);
const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 3.2, 6), barkMat);
b1.position.set(0.8, 4.8, 0.2); b1.rotation.z = -0.6; b1.castShadow = true; mesh.add(b1);
const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 2.8, 6), barkMat);
b2.position.set(-0.7, 4.4, -0.3); b2.rotation.z = 0.7; b2.castShadow = true; mesh.add(b2);
const b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.12, 2.2, 6), barkMat);
b3.position.set(0.2, 5.6, -0.6); b3.rotation.x = -0.5; b3.castShadow = true; mesh.add(b3);
if(anomalyParam === 'giant') mesh.scale.set(1.85, 1.85, 1.85);
}
if(type === 'park_bench') {
if(anomalyParam === 'missing') return;
mesh = new THREE.Group(); mesh.position.set(x, 0, z);
const woodMat = new THREE.MeshStandardMaterial({map: texWood, roughness: 0.8});
const ironMat = new THREE.MeshStandardMaterial({color: 0x151515, metalness: 0.7, roughness: 0.5});
const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 3.4), woodMat); seat.position.y = 1.0; seat.castShadow = true; mesh.add(seat);
const back = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 3.4), woodMat); back.position.set(-0.48, 1.5, 0); back.castShadow = true; mesh.add(back);
const leg1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.15), ironMat); leg1.position.set(0, 0.5, -1.4); mesh.add(leg1);
const leg2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.15), ironMat); leg2.position.set(0, 0.5, 1.4); mesh.add(leg2);
}
if(type === 'dumpster') {
if(anomalyParam === 'missing') return;
mesh = new THREE.Group(); mesh.position.set(x, 1.25, z);
const dumpMat = new THREE.MeshStandardMaterial({color: anomalyParam === 'red' ? 0x6b0909 : 0x1e2f23, roughness: 0.7, metalness: 0.3});
const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.5, 3.2), dumpMat); body.castShadow = true; body.receiveShadow = true; mesh.add(body);
const lid = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.2, 3.3), new THREE.MeshStandardMaterial({color: 0x111111, roughness: 0.9}));
lid.position.y = 1.3; mesh.add(lid);
}
if(type === 'old_well') {
if(anomalyParam === 'missing') return;
mesh = new THREE.Group(); mesh.position.set(x, 0, z);
const stoneMat = new THREE.MeshStandardMaterial({map: texWall, color: 0x3a3a3d, roughness: 0.95});
const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1.4, 16), stoneMat);
ring.position.y = 0.7; ring.castShadow = true; mesh.add(ring);
const darkHole = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.42, 16), new THREE.MeshBasicMaterial({color: 0x000000}));
darkHole.position.y = 0.71; mesh.add(darkHole);
}
if(type === 'street_sign') {
if(anomalyParam === 'missing') return;
mesh = new THREE.Group(); mesh.position.set(x, 0, z);
const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.5, 8), new THREE.MeshStandardMaterial({color: 0x222222, metalness: 0.8}));
pole.position.y = 2.25; mesh.add(pole);
const board = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 1.2), new THREE.MeshStandardMaterial({color: 0x6e5411, roughness: 0.5}));
board.position.set(0, 4.1, 0); board.rotation.x = Math.PI / 4; mesh.add(board);
}
if(type === 'swing_set') {
mesh = new THREE.Group(); mesh.position.set(x, 0, z);
const metalMat = new THREE.MeshStandardMaterial({color: 0x2a1e17, metalness: 0.7, roughness: 0.6});
const barTop = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), metalMat);
barTop.rotation.x = Math.PI / 2; barTop.position.y = 3.8; mesh.add(barTop);
const legA = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.0, 8), metalMat); legA.position.set(0, 1.9, -1.2); mesh.add(legA);
const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.0, 8), metalMat); legB.position.set(0, 1.9, 1.2); mesh.add(legB);
const pivot = new THREE.Group(); pivot.position.set(0, 3.8, 0);
const chain1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.6, 6), metalMat); chain1.position.set(0, -1.3, -0.35); pivot.add(chain1);
const chain2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.6, 6), metalMat); chain2.position.set(0, -1.3, 0.35); pivot.add(chain2);
const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.9), new THREE.MeshStandardMaterial({map: texWood})); seat.position.set(0, -2.6, 0); pivot.add(seat);
mesh.add(pivot);
if(anomalyParam === 'moving') {
dynamicAnomalyObjects.swingPivot = pivot;
}
}
if(type === 'phone_booth') {
mesh = new THREE.Group(); mesh.position.set(x, 0, z);
const boothMat = new THREE.MeshStandardMaterial({color: 0x2b1515, roughness: 0.6, metalness: 0.4});
const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 1.4), boothMat); base.position.y = 0.1; mesh.add(base);
const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.25, 1.5), boothMat); roof.position.y = 3.6; mesh.add(roof);
const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.4, 1.3), boothMat); backWall.position.set(-0.65, 1.8, 0); mesh.add(backWall);
const pbox = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.6, 0.35), new THREE.MeshStandardMaterial({color: 0x111111})); pbox.position.set(-0.5, 1.9, 0); mesh.add(pbox);
if(anomalyParam === 'ringing') {
const redLight = new THREE.PointLight(0xff0000, 1.5, 14);
redLight.position.set(0, 3.1, 0); mesh.add(redLight);
dynamicAnomalyObjects.phoneLight = redLight;
dynamicAnomalyObjects.phoneTimer = 0;
}
}
if(mesh) worldGroup.add(mesh);         
}
function setupSpecialAnomalies(anomalyType) {
if(anomalyType === 'blood_writing') {
const bloodMat = new THREE.MeshBasicMaterial({
map: texBloodWriting,
transparent: true,
opacity: 0.0,
depthWrite: false
});
const bloodPlane = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 2.8), bloodMat);
bloodPlane.rotation.y = Math.PI / 2;
bloodPlane.position.set(-LevelConfig.corridorWidth/2 + 0.15, 4.2, -18);
worldGroup.add(bloodPlane);
dynamicAnomalyObjects.bloodMat = bloodMat;
}
if(anomalyType === 'delayed_shadow') {
const shadowGroup = new THREE.Group();
const sMat = new THREE.MeshBasicMaterial({color: 0x020000, transparent: true, opacity: 0.88});
const sBody = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 1.7, 10), sMat); sBody.position.y = 0.85;
const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 10), sMat); sHead.position.y = 1.95;
const eyeMat = new THREE.MeshBasicMaterial({color: 0xff0000});
const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat); e1.position.set(-0.1, 1.98, -0.26);
const e2 = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat); e2.position.set(0.1, 1.98, -0.26);
shadowGroup.add(sBody, sHead, e1, e2);
shadowGroup.position.set(0, 0, 19);
worldGroup.add(shadowGroup);
dynamicAnomalyObjects.delayedShadow = shadowGroup;
}
if(anomalyType === 'watching_statue') {
const statueGroup = new THREE.Group();
const stMat = new THREE.MeshStandardMaterial({color: 0x2a2826, roughness: 0.9});
const stBody = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 2.0, 10), stMat); stBody.position.y = 1.0; stBody.castShadow = true;
const stHead = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 12), stMat); stHead.position.y = 2.25; stHead.castShadow = true;
statueGroup.add(stBody, stHead);
statueGroup.position.set(-1.8, 0, -28);
worldGroup.add(statueGroup);
dynamicAnomalyObjects.watchingStatue = statueGroup;
}
}
function triggerCliffEscapeCutscene(forceCoopVisual = false) {
clearLevel();
endCuteMode();
GameState.inCutscene = true;
GameState.isBossChaseActive = false;
document.getElementById('boss-warning').classList.add('hidden');
if (bodyGroup) bodyGroup.visible = false; 
const isCoopCutscene = forceCoopVisual || Multiplayer.isActive || Multiplayer.otherPlayerPos.active;
if (Multiplayer.isActive && Multiplayer.isHost && !forceCoopVisual) {
if (Multiplayer.conn && Multiplayer.conn.open) {
Multiplayer.conn.send({ type: 'cliffCutscene' });
}
}
scene.background = new THREE.Color(0x050206);
scene.fog = new THREE.FogExp2(0x070209, 0.018);
const abyssHemi = new THREE.HemisphereLight(0x3a1025, 0x020004, 0.65);
worldGroup.add(abyssHemi);
const moonLight = new THREE.DirectionalLight(0xff2a44, 1.4);
moonLight.position.set(12, 35, -45);
worldGroup.add(moonLight);
const bloodMoon = new THREE.Mesh(
new THREE.SphereGeometry(7.5, 24, 24),
new THREE.MeshBasicMaterial({ color: 0xaa0818 })
);
bloodMoon.position.set(0, 28, -95);
worldGroup.add(bloodMoon);
const pupilVoid = new THREE.Mesh(
new THREE.SphereGeometry(3.2, 16, 16),
new THREE.MeshBasicMaterial({ color: 0x020002 })
);
pupilVoid.scale.set(0.35, 1.35, 0.5);
pupilVoid.position.set(0, 28, -87.5);
worldGroup.add(pupilVoid);
const rockMat = new THREE.MeshStandardMaterial({
map: texWall,
bumpMap: texWall,
bumpScale: 0.12,
color: 0x1a1518,
roughness: 0.92
});
const cliffLedge = new THREE.Mesh(new THREE.BoxGeometry(11, 40, 34), rockMat);
cliffLedge.position.set(0, -20, 3);
cliffLedge.receiveShadow = true;
worldGroup.add(cliffLedge);
[-3.8, -1.5, 1.2, 3.6].forEach((rx, idx) => {
const crag = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4.5, 7), rockMat);
crag.rotation.x = Math.PI;
crag.position.set(rx, -1.8, -13.8 - (idx % 2) * 0.6);
worldGroup.add(crag);
});
for (let m = 0; m < 10; m++) {
const mono = new THREE.Mesh(new THREE.BoxGeometry(2.5, 18, 2.5), rockMat);
mono.position.set(
(m % 2 === 0 ? -1 : 1) * (12 + (m * 3.5)),
-15 + Math.sin(m) * 12,
-25 - m * 8
);
mono.rotation.z = (m % 2 === 0 ? 0.12 : -0.12);
worldGroup.add(mono);
}
createDetailedDoor(14, 0, 'back', '');
const actor1 = createOtherPlayerMesh();
worldGroup.add(actor1);
actor1.position.set(isCoopCutscene ? -0.95 : 0, 0, 8);
actor1.rotation.y = 0;
let actor2 = null;
if (isCoopCutscene) {
actor2 = createOtherPlayerMesh();
worldGroup.add(actor2);
actor2.position.set(0.95, 0, 8.3);
actor2.rotation.y = 0;
}
activeWallBoss = createWallCrawlerBoss(0, 19);
activeWallBoss.position.set(0, -1.2, 18.5);
activeWallBoss.rotation.y = Math.PI;
AudioSys.setBossMusic();
fadeIn();
const coopLine = isCoopCutscene
? "Vocês dois chegaram ao limite da realidade... O corredor acabou em um abismo sem fundo!"
: "O corredor se desfez... Não há chão à frente, apenas o abismo da sua própria mente!";
DialogSys.play([
coopLine,
"A Aranha do Pacto vem logo atrás! PULEM AGORA!",
"Ela tentou agarrar vocês no ar... e despencou para as profundezas do vazio!"
]);
cliffCutsceneData = {
active: true,
timer: 0,
isCoop: isCoopCutscene,
actor1,
actor2,
screechPlayed: false,
fallRoarPlayed: false,
finished: false
};
}
function updateCliffEscapeCutscene(dt, time) {
if (!cliffCutsceneData || !cliffCutsceneData.active) return;
cliffCutsceneData.timer += dt;
const t = cliffCutsceneData.timer;
const { actor1, actor2, isCoop } = cliffCutsceneData;
const b = activeWallBoss ? activeWallBoss.userData : null;
const animateActorRun = (act, speedMult, jumping = false) => {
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
if (b) {
b.limbs.forEach((limb, idx) => {
const wave = Math.sin(time * 18 + idx);
limb.shoulderPivot.rotation.y = limb.sideSign * wave * 0.55;
limb.elbowPivot.rotation.z = -limb.sideSign * 0.35;
});
b.lowerJaw.rotation.x = 0.55 + Math.abs(Math.sin(time * 16)) * 0.35;
}
if (t < 3.2) {
const prog = t / 3.2;
const curZ = THREE.MathUtils.lerp(8.0, -12.6, prog);
actor1.position.set(isCoop ? -0.95 : 0, 0, curZ);
if (actor2) actor2.position.set(0.95, 0, curZ + 0.35);
animateActorRun(actor1, 18, false);
animateActorRun(actor2, 18, false);
if (activeWallBoss) {
activeWallBoss.position.set(0, -1.1, THREE.MathUtils.lerp(18.5, -3.5, prog));
}
if (t > 0.8 && !cliffCutsceneData.screechPlayed) {
cliffCutsceneData.screechPlayed = true;
AudioSys.playBossScreech();
}
playerRig.position.set(4.8, 3.2, curZ - 4.5);
playerRig.rotation.set(0, 0, 0);
camera.rotation.set(0, 0, 0);
camera.lookAt(0, 1.8, curZ + 2.5);
}
else if (t < 5.4) {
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
const bossY = THREE.MathUtils.lerp(-1.1, -0.4, jt);
activeWallBoss.position.set(0, bossY, bossZ);
activeWallBoss.rotation.x = jt * 0.55; 
}
if (!cliffCutsceneData.fallRoarPlayed && jt > 0.45) {
cliffCutsceneData.fallRoarPlayed = true;
AudioSys.playBossScreech();
flashRed();
}
playerRig.position.set(5.6, jumpY + 1.8, jumpZ - 3.2);
camera.lookAt(0, jumpY + 1.6, -14.5);
}
else if (t < 9.8) {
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
}
playerRig.position.set(0, floatY + 4.8, -26.5);
camera.lookAt(0, floatY - 12.0 * ft, -17.0);
}
else if (!cliffCutsceneData.finished) {
cliffCutsceneData.finished = true;
cliffCutsceneData.active = false;
if (bodyGroup) bodyGroup.visible = true;
camera.rotation.set(0, 0, 0);
triggerEpicEnding(GameState.isHardMode);
}
}
function buildCityYardLevel(phaseConfig) {
const { anomalyType, phaseIndex } = phaseConfig;
const isCute = anomalyType === 'cute_mode' || GameState.isCuteMode;
const cLen = anomalyType === 'long_corridor' ? 140 : LevelConfig.corridorLength;
const endZ = -(cLen/2);
if(anomalyType === 'tilted_room') worldGroup.rotation.z = 0.05;
if(isCute) {
scene.background = new THREE.Color(0xffd6ec);
scene.fog = GameState.debugFullbright ? null : new THREE.FogExp2(0xffd6ec, 0.013);
const cuteHemi = new THREE.HemisphereLight(0xfff7fc, 0xffa8d8, 1.05);
worldGroup.add(cuteHemi);
const rainbowGroup = new THREE.Group();
rainbowGroup.position.set(0, 6, endZ - 6);
[0xff85c2, 0xffb88c, 0xfff08c, 0xa8f5c2, 0x94e2ff, 0xc9b3ff].forEach((col, idx) => {
const arc = new THREE.Mesh(
new THREE.TorusGeometry(15 - idx * 0.65, 0.34, 12, 48, Math.PI),
new THREE.MeshBasicMaterial({ color: col })
);
rainbowGroup.add(arc);
});
worldGroup.add(rainbowGroup);
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
for(let c=0; c<5; c++) {
const cl = new THREE.Group();
cl.position.set((c % 2 === 0 ? -1 : 1) * 3.8, 13.5 + (c % 2) * 1.5, 10 - c * 14);
[-1.0, 0, 1.0].forEach((cx, idx) => {
const puff = new THREE.Mesh(new THREE.SphereGeometry(idx === 1 ? 1.4 : 1.0, 12, 12), cloudMat);
puff.position.set(cx, idx === 1 ? 0.25 : 0, 0);
cl.add(puff);
});
worldGroup.add(cl);
}
spawnCuteFloatingParticles(cLen);
} else {
const hemiLight = new THREE.HemisphereLight(0x1b2436, 0x060709, 0.22);
worldGroup.add(hemiLight);
}
const poleMat = new THREE.MeshStandardMaterial({color: isCute ? 0xffffff : 0x181a1b, metalness: isCute ? 0.2 : 0.8, roughness: isCute ? 0.3 : 0.5});
for(let i=0; i<3; i++) {
const lZ = 12 - (i * (cLen/2.6));
const side = i % 2 === 0 ? -4.2 : 4.2;
const cLight = isCute ? 0xffb3df : (anomalyType === 'redlight' ? 0xff0000 : 0xffd299);
const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 8.5, 10), poleMat);
pole.position.set(side, 4.25, lZ); pole.castShadow = true; worldGroup.add(pole);
const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.12), poleMat);
arm.position.set(side > 0 ? side - 0.8 : side + 0.8, 8.3, lZ); worldGroup.add(arm);
const bulbPosX = side > 0 ? side - 1.5 : side + 1.5;
if(isCute) {
const heartLamp = createCuteHeart3D(0.45, 0xff5ca8);
heartLamp.position.set(bulbPosX, 8.0, lZ);
worldGroup.add(heartLamp);
} else {
const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshBasicMaterial({color: cLight}));
lampBulb.position.set(bulbPosX, 8.15, lZ); worldGroup.add(lampBulb);
}
const pLight = new THREE.PointLight(cLight, 1.15, 42, 1.7);
pLight.position.set(bulbPosX, 7.9, lZ);
pLight.castShadow = true; pLight.shadow.bias = -0.001;
worldGroup.add(pLight);
corridorLights.push({ light: pLight, baseIntensity: 1.15, seed: i * 19.3 });
}
const matGround = isCute
? new THREE.MeshStandardMaterial({map: texCuteStreet, roughness: 0.7})
: new THREE.MeshStandardMaterial({map: texStreet, bumpMap: texStreet, bumpScale: 0.05, roughness: 0.85});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(LevelConfig.corridorWidth + 2, cLen), matGround);
ground.rotation.x = -Math.PI/2; ground.position.z = endZ + 20; ground.receiveShadow = true;
worldGroup.add(ground);
const matFacades = isCute
? new THREE.MeshStandardMaterial({map: texCuteBuilding, roughness: 0.75})
: new THREE.MeshStandardMaterial({map: texBuilding, bumpMap: texBuilding, bumpScale: 0.06, roughness: 0.9});
const facadeHeight = 18;
const wallL = new THREE.Mesh(new THREE.PlaneGeometry(cLen, facadeHeight), matFacades);
wallL.rotation.y = Math.PI/2; wallL.position.set(-LevelConfig.corridorWidth/2, facadeHeight/2, endZ + 20);
wallL.receiveShadow = true; worldGroup.add(wallL);
const wallR = new THREE.Mesh(new THREE.PlaneGeometry(cLen, facadeHeight), matFacades);
wallR.rotation.y = -Math.PI/2; wallR.position.set(LevelConfig.corridorWidth/2, facadeHeight/2, endZ + 20);
wallR.receiveShadow = true; worldGroup.add(wallR);
createIronGate(19.85, Math.PI, 'back');
if(phaseIndex === 10) {
createAbandonedHouseFacade(endZ - 9.85);
createVerityShopkeeper(-2.3, endZ - 2.5);
} else {
createIronGate(endZ - 9.85, 0, 'front');
}
if (phaseIndex === 2) {
createHollowKnightShrine(2.4, -15);
}
createHardModeSideExits(endZ - 1.5);
createProp('dead_tree', -3.2, -6, anomalyType === 'missing_table' ? 'missing' : (anomalyType === 'giant_table' ? 'giant' : null));
createProp('dumpster', 3.4, -24, anomalyType === 'missing_paint' ? 'missing' : (anomalyType === 'red_paint' ? 'red' : null));
createProp('old_well', -3.1, -18, anomalyType === 'missing_vent' ? 'missing' : null);
createProp('park_bench', 3.6, -11, anomalyType === 'missing_shelf' ? 'missing' : null);
createProp('street_sign', -3.8, -32, anomalyType === 'missing_clock' ? 'missing' : null);
createProp('swing_set', -3.5, 2, anomalyType === 'moving_swing' ? 'moving' : null);
createProp('phone_booth', 3.8, -36, anomalyType === 'ringing_phone' ? 'ringing' : null);
if(isCute && phaseIndex !== 1) {
createProp('dead_tree', 3.2, -29);
createFlea(0, -14, 0.95, false);
}
createLoreNote(3.2, 1.08, -11, phaseIndex || 1);
if(anomalyType === 'monster_silhouette') {
const monMat = new THREE.MeshStandardMaterial({color: 0x020202, roughness: 0.9});
const monBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.35, 4.2, 12), monMat); monBody.position.set(2, 2.1, -45); monBody.castShadow = true;
const monHead = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 12), monMat); monHead.position.set(2, 4.6, -45);
const eyeGlow = new THREE.MeshBasicMaterial({color: 0xff0000});
const mEye1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeGlow); mEye1.position.set(1.85, 4.65, -44.55);
const mEye2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeGlow); mEye2.position.set(2.15, 4.65, -44.55);
worldGroup.add(monBody); worldGroup.add(monHead); worldGroup.add(mEye1); worldGroup.add(mEye2);
}
setupSpecialAnomalies(anomalyType);
return endZ - 9.9;
}
function buildCorridorLevel(phaseConfig) {             
const { anomalyType } = phaseConfig;             
const isCute = anomalyType === 'cute_mode' || GameState.isCuteMode;
const cLen = anomalyType === 'long_corridor' ? 140 : LevelConfig.corridorLength;             
const endZ = -(cLen/2);             
if(anomalyType === 'tilted_room') worldGroup.rotation.z = 0.05;                          
if(isCute) {
scene.background = new THREE.Color(0xffeaf5);
scene.fog = GameState.debugFullbright ? null : new THREE.FogExp2(0xffeaf5, 0.015);
const cuteHemi = new THREE.HemisphereLight(0xffffff, 0xffbfe0, 1.05);
worldGroup.add(cuteHemi);
spawnCuteFloatingParticles(cLen);
} else {
const hemiLight = new THREE.HemisphereLight(0x282c34, 0x08080a, 0.18); worldGroup.add(hemiLight);             
}
const fixtureMat = new THREE.MeshStandardMaterial({color: isCute ? 0xffffff : 0x1a1a1a, metalness: isCute ? 0.1 : 0.8, roughness: 0.4});
const cloudMat = new THREE.MeshStandardMaterial({color: 0xffffff, emissive: 0xffeef7, emissiveIntensity: 0.35});
for(let i=0; i<3; i++) {                 
const lZ = 15 - (i * (cLen/2.5));                 
const cLight = isCute ? 0xffd6ec : (anomalyType === 'redlight' ? 0xff0000 : 0xffe6c7);                 
const pLight = new THREE.PointLight(cLight, 0.95, 38, 1.8); 
pLight.position.set(0, 7.3, lZ); 
pLight.castShadow = true; 
pLight.shadow.bias = -0.001;
worldGroup.add(pLight);                 
corridorLights.push({ light: pLight, baseIntensity: 0.95, seed: i * 13.7 });
if(isCute) {
const chandelier = new THREE.Group();
chandelier.position.set(0, 7.35, lZ);
[-0.5, 0, 0.5].forEach((cx, idx) => {
const puff = new THREE.Mesh(new THREE.SphereGeometry(idx === 1 ? 0.55 : 0.4, 12, 12), cloudMat);
puff.position.set(cx, 0, 0);
chandelier.add(puff);
});
const heartDrop = createCuteHeart3D(0.32, 0xff5ca8);
heartDrop.position.set(0, -0.65, 0);
chandelier.add(heartDrop);
worldGroup.add(chandelier);
} else {
const fixture = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 0.9), fixtureMat);
fixture.position.set(0, 7.9, lZ); worldGroup.add(fixture);
const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.1, 12), new THREE.MeshBasicMaterial({color: cLight})); 
bulb.rotation.z = Math.PI / 2; bulb.position.set(0, 7.78, lZ); worldGroup.add(bulb);             
}
}                          
const archMat = isCute
? new THREE.MeshStandardMaterial({color: 0xffc2e2, roughness: 0.4})
: new THREE.MeshStandardMaterial({map: texWall, bumpMap: texWall, bumpScale: 0.05, color: 0x555555, roughness: 0.9});             
const flagColors = [0xff6bb5, 0xffe066, 0x8ceeff, 0xb8f7d4, 0xc9b3ff];
for(let i=1; i<4; i++) {                 
const aZ = 20 - (i * (cLen/4));                 
const pillarL = new THREE.Mesh(new THREE.BoxGeometry(1.4, LevelConfig.wallHeight, 1.8), archMat); 
pillarL.position.set(-LevelConfig.corridorWidth/2 + 0.7, LevelConfig.wallHeight/2, aZ); 
pillarL.castShadow = true; pillarL.receiveShadow = true; worldGroup.add(pillarL);                 
const pillarR = new THREE.Mesh(new THREE.BoxGeometry(1.4, LevelConfig.wallHeight, 1.8), archMat); 
pillarR.position.set(LevelConfig.corridorWidth/2 - 0.7, LevelConfig.wallHeight/2, aZ); 
pillarR.castShadow = true; pillarR.receiveShadow = true; worldGroup.add(pillarR);
const topBeam = new THREE.Mesh(new THREE.BoxGeometry(LevelConfig.corridorWidth, 0.9, 1.8), archMat);
topBeam.position.set(0, LevelConfig.wallHeight - 0.45, aZ);
topBeam.castShadow = true; topBeam.receiveShadow = true; worldGroup.add(topBeam);
if(isCute) {
for(let f = -3.2; f <= 3.2; f += 0.8) {
const flag = new THREE.Mesh(
new THREE.ConeGeometry(0.28, 0.55, 4),
new THREE.MeshBasicMaterial({ color: flagColors[Math.abs(Math.round(f * 2)) % flagColors.length] })
);
flag.rotation.x = Math.PI;
flag.position.set(f, 7.05, aZ);
worldGroup.add(flag);
}
}
}             
const matWall = isCute
? new THREE.MeshStandardMaterial({map: texCuteWall, roughness: 0.65})
: new THREE.MeshStandardMaterial({map: texWall, bumpMap: texWall, bumpScale: 0.06, roughness: 0.85}); 
const matFloor = isCute
? new THREE.MeshStandardMaterial({map: texCuteFloor, roughness: 0.4})
: new THREE.MeshStandardMaterial({map: texFloor, bumpMap: texFloor, bumpScale: 0.04, roughness: 0.3, metalness: 0.2}); 
const matCeil = isCute
? new THREE.MeshStandardMaterial({color: 0xfff7fb, roughness: 0.7})
: new THREE.MeshStandardMaterial({map: texWall, bumpMap: texWall, bumpScale: 0.04, color: 0x333333, roughness: 0.95});                          
const floor = new THREE.Mesh(new THREE.PlaneGeometry(LevelConfig.corridorWidth, cLen), matFloor); floor.rotation.x = -Math.PI/2; floor.position.z = endZ + 20; floor.receiveShadow = true; worldGroup.add(floor);             
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(LevelConfig.corridorWidth, cLen), matCeil); ceil.rotation.x = Math.PI/2; ceil.position.y = LevelConfig.wallHeight; ceil.position.z = endZ + 20; ceil.receiveShadow = true; worldGroup.add(ceil);                          
if(isCute) {
const rugMat = new THREE.MeshStandardMaterial({ color: 0xff8fcf, roughness: 0.8 });
[-2, -18, -34].forEach((rz) => {
const rug = new THREE.Mesh(new THREE.CircleGeometry(2.1, 24), rugMat);
rug.rotation.x = -Math.PI / 2;
rug.position.set(0, 0.02, rz);
worldGroup.add(rug);
});
}
const wallL = new THREE.Mesh(new THREE.PlaneGeometry(cLen, LevelConfig.wallHeight), matWall); wallL.rotation.y = Math.PI/2; wallL.position.set(-LevelConfig.corridorWidth/2, LevelConfig.wallHeight/2, endZ + 20); wallL.receiveShadow = true; worldGroup.add(wallL);             
const wallR = new THREE.Mesh(new THREE.PlaneGeometry(cLen, LevelConfig.wallHeight), matWall); wallR.rotation.y = -Math.PI/2; wallR.position.set(LevelConfig.corridorWidth/2, LevelConfig.wallHeight/2, endZ + 20); wallR.receiveShadow = true; worldGroup.add(wallR);             
const endWallGeo = new THREE.PlaneGeometry(LevelConfig.corridorWidth, LevelConfig.wallHeight);             
const wallStart = new THREE.Mesh(endWallGeo, matWall); wallStart.position.set(0, LevelConfig.wallHeight/2, 20); wallStart.rotation.y = Math.PI; wallStart.receiveShadow = true; worldGroup.add(wallStart);             
const wallEnd = new THREE.Mesh(endWallGeo, matWall); wallEnd.position.set(0, LevelConfig.wallHeight/2, endZ - 10); wallEnd.receiveShadow = true; worldGroup.add(wallEnd);             
const frontLabel = GameState.isHardMode
? "⬆️ Seguir em Frente (Corredor Normal) [E]"
: "Abrir Porta";
const backLabel = GameState.isHardMode
? "🔒 Porta do Fundo Trancada no Modo HARD (Use as Portas dos Lados!)"
: "Abrir Porta";
createDetailedDoor(endZ - 9.85, 0, 'front', frontLabel);
createDetailedDoor(19.85, Math.PI, 'back', backLabel);
createHardModeSideExits(endZ - 2.2);
createProp('table', -2.5, -5, anomalyType === 'missing_table' ? 'missing' : (anomalyType === 'giant_table' ? 'giant' : null));             
createProp('painting', 4.9, -25, anomalyType === 'missing_paint' ? 'missing' : (anomalyType === 'red_paint' ? 'red' : null));                          
createProp('vent', -4.9, -15, anomalyType === 'missing_vent' ? 'missing' : null);
createProp('shelf', 4.6, -10, anomalyType === 'missing_shelf' ? 'missing' : null);
createProp('clock', -4.9, -30, anomalyType === 'missing_clock' ? 'missing' : null);
if(isCute) {
createCuteProp('dumpster', -3.2, -37);
createFlea(1.8, -18, 0.95, false);
}
createLoreNote(-1.8, 2.13, -5, GameState.currentPhase || 11);
if(anomalyType === 'monster_silhouette') {                 
const monMat = new THREE.MeshStandardMaterial({color: 0x020202, roughness: 0.9}); 
const monBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.35, 4.2, 12), monMat); monBody.position.set(2, 2.1, -45); monBody.castShadow = true;                 
const monHead = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 12), monMat); monHead.position.set(2, 4.6, -45);                 
const eyeGlow = new THREE.MeshBasicMaterial({color: 0xff0000});
const mEye1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeGlow); mEye1.position.set(1.85, 4.65, -44.55);
const mEye2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeGlow); mEye2.position.set(2.15, 4.65, -44.55);
worldGroup.add(monBody); worldGroup.add(monHead); worldGroup.add(mEye1); worldGroup.add(mEye2);             
}             
setupSpecialAnomalies(anomalyType);
return endZ - 9.9;         
}         
function triggerEpicEnding(isHardVictory = false) {             
GameState.inCutscene = true; Player.yaw = 0; Player.pitch = 0;             
GameState.isBossChaseActive = false;
document.getElementById('boss-warning').classList.add('hidden');
AudioSys.restoreMainMusic();
const lines = isHardVictory ? [
"Inacreditável, " + GameState.playerName + "...",
"Você sobreviveu ao Modo HARD e escapou da Entidade Sorridente nos corredores finais!",
"Mesmo perseguido, seus olhos não falharam diante das anomalias.",
"O pacto foi quebrado. Você conquistou a verdadeira liberdade."
] : [                 
"Você atravessou a cidade morta e os corredores, " + GameState.playerName + "...",                 
"Desde que assinou o seu nome lá no quintal, sua alma já me pertencia.",                 
"Cada rua e cada corredor foram memórias que você tentou consertar.",                 
"Ignorar o perigo te trouxe até o inevitável.",                 
"Bem-vindo à vida após a morte."             
];
DialogSys.play(lines, () => {                 
const overlay = document.getElementById('fade-overlay'); overlay.style.transition = 'opacity 6s ease-in-out'; overlay.style.background = '#fff'; overlay.style.opacity = '1';                 
setTimeout(() => {                     
document.getElementById('hud').classList.add('hidden'); document.getElementById('menu-main').classList.remove('hidden');                     
document.getElementById('fade-overlay').style.transition = 'opacity 1s'; document.getElementById('fade-overlay').style.background = '#000';                     
Multiplayer.reset(); SaveSys.delete(); quitToMenu();                 
}, 8000);             
});         
}         
function updatePhaseHUD() {
const phaseIndex = GameState.currentPhase;
let locLabel = " (CIDADE)";
if (phaseIndex === 2) locLabel = " (ALTAR HOLLOW KNIGHT)";
else if (phaseIndex === 10) locLabel = " (LOJA DO VERITY)";
else if (phaseIndex > 10 && phaseIndex < 25) locLabel = " (CORREDORES DA CASA)";
else if (GameState.isHardMode && phaseIndex >= 25 && phaseIndex < 30) locLabel = " (FUGA DO BOSS - HARD)";
else if (phaseIndex >= 25) locLabel = " (FIM)";
const hardTag = GameState.isHardMode ? " [HARD]" : "";
const dbgTag = GameState.isDebug ? " [DEBUG]" : "";
document.getElementById('phase-display').innerText = "FASE: " + phaseIndex + locLabel + hardTag + dbgTag;
document.getElementById('dbg-phase-input').value = phaseIndex;
updateHardModeUI();
updateCoinsAndPerksHUD();
}
let maxDoorZ = -40;         
function loadPhase(phaseIndex, forcedAnomaly = undefined, forceCutscene = false) {             
GameState.currentPhase = phaseIndex; 
GameState.inCutscene = false;
GameState.sanity = Math.min(100, GameState.sanity + 12);
updatePhaseHUD();             
clearLevel(); 
endCuteMode();
Player.x = 0; Player.z = 15; Player.yaw = 0; Player.pitch = 0;             
const hasForced = forcedAnomaly !== undefined;
if (GameState.isHardMode && phaseIndex >= 25 && phaseIndex < 30) {
GameState.isBossChaseActive = true;
document.getElementById('boss-warning').classList.remove('hidden');
AudioSys.setBossMusic();
scene.fog = GameState.debugFullbright ? null : new THREE.FogExp2(0x0b0503, 0.032);
scene.background = new THREE.Color(0x0b0503);
let hasAnom = false; let aType = null;
if (hasForced) {
aType = forcedAnomaly === 'none' ? null : forcedAnomaly;
hasAnom = !!aType;
} else {
hasAnom = Math.random() > 0.35;
if (hasAnom) {
const chaseAnomalies = [
'missing_table', 'giant_table', 'missing_paint', 'red_paint', 'redlight',
'monster_silhouette', 'long_corridor', 'tilted_room', 'missing_vent',
'missing_shelf', 'missing_clock', 'blood_writing', 'watching_statue'
];
aType = chaseAnomalies[Math.floor(Math.random() * chaseAnomalies.length)];
}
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
DialogSys.play([hasAnom ? "🧿 Olho de Verity vibra: HÁ UMA ANOMALIA neste corredor!" : "🧿 Olho de Verity está calmo: Corredor normal."]);
}
if (Multiplayer.isActive && Multiplayer.isHost) Multiplayer.sendPhase(aType, phaseIndex);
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
GameState.hasAnomaly = false; GameState.anomalyType = null;                
const f = createFlea(0, 5); f.userData.isIntroFlea = true;             
if(!GameState.hasGivenName) {
DialogSys.play(["Os portões estão trancados...", "Aproxime-se da Entidade à sua frente para assinar o pacto (termine com HARD para ativar o Modo Hard)."]);
}
if(Multiplayer.isActive && Multiplayer.isHost) Multiplayer.sendPhase(null, phaseIndex);
}              
else if ((!GameState.isHardMode && phaseIndex >= 25) || (GameState.isHardMode && phaseIndex >= 30)) {                 
triggerCliffEscapeCutscene(false);
return;
}             
else if(phaseIndex <= 10) {
scene.fog = GameState.debugFullbright ? null : new THREE.FogExp2(0x04060a, 0.032); 
scene.background = new THREE.Color(0x04060a);
let hasAnom = false; let aType = null;
if(hasForced) {
aType = forcedAnomaly === 'none' ? null : forcedAnomaly;
hasAnom = !!aType;
} else if(!GameState.isReturning) {
hasAnom = Math.random() > 0.38;
if(hasAnom) {
const cityAnomalies = [
'cute_mode', 'missing_table', 'giant_table', 'missing_paint', 'red_paint', 'redlight', 
'monster_silhouette', 'long_corridor', 'tilted_room', 'missing_vent', 
'missing_shelf', 'missing_clock', 'moving_swing', 'ringing_phone', 
'blood_writing', 'delayed_shadow', 'watching_statue'
];
if(Multiplayer.isActive) cityAnomalies.push('coop_desync');
aType = cityAnomalies[Math.floor(Math.random() * cityAnomalies.length)];
}
}
GameState.hasAnomaly = hasAnom; GameState.anomalyType = aType;
const hostVisualAnomaly = aType === 'coop_desync' ? null : aType;
if(hostVisualAnomaly === 'cute_mode') activateCuteVisuals();
maxDoorZ = buildCityYardLevel({ anomalyType: hostVisualAnomaly, phaseIndex: phaseIndex });
if(phaseIndex === 1) {
const f = createFlea(0, 5); f.userData.isIntroFlea = true;
}
if(phaseIndex === 2 && !GameState.isReturning && !hasForced) {
DialogSys.play(["🗡️ Você encontrou o Altar do Hollow Knight nesta rua!", "Aproxime-se do pedestal azul à direita e aperte [E] para inspecionar o modelo 3D do Sketchfab."]);
}
if(phaseIndex === 10 && !GameState.isReturning && !hasForced) {
DialogSys.play(["😊 Você chegou à Fase 10, bem em frente à Casa Abandonada!", "Antes de entrar nos corredores, fale com VERITY (a bola amarela sorridente) para gastar suas moedas!"]);
}
if(Multiplayer.isActive && Multiplayer.isHost) Multiplayer.sendPhase(aType, phaseIndex);
}
else {                 
scene.fog = GameState.debugFullbright ? null : new THREE.FogExp2(0x020203, 0.038); 
scene.background = new THREE.Color(0x020203);
let hasAnom = false; let aType = null;                 
if(hasForced) {
aType = forcedAnomaly === 'none' ? null : forcedAnomaly;
hasAnom = !!aType;
} else if(phaseIndex === 11 && !GameState.isReturning) {
hasAnom = false;
DialogSys.play(["Você entrou nos corredores da Casa Abandonada.", "Grave cada detalhe deste corredor. Apague a lanterna (F) se suspeitar das paredes."]);
} else if(!GameState.isReturning) {                     
hasAnom = Math.random() > 0.38;                     
if(hasAnom) {                         
const houseAnomalies = [
'cute_mode', 'missing_table', 'giant_table', 'missing_paint', 'red_paint', 'redlight', 
'monster_silhouette', 'long_corridor', 'tilted_room', 'missing_vent', 
'missing_shelf', 'missing_clock', 'blood_writing', 'delayed_shadow', 'watching_statue'
];
if(Multiplayer.isActive) houseAnomalies.push('coop_desync');
aType = houseAnomalies[Math.floor(Math.random() * houseAnomalies.length)];                     
}                 
}                 
GameState.hasAnomaly = hasAnom; GameState.anomalyType = aType;                 
const hostVisualAnomaly = aType === 'coop_desync' ? null : aType;
if(hostVisualAnomaly === 'cute_mode') activateCuteVisuals();
maxDoorZ = buildCorridorLevel({ anomalyType: hostVisualAnomaly });             
if(GameState.perks.detector && phaseIndex > 11) {
DialogSys.play([hasAnom ? "🧿 Olho de Verity sussurra: Cuidado! Há uma ANOMALIA neste corredor!" : "🧿 Olho de Verity sussurra: Nenhuma anomalia detectada, siga em frente."]);
}
if(Multiplayer.isActive && Multiplayer.isHost) Multiplayer.sendPhase(aType, phaseIndex);
}             
updateDoorHintVisuals();
fadeIn();         
}         
function handleExit(exitType, isRemote = false) {             
if(isTransitioning) return;
if (GameState.isHardMode && exitType === 'back') {
AudioSys.playError();
flashRed();
DialogSys.play(["No Modo HARD a porta do fundo está trancada! Para voltar quando houver anomalia, entre nas PORTAS DOS LADOS!"]);
return;
}
isTransitioning = true;              
if(Multiplayer.isActive && !isRemote) Multiplayer.sendDoor(exitType);
fadeToBlack(() => {                 
const hasA = GameState.hasAnomaly;                 
let targetPhase = GameState.progressPhase;
let returning = GameState.isReturning;
const resetCheckpoint = GameState.currentPhase >= 25 ? 25 : (GameState.currentPhase >= 11 ? 11 : 1);
if(exitType === 'front') {                     
if(hasA) { 
if (GameState.perks.shield > 0) {
GameState.perks.shield--;
AudioSys.playCoinSound();
DialogSys.play(["🛡️ A Bênção Sorridente do Verity protegeu você da anomalia (" + (GameState.anomalyType || "oculta") + ")!"]);
targetPhase++;
returning = false;
} else {
AudioSys.playError(); flashRed(); 
GameState.sanity = Math.max(15, GameState.sanity - 35);
DialogSys.play(["Você ignorou a anomalia (" + (GameState.anomalyType || "oculta") + "). O pesadelo te puxou de volta..."]); 
targetPhase = resetCheckpoint; returning = false; 
}
}                      
else { AudioSys.playArrive(); targetPhase++; returning = false; }                 
}                  
else if (exitType === 'side') {
if(hasA) {
AudioSys.playArrive();
awardAnomalyCoins(); 
if(GameState.isBossChaseActive) {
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
DialogSys.play(["🛡️ A Bênção Sorridente do Verity evitou que você perdesse seu progresso!"]);
} else {
AudioSys.playError(); flashRed();
GameState.sanity = Math.max(15, GameState.sanity - 25);
DialogSys.play(["Não havia anomalia! No Modo HARD só entre nas portas laterais quando algo estiver diferente!"]);
targetPhase = resetCheckpoint; returning = false;
}
}
}
else if (exitType === 'back') {                     
if(hasA) { 
awardAnomalyCoins(); 
returning = true; 
targetPhase = Math.max(resetCheckpoint, targetPhase - 1); 
}                      
else { 
if (GameState.perks.shield > 0) {
GameState.perks.shield--;
AudioSys.playCoinSound();
DialogSys.play(["🛡️ A Bênção Sorridente do Verity salvou seu progresso! Não havia anomalia."]);
} else {
AudioSys.playError(); flashRed(); 
GameState.sanity = Math.max(15, GameState.sanity - 25);
DialogSys.play(["O medo cego destrói o progresso... Não havia anomalia."]); 
targetPhase = resetCheckpoint; returning = false; 
}
}                 
}                 
GameState.progressPhase = targetPhase;
GameState.isReturning = returning;
updateCoinsAndPerksHUD();
SaveSys.save(); 
if(!Multiplayer.isActive || Multiplayer.isHost) {
loadPhase(targetPhase);
setTimeout(() => { isTransitioning = false; }, 500);
}
});         
}         
function logDebug(msg) {
const logEl = document.getElementById('dbg-console-log');
logEl.innerText += "\n> " + msg;
logEl.scrollTop = logEl.scrollHeight;
}
function toggleDebugPanel(e) {
if(e) { e.preventDefault(); e.stopPropagation(); }
if(!ATIVAR_MODO_DEBUG || !GameState.isDebug) return;
GameState.isDebugOpen = !GameState.isDebugOpen;
const panel = document.getElementById('debug-panel');
if(GameState.isDebugOpen) {
GameState.isPaused = false;
document.getElementById('menu-pause').classList.add('hidden');
panel.classList.remove('hidden');
if(pointerLocked) safeExitPointerLock();
} else {
panel.classList.add('hidden');
if(!GameState.mobile && GameState.isRunning && !GameState.isPaused) {
safeRequestPointerLock();
}
}
}
const badgeBtn = document.getElementById('debug-hud-badge');
badgeBtn.addEventListener('click', toggleDebugPanel);
badgeBtn.addEventListener('touchstart', toggleDebugPanel, { passive: false });
const closeDbgBtn = document.getElementById('btn-close-debug');
closeDbgBtn.addEventListener('click', toggleDebugPanel);
closeDbgBtn.addEventListener('touchstart', toggleDebugPanel, { passive: false });
document.getElementById('btn-open-debug-pause').onclick = toggleDebugPanel;
document.getElementById('dbg-prev-phase').onclick = () => {
const p = Math.max(1, GameState.currentPhase - 1);
GameState.progressPhase = p; GameState.isReturning = false;
loadPhase(p); logDebug("Pulou para a Fase " + p);
};
document.getElementById('dbg-next-phase').onclick = () => {
const maxP = GameState.isHardMode ? 30 : 25;
const p = Math.min(maxP, GameState.currentPhase + 1);
GameState.progressPhase = p; GameState.isReturning = false;
loadPhase(p); logDebug("Pulou para a Fase " + p);
};
document.getElementById('dbg-go-city').onclick = () => { GameState.progressPhase = 1; loadPhase(1); logDebug("Carregou Fase 1 (Cidade)"); };
document.getElementById('dbg-go-hk').onclick = () => { GameState.progressPhase = 2; loadPhase(2, 'none'); logDebug("Carregou Fase 2 (Altar Hollow Knight)"); };
document.getElementById('dbg-go-house-door').onclick = () => { GameState.progressPhase = 10; loadPhase(10, 'none'); logDebug("Carregou Fase 10 (Loja do Verity e Entrada da Casa)"); };
document.getElementById('dbg-go-corridor').onclick = () => { GameState.progressPhase = 11; loadPhase(11, 'none'); logDebug("Carregou Fase 11 (Corredor da Casa)"); };
document.getElementById('dbg-go-ending').onclick = () => { GameState.progressPhase = 25; loadPhase(25); logDebug("Carregou Fase 25"); };
document.getElementById('dbg-add-coins').onclick = () => {
GameState.coins += 100;
updateCoinsAndPerksHUD();
AudioSys.playCoinSound();
logDebug("+100 Moedas adicionadas! Total: " + GameState.coins);
};
document.getElementById('dbg-go-boss-hard').onclick = () => {
GameState.isHardMode = true;
GameState.bossCutscenePlayed = false;
updateHardModeUI();
GameState.progressPhase = 25;
GameState.isReturning = false;
if (GameState.isDebugOpen) {
toggleDebugPanel();
}
loadPhase(25, undefined, true);
logDebug("Modo HARD ativado, painel ocultado e Cutscene da Fase 25 iniciada!");
};
document.getElementById('dbg-go-cliff-solo').onclick = () => {
if (GameState.isDebugOpen) toggleDebugPanel();
triggerCliffEscapeCutscene(false);
logDebug("Cutscene de Fuga do Penhasco (Solo) iniciada!");
};
document.getElementById('dbg-go-cliff-coop').onclick = () => {
if (GameState.isDebugOpen) toggleDebugPanel();
triggerCliffEscapeCutscene(true);
logDebug("Cutscene de Fuga do Penhasco (Co-op 2 Jogadores) iniciada!");
};
document.getElementById('dbg-jump-phase-btn').onclick = () => {
const val = parseInt(document.getElementById('dbg-phase-input').value) || 1;
const clamped = Math.max(1, Math.min(30, val));
GameState.progressPhase = clamped; GameState.isReturning = false;
loadPhase(clamped);
logDebug("Carregou Fase " + clamped);
};
document.getElementById('dbg-apply-anomaly').onclick = () => {
const sel = document.getElementById('dbg-anomaly-select').value;
loadPhase(GameState.currentPhase, sel);
logDebug("Anomalia forçada na Fase " + GameState.currentPhase + ": " + sel);
};
document.getElementById('dbg-toggle-hard').onclick = () => {
GameState.isHardMode = !GameState.isHardMode;
updateHardModeUI();
loadPhase(GameState.currentPhase);
logDebug("Modo HARD: " + (GameState.isHardMode ? "ATIVADO" : "DESATIVADO"));
};
document.getElementById('dbg-toggle-door-hint').onclick = () => {
GameState.debugShowDoor = !GameState.debugShowDoor;
updateDoorHintVisuals();
logDebug("Destaque em Vermelho da Porta Certa: " + (GameState.debugShowDoor ? "ATIVADO" : "DESATIVADO"));
};
document.getElementById('dbg-toggle-fullbright').onclick = (e) => {
GameState.debugFullbright = !GameState.debugFullbright;
debugAmbientLight.intensity = GameState.debugFullbright ? 2.2 : 0.0;
scene.fog = GameState.debugFullbright ? null : new THREE.FogExp2(GameState.currentPhase <= 10 ? 0x04060a : 0x020203, 0.035);
e.target.classList.toggle('active-toggle', GameState.debugFullbright);
logDebug("Fullbright: " + (GameState.debugFullbright ? "ATIVADO" : "DESATIVADO"));
};
document.getElementById('dbg-toggle-noclip').onclick = (e) => {
GameState.debugNoclip = !GameState.debugNoclip;
e.target.classList.toggle('active-toggle', GameState.debugNoclip);
logDebug("Noclip (Atravessar paredes): " + (GameState.debugNoclip ? "ATIVADO" : "DESATIVADO"));
};
document.getElementById('dbg-toggle-speed').onclick = (e) => {
GameState.debugSuperSpeed = !GameState.debugSuperSpeed;
Player.speed = GameState.debugSuperSpeed ? 25 : (GameState.perks.boots ? 13 : 10);
e.target.classList.toggle('active-toggle', GameState.debugSuperSpeed);
logDebug("Velocidade ajustada para: " + Player.speed);
};
document.getElementById('dbg-toggle-godsanity').onclick = (e) => {
GameState.debugGodSanity = !GameState.debugGodSanity;
if(GameState.debugGodSanity) GameState.sanity = 100;
e.target.classList.toggle('active-toggle', GameState.debugGodSanity);
logDebug("Sanidade Infinita: " + (GameState.debugGodSanity ? "ATIVADA" : "DESATIVADA"));
};
document.getElementById('dbg-low-sanity').onclick = () => {
GameState.debugGodSanity = false;
document.getElementById('dbg-toggle-godsanity').classList.remove('active-toggle');
GameState.sanity = 10;
logDebug("Sanidade reduzida para 10% (Alucinações ativas).");
};
document.getElementById('dbg-spawn-boss').onclick = () => {
const spawnZ = Player.z + 12;
activeWallBoss = createWallCrawlerBoss(Player.x, spawnZ);
GameState.isBossChaseActive = true;
AudioSys.setBossMusic();
document.getElementById('boss-warning').classList.remove('hidden');
if (GameState.isDebugOpen) toggleDebugPanel();
triggerPhase25BossCutscene();
logDebug("Monstro das Paredes invocado com cutscene!");
};
function executeDebugCommand() {
const inputEl = document.getElementById('dbg-cmd-input');
const raw = inputEl.value.trim();
if(!raw) return;
inputEl.value = "";
logDebug(raw);
const parts = raw.split(" ");
const cmd = parts[0].toLowerCase();
const arg1 = parts[1];
const arg2 = parts[2];
if(cmd === '/help') {
logDebug("Comandos: /hk, /erity, /cliff, /cliffcoop, /coins [num], /hard, /boss, /door, /phase [1-30], /anom [nome|none], /list, /speed [num], /sanity [0-100], /tp [x] [z], /noclip, /light, /cute, /clear");
} else if(cmd === '/hk') {
document.getElementById('dbg-go-hk').click();
} else if(cmd === '/erity') {
document.getElementById('dbg-go-house-door').click();
} else if(cmd === '/cliff') {
document.getElementById('dbg-go-cliff-solo').click();
} else if(cmd === '/cliffcoop') {
document.getElementById('dbg-go-cliff-coop').click();
} else if(cmd === '/coins') {
const amount = parseInt(arg1) || 100;
GameState.coins += amount;
updateCoinsAndPerksHUD();
AudioSys.playCoinSound();
logDebug("Moedas adicionadas: +" + amount + " (Total: " + GameState.coins + ")");
} else if(cmd === '/hard') {
document.getElementById('dbg-toggle-hard').click();
} else if(cmd === '/boss') {
document.getElementById('dbg-go-boss-hard').click();
} else if(cmd === '/door') {
document.getElementById('dbg-toggle-door-hint').click();
} else if(cmd === '/list') {
logDebug("Anomalias: " + ALL_ANOMALIES.join(", "));
} else if(cmd === '/phase') {
const p = Math.max(1, Math.min(30, parseInt(arg1) || 1));
GameState.progressPhase = p; loadPhase(p);
logDebug("Carregou Fase " + p);
} else if(cmd === '/anom' || cmd === '/anomaly') {
const a = arg1 || 'none';
loadPhase(GameState.currentPhase, a);
logDebug("Anomalia definida para: " + a);
} else if(cmd === '/speed') {
Player.speed = parseFloat(arg1) || 10;
logDebug("Velocidade Player.speed = " + Player.speed);
} else if(cmd === '/sanity') {
GameState.sanity = Math.max(0, Math.min(100, parseFloat(arg1) || 100));
logDebug("Sanidade = " + GameState.sanity + "%");
} else if(cmd === '/tp') {
Player.x = parseFloat(arg1) || 0;
Player.z = parseFloat(arg2) || 0;
logDebug(`Teleportado para (${Player.x}, ${Player.z})`);
} else if(cmd === '/noclip') {
document.getElementById('dbg-toggle-noclip').click();
} else if(cmd === '/light' || cmd === '/fullbright') {
document.getElementById('dbg-toggle-fullbright').click();
} else if(cmd === '/lore') {
const idx = Math.max(1, Math.min(LORE_NOTES.length, parseInt(arg1) || 1)) - 1;
openLoreModal(LORE_NOTES[idx].title, LORE_NOTES[idx].text);
} else if(cmd === '/ending') {
loadPhase(GameState.isHardMode ? 30 : 25);
} else if(cmd === '/cute') {
if(!GameState.isDebug || !GameState.isRunning) {
logDebug('/cute só funciona durante uma partida iniciada em Modo Debug.');
} else if(GameState.isCuteMode) {
loadPhase(GameState.currentPhase, 'none');
logDebug('Anomalia Modo Fofo desativada.');
} else {
startCuteMode(true);
logDebug('Anomalia Modo Fofo ativada na Fase ' + GameState.currentPhase + '!');
}
} else if(cmd === '/clear') {
document.getElementById('dbg-console-log').innerText = "Console limpo.";
} else {
logDebug("Comando desconhecido. Digite /help.");
}
}
document.getElementById('dbg-cmd-send').onclick = executeDebugCommand;
function openLoreModal(title, text) {
GameState.isReadingLore = true;
document.getElementById('lore-title').innerText = title;
document.getElementById('lore-content').innerText = text;
document.getElementById('lore-modal').classList.remove('hidden');
if(pointerLocked) safeExitPointerLock();
}
function closeLoreModal() {
GameState.isReadingLore = false;
document.getElementById('lore-modal').classList.add('hidden');
if(!GameState.mobile && GameState.isRunning && !GameState.isPaused && !isAnyModalOpen()) safeRequestPointerLock();
}
document.getElementById('btn-close-lore').onclick = closeLoreModal;
function openSketchfabModal() {
GameState.isInspectingSketchfab = true;
document.getElementById('sketchfab-modal').classList.remove('hidden');
if(pointerLocked) safeExitPointerLock();
}
function closeSketchfabModal() {
GameState.isInspectingSketchfab = false;
document.getElementById('sketchfab-modal').classList.add('hidden');
if(!GameState.mobile && GameState.isRunning && !GameState.isPaused && !isAnyModalOpen()) safeRequestPointerLock();
}
document.getElementById('btn-close-sketchfab').onclick = closeSketchfabModal;
function openVerityShopModal() {
GameState.isShoppingVerity = true;
updateCoinsAndPerksHUD();
document.getElementById('erity-shop-modal').classList.remove('hidden');
AudioSys.playCoinSound();
if(pointerLocked) safeExitPointerLock();
}
function closeVerityShopModal() {
GameState.isShoppingVerity = false;
document.getElementById('erity-shop-modal').classList.add('hidden');
if(!GameState.mobile && GameState.isRunning && !GameState.isPaused && !isAnyModalOpen()) safeRequestPointerLock();
}
document.getElementById('btn-close-shop').onclick = closeVerityShopModal;
document.querySelectorAll('.shop-buy-btn').forEach(btn => {
btn.addEventListener('click', () => {
const item = btn.getAttribute('data-item');
const cost = parseInt(btn.getAttribute('data-cost')) || 0;
if (GameState.coins < cost) {
AudioSys.playError();
DialogSys.play(["😊 Verity diz: 'Você ainda não tem moedas suficientes! Passe por mais anomalias para ganhar moedas!'"]);
return;
}
if (item === 'elixir') {
GameState.coins -= cost;
GameState.sanity = 100;
AudioSys.playCoinSound();
DialogSys.play(["😊 Verity diz: 'Sua mente foi restaurada com o Elixir Solar! Boa sorte lá dentro!'"]);
} else if (item === 'boots' && !GameState.perks.boots) {
GameState.coins -= cost;
GameState.perks.boots = true;
if (!GameState.debugSuperSpeed) Player.speed = 13;
AudioSys.playCoinSound();
DialogSys.play(["😊 Verity diz: 'Botas de Vento equipadas! Agora você corre 30% mais rápido nos corredores!'"]);
} else if (item === 'uv_light' && !GameState.perks.uvLight) {
GameState.coins -= cost;
GameState.perks.uvLight = true;
if (playerFlashlight) {
playerFlashlight.color.setHex(0xe8dcff);
playerFlashlight.distance = 62;
}
AudioSys.playCoinSound();
DialogSys.play(["😊 Verity diz: 'Bateria UV instalada! Sua lanterna está mais forte e revela escritas de sangue mesmo acesa!'"]);
} else if (item === 'detector' && !GameState.perks.detector) {
GameState.coins -= cost;
GameState.perks.detector = true;
AudioSys.playCoinSound();
DialogSys.play(["😊 Verity diz: 'O Olho de Verity agora acompanha você e avisará se houver anomalia nos corredores da casa!'"]);
} else if (item === 'shield') {
GameState.coins -= cost;
GameState.perks.shield++;
AudioSys.playCoinSound();
DialogSys.play([`😊 Verity diz: 'Bênção Sorridente concedida! Você tem ${GameState.perks.shield} escudo(s) contra erros ou contra o Monstro!'`]);
}
updateCoinsAndPerksHUD();
SaveSys.save();
});
});
function tryInteract() {             
if(!currentInteractable || isTransitioning || GameState.inCutscene || isAnyModalOpen()) return;             
const data = currentInteractable.userData;             
if(data.isIntroFlea) {                 
if(!GameState.hasGivenName) { 
document.getElementById('menu-name').classList.remove('hidden'); 
GameState.isPaused = true; 
if(pointerLocked) safeExitPointerLock(); 
}                  
else { 
const modeTxt = GameState.isHardMode
? "MODO HARD ATIVO: Use as portas LATERAIS se houver anomalia. Na Fase 25, ELE vai te caçar!"
: "Atravesse as ruas até a casa abandonada. Na Fase 2 há um altar e na Fase 10 a Loja do Verity.";
DialogSys.play(["O pacto está assinado, " + GameState.playerName + "...", modeTxt]); 
}             
}
else if(data.isHollowKnightShrine) {
openSketchfabModal();
}
else if(data.isVerityShop) {
openVerityShopModal();
}
else if(data.isCuteEntity) {
AudioSys.playCuteChime(987.77, 0.28, 0.06);
const backHint = GameState.isHardMode ? "entre nas portas dos LADOS!" : "volte pela porta de trás!";
DialogSys.play(["♡ A Entidade Fofa piscou para você! (Cuidado: o Modo Fofo é uma anomalia, " + backHint + ")"]);
}
else if(data.isLoreNote) {
openLoreModal(data.loreTitle, data.loreText);
}             
else if(data.isDoor) { 
if(GameState.currentPhase === 1 && !GameState.hasGivenName && !GameState.isDebug) {
AudioSys.playError();
flashRed();
DialogSys.play(["O portão está trancado.", "A Entidade exige que você assine o pacto antes de sair!"]);
return;
}
handleExit(data.exit, false); 
}         
}         
function checkInteractions() {             
if(isTransitioning || GameState.inCutscene || isAnyModalOpen()) { document.getElementById('interact-msg').innerText = ""; return; }             
const dir = new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(Player.pitch, Player.yaw, 0, 'YXZ'));             
interactRay.set(new THREE.Vector3(Player.x, Player.y, Player.z), dir); const intersects = interactRay.intersectObjects(interactables, false);                           
if(intersects.length > 0 && intersects[0].distance < 4.5) {                 
currentInteractable = intersects[0].object; document.getElementById('interact-msg').innerText = currentInteractable.userData.interactMsg || "Abrir Porta";                 
if(GameState.mobile) document.getElementById('btn-interact').classList.remove('hidden');             
} else { currentInteractable = null; document.getElementById('interact-msg').innerText = ""; if(GameState.mobile) document.getElementById('btn-interact').classList.add('hidden'); }         
}         
function fadeToBlack(callback) { const overlay = document.getElementById('fade-overlay'); overlay.style.opacity = '1'; setTimeout(() => { if(callback) callback(); }, 600); }         
function fadeIn() { document.getElementById('fade-overlay').style.opacity = '0'; }         
function flashRed() { const flash = document.getElementById('flash-overlay'); flash.style.opacity = '0.5'; setTimeout(() => { flash.style.opacity = '0'; }, 200); }         
document.getElementById('btn-solo').onclick = () => { 
GameState.progressPhase = 1; 
GameState.isReturning = false; 
GameState.hasGivenName = false;
GameState.isHardMode = false;
GameState.isBossChaseActive = false;
GameState.sanity = 100;
GameState.coins = 0;
GameState.perks = { boots: false, uvLight: false, detector: false, shield: 0 };
Player.speed = 10;
GameState.playerName = "Viajante";
updateHardModeUI();
updateCoinsAndPerksHUD();
startGame(true, false); 
};
document.getElementById('btn-debug-mode').onclick = () => {
if(!ATIVAR_MODO_DEBUG) return;
GameState.progressPhase = 1;
GameState.isReturning = false;
GameState.hasGivenName = true;
GameState.sanity = 100;
GameState.coins = 100;
GameState.playerName = "Tester";
updateCoinsAndPerksHUD();
startGame(true, true);
};
document.getElementById('btn-host').onclick = () => { 
GameState.progressPhase = 1; 
GameState.isReturning = false; 
GameState.hasGivenName = false;
GameState.isHardMode = false;
GameState.sanity = 100;
GameState.coins = 0;
GameState.perks = { boots: false, uvLight: false, detector: false, shield: 0 };
GameState.playerName = "Viajante";
document.getElementById('btn-host').classList.add('hidden');
document.getElementById('btn-join').classList.add('hidden');
document.getElementById('btn-solo').classList.add('hidden');
document.getElementById('btn-debug-mode').classList.add('hidden');
document.getElementById('mp-host-panel').classList.remove('hidden');
Multiplayer.initHost();
};
document.getElementById('btn-copy-id').onclick = () => {
if(currentHostId) {
const tempInput = document.createElement('input');
tempInput.value = currentHostId;
document.body.appendChild(tempInput);
tempInput.select();
document.execCommand('copy');
document.body.removeChild(tempInput);
const btn = document.getElementById('btn-copy-id');
btn.innerText = "Copiado!";
btn.style.color = "#8b0000";
setTimeout(() => { 
btn.innerText = "Copiar Código"; 
btn.style.color = "var(--text)";
}, 2000);
}
};
document.getElementById('btn-join').onclick = () => { 
document.getElementById('btn-host').classList.add('hidden');
document.getElementById('btn-join').classList.add('hidden');
document.getElementById('btn-solo').classList.add('hidden');
document.getElementById('btn-debug-mode').classList.add('hidden');
document.getElementById('mp-join-panel').classList.remove('hidden');
};
document.getElementById('btn-connect').onclick = () => {
const hostId = document.getElementById('input-host-id').value.trim();
if(hostId) Multiplayer.join(hostId);
};
const resetMenuUI = () => {
document.getElementById('mp-host-panel').classList.add('hidden');
document.getElementById('mp-join-panel').classList.add('hidden');
document.getElementById('btn-host').classList.remove('hidden');
document.getElementById('btn-join').classList.remove('hidden');
document.getElementById('btn-solo').classList.remove('hidden');
if(ATIVAR_MODO_DEBUG) {
document.getElementById('btn-debug-mode').classList.remove('hidden');
} else {
document.getElementById('btn-debug-mode').classList.add('hidden');
}
document.getElementById('mp-join-status').classList.add('hidden');
Multiplayer.reset();
};
document.getElementById('btn-cancel-host').onclick = resetMenuUI;
document.getElementById('btn-cancel-join').onclick = resetMenuUI;
document.getElementById('btn-instructions').onclick = () => { document.getElementById('menu-instructions').classList.remove('hidden'); };         
document.getElementById('btn-close-instructions').onclick = () => { document.getElementById('menu-instructions').classList.add('hidden'); };         
document.getElementById('btn-confirm-name').onclick = () => {             
const rawName = document.getElementById('input-name').value.trim();             
if(rawName) {                 
const endsWithHard = /hard$/i.test(rawName);
const cleanName = rawName.replace(/\s*hard$/i, '').trim() || rawName;
GameState.playerName = cleanName; 
GameState.hasGivenName = true;
GameState.isHardMode = endsWithHard;
updateHardModeUI();
updatePhaseHUD();
Multiplayer.sendPact(cleanName, endsWithHard);
document.getElementById('menu-name').classList.add('hidden'); 
GameState.isPaused = false; 
SaveSys.save();                 
if(GameState.isHardMode) {
loadPhase(1, 'none');
AudioSys.playBossScreech();
flashRed();
}
if(!GameState.mobile) safeRequestPointerLock();                 
if(GameState.isHardMode) {
DialogSys.play([
"🔥 PACTO HARD SELADO, " + cleanName.toUpperCase() + "! 🔥",
"A porta de trás foi trancada! Sempre que houver uma anomalia, vire e entre nas PORTAS DOS LADOS!",
"Cada anomalia superada dá MOEDAS aleatórias para gastar no Verity na Fase 10!"
]);
} else {
DialogSys.play([                     
"Pacto selado em silêncio, " + cleanName + ".", 
"Na Fase 2 você verá o Altar do Hollow Knight, e na Fase 10 encontrará a Loja do Verity antes de entrar na casa.",                     
"Cada anomalia que você identificar e voltar dará uma quantidade aleatória de moedas 🪙!"                 
]);             
}
} else {
AudioSys.playError();
}        
};         
function togglePause() {             
if(!GameState.isRunning || isTransitioning || GameState.inCutscene || isAnyModalOpen()) return; 
GameState.isPaused = !GameState.isPaused;             
if(GameState.isPaused) { 
document.getElementById('menu-pause').classList.remove('hidden'); 
if(pointerLocked) safeExitPointerLock(); 
AudioSys.stopBGM(); 
}              
else { 
document.getElementById('menu-pause').classList.add('hidden'); 
if(!GameState.mobile) safeRequestPointerLock(); 
if(GameState.isCuteMode) AudioSys.setCuteMusic();
else if(GameState.isBossChaseActive) AudioSys.setBossMusic();
else AudioSys.playBGM(); 
}         
}         
document.getElementById('btn-resume').onclick = togglePause;                  
function quitToMenu() {
endCuteMode();
GameState.isRunning = false; GameState.isPaused = false; GameState.inCutscene = false; 
GameState.isReadingLore = false; GameState.isInspectingSketchfab = false; GameState.isShoppingVerity = false;
GameState.isDebugOpen = false;
GameState.isDebug = false; GameState.isBossChaseActive = false;
GameState.debugFullbright = false; GameState.debugNoclip = false;
GameState.debugGodSanity = false; GameState.debugSuperSpeed = false; Player.speed = 10;
if(debugAmbientLight) debugAmbientLight.intensity = 0;
document.getElementById('menu-pause').classList.add('hidden'); 
document.getElementById('hud').classList.add('hidden');             
document.getElementById('boss-warning').classList.add('hidden');
document.getElementById('lore-modal').classList.add('hidden');
document.getElementById('sketchfab-modal').classList.add('hidden');
document.getElementById('erity-shop-modal').classList.add('hidden');
document.getElementById('debug-panel').classList.add('hidden');
document.getElementById('debug-hud-badge').classList.add('hidden');
document.getElementById('btn-open-debug-pause').classList.add('hidden');
document.getElementById('mobile-controls').style.display = 'none'; 
document.getElementById('menu-main').classList.remove('hidden');             
if(pointerLocked) safeExitPointerLock(); AudioSys.stopBGM(); resetMenuUI();
}         
document.getElementById('btn-quit').onclick = quitToMenu;         
function startGame(isHostInitiator, debugMode = false) {             
GameState.isDebug = ATIVAR_MODO_DEBUG && debugMode;
GameState.isDebugOpen = false;
document.getElementById('menu-main').classList.add('hidden'); 
document.getElementById('hud').classList.remove('hidden');             
if(GameState.isDebug) {
document.getElementById('debug-hud-badge').classList.remove('hidden');
document.getElementById('btn-open-debug-pause').classList.remove('hidden');
DialogSys.play(["MODO DEBUG ATIVADO: Pressione [P] para testar a Fase 2 (Hollow Knight) ou Fase 10 (Loja do Verity)."]);
} else {
document.getElementById('debug-hud-badge').classList.add('hidden');
document.getElementById('btn-open-debug-pause').classList.add('hidden');
}
if(GameState.mobile) document.getElementById('mobile-controls').style.display = 'block';             
GameState.isRunning = true; GameState.isPaused = false; GameState.inCutscene = false;
GameState.isCuteMode = false;
AudioSys.restoreMainMusic();
AudioSys.playBGM(); if(!GameState.mobile) safeRequestPointerLock(); 
if(isHostInitiator) {
loadPhase(GameState.progressPhase);         
}
}         
let phantomStepTimer = 0;
function activateCuteVisuals() {
GameState.isCuteMode = true;
document.body.classList.add("cute-mode");
document.getElementById("cute-overlay").classList.remove("hidden");
document.getElementById("cute-event-banner").classList.remove("hidden");
document.getElementById("cute-event-banner").textContent = "🌸 MODO FOFO ATIVADO! Tudo ficou fofo demais... ♡";
AudioSys.setCuteMusic();
DialogSys.play(["...Ué? Por que tudo ficou fofo de repente?"]);
}
function startCuteMode() {
if(!GameState.isRunning) return;
loadPhase(GameState.currentPhase, 'cute_mode');
}
function endCuteMode() {
if(!GameState.isCuteMode) return;
GameState.isCuteMode = false;
document.body.classList.remove("cute-mode");
document.getElementById("cute-overlay").classList.add("hidden");
document.getElementById("cute-event-banner").classList.add("hidden");
if(!GameState.isBossChaseActive) AudioSys.restoreMainMusic();
}
function gameLoop() {             
const dt = Math.min(clock.getDelta(), 0.1); const time = clock.getElapsedTime();                          
if(GameState.isRunning && !GameState.isPaused && !isAnyModalOpen()) {
const targetH = GameState.inCutscene ? Player.heightNorm : (Player.isCrouching ? Player.heightCrouch : Player.heightNorm);                 
Player.y += (targetH - Player.y) * 10 * dt;                 
let moveZ = 0; let moveX = 0;                 
if(!GameState.inCutscene) {                     
if(GameState.mobile) { moveX = Player.joyX; moveZ = Player.joyY; }                      
else { if(Player.moveF) moveZ -= 1; if(Player.moveB) moveZ += 1; if(Player.moveL) moveX -= 1; if(Player.moveR) moveX += 1; }                 
}                 
let isMoving = false;                 
if(moveX !== 0 || moveZ !== 0) {                     
isMoving = true; const len = Math.sqrt(moveX*moveX + moveZ*moveZ); moveX /= len; moveZ /= len;                     
let curSpeed = Player.speed; if(Player.isRunning && !Player.isCrouching) curSpeed *= Player.runMult; if(Player.isCrouching) curSpeed *= Player.crouchMult;                     
const sinY = Math.sin(Player.yaw); const cosY = Math.cos(Player.yaw);                     
const dx = (moveX * cosY + moveZ * sinY) * curSpeed * dt; 
const dz = (moveZ * cosY - moveX * sinY) * curSpeed * dt;                     
const nextX = Player.x + dx; const nextZ = Player.z + dz; const maxWX = (LevelConfig.corridorWidth/2) - Player.radius;                     
const endPhaseLimit = GameState.isHardMode ? 30 : 25;
if(GameState.debugNoclip) {
Player.x = nextX; Player.z = nextZ;
} else {
if(nextX > -maxWX && nextX < maxWX) Player.x = nextX;                     
if(GameState.currentPhase < endPhaseLimit && nextZ > maxDoorZ && nextZ < 19) Player.z = nextZ;                     
}
AudioSys.playStep();
stepDistAccum += Math.sqrt(dx*dx + dz*dz);
if(stepDistAccum > 2.2) {
stepDistAccum = 0;
spawnFootprint(Player.x, Player.z, Player.yaw, false);
}
}                 
if(GameState.isDebug) {
document.getElementById('dbg-telemetry').innerText = 
`Fase: ${GameState.currentPhase} | Moedas: ${GameState.coins} | Hard: ${GameState.isHardMode ? 'SIM' : 'NÃO'} | Anomalia: ${GameState.anomalyType || 'Nenhuma (Normal)'} | Pos: (${Player.x.toFixed(1)}, ${Player.z.toFixed(1)})`;
}
// --- SISTEMA DE SANIDADE ---
if(GameState.debugGodSanity) {
GameState.sanity = 100;
} else {
const uvFactor = GameState.perks.uvLight ? 0.55 : 1.0;
const sanityDrain = ((Player.flashlightOn ? 0.35 : 1.15) + (GameState.hasAnomaly ? 0.45 : 0) + (GameState.isBossChaseActive ? 0.65 : 0)) * uvFactor;
GameState.sanity = Math.max(0, GameState.sanity - sanityDrain * dt);
}
document.getElementById('sanity-display').innerText = "SANIDADE: " + Math.ceil(GameState.sanity) + "%";
document.getElementById('sanity-display').style.color = GameState.sanity < 45 ? "#b30000" : "#aaa";
const postFx = document.getElementById('post-fx');
if(GameState.sanity < 60) {
const stress = (60 - GameState.sanity) / 60;
camera.fov = 75 + Math.sin(time * 7.5) * (stress * 4.5);
camera.updateProjectionMatrix();
postFx.style.boxShadow = `inset 0 0 ${80 + stress * 70}px rgba(${Math.floor(stress * 140)}, 0, 0, 0.95)`;
phantomStepTimer += dt;
if(phantomStepTimer > 9.5 && Math.random() < 0.02) {
phantomStepTimer = 0;
AudioSys.playPhantomStep();
}
} else {
if(Math.abs(camera.fov - 75) > 0.1) { camera.fov = 75; camera.updateProjectionMatrix(); }
postFx.style.boxShadow = "inset 0 0 80px rgba(0,0,0,0.95)";
}
if(playerFlashlight && Player.flashlightOn) {
const baseFlash = GameState.perks.uvLight ? 2.35 : 1.8;
if(GameState.hasAnomaly && Math.sin(time * 23) > 0.92) {
playerFlashlight.intensity = 0.25;
} else {
playerFlashlight.intensity = baseFlash;
}
}
// --- ATUALIZAÇÃO DAS ANOMALIAS COMPORTAMENTAIS ---
if(dynamicAnomalyObjects.bloodMat) {
const targetOp = (GameState.perks.uvLight || !Player.flashlightOn) ? 0.92 : 0.0;
dynamicAnomalyObjects.bloodMat.opacity = THREE.MathUtils.lerp(dynamicAnomalyObjects.bloodMat.opacity, targetOp, 0.12);
}
if(dynamicAnomalyObjects.swingPivot) {
dynamicAnomalyObjects.swingPivot.rotation.z = Math.sin(time * 3.8) * 0.65;
}
if(dynamicAnomalyObjects.phoneLight) {
dynamicAnomalyObjects.phoneLight.intensity = (Math.sin(time * 12) + 1) * 1.1;
dynamicAnomalyObjects.phoneTimer += dt;
if(dynamicAnomalyObjects.phoneTimer > 2.2) {
dynamicAnomalyObjects.phoneTimer = 0;
if(Math.abs(Player.z - (-36)) < 35) AudioSys.playPhoneRing();
}
}
if(dynamicAnomalyObjects.delayedShadow) {
playerHistory.push({ x: Player.x, z: Player.z, yaw: Player.yaw });
if(playerHistory.length > 75) {
const past = playerHistory.shift();
dynamicAnomalyObjects.delayedShadow.position.set(past.x, 0, past.z);
dynamicAnomalyObjects.delayedShadow.rotation.y = past.yaw;
}
}
if(dynamicAnomalyObjects.watchingStatue) {
const st = dynamicAnomalyObjects.watchingStatue;
const toStatue = new THREE.Vector3(st.position.x - Player.x, 0, st.position.z - Player.z).normalize();
const lookDir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, Player.yaw, 0));
const dot = lookDir.dot(toStatue);
if(dot < 0.25) {
st.position.x = THREE.MathUtils.lerp(st.position.x, Player.x, dt * 0.55);
st.position.z = THREE.MathUtils.lerp(st.position.z, Player.z, dt * 0.55);
st.lookAt(Player.x, 0, Player.z);
}
}
corridorLights.forEach(cl => {
const flicker = Math.sin(time * 18 + cl.seed) * Math.sin(time * 7 + cl.seed);
cl.light.intensity = cl.baseIntensity + (flicker > 0.85 ? -0.35 : flicker * 0.04);
});
const animSpeed = Player.isRunning ? 16 : 11;                 
if (isMoving && !Player.isCrouching && !GameState.inCutscene) {                     
const swing = Math.sin(time * animSpeed);                     
lArmPivot.rotation.x = swing * 0.5; rArmPivot.rotation.x = -swing * 0.25;                     
lLegPivot.rotation.x = -swing * 0.55; rLegPivot.rotation.x = swing * 0.55;                     
camera.position.y = Math.abs(Math.sin(time * animSpeed)) * 0.08;                     
camera.position.x = Math.cos(time * animSpeed * 0.5) * 0.04;                 
} else {                     
lArmPivot.rotation.x = THREE.MathUtils.lerp(lArmPivot.rotation.x, 0, 0.1); rArmPivot.rotation.x = THREE.MathUtils.lerp(rArmPivot.rotation.x, 0, 0.1);                     
lLegPivot.rotation.x = THREE.MathUtils.lerp(lLegPivot.rotation.x, 0, 0.1); rLegPivot.rotation.x = THREE.MathUtils.lerp(rLegPivot.rotation.x, 0, 0.1);                     
camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0, 0.1); camera.position.x = THREE.MathUtils.lerp(camera.position.x, 0, 0.1);                 
}                                  
if(Player.isCrouching && !GameState.inCutscene) bodyGroup.position.y = THREE.MathUtils.lerp(bodyGroup.position.y, -0.6, 0.1);                 
else bodyGroup.position.y = THREE.MathUtils.lerp(bodyGroup.position.y, 0, 0.1);                 
if (cliffCutsceneData && cliffCutsceneData.active) {
updateCliffEscapeCutscene(dt, time);
} else {
playerRig.position.set(Player.x, Player.y, Player.z);                 
playerRig.rotation.y = Player.yaw; camera.rotation.x = Player.pitch;                                  
if(activeWallBoss) {
updateWallCrawlerBoss(dt, time);
}
}
cuteParticles.forEach(p => {
p.position.y -= p.userData.speedY * dt;
p.position.x += Math.sin(time * 2 + p.userData.phase) * 0.015;
p.rotation.y += dt * 1.5;
if(p.position.y < 0.3) p.position.y = 7.8;
});
animatedEntities.forEach(ent => {                     
if(ent.userData && ent.userData.isFlea && ent.userData.glitchMat) {                         
ent.userData.glitchMat.uniforms.time.value = time; 
}
if(ent.userData && ent.userData.isCuteEntity) {
ent.position.y = Math.sin(time * 3) * 0.12;
ent.lookAt(Player.x, ent.position.y, Player.z);
if(ent.userData.floatingHeart) ent.userData.floatingHeart.rotation.y = time * 2.2;
}
if(ent.userData && ent.userData.isHKShrine) {
ent.userData.knightPivot.position.y = 1.72 + Math.sin(time * 2.5) * 0.08;
ent.userData.knightPivot.rotation.y = Math.sin(time * 1.2) * 0.35;
ent.userData.runeRing.rotation.z = time * 1.5;
if (ent.userData.soulOrbs) ent.userData.soulOrbs.rotation.y = -time * 1.8;
}
if(ent.userData && ent.userData.isVerityEntity) {
ent.userData.erityPivot.position.y = 2.35 + Math.sin(time * 3.2) * 0.14;
ent.userData.erityPivot.lookAt(Player.x, ent.userData.erityPivot.position.y + 0.3, Player.z);
if(ent.userData.hitBox) {
ent.userData.hitBox.userData.interactMsg = "😊 Falar com Verity - Abrir Loja (Moedas: " + GameState.coins + " 🪙) [E]";
}
}
});                 
checkInteractions(); 
Multiplayer.sendPos(isMoving);
if(Multiplayer.otherPlayerPos.active) {
if(!Multiplayer.mesh) Multiplayer.mesh = createOtherPlayerMesh();
const targetY = Multiplayer.otherPlayerPos.isCrouching ? -0.6 : 0;
Multiplayer.mesh.position.lerp(new THREE.Vector3(Multiplayer.otherPlayerPos.x, targetY, Multiplayer.otherPlayerPos.z), 0.25);
Multiplayer.mesh.rotation.y = Multiplayer.otherPlayerPos.yaw;
const rig = Multiplayer.mesh.userData;
if(rig) {
rig.headPivot.rotation.x = Multiplayer.otherPlayerPos.pitch;
if(rig.coopLight) rig.coopLight.visible = Multiplayer.otherPlayerPos.flashlightOn;
if(Multiplayer.otherPlayerPos.isMoving) {
const cSwing = Math.sin(time * 12) * 0.55;
rig.lLeg.rotation.x = -cSwing;
rig.rLeg.rotation.x = cSwing;
rig.lArm.rotation.x = cSwing * 0.7;
} else {
rig.lLeg.rotation.x = THREE.MathUtils.lerp(rig.lLeg.rotation.x, 0, 0.15);
rig.rLeg.rotation.x = THREE.MathUtils.lerp(rig.rLeg.rotation.x, 0, 0.15);
rig.lArm.rotation.x = THREE.MathUtils.lerp(rig.lArm.rotation.x, 0, 0.15);
}
}
}
}             
renderer.render(scene, camera);         
}         
initEngine();     

/* GAMEBOOST ADAPTATIVO: seleção inicial de desempenho, sem botão permanente */
(function(){
  if(window.__gameBoostSetupAdded) return;
  window.__gameBoostSetupAdded = true;
  var css = '#gb-startup{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.88);font:15px system-ui,sans-serif;color:#f4f7fb;box-sizing:border-box}#gb-startup *{box-sizing:border-box}#gb-card{width:min(390px,100%);padding:22px;border:1px solid #39465a;border-radius:17px;background:#101722;box-shadow:0 18px 60px #000b}#gb-card h2{margin:0 0 8px;font-size:23px;color:#fff}#gb-card p{margin:0 0 17px;color:#b8c3d4;line-height:1.45}#gb-card label{display:block;margin:13px 0 6px;color:#cbd5e1;font-size:13px}#gb-card select,#gb-card button{width:100%;padding:12px;border-radius:10px;border:1px solid #39465a;background:#080d14;color:#fff;font:inherit}#gb-card button{margin-top:18px;background:#e63e4b;border:0;font-weight:800;cursor:pointer}#gb-card .gb-note{font-size:12px;color:#93a4ba;margin:12px 0 0}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var modal=document.createElement('div');modal.id='gb-startup';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','gb-title');
  modal.innerHTML='<div id="gb-card"><h2 id="gb-title"><i class="fa-solid fa-gauge-high" aria-hidden="true"></i> Configurar desempenho</h2><p>Escolha o tipo de aparelho e a potência antes de jogar.</p><label for="gb-device">Tipo de aparelho</label><select id="gb-device"><option value="pc">PC / computador</option><option value="mobile">Mobile / celular</option><option value="tablet">Tablet</option></select><label for="gb-power">Potência do aparelho</label><select id="gb-power"><option value="old">Antigo / fraco</option><option value="medium">Médio</option><option value="strong">Potente</option></select><button id="gb-apply" type="button"><i class="fa-solid fa-check" aria-hidden="true"></i> Confirmar e jogar</button><p class="gb-note">Essa escolha será aplicada agora. A janela fecha e não deixa botão sobre o jogo.</p></div>';
  function mount(){
    if(!document.body){setTimeout(mount,100);return;}
    document.body.appendChild(modal);
    var initialDevice="mobile", initialPower="medium";
    var ds=document.getElementById('gb-device'), ps=document.getElementById('gb-power');
    ds.value=initialDevice;ps.value=initialPower;
    function apply(){
      var device=ds.value,power=ps.value;
      var ratios={mobile:{old:.65,medium:.85,strong:1.05},tablet:{old:.7,medium:1.0,strong:1.2},pc:{old:.8,medium:1.15,strong:1.6}};
      var shadows={mobile:{old:false,medium:false,strong:false},tablet:{old:false,medium:false,strong:true},pc:{old:false,medium:true,strong:true}};
      var r=window.__gameBoostRenderer;
      if(r && typeof r.setPixelRatio==='function'){
        r.setPixelRatio(Math.min(window.devicePixelRatio||1,ratios[device][power]));
        if(r.shadowMap){
          r.shadowMap.enabled=shadows[device][power];
          if(window.THREE)r.shadowMap.type=power==='old'?THREE.BasicShadowMap:(power==='medium'?THREE.PCFShadowMap:THREE.PCFSoftShadowMap);
        }
        if(typeof r.setSize==='function')r.setSize(window.innerWidth,window.innerHeight);
      }
      modal.remove();
      window.__gameBoostProfile={device:device,power:power};
    }
    document.getElementById('gb-apply').addEventListener('click',apply);
    // Espera o carregamento original terminar e o menu principal do jogo aparecer.
    var attempts=0;
    function waitForGameReady(){
      if(!document.getElementById('gb-startup'))return;
      var loading=document.getElementById('loading-text');
      var menuButtons=document.getElementById('main-menu-buttons');
      var loadingFinished=loading && (loading.classList.contains('hidden') || getComputedStyle(loading).display==='none');
      var menuReady=menuButtons && !menuButtons.classList.contains('hidden');
      if(loadingFinished || menuReady){
        modal.style.display='flex';
        ds.focus({preventScroll:true});
        return;
      }
      attempts++;
      if(attempts<600)setTimeout(waitForGameReady,250);
      else modal.style.display='flex';
    }
    waitForGameReady();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
  (() => {
    const fa = document.createElement("link");
    fa.rel = "stylesheet";
    fa.href = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css";
    document.head.appendChild(fa);

    const css = document.createElement("style");
    css.textContent = `
        #cute-overlay::after {
            content: none !important;
            display: none !important;
        }

        #cute-event-banner {
            animation: none !important;
            text-shadow: none !important;
        }

        #hard-mode-badge {
            animation: none !important;
            text-shadow: none !important;
        }

        .fa-replacement {
            display: inline-block;
            font-family: "Font Awesome 6 Free";
            font-weight: 900;
            font-style: normal;
            font-size: 0.95em;
            margin-right: 0.3em;
            vertical-align: baseline;
        }

        .fa-replacement.fa-solid {
            font-family: "Font Awesome 6 Free";
        }

        .fa-replacement.fa-brands {
            font-family: "Font Awesome 6 Brands";
        }
    `;
    document.head.appendChild(css);

    const icons = {
        "🔥": "fa-fire",
        "💀": "fa-skull",
        "👁️": "fa-eye",
        "👁": "fa-eye",
        "🛠️": "fa-screwdriver-wrench",
        "🛠": "fa-screwdriver-wrench",
        "➡️": "fa-arrow-right",
        "➡": "fa-arrow-right",
        "🏙️": "fa-city",
        "🏙": "fa-city",
        "🗡️": "fa-khanda",
        "🗡": "fa-khanda",
        "😊": "fa-face-smile",
        "🚪": "fa-door-open",
        "👹": "fa-dragon",
        "🏔️": "fa-mountain",
        "🏔": "fa-mountain",
        "👥": "fa-user-group",
        "🪙": "fa-coins",
        "🌸": "fa-spa",
        "🧁": "fa-cake-candles",
        "🪑": "fa-chair",
        "🌳": "fa-tree",
        "🖼️": "fa-image",
        "🖼": "fa-image",
        "🩸": "fa-droplet",
        "🚨": "fa-triangle-exclamation",
        "👤": "fa-user",
        "♾️": "fa-infinity",
        "♾": "fa-infinity",
        "🌀": "fa-tornado",
        "📦": "fa-box",
        "🕒": "fa-clock",
        "🎠": "fa-horse",
        "☎️": "fa-phone",
        "☎": "fa-phone",
        "🔦": "fa-flashlight",
        "🗿": "fa-monument",
        "🎭": "fa-masks-theater",
        "☀️": "fa-sun",
        "☀": "fa-sun",
        "👻": "fa-ghost",
        "⚡": "fa-bolt",
        "🧠": "fa-brain",
        "😱": "fa-face-surprise",
        "🕷️": "fa-spider",
        "🕷": "fa-spider",
        "♡": "fa-heart",
        "❤️": "fa-heart",
        "💗": "fa-heart",
        "⚠️": "fa-triangle-exclamation",
        "⚠": "fa-triangle-exclamation",
        "🎮": "fa-gamepad",
        "🔊": "fa-volume-high",
        "🔇": "fa-volume-xmark",
        "🔑": "fa-key",
        "⭐": "fa-star",
        "💡": "fa-lightbulb",
        "❌": "fa-xmark",
        "✅": "fa-check",
        "❗": "fa-circle-exclamation",
        "❓": "fa-circle-question"
    };

    const emojiRegex = new RegExp(
        Object.keys(icons)
            .sort((a, b) => b.length - a.length)
            .map(e => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
            .join("|"),
        "gu"
    );

    function replaceEmojis(root) {
        if (!root) return;

        const walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_TEXT,
            {
                acceptNode(node) {
                    const parent = node.parentElement;

                    if (!parent) return NodeFilter.FILTER_REJECT;

                    if (
                        parent.closest(
                            "script, style, textarea, input, select, option, .fa-replacement"
                        )
                    ) {
                        return NodeFilter.FILTER_REJECT;
                    }

                    if (!emojiRegex.test(node.nodeValue)) {
                        emojiRegex.lastIndex = 0;
                        return NodeFilter.FILTER_REJECT;
                    }

                    emojiRegex.lastIndex = 0;
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );

        const nodes = [];
        while (walker.nextNode()) {
            nodes.push(walker.currentNode);
        }

        for (const node of nodes) {
            const text = node.nodeValue;
            const fragment = document.createDocumentFragment();
            let lastIndex = 0;

            emojiRegex.lastIndex = 0;

            for (const match of text.matchAll(emojiRegex)) {
                const emoji = match[0];
                const index = match.index;

                fragment.appendChild(
                    document.createTextNode(text.slice(lastIndex, index))
                );

                const icon = document.createElement("i");
                icon.className =
                    "fa-solid " + (icons[emoji] || "fa-circle");
                icon.setAttribute("aria-hidden", "true");
                icon.classList.add("fa-replacement");

                fragment.appendChild(icon);
                lastIndex = index + emoji.length;
            }

            fragment.appendChild(
                document.createTextNode(text.slice(lastIndex))
            );

            node.parentNode.replaceChild(fragment, node);
        }
    }

    function removeVisualPollution(root) {
        if (!root || root.nodeType !== 1) return;

        const elements = [
            ...(root.matches?.("*") ? [root] : []),
            ...(root.querySelectorAll ? root.querySelectorAll("*") : [])
        ];

        for (const element of elements) {
            const animation = getComputedStyle(element).animationName;

            if (
                animation &&
                animation !== "none" &&
                /pulse|blink|flash|flicker/i.test(animation)
            ) {
                element.style.setProperty("animation", "none", "important");
                element.style.setProperty(
                    "text-shadow",
                    "none",
                    "important"
                );
            }
        }
    }

    function clean(root = document.body) {
        replaceEmojis(root);
        removeVisualPollution(root);
    }

    function start() {
        clean();

        const observer = new MutationObserver(records => {
            for (const record of records) {
                if (record.type === "characterData") {
                    const parent = record.target.parentElement;

                    if (parent) {
                        replaceEmojis(parent);
                        removeVisualPollution(parent);
                    }
                }

                for (const node of record.addedNodes) {
                    if (node.nodeType === Node.ELEMENT_NODE) {
                        clean(node);
                    } else if (node.nodeType === Node.TEXT_NODE) {
                        const parent = node.parentElement;

                        if (parent) {
                            replaceEmojis(parent);
                        }
                    }
                }
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start, {
            once: true
        });
    } else {
        start();
    }
})();
(() => {
    const style = document.createElement("style");

    style.textContent = `
        #hard-mode-badge,
        #boss-warning,
        #cute-event-banner,
        #coin-reward-toast {
            visibility: hidden !important;
            opacity: 0 !important;
            animation: none !important;
            text-shadow: none !important;
        }

        #cute-overlay::after {
            content: none !important;
            display: none !important;
        }
    `;

    document.head.appendChild(style);
})();
