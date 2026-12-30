// CENTRAL SAVIA · lee datos/directorio.json (lo publica Savia Central) y pinta encuentros y especialistas.
// Todo texto que viene del archivo se escribe con textContent: nunca se interpreta como HTML.
(function () {
  "use strict";
  var CFG = window.SAVIA_CONFIG || {};
  var DATOS = { profesionales: [], encuentros: [], generado: "" };
  var MOD = "", MI = null, CARGADO = false;

  function $(id) { return document.getElementById(id); }
  function el(etq, clase, texto) { var e = document.createElement(etq); if (clase) { e.className = clase; } if (texto !== undefined && texto !== null) { e.textContent = String(texto); } return e; }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function esHttps(u) { return /^https:\/\/[^\s"'<>]+$/.test(String(u || "")); }
  function enlace(clase, texto, href) { var a = el("a", clase, texto); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }
  function iniciales(n) { return String(n || "").split(" ").filter(Boolean).slice(0, 2).map(function (p) { return p.charAt(0).toUpperCase(); }).join(""); }
  function km(a, b) {
    var R = 6371, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function vacio(titulo, texto, boton) {
    var d = el("div", "vacio"); d.appendChild(el("b", "", titulo)); d.appendChild(document.createTextNode(texto));
    if (boton) { d.appendChild(el("br")); d.appendChild(boton); }
    return d;
  }
  function botonPro(texto) { return esHttps(CFG.urlAlta) ? enlace("btn", texto, CFG.urlAlta) : null; }

  // ---------- encuentros
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  function pintarEncuentros() {
    var caja = $("lista-encuentros"); caja.textContent = "";
    var hoy = new Date(), hoyTxt = hoy.getFullYear() + "-" + ("0" + (hoy.getMonth() + 1)).slice(-2) + "-" + ("0" + hoy.getDate()).slice(-2);
    var lista = (DATOS.encuentros || []).filter(function (e) { return /^\d{4}-\d{2}-\d{2}$/.test(e.fecha || "") && e.fecha >= hoyTxt; })
      .sort(function (a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; });
    if (!lista.length) {
      caja.appendChild(vacio("Todavía no hay encuentros en el calendario", "Los organizan profesionales de la comunidad. Si eres profesional, propón el primero.", botonPro("Quiero organizar un encuentro")));
      return;
    }
    lista.forEach(function (e) {
      var p = e.fecha.split("-"), f = new Date(+p[0], +p[1] - 1, +p[2]);
      var art = el("article", "encuentro"), dia = el("div", "dia");
      dia.appendChild(el("b", "", +p[2])); dia.appendChild(el("span", "", MESES[+p[1] - 1]));
      var cuerpo = el("div");
      cuerpo.appendChild(el("h3", "", e.titulo));
      cuerpo.appendChild(el("p", "cuando", DIAS[f.getDay()] + (e.hora ? " · " + e.hora + " h" : "") + (e.anfitrion ? " · con " + e.anfitrion : "")));
      if (e.lugar || e.ciudad) { cuerpo.appendChild(el("p", "donde", [e.lugar, e.ciudad].filter(Boolean).join(", "))); }
      if (e.descripcion) { cuerpo.appendChild(el("p", "desc", e.descripcion)); }
      if (e.cupo) { cuerpo.appendChild(el("p", "donde", "Cupo: " + e.cupo + " personas")); }
      if (esHttps(e.liga)) { cuerpo.appendChild(enlace("", "Apartar mi lugar", e.liga)); }
      art.appendChild(dia); art.appendChild(cuerpo); caja.appendChild(art);
    });
  }

  // ---------- especialistas
  function tarjeta(n, d) {
    var t = el("article", "perfil"), arriba = el("div", "arriba"), foto = el("div", "foto");
    if (esHttps(n.foto)) {
      var img = el("img"); img.alt = ""; img.loading = "lazy"; img.referrerPolicy = "no-referrer";
      img.addEventListener("error", function () { foto.textContent = iniciales(n.nombre); });
      img.src = n.foto; foto.appendChild(img);
    } else { foto.textContent = iniciales(n.nombre); }
    var datos = el("div");
    datos.appendChild(el("h3", "", n.nombre));
    if (n.consultorio) { datos.appendChild(el("p", "cons", n.consultorio)); }
    var lugar = el("p", "lugar", n.ciudad || "");
    if (d !== null) { lugar.appendChild(el("span", "km", (d < 1 ? "a menos de 1" : "a " + Math.round(d)) + " km")); }
    if (n.ciudad || d !== null) { datos.appendChild(lugar); }
    arriba.appendChild(foto); arriba.appendChild(datos); t.appendChild(arriba);
    if (n.cedula) { t.appendChild(el("p", "cedula", "Cédula profesional " + n.cedula + " · verificada")); }
    if (n.calificacion !== null && n.calificacion !== undefined && n.opiniones) {
      var c = el("p", "calif"); c.appendChild(el("b", "", "★ " + Number(n.calificacion).toFixed(1))); c.appendChild(document.createTextNode(" de 5 · " + n.opiniones + " encuestas de pacientes")); t.appendChild(c);
    }
    var etqs = el("div", "etiquetas");
    if (n.modalidad) { etqs.appendChild(el("span", "etq", n.modalidad === "Ambas" ? "Presencial y en línea" : n.modalidad)); }
    (n.especialidades || []).forEach(function (x) { etqs.appendChild(el("span", "etq", x)); });
    if (etqs.childNodes.length) { t.appendChild(etqs); }
    if (n.descripcion) { t.appendChild(el("p", "desc", n.descripcion)); }
    var bot = el("div", "botones");
    if (esHttps(n.citasUrl)) { bot.appendChild(enlace("btn", "Agendar cita", n.citasUrl)); }
    var q = (n.lat !== null && n.lat !== undefined && n.lng !== null && n.lng !== undefined) ? (n.lat + "," + n.lng) : [n.direccion, n.ciudad].filter(Boolean).join(" ");
    if (q && n.modalidad !== "En línea") { bot.appendChild(enlace("btn claro", "Ver mapa", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q))); }
    if (bot.childNodes.length) { t.appendChild(bot); }
    return t;
  }
  function pintarLista() {
    if (!CARGADO) { return; }
    var caja = $("lista"), q = norm($("q").value), todos = DATOS.profesionales || [], out = [];
    todos.forEach(function (n) {
      var m = norm(n.modalidad);
      if (MOD && m.indexOf(MOD) === -1 && m.indexOf("ambas") === -1) { return; }
      if (q && norm([n.nombre, n.consultorio, n.ciudad, (n.especialidades || []).join(" "), n.direccion].join(" ")).indexOf(q) === -1) { return; }
      var d = (MI && typeof n.lat === "number" && typeof n.lng === "number") ? km(MI, n) : null;
      out.push({ n: n, d: d });
    });
    // Orden: con ubicación, por cercanía; sin ella, alfabético por nombre. El nombre desempata siempre.
    out.sort(function (a, b) {
      if (MI) { var da = a.d === null ? 1e9 : a.d, db = b.d === null ? 1e9 : b.d; if (da !== db) { return da - db; } }
      return String(a.n.nombre).localeCompare(String(b.n.nombre), "es", { sensitivity: "base" });
    });
    caja.textContent = "";
    if (!todos.length) {
      $("estado").textContent = "";
      caja.appendChild(vacio("Estamos reuniendo a los primeros especialistas", "Cada perfil se publica cuando su cédula está verificada. Vuelve pronto.", botonPro("Soy profesional y quiero unirme")));
      return;
    }
    if (!out.length) {
      $("estado").textContent = "";
      var b = el("button", "btn claro", "Quitar filtros"); b.type = "button";
      b.addEventListener("click", function () { $("q").value = ""; ponMod(""); });
      caja.appendChild(vacio("Nadie coincide con esa búsqueda", "Prueba con otra palabra o quita el filtro de modalidad.", b));
      return;
    }
    $("estado").textContent = out.length + (out.length === 1 ? " especialista" : " especialistas") + (MI ? " · por cercanía" : " · en orden alfabético");
    out.forEach(function (x) { caja.appendChild(tarjeta(x.n, x.d)); });
  }
  function ponMod(m) {
    MOD = m;
    Array.prototype.forEach.call(document.querySelectorAll(".filtros .chip"), function (c) { var on = c.getAttribute("data-mod") === m; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on ? "true" : "false"); });
    pintarLista();
  }
  function cercaDeMi() {
    var b = $("btn-cerca");
    if (!navigator.geolocation) { $("estado").textContent = "Tu navegador no permite usar la ubicación. Busca por ciudad."; return; }
    b.disabled = true; b.textContent = "Ubicando…";
    navigator.geolocation.getCurrentPosition(function (p) {
      MI = { lat: p.coords.latitude, lng: p.coords.longitude }; b.disabled = false; b.textContent = "Cerca de mí ✓"; pintarLista();
    }, function () {
      b.disabled = false; b.textContent = "Cerca de mí"; $("estado").textContent = "No pudimos obtener tu ubicación. Revisa el permiso del navegador o busca por ciudad.";
    }, { timeout: 10000, maximumAge: 300000 });
  }

  // ---------- textos fijos que dependen de config.js
  function pintarFijos() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-ciudad]"), function (e) { e.textContent = CFG.ciudad || "México"; });
    // Fotografías reales (con permiso): rutas o ligas https en config.js. Sin ellas se ven las superficies de color.
    (Array.isArray(CFG.fotos) ? CFG.fotos : []).forEach(function (src, i) {
      var caja = document.querySelector('[data-foto="' + i + '"]');
      if (!caja || !src || !(esHttps(src) || /^img\/[\w.\-]+$/.test(src))) { return; }
      var im = el("img"); im.alt = ""; im.loading = "lazy"; im.addEventListener("error", function () { im.remove(); }); im.src = src; caja.appendChild(im);
    });
    if (CFG.programa) { $("pro-programa").textContent = CFG.programa; }
    if (CFG.mesesPiloto) { $("pro-grande").textContent = CFG.mesesPiloto + (String(CFG.mesesPiloto) === "1" ? " mes" : " meses"); }
    if (CFG.precio) { $("pro-despues").textContent = "Después, " + CFG.precio + "."; }
    var legal = $("legal");
    if (esHttps(CFG.urlAviso)) { legal.appendChild(enlace("", "Aviso de privacidad", CFG.urlAviso)); }
    var cta = $("cta-pro"), b = botonPro("Quiero mi lugar en Savia");
    if (b) { cta.appendChild(b); } else { cta.appendChild(el("p", "aviso-pro", "Las inscripciones abren muy pronto.")); }
    var con = $("contacto");
    if (esHttps(CFG.urlInstagram)) { con.appendChild(enlace("", "Instagram de la comunidad", CFG.urlInstagram)); }
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(CFG.correoContacto || "")) {
      if (con.childNodes.length) { con.appendChild(document.createTextNode(" · ")); }
      var a = el("a", "", CFG.correoContacto); a.href = "mailto:" + CFG.correoContacto; con.appendChild(a);
    }
  }

  // ---------- carga
  function cargar() {
    var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    var ruta = (local && /[?&]demo=1/.test(location.search)) ? "pruebas/demo.json" : "datos/directorio.json";   // los datos de prueba solo se ven en tu computadora
    fetch(ruta, { cache: "no-store" }).then(function (r) {
      if (!r.ok) { throw new Error("estado " + r.status); }
      return r.json();
    }).then(function (j) {
      DATOS = { profesionales: Array.isArray(j.profesionales) ? j.profesionales : [], encuentros: Array.isArray(j.encuentros) ? j.encuentros : [], generado: String(j.generado || "") };
      CARGADO = true;
      if (/^\d{4}-\d{2}-\d{2}/.test(DATOS.generado)) { $("actualizado").textContent = "Directorio actualizado el " + DATOS.generado.slice(0, 10); }
      pintarEncuentros(); pintarLista();
    }).catch(function () {
      $("estado").textContent = "";
      var b1 = el("button", "btn", "Reintentar"); b1.type = "button"; b1.addEventListener("click", function () { location.reload(); });
      $("lista").textContent = ""; $("lista").appendChild(vacio("No pudimos cargar el directorio", "Revisa tu conexión e inténtalo de nuevo.", b1));
      $("lista-encuentros").textContent = ""; $("lista-encuentros").appendChild(vacio("No pudimos cargar los encuentros", "Revisa tu conexión e inténtalo de nuevo.", null));
    });
  }

  $("q").addEventListener("input", pintarLista);
  $("btn-cerca").addEventListener("click", cercaDeMi);
  Array.prototype.forEach.call(document.querySelectorAll(".filtros .chip"), function (c) { c.addEventListener("click", function () { ponMod(c.getAttribute("data-mod")); }); });
  pintarFijos();
  cargar();
})();
