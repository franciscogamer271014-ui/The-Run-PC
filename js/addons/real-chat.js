(function () {
  if (window.__THE_RUN_REAL_CHAT_INSTALLED__) return;
  window.__THE_RUN_REAL_CHAT_INSTALLED__ = true;

  var STORAGE_NAME_KEY = "the_run_real_chat_name";
  var CHAT_KEY_CODE = "KeyY";
  var WARNING_TEXT = "O chat não possuí filtros, tome cuidado com quem você joga.";

  var isOpen = false;
  var unreadCount = 0;
  var suppressPauseUntil = 0;
  var hookedConns = new WeakSet();
  var pauseHooked = false;

  var wrapperEl = null;
  var toggleBtn = null;
  var panelEl = null;
  var messagesEl = null;
  var warningEl = null;
  var inputEl = null;
  var badgeEl = null;

  var preGameNameBoxEl = null;
  var preGameNameInputEl = null;

  function loadSavedName() {
    try {
      var saved = localStorage.getItem(STORAGE_NAME_KEY);
      if (saved && saved.trim()) return saved.trim().slice(0, 24);
    } catch (e) {}
    return "";
  }

  function saveName(name) {
    var clean = String(name || "").trim().slice(0, 24);
    try {
      if (clean) {
        localStorage.setItem(STORAGE_NAME_KEY, clean);
      } else {
        localStorage.removeItem(STORAGE_NAME_KEY);
      }
    } catch (e) {}
    if (clean) {
      try {
        if (typeof GameState !== "undefined" && GameState) {
          GameState.playerName = clean;
          GameState.hasGivenName = true;
        }
      } catch (e) {}
      try {
        var gameNameInput = document.getElementById("input-name");
        if (gameNameInput && !gameNameInput.value) {
          gameNameInput.value = clean;
        }
      } catch (e) {}
    }
    return clean;
  }

  function getActiveName() {
    var fromStorage = loadSavedName();
    if (fromStorage) return fromStorage;
    try {
      if (preGameNameInputEl && preGameNameInputEl.value.trim()) {
        return preGameNameInputEl.value.trim().slice(0, 24);
      }
    } catch (e) {}
    try {
      if (typeof GameState !== "undefined" && GameState.playerName && GameState.playerName !== "Viajante") {
        return String(GameState.playerName).trim().slice(0, 24);
      }
    } catch (e) {}
    try {
      if (typeof Multiplayer !== "undefined" && Multiplayer.isHost) return "Host";
    } catch (e) {}
    return "Jogador";
  }

  function isGameRunning() {
    try {
      return typeof GameState !== "undefined" && !!GameState.isRunning;
    } catch (e) {
      return false;
    }
  }

  function isMultiplayerActive() {
    var mp = null;
    try {
      if (typeof Multiplayer !== "undefined") mp = Multiplayer;
    } catch (e) {}
    if (!mp) return false;

    var hasOpenConn = !!(mp.conn && mp.conn.open);
    var hasOtherPlayer = !!(mp.otherPlayerPos && mp.otherPlayerPos.active);
    return !!(mp.isActive || hasOpenConn || hasOtherPlayer);
  }

  function canShowChat() {
    return isGameRunning() && isMultiplayerActive();
  }

  function forceUnpause() {
    try {
      if (typeof GameState !== "undefined" && GameState) {
        GameState.isPaused = false;
      }
    } catch (e) {}
    var pauseMenu = document.getElementById("menu-pause");
    if (pauseMenu) pauseMenu.classList.add("hidden");
  }

  function hookPauseSystem() {
    if (pauseHooked) return;
    if (typeof window.togglePause === "function") {
      var origTogglePause = window.togglePause;
      window.togglePause = function () {
        if (isOpen || Date.now() < suppressPauseUntil) {
          forceUnpause();
          return;
        }
        return origTogglePause.apply(this, arguments);
      };
      pauseHooked = true;
    }
  }

  function getActivePeerConn() {
    var mp = null;
    try {
      if (typeof Multiplayer !== "undefined") mp = Multiplayer;
    } catch (e) {}
    if (!mp) return null;

    if (mp.conn && mp.conn.open) return mp.conn;
    if (mp.peer && mp.peer.connections) {
      var keys = Object.keys(mp.peer.connections);
      for (var i = 0; i < keys.length; i++) {
        var list = mp.peer.connections[keys[i]];
        if (Array.isArray(list)) {
          for (var j = 0; j < list.length; j++) {
            if (list[j] && list[j].open) return list[j];
          }
        }
      }
    }
    return null;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function ensureWarningAtTop() {
    if (!messagesEl) return;
    if (!warningEl) {
      warningEl = document.createElement("div");
      warningEl.id = "tr-real-chat-warning";
      warningEl.textContent = WARNING_TEXT;
    }
    if (messagesEl.firstChild !== warningEl) {
      messagesEl.insertBefore(warningEl, messagesEl.firstChild);
    }
  }

  function appendMessage(sender, text, isSelf) {
    if (!messagesEl) return;
    ensureWarningAtTop();

    var cleanText = String(text || "").trim();
    if (!cleanText) return;

    var item = document.createElement("div");
    item.className = "tr-real-chat-msg " + (isSelf ? "is-self" : "is-remote");
    item.innerHTML =
      '<span class="tr-real-chat-author">' + escapeHtml(sender) + "</span>" +
      '<div class="tr-real-chat-text">' + escapeHtml(cleanText) + "</div>";

    messagesEl.appendChild(item);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    if (!isSelf && !isOpen) {
      unreadCount++;
      updateUnreadBadge();
    }
  }

  function updateUnreadBadge() {
    if (!badgeEl) return;
    if (unreadCount > 0 && !isOpen) {
      badgeEl.textContent = unreadCount > 9 ? "9+" : String(unreadCount);
      badgeEl.classList.remove("is-hidden");
    } else {
      badgeEl.textContent = "";
      badgeEl.classList.add("is-hidden");
    }
  }

  function unlockPointerWithoutPause() {
    suppressPauseUntil = Date.now() + 1200;
    forceUnpause();
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      } else if (document.webkitPointerLockElement && document.webkitExitPointerLock) {
        document.webkitExitPointerLock();
      }
    } catch (e) {}
    forceUnpause();
  }

  function setChatOpen(nextState) {
    if (nextState && !canShowChat()) return;
    hookPauseSystem();
    isOpen = !!nextState;
    if (!panelEl || !toggleBtn) return;

    if (isOpen) {
      ensureWarningAtTop();
      panelEl.classList.remove("is-closed");
      toggleBtn.setAttribute("aria-expanded", "true");
      unreadCount = 0;
      updateUnreadBadge();
      unlockPointerWithoutPause();
      setTimeout(function () {
        forceUnpause();
        if (inputEl && isOpen) inputEl.focus();
      }, 25);
    } else {
      suppressPauseUntil = Date.now() + 900;
      panelEl.classList.add("is-closed");
      toggleBtn.setAttribute("aria-expanded", "false");
      if (inputEl && document.activeElement === inputEl) {
        inputEl.blur();
      }
      forceUnpause();
      try {
        if (
          typeof GameState !== "undefined" &&
          !GameState.mobile &&
          GameState.isRunning &&
          !GameState.isPaused &&
          typeof isAnyModalOpen === "function" &&
          !isAnyModalOpen() &&
          typeof safeRequestPointerLock === "function"
        ) {
          safeRequestPointerLock();
        }
      } catch (e) {}
    }
  }

  function sendChatMessage() {
    if (!inputEl) return;
    var text = inputEl.value.trim();
    if (!text) return;

    var sender = getActiveName();
    var conn = getActivePeerConn();

    if (conn && conn.open) {
      try {
        conn.send({
          type: "realChat",
          sender: sender,
          text: text,
          ts: Date.now()
        });
      } catch (e) {}
    }

    appendMessage(sender, text, true);
    inputEl.value = "";
  }

  function bindConnection(conn) {
    if (!conn || hookedConns.has(conn)) return;
    hookedConns.add(conn);

    conn.on("data", function (data) {
      if (!data || typeof data !== "object") return;
      if (data.type === "realChat" && typeof data.text === "string") {
        appendMessage(data.sender || "Parceiro", data.text, false);
      }
    });
  }

  function hookMultiplayerEvents() {
    var mp = null;
    try {
      if (typeof Multiplayer !== "undefined") mp = Multiplayer;
    } catch (e) {}
    if (!mp) return;

    if (mp.conn) bindConnection(mp.conn);

    if (!mp.__realChatSetupHooked && typeof mp.setupConn === "function") {
      var origSetupConn = mp.setupConn.bind(mp);
      mp.setupConn = function () {
        var res = origSetupConn();
        if (this.conn) bindConnection(this.conn);
        return res;
      };
      mp.__realChatSetupHooked = true;
    }

    if (!mp.__realChatResetHooked && typeof mp.reset === "function") {
      var origReset = mp.reset.bind(mp);
      mp.reset = function () {
        var res = origReset();
        setChatOpen(false);
        if (messagesEl) {
          messagesEl.innerHTML = "";
          ensureWarningAtTop();
        }
        unreadCount = 0;
        updateUnreadBadge();
        syncVisibility();
        return res;
      };
      mp.__realChatResetHooked = true;
    }
  }

  function injectStyles() {
    if (document.getElementById("tr-real-chat-styles")) return;
    var style = document.createElement("style");
    style.id = "tr-real-chat-styles";
    style.textContent = [
      "#tr-real-chat-root{position:fixed;left:16px;bottom:16px;z-index:99999;font-family:inherit;pointer-events:none;}",
      "#tr-real-chat-root.is-hidden{display:none!important;}",
      "#tr-real-chat-toggle{pointer-events:auto;position:relative;display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.25);background:rgba(14,15,20,0.92);color:#f3f4f6;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,0.45);}",
      "#tr-real-chat-toggle:hover{background:rgba(28,30,40,0.96);}",
      "#tr-real-chat-badge{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#e11d48;color:#fff;font-size:11px;font-weight:700;}",
      "#tr-real-chat-badge.is-hidden{display:none;}",
      "#tr-real-chat-panel{pointer-events:auto;width:310px;max-width:calc(100vw - 32px);height:310px;margin-bottom:10px;display:flex;flex-direction:column;border-radius:10px;border:1px solid rgba(255,255,255,0.18);background:rgba(12,13,18,0.96);color:#f3f4f6;box-shadow:0 10px 30px rgba(0,0,0,0.65);overflow:hidden;}",
      "#tr-real-chat-panel.is-closed{display:none;}",
      "#tr-real-chat-header{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-bottom:1px solid rgba(255,255,255,0.12);background:rgba(22,24,32,0.95);font-size:12px;font-weight:700;letter-spacing:0.4px;}",
      "#tr-real-chat-close{border:none;background:transparent;color:#cbd5e1;font-size:16px;line-height:1;cursor:pointer;padding:2px 6px;border-radius:4px;}",
      "#tr-real-chat-close:hover{background:rgba(255,255,255,0.12);color:#fff;}",
      "#tr-real-chat-messages{flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:8px;font-size:12.5px;}",
      "#tr-real-chat-warning{padding:8px 10px;border-radius:8px;border:1px solid rgba(250,204,21,0.55);background:rgba(234,179,8,0.18);color:#fde047;font-size:12px;font-weight:700;line-height:1.35;}",
      ".tr-real-chat-msg{max-width:88%;padding:6px 9px;border-radius:8px;word-break:break-word;background:rgba(255,255,255,0.08);align-self:flex-start;}",
      ".tr-real-chat-msg.is-self{background:rgba(59,130,246,0.25);border:1px solid rgba(96,165,250,0.35);align-self:flex-end;}",
      ".tr-real-chat-author{display:block;font-size:10.5px;font-weight:700;color:#93c5fd;margin-bottom:2px;}",
      "#tr-real-chat-form{display:flex;gap:6px;padding:8px;border-top:1px solid rgba(255,255,255,0.12);background:rgba(18,20,27,0.95);}",
      "#tr-real-chat-input{flex:1;min-width:0;padding:7px 9px;border-radius:6px;border:1px solid rgba(255,255,255,0.18);background:rgba(0,0,0,0.45);color:#fff;font-size:12.5px;outline:none;}",
      "#tr-real-chat-input:focus{border-color:#60a5fa;}",
      "#tr-real-chat-send{padding:7px 12px;border-radius:6px;border:none;background:#2563eb;color:#fff;font-size:12px;font-weight:600;cursor:pointer;}",
      "#tr-real-chat-send:hover{background:#1d4ed8;}",
      "#tr-pregame-name-box{margin:10px auto 6px auto;width:82%;max-width:360px;padding:10px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);background:rgba(15,17,24,0.85);color:#f3f4f6;text-align:left;font-size:12.5px;}",
      "#tr-pregame-name-box.is-hidden{display:none!important;}",
      "#tr-pregame-name-label{display:block;margin-bottom:6px;font-weight:700;color:#e2e8f0;}",
      "#tr-pregame-name-input{width:100%;box-sizing:border-box;padding:7px 9px;border-radius:6px;border:1px solid rgba(255,255,255,0.22);background:rgba(0,0,0,0.5);color:#fff;font-size:13px;outline:none;}"
    ].join("");
    document.head.appendChild(style);
  }

  function buildPreGameNameUI() {
    if (document.getElementById("tr-pregame-name-box") || !document.body) return;
    injectStyles();

    var menuButtons = document.getElementById("main-menu-buttons");
    var targetParent = menuButtons || document.body;

    preGameNameBoxEl = document.createElement("div");
    preGameNameBoxEl.id = "tr-pregame-name-box";

    var label = document.createElement("label");
    label.id = "tr-pregame-name-label";
    label.htmlFor = "tr-pregame-name-input";
    label.textContent = "Seu nome (salvo no navegador):";

    preGameNameInputEl = document.createElement("input");
    preGameNameInputEl.id = "tr-pregame-name-input";
    preGameNameInputEl.type = "text";
    preGameNameInputEl.maxLength = 24;
    preGameNameInputEl.placeholder = "Digite seu nome...";
    preGameNameInputEl.autocomplete = "off";

    var savedName = loadSavedName();
    if (savedName) {
      preGameNameInputEl.value = savedName;
      saveName(savedName);
    }

    preGameNameInputEl.addEventListener("input", function () {
      saveName(preGameNameInputEl.value);
    });

    preGameNameInputEl.addEventListener("change", function () {
      saveName(preGameNameInputEl.value);
    });

    preGameNameInputEl.addEventListener("keydown", function (e) {
      e.stopPropagation();
    });

    preGameNameBoxEl.appendChild(label);
    preGameNameBoxEl.appendChild(preGameNameInputEl);

    if (menuButtons && menuButtons.firstChild) {
      menuButtons.insertBefore(preGameNameBoxEl, menuButtons.firstChild);
    } else {
      targetParent.appendChild(preGameNameBoxEl);
    }

    ["btn-solo", "btn-host", "btn-join", "btn-confirm-name"].forEach(function (btnId) {
      var btn = document.getElementById(btnId);
      if (btn) {
        btn.addEventListener("click", function () {
          if (preGameNameInputEl) {
            saveName(preGameNameInputEl.value);
          }
        }, true);
      }
    });
  }

  function syncPreGameNameVisibility() {
    if (!preGameNameBoxEl) buildPreGameNameUI();
    if (!preGameNameBoxEl) return;

    if (isGameRunning()) {
      preGameNameBoxEl.classList.add("is-hidden");
    } else {
      preGameNameBoxEl.classList.remove("is-hidden");
      if (preGameNameInputEl && document.activeElement !== preGameNameInputEl) {
        var saved = loadSavedName();
        if (saved && preGameNameInputEl.value !== saved) {
          preGameNameInputEl.value = saved;
        }
      }
    }
  }

  function buildChatUI() {
    if (document.getElementById("tr-real-chat-root") || !document.body) return;
    injectStyles();

    wrapperEl = document.createElement("div");
    wrapperEl.id = "tr-real-chat-root";
    wrapperEl.className = "is-hidden";

    panelEl = document.createElement("div");
    panelEl.id = "tr-real-chat-panel";
    panelEl.className = "is-closed";

    var headerEl = document.createElement("div");
    headerEl.id = "tr-real-chat-header";

    var titleSpan = document.createElement("span");
    titleSpan.textContent = "CHAT CO-OP [Y]";

    var closeBtn = document.createElement("button");
    closeBtn.id = "tr-real-chat-close";
    closeBtn.type = "button";
    closeBtn.textContent = "×";

    headerEl.appendChild(titleSpan);
    headerEl.appendChild(closeBtn);

    messagesEl = document.createElement("div");
    messagesEl.id = "tr-real-chat-messages";
    ensureWarningAtTop();

    var formEl = document.createElement("form");
    formEl.id = "tr-real-chat-form";

    inputEl = document.createElement("input");
    inputEl.id = "tr-real-chat-input";
    inputEl.type = "text";
    inputEl.maxLength = 240;
    inputEl.placeholder = "Digite uma mensagem...";
    inputEl.autocomplete = "off";

    var sendBtn = document.createElement("button");
    sendBtn.id = "tr-real-chat-send";
    sendBtn.type = "submit";
    sendBtn.textContent = "Enviar";

    formEl.appendChild(inputEl);
    formEl.appendChild(sendBtn);

    panelEl.appendChild(headerEl);
    panelEl.appendChild(messagesEl);
    panelEl.appendChild(formEl);

    toggleBtn = document.createElement("button");
    toggleBtn.id = "tr-real-chat-toggle";
    toggleBtn.type = "button";
    toggleBtn.setAttribute("aria-expanded", "false");
    toggleBtn.textContent = "Chat [Y]";

    badgeEl = document.createElement("span");
    badgeEl.id = "tr-real-chat-badge";
    badgeEl.className = "is-hidden";
    toggleBtn.appendChild(badgeEl);

    wrapperEl.appendChild(panelEl);
    wrapperEl.appendChild(toggleBtn);
    document.body.appendChild(wrapperEl);

    toggleBtn.addEventListener("mousedown", function (e) {
      e.stopPropagation();
      suppressPauseUntil = Date.now() + 1200;
    }, true);

    toggleBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      setChatOpen(!isOpen);
    });

    closeBtn.addEventListener("mousedown", function (e) {
      e.stopPropagation();
      suppressPauseUntil = Date.now() + 1200;
    }, true);

    closeBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      setChatOpen(false);
    });

    panelEl.addEventListener("mousedown", function (e) {
      e.stopPropagation();
      if (isOpen) suppressPauseUntil = Date.now() + 1200;
    }, true);

    formEl.addEventListener("submit", function (e) {
      e.preventDefault();
      e.stopPropagation();
      sendChatMessage();
    });

    inputEl.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        setChatOpen(false);
      }
    });
  }

  document.addEventListener("pointerlockchange", function (e) {
    if (isOpen || Date.now() < suppressPauseUntil) {
      e.stopImmediatePropagation();
      forceUnpause();
    }
  }, true);

  window.addEventListener("keydown", function (e) {
    if (!canShowChat()) return;
    if (document.activeElement === inputEl) return;

    if (e.code === CHAT_KEY_CODE) {
      var debugOpen = typeof GameState !== "undefined" && !!GameState.isDebugOpen;
      var modalOpen = typeof isAnyModalOpen === "function" ? isAnyModalOpen() : false;
      if (!debugOpen && !modalOpen) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setChatOpen(!isOpen);
      }
    }
  }, true);

  function syncVisibility() {
    hookPauseSystem();
    buildPreGameNameUI();
    buildChatUI();
    syncPreGameNameVisibility();
    ensureWarningAtTop();

    if (isOpen || Date.now() < suppressPauseUntil) {
      forceUnpause();
    }

    if (!wrapperEl) return;
    if (canShowChat()) {
      wrapperEl.classList.remove("is-hidden");
      hookMultiplayerEvents();
    } else {
      wrapperEl.classList.add("is-hidden");
      if (isOpen) {
        isOpen = false;
        if (panelEl) panelEl.classList.add("is-closed");
      }
    }
  }

  function boot() {
    syncVisibility();
    hookMultiplayerEvents();
    setInterval(function () {
      hookMultiplayerEvents();
      syncVisibility();
    }, 200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();