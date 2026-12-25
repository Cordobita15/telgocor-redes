/* Registro anónimo de visitas de telgocor.com. No guarda nombre, teléfono ni IP.
   Para no contar un dispositivo propio: abrir telgocor.com/?yo=1 (y ?yo=0 para volver a contarlo). */
(function () {
  "use strict";
  var ls = almacen("localStorage"), ss = almacen("sessionStorage");
  function almacen(n) {
    return {
      get: function (k) { try { return window[n].getItem(k); } catch (e) { return null; } },
      set: function (k, v) { try { window[n].setItem(k, v); } catch (e) {} },
      del: function (k) { try { window[n].removeItem(k); } catch (e) {} }
    };
  }
  var q = new URLSearchParams(location.search);
  if (q.get("yo") === "1") ls.set("telgocor-yo", "1");
  if (q.get("yo") === "0") ls.del("telgocor-yo");
  if (ls.get("telgocor-yo") || navigator.webdriver && !window.__medirPrueba) return;

  function id() {
    var a = new Uint8Array(12);
    crypto.getRandomValues(a);
    return Array.from(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }

  // La primera página de la visita define de dónde vino; las siguientes lo heredan.
  var sesion = ss.get("telgocor-sesion"), nueva = !sesion;
  if (nueva) {
    sesion = id();
    ss.set("telgocor-sesion", sesion);
    var ref = ss.get("telgocor-origen");
    if (ref === null) ref = document.referrer;
    var host = "";
    try { host = ref ? new URL(ref).hostname : ""; } catch (e) {}
    if (host === location.hostname) host = "";
    ss.set("telgocor-host", host);
    ss.set("telgocor-utm", [q.get("utm_source"), q.get("utm_medium"), q.get("utm_campaign")].filter(Boolean).join(" / "));
    ss.set("telgocor-volvio", ls.get("telgocor-vino") ? "1" : "0");
    ls.set("telgocor-vino", "1");
  }

  var estado = {
    id: id(), sesion: sesion, pagina: location.pathname,
    origen: ss.get("telgocor-host") || "", campania: ss.get("telgocor-utm") || "",
    volvio: ss.get("telgocor-volvio") === "1" ? 1 : 0,
    segundos: 0, scroll: 0, interactuo: 0, ultima: "", secciones: {}, clics: []
  };

  function nombre(el) {
    if (!el) return "";
    if (el.matches("footer")) return "pie";
    if (el.matches(".hero2")) return "portada";
    if (el.id) return el.id;
    var h = el.querySelector("h2,h3");
    return h ? h.textContent.trim().slice(0, 40) : "otra";
  }
  function seccionActual() {
    var medio = innerHeight / 2, els = document.querySelectorAll("main > section, body > footer"), i, r;
    for (i = 0; i < els.length; i++) {
      r = els[i].getBoundingClientRect();
      if (r.top <= medio && r.bottom >= medio) return nombre(els[i]);
    }
    return els.length < 2 ? "selector" : "";
  }
  function medirScroll() {
    var alto = document.documentElement.scrollHeight;
    if (alto) estado.scroll = Math.max(estado.scroll, Math.min(100, Math.round((scrollY + innerHeight) / alto * 100)));
  }

  function enviar() {
    try {
      var cuerpo = JSON.stringify(estado);
      if (!(navigator.sendBeacon && navigator.sendBeacon("/api/medir", cuerpo)))
        fetch("/api/medir", { method: "POST", body: cuerpo, keepalive: true }).catch(function () {});
    } catch (e) {}
  }

  var ultimoGesto = Date.now();
  ["pointerdown", "touchstart", "wheel", "keydown", "scroll", "mousemove"].forEach(function (ev) {
    addEventListener(ev, function (e) {
      ultimoGesto = Date.now();
      if (e.isTrusted && ev !== "scroll") estado.interactuo = 1;
      if (ev === "scroll") medirScroll();
    }, { passive: true, capture: true });
  });

  // Suma tiempo solo con la página a la vista y con algún gesto en el último minuto.
  setInterval(function () {
    if (document.visibilityState !== "visible" || Date.now() - ultimoGesto > 60000) return;
    var s = seccionActual();
    estado.segundos++;
    if (s) { estado.ultima = s; estado.secciones[s] = (estado.secciones[s] || 0) + 1; }
  }, 1000);

  addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href*='wa.me/']");
    if (!a || estado.clics.length >= 20) return;
    var texto = "";
    try { texto = new URL(a.href).searchParams.get("text") || ""; } catch (x) {}
    var lugar = a.matches(".flotante") ? "botón flotante" : a.closest("header") ? "menú" : nombre(a.closest("main > section, body > footer"));
    estado.clics.push({ texto: texto.replace(/^Hola Telgocor,\s*/, "").slice(0, 120), lugar: lugar, segundo: estado.segundos });
    enviar();
  }, true);

  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") enviar(); });
  addEventListener("pagehide", enviar);

  function empezar() { medirScroll(); estado.ultima = seccionActual(); enviar(); }
  if (document.readyState === "complete") empezar(); else addEventListener("load", empezar);
})();
