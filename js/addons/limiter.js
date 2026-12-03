(function () {
  var APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxTaVVSxx-fm_DPme0E2he1vKj9oJ8Bf1MzEt5UmBpOKI-p1Ki8LbeyhUYRzy9QMQTh/exec";
  var DEVICE_ID_KEY = "the_run_device_id_v1";
  var CLAIMED_NAME_KEY = "the_run_claimed_name_v1";

  function getOrCreateDeviceId() {
    var id = "";
    try {
      id = localStorage.getItem(DEVICE_ID_KEY) || "";
      if (!id) {
        id = "dev_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(DEVICE_ID_KEY, id);
      }
    } catch (e) {
      id = "dev_temp_" + Math.random().toString(36).slice(2, 10);
    }
    return id;
  }

  function getSavedClaimedName() {
    try {
      return (localStorage.getItem(CLAIMED_NAME_KEY) || "").trim();
    } catch (e) {
      return "";
    }
  }

  function setSavedClaimedName(name) {
    try {
      if (name) localStorage.setItem(CLAIMED_NAME_KEY, name);
      else localStorage.removeItem(CLAIMED_NAME_KEY);
    } catch (e) {}
  }

  async function claimNameOnSheet(rawName) {
    var name = String(rawName || "").trim();
    if (!name) {
      return { ok: false, reason: "Digite um nome antes de confirmar." };
    }

    var deviceId = getOrCreateDeviceId();
    var queryUrl =
      APPS_SCRIPT_URL +
      "?action=claimName" +
      "&name=" + encodeURIComponent(name) +
      "&deviceId=" + encodeURIComponent(deviceId);

    try {
      var res = await fetch(queryUrl, { method: "GET", redirect: "follow" });
      var data = await res.json();

      if (data && data.allowed) {
        setSavedClaimedName(name);
        try {
          if (typeof GameState !== "undefined" && GameState) {
            GameState.playerName = name;
            GameState.hasGivenName = true;
          }
        } catch (e) {}
        return { ok: true, name: name, deviceId: deviceId };
      }

      return {
        ok: false,
        reason: (data && data.message) || "Este nome já está vinculado a outro dispositivo."
      };
    } catch (err) {
      return { ok: false, reason: "Bloqueado pelo preview ou sem conexão com a planilha." };
    }
  }

  function attachNameConfirmHook() {
    var nameInput = document.getElementById("input-name");
    var confirmBtn = document.getElementById("btn-confirm-name");

    var saved = getSavedClaimedName();
    if (nameInput && saved && !nameInput.value) {
      nameInput.value = saved;
    }

    if (confirmBtn && !confirmBtn.__deviceNameHooked) {
      confirmBtn.__deviceNameHooked = true;
      confirmBtn.addEventListener("click", function (e) {
        if (confirmBtn.dataset.bypassDeviceCheck === "1") {
          confirmBtn.dataset.bypassDeviceCheck = "0";
          return;
        }
        if (!nameInput) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        var typedName = nameInput.value.trim();
        claimNameOnSheet(typedName).then(function (result) {
          if (!result.ok) {
            alert(result.reason);
            return;
          }
          confirmBtn.dataset.bypassDeviceCheck = "1";
          confirmBtn.click();
        });
      }, true);
    }
  }

  window.TheRunDeviceNameLock = {
    getDeviceId: getOrCreateDeviceId,
    getClaimedName: getSavedClaimedName,
    claimName: claimNameOnSheet
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", attachNameConfirmHook);
  } else {
    attachNameConfirmHook();
  }
  setInterval(attachNameConfirmHook, 400);
})();