(function () {
  var VERIFICAR_DATA = true;
  var hoje = new Date();
  var ehDia = (hoje.getDate() === 1 && hoje.getMonth() === 3 && hoje.getFullYear() === 2027);

  if (!VERIFICAR_DATA || ehDia) {
    var checkFofo = setInterval(function () {
      if (typeof GameState === "undefined" || typeof loadPhase !== "function") return;
      clearInterval(checkFofo);

      endCuteMode = function () {};
      window.endCuteMode = endCuteMode;

      var oldLoad = loadPhase;
      var wrappedLoad = function (phaseIndex, forcedAnomaly, forceCutscene) {
        GameState.isCuteMode = true;
        document.body.classList.add("cute-mode");

        var overlay = document.getElementById("cute-overlay");
        if (overlay) overlay.classList.remove("hidden");

        var r = oldLoad.call(this, phaseIndex, forcedAnomaly, forceCutscene);

        GameState.isCuteMode = true;
        document.body.classList.add("cute-mode");
        if (overlay) overlay.classList.remove("hidden");

        if (typeof AudioSys !== "undefined" && typeof AudioSys.setCuteMusic === "function") {
          AudioSys.setCuteMusic();
        }
        return r;
      };

      loadPhase = wrappedLoad;
      window.loadPhase = wrappedLoad;

      if (GameState.isRunning) {
        wrappedLoad(GameState.currentPhase);
      }
    }, 300);
  }

  function replaceVerityText(node) {
    if (node.nodeType === 3) {
      node.nodeValue = node.nodeValue.replace(/\bverity\b/gi, "Erity");
    } else if (node.nodeType === 1 && node.nodeName !== "SCRIPT" && node.nodeName !== "STYLE") {
      node.childNodes.forEach(replaceVerityText);
    }
  }

  window.addEventListener("load", function () {
    replaceVerityText(document.body);
  });

  var checkDialog = setInterval(function () {
    if (typeof DialogSys !== "undefined" && typeof DialogSys.play === "function") {
      clearInterval(checkDialog);

      var oldPlay = DialogSys.play;
      DialogSys.play = function (texts, onComplete) {
        var replacedTexts = Array.isArray(texts)
          ? texts.map(function (txt) {
              return typeof txt === "string" ? txt.replace(/\bverity\b/gi, "Erity") : txt;
            })
          : texts;
        return oldPlay.call(this, replacedTexts, onComplete);
      };
    }
  }, 300);
})();

setTimeout(function () {
  document.querySelectorAll("audio").forEach(function (a) {
    if (
      a.src.includes("revision-mixdown") ||
      (typeof LINK_MUSICA_PRINCIPAL !== "undefined" && a.src.includes(LINK_MUSICA_PRINCIPAL))
    ) {
      a.volume = 0.4;
    }
  });

  if (typeof AudioSys !== "undefined" && AudioSys.bgm) {
    AudioSys.bgm.volume = 0.4;
  }
}, 600);