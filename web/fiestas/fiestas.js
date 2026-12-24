/* FIESTAS 2026/2027: tema de Navidad y Año Nuevo para las tres páginas.
   Se cambia y se apaga solo, en hora argentina:
     navidad  hasta el 25/12/2026
     fin      del 26/12 al 31/12/2026
     anio     del 1/1 al 6/1/2027
   Después del 6/1 las páginas quedan como siempre, sin tocar nada.
   Para probar: ?fiestas=navidad | fin | anio | 1 (según la fecha) | 0 (apagado).
   La elección se mantiene mientras la pestaña siga abierta. */
(function () {
  var raiz = document.documentElement;
  var base = document.currentScript.src.replace(/[^\/]*$/, "");
  var ahora = Date.now();
  function dia(f) { return Date.parse(f + "T00:00:00-03:00"); }

  var fecha = ahora < dia("2026-12-26") ? "navidad" : ahora < dia("2027-01-01") ? "fin" : "anio";
  var fase = ahora < dia("2027-01-07") ? fecha : null;

  var pedido = (location.search.match(/[?&]fiestas=(\w+)/) || [])[1];
  try {
    if (pedido) sessionStorage.setItem("telgocor-fiestas", pedido);
    else pedido = sessionStorage.getItem("telgocor-fiestas");
  } catch (e) {}
  if (pedido === "0") fase = null;
  else if (pedido === "1") fase = fecha;
  else if (/^(navidad|fin|anio)$/.test(pedido || "")) fase = pedido;

  if (!fase) { window.Fiestas = { portada: function () {}, selector: function () {}, cierre: function () {} }; return; }

  var ESCENAS = {
    "la-rioja": { navidad: "placas", fin: "obra", anio: "obra" },
    "catamarca": { navidad: "esferas", fin: "fiesta", anio: "fiesta" }
  };
  var ALT = {
    placas: "Árbol de Navidad armado con placas de telgopor blancas y rojas",
    esferas: "Árbol de Navidad armado con esferas de telgopor blancas, rojas y negras",
    obra: "2027 en números de telgopor apilados entre placas",
    fiesta: "2027 en números gigantes de telgopor sobre esferas"
  };
  var TEXTOS = {
    "la-rioja": {
      navidad: ["Feliz", "Navidad", "El equipo de Telgocor La Rioja te desea una noche cerca de los tuyos, con la mesa llena y la casa llena de alegría."],
      fin: ["Gracias por", "este 2026", "Por cada obra, cada techo y cada idea que nos confiaste. <b>¡Nos vemos en el 2027!</b>"],
      anio: ["Feliz", "Año Nuevo", "Que el 2027 sea el año de construir lo que venís soñando: la casa, el techo o esa ampliación pendiente."]
    },
    "catamarca": {
      navidad: ["Feliz", "Navidad", "El equipo de Telgocor Catamarca te desea una noche cerca de los tuyos, con la mesa llena y la casa llena de alegría."],
      fin: ["Gracias por", "este 2026", "Por cada fiesta, cada obra y cada idea que nos confiaste. <b>¡Nos vemos en el 2027!</b>"],
      anio: ["Feliz", "Año Nuevo", "Que el 2027 venga con muchos motivos para festejar y muchos proyectos para construir."]
    }
  };
  var SALUDO = { navidad: "¡Feliz Navidad!", fin: "¡Felices fiestas!", anio: "¡Feliz 2027!" };
  var quieto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  raiz.classList.add("fiestas", "fi-" + fase);

  function foto(escena, tamano) { return base + escena + "-" + tamano + ".jpg"; }

  /* Guirnalda de esferas: cuelga del borde de arriba del elemento */
  function guirnalda(donde) {
    var g = document.createElement("div");
    g.className = "fi-guirnalda";
    g.setAttribute("aria-hidden", "true");
    donde.appendChild(g);
  }

  /* Granulado de telgopor cayendo, solo mientras se ve */
  function nieve(donde) {
    if (quieto || !window.IntersectionObserver) return;
    var c = document.createElement("canvas"), x = c.getContext("2d");
    c.className = "fi-nieve";
    c.setAttribute("aria-hidden", "true");
    donde.appendChild(c);
    var an, al, granos = [], visible = false, cuadro = 0, antes = 0;
    function medir() {
      var d = Math.min(window.devicePixelRatio || 1, 2);
      an = donde.clientWidth; al = donde.clientHeight;
      c.width = an * d; c.height = al * d; x.setTransform(d, 0, 0, d, 0, 0);
      var n = Math.min(70, Math.round(an * al / 14000));
      while (granos.length < n) granos.push({ x: Math.random(), y: Math.random() * al, r: 1.2 + Math.random() * 2.6, f: Math.random() * 6.3 });
      granos.length = n;
    }
    function dibujar(t) {
      var dt = Math.min(50, t - antes) / 1000; antes = t;
      x.clearRect(0, 0, an, al);
      granos.forEach(function (g) {
        g.y += (14 + g.r * 11) * dt;
        if (g.y > al + 5) { g.y = -5; g.x = Math.random(); }
        var px = g.x * an + Math.sin(t / 1400 + g.f) * 9;
        x.globalAlpha = (.35 + g.r * .13) * (an < 900 ? .55 : px < an * .5 ? .3 : 1); /* más suave detrás del texto */
        x.fillStyle = "#c9c7c2"; x.beginPath(); x.arc(px, g.y, g.r, 0, 6.3); x.fill();
        x.fillStyle = "#fff"; x.beginPath(); x.arc(px - g.r * .2, g.y - g.r * .2, g.r * .78, 0, 6.3); x.fill();
      });
      cuadro = visible ? requestAnimationFrame(dibujar) : 0;
    }
    medir();
    if (window.ResizeObserver) new ResizeObserver(medir).observe(donde);
    new IntersectionObserver(function (e) {
      visible = e[e.length - 1].isIntersecting;
      if (visible && !cuadro) { antes = performance.now(); cuadro = requestAnimationFrame(dibujar); }
    }).observe(donde);
  }

  window.Fiestas = {
    /* Va justo después de la portada de cada sucursal */
    portada: function (suc) {
      var h = document.querySelector(".hero2"), t = TEXTOS[suc][fase], e = ESCENAS[suc][fase];
      if (e === "obra") h.classList.add("fi-roja");
      h.querySelector(".fondo").innerHTML = '<picture><source media="(max-width:900px)" srcset="' + foto(e, "alta") + '"><img src="' + foto(e, "ancha") + '" alt="' + ALT[e] + '" fetchpriority="high"></picture>';
      h.querySelector(".eyebrow").textContent = "Telgocor " + (suc === "la-rioja" ? "La Rioja" : "Catamarca");
      h.querySelector("h1").innerHTML = '<span class="l"><span>' + t[0] + '</span></span><span class="l"><span><em>' + t[1] + "</em></span></span>";
      h.querySelector(".lead").innerHTML = t[2];
      nieve(h); guirnalda(h);
    },
    /* Va después de los dos paneles de la pantalla inicial */
    selector: function () {
      document.querySelectorAll(".suc").forEach(function (a) {
        var e = ESCENAS[a.dataset.suc][fase];
        a.querySelector("img").outerHTML = '<picture><source media="(max-width:900px)" srcset="' + foto(e, "alta") + '"><img src="' + foto(e, "ancha") + '" alt=""></picture>';
        nieve(a);
      });
      var s = document.createElement("p");
      s.className = "fi-saludo"; s.textContent = SALUDO[fase];
      document.querySelector("header h1").before(s);
      guirnalda(document.querySelector("header"));
    },
    /* Va al final de cada sucursal */
    cierre: function () {
      document.querySelectorAll(".marquesina ul").forEach(function (u) {
        var li = document.createElement("li"); li.textContent = SALUDO[fase]; u.prepend(li);
      });
      var g = document.querySelector(".flotante .globo");
      if (g) g.textContent = SALUDO[fase] + " Escribinos";
      var c = document.querySelector(".contacto");
      if (c) guirnalda(c);
    }
  };
})();
