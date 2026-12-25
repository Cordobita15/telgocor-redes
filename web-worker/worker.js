// Worker de telgocor.com: sirve la web (assets) y guarda el registro anónimo de visitas en D1.
const BOTS = /bot|crawl|spider|slurp|headless|preview|facebookexternalhit|whatsapp|lighthouse|python|curl|wget|monitor/i;
const texto = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
const entero = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v)) || 0));

function dispositivo(ua) {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return "tablet";
  if (/Mobi|iPhone/i.test(ua)) return "celular";
  return "computadora";
}
function sistema(ua) {
  return /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "otro";
}
function app(ua) {
  return /Instagram/.test(ua) ? "Instagram" : /FBAN|FBAV/.test(ua) ? "Facebook" : /Edg/.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "otro";
}

async function guardar(request, env) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return 403;
  const ua = request.headers.get("user-agent") || "";
  if (!ua || BOTS.test(ua)) return 204;
  const crudo = await request.text();
  if (crudo.length > 8000) return 413;
  let d;
  try { d = JSON.parse(crudo); } catch { return 400; }
  if (!d || !/^[0-9a-f]{24}$/.test(d.id) || !/^[0-9a-f]{24}$/.test(d.sesion)) return 400;
  if (!["/", "/la-rioja/", "/catamarca/"].includes(d.pagina)) return 400;

  const secciones = {};
  for (const [k, v] of Object.entries(d.secciones || {}).slice(0, 20)) secciones[k.slice(0, 40)] = entero(v, 36000);
  const cf = request.cf || {};
  const ahora = new Date().toISOString();
  const lote = [
    env.DB.prepare(
      `INSERT INTO vistas (id, sesion, fecha, pagina, origen, campania, volvio, pais, provincia, ciudad, dispositivo, sistema, navegador, segundos, scroll, interactuo, ultima_seccion, secciones)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET segundos=excluded.segundos, scroll=excluded.scroll, interactuo=excluded.interactuo,
         ultima_seccion=excluded.ultima_seccion, secciones=excluded.secciones
       WHERE excluded.segundos >= vistas.segundos AND excluded.sesion = vistas.sesion`
    ).bind(d.id, d.sesion, ahora, d.pagina, texto(d.origen, 100), texto(d.campania, 150), d.volvio ? 1 : 0,
      texto(cf.country, 2), texto(cf.region, 60), texto(cf.city, 60), dispositivo(ua), sistema(ua), app(ua),
      entero(d.segundos, 36000), entero(d.scroll, 100), d.interactuo ? 1 : 0, texto(d.ultima, 40), JSON.stringify(secciones)),
  ];
  (Array.isArray(d.clics) ? d.clics.slice(0, 20) : []).forEach((c, n) => lote.push(
    env.DB.prepare("INSERT OR IGNORE INTO clics_wpp (vista, n, sesion, fecha, pagina, consulta, lugar, segundo) VALUES (?,?,?,?,?,?,?,?)")
      .bind(d.id, n, d.sesion, ahora, d.pagina, texto(c?.texto, 120), texto(c?.lugar, 40), entero(c?.segundo, 36000))
  ));
  await env.DB.batch(lote);
  return 204;
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/api/medir") {
      if (request.method !== "POST") return new Response(null, { status: 405 });
      try { return new Response(null, { status: await guardar(request, env) }); }
      catch (e) { console.error(e); return new Response(null, { status: 500 }); }
    }
    return env.ASSETS.fetch(request);
  },
};
