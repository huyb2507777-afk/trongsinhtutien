(function(global){
"use strict";

let deferredPrompt = null;

function showPwaToast(msg){
  const el = document.getElementById("toastBox");
  if(!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showPwaToast._t);
  showPwaToast._t = setTimeout(() => el.classList.remove("show"), 3200);
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const btn = document.getElementById("btnInstallApp");
  if(btn) btn.classList.remove("hidden");
});

window.addEventListener("appinstalled", () => {
  deferredPrompt = null;
  const btn = document.getElementById("btnInstallApp");
  if(btn) btn.classList.add("hidden");
  showPwaToast("Đã cài Trọng Sinh Tu Tiên Ký vào màn hình chính!");
});

document.addEventListener("click", (e) => {
  const btn = e.target.closest("#btnInstallApp");
  if(!btn || !deferredPrompt) return;
  deferredPrompt.prompt();
  deferredPrompt.userChoice.then((choice) => {
    if(choice && choice.outcome === "accepted"){
      btn.classList.add("hidden");
    }
    deferredPrompt = null;
  }).catch(() => {});
});

const isSecureOrigin =
  location.protocol === "https:" ||
  location.hostname === "localhost" ||
  location.hostname === "127.0.0.1";

if("serviceWorker" in navigator && isSecureOrigin){
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" })
      .then((reg) => {
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if(!nw) return;
          nw.addEventListener("statechange", () => {
            if(nw.state === "installed" && navigator.serviceWorker.controller){
              showPwaToast("Đã có bản cập nhật mới — tải lại app để áp dụng!");
            }
          });
        });
      })
      .catch((err) => {
        console.warn("SW register skipped:", err);
      });
  });
}

})(window);
