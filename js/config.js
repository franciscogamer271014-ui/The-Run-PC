         
const ATIVAR_MODO_DEBUG = true;
const AUDIO_CONFIG = {             
LINK_MUSICA_PRINCIPAL: "https://ia601405.us.archive.org/14/items/revision-mixdown-final-video_20261028/revision-mixdown-final-video.mp3",              
LINK_MUSICA_CHEGADA: "https://mp3tourl.com/audio/1789922070785-6d5a1eaa-d102-4a59-ae37-67455aa4d4e5.m4a",
LINK_MUSICA_BOSS_HARD: "https://audio.jukehost.co.uk/01a236f9-298e-7259-94a9-44391e2db1ed.mp3",
LINK_MUSICA_FOFA: "https://audio.jukehost.co.uk/01a23bc8-4eba-7326-815e-70cfc3ec80aa.mp3",             
LINK_SOM_PASSO: "https://mp3tourl.com/audio/1789921625822-10708adf-4621-444e-86dc-5be0fb4e5389.mp3",             
LINK_SOM_ANOMALIA_ERRO: "https://mp3tourl.com/audio/1789922132495-5e1fd5e6-0fd2-470b-99e2-eb13c5bfce7b.mp3"         
};     
(function () {
  var savedMusicState = null;
  var wasMenuOpen = false;

  function isPauseOrDebugOpen() {
    var paused = typeof GameState !== "undefined" && !!GameState.isPaused;
    var debugOpen = typeof GameState !== "undefined" && !!GameState.isDebugOpen;

    var pauseEl = document.getElementById("menu-pause");
    var debugEl = document.getElementById("debug-panel");

    var pauseVisible = !!(pauseEl && !pauseEl.classList.contains("hidden") && pauseEl.offsetParent !== null);
    var debugVisible = !!(debugEl && !debugEl.classList.contains("hidden") && debugEl.offsetParent !== null);

    return paused || debugOpen || pauseVisible || debugVisible;
  }

  function snapshotAndStopAllAudio() {
    if (typeof AudioSys === "undefined" || !AudioSys) return;

    if (!savedMusicState) {
      savedMusicState = {
        bossMusicActive: !!AudioSys.bossMusicActive,
        cuteMusicActive: !!AudioSys.cuteMusicActive,
        bgmTime: AudioSys.bgm && typeof AudioSys.bgm.currentTime === "number" ? AudioSys.bgm.currentTime : 0,
        bossTime: AudioSys.bossBgm && typeof AudioSys.bossBgm.currentTime === "number" ? AudioSys.bossBgm.currentTime : 0,
        arriveTime: AudioSys.arrive && typeof AudioSys.arrive.currentTime === "number" ? AudioSys.arrive.currentTime : 0
      };
    }

    if (typeof AudioSys.stopBGM === "function") {
      AudioSys.stopBGM();
    }

    ["bgm", "bossBgm", "arrive", "step", "phantomStep", "error"].forEach(function (key) {
      var el = AudioSys[key];
      if (el && typeof el.pause === "function") {
        el.pause();
      }
    });

    document.querySelectorAll("audio").forEach(function (a) {
      if (typeof a.pause === "function") {
        a.pause();
      }
    });
  }

  function resumeSavedAudio() {
    if (typeof AudioSys === "undefined" || !AudioSys) {
      savedMusicState = null;
      return;
    }

    var stateToRestore = savedMusicState;
    savedMusicState = null;

    if (typeof GameState !== "undefined" && (!GameState.isRunning || GameState.isPaused || GameState.isDebugOpen)) {
      return;
    }

    if (stateToRestore && stateToRestore.bossMusicActive) {
      AudioSys.bossMusicActive = false;
      if (typeof AudioSys.setBossMusic === "function") {
        AudioSys.setBossMusic();
      }
      if (AudioSys.bossBgm && stateToRestore.bossTime > 0) {
        try { AudioSys.bossBgm.currentTime = stateToRestore.bossTime; } catch (e) {}
      }
      return;
    }

    if (stateToRestore && stateToRestore.cuteMusicActive) {
      AudioSys.cuteMusicActive = false;
      if (typeof AudioSys.setCuteMusic === "function") {
        AudioSys.setCuteMusic();
      }
      return;
    }

    if (AudioSys.bgm) {
      if (stateToRestore && stateToRestore.bgmTime > 0) {
        try { AudioSys.bgm.currentTime = stateToRestore.bgmTime; } catch (e) {}
      }
      if (typeof AudioSys.playBGM === "function") {
        AudioSys.playBGM();
      } else {
        AudioSys.bgm.play().catch(function () {});
      }
    }
  }

  setInterval(function () {
    var openNow = isPauseOrDebugOpen();

    if (openNow) {
      wasMenuOpen = true;
      snapshotAndStopAllAudio();
    } else if (wasMenuOpen) {
      wasMenuOpen = false;
      resumeSavedAudio();
    }
  }, 80);
})();