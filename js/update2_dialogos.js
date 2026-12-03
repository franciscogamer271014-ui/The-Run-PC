
// THE RUN - UPDATE 2
// Diálogo secreto

window.addEventListener("keydown", function(event) {

    if (event.code !== "KeyJ") return;

    if (!GameState.isRunning) return;
    if (GameState.isPaused) return;
    if (GameState.inCutscene) return;
    if (isAnyModalOpen()) return;

    DialogSys.play([
        "??? : Você realmente acredita que está sozinho?",
        "??? : Nós estamos observando cada passo seu.",
        "??? : Não deveria ter encontrado aqueles documentos...",
        "??? : Agora que sabe demais, não existe volta."
    ]);

});

console.log("[UPDATE 2] Diálogo secreto carregado!");
