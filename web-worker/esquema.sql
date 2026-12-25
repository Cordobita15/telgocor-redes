CREATE TABLE IF NOT EXISTS vistas (id TEXT PRIMARY KEY, sesion TEXT NOT NULL, fecha TEXT NOT NULL, pagina TEXT NOT NULL, origen TEXT, campania TEXT, volvio INTEGER, pais TEXT, provincia TEXT, ciudad TEXT, dispositivo TEXT, sistema TEXT, navegador TEXT, segundos INTEGER, scroll INTEGER, interactuo INTEGER, ultima_seccion TEXT, secciones TEXT);
CREATE INDEX IF NOT EXISTS vistas_fecha ON vistas (fecha);
CREATE INDEX IF NOT EXISTS vistas_sesion ON vistas (sesion);
CREATE TABLE IF NOT EXISTS clics_wpp (vista TEXT NOT NULL, n INTEGER NOT NULL, sesion TEXT NOT NULL, fecha TEXT NOT NULL, pagina TEXT, consulta TEXT, lugar TEXT, segundo INTEGER, PRIMARY KEY (vista, n));
CREATE INDEX IF NOT EXISTS clics_fecha ON clics_wpp (fecha);
