(() => {
  "use strict";

  const INTERVAL = 300;
  const DELAY = 1000;

  let introDetected = false;
  let started = false;

  function getAddon() {
    return window.TheRunUpdate2;
  }

  function startSecondFloor() {
    if (started) return;

    const addon = getAddon();

    if (!addon || typeof addon.enterSecondFloor !== "function") {
      return;
    }

    started = true;

    setTimeout(() => {
      try {
        addon.enterSecondFloor();
        console.log("[The Run] Segundo Andar iniciado.");
      } catch (error) {
        started = false;
        console.error("[The Run] Erro:", error);
      }
    }, DELAY);
  }

  function check() {
    const state = window.GameState;

    if (!state) return;

    if (state.inCutscene === true) {
      introDetected = true;
    }

    if (introDetected && state.inCutscene === false) {
      startSecondFloor();
    }
  }

  setInterval(check, INTERVAL);

  console.log("[The Run] Sistema de transição carregado.");
})();