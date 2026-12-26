'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const BASE_URL = 'https://terminalclaro-mx.pages.dev';

const PUBLIC_ROUTES = [
  '/',
  '/calculadora-comisiones-clip/',
  '/calculadora-comisiones-mercado-pago-point/',
  '/calculadora-link-de-pago-mercado-pago/',
  '/clip-vs-mercado-pago/',
  '/meses-sin-intereses/',
  '/cuanto-cobrar-para-recibir/',
  '/guias/iva-sobre-la-comision/',
  '/guias/cobrar-extra-por-pagar-con-tarjeta/',
  '/preguntas-frecuentes/',
  '/acerca-de/',
  '/contacto/',
  '/privacidad/',
  '/terminos/'
];

function routeToFile(route) {
  if (route === '/') return path.join(ROOT, 'index.html');
  return path.join(ROOT, route.replace(/^\/|\/$/g, ''), 'index.html');
}

function extractMainWordCount(html) {
  const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
  const segment = mainMatch ? mainMatch[0] : html;
  const stripped = segment
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped ? stripped.split(' ').length : 0;
}

test('ads.txt contiene exactamente la línea de editor solicitada y no hay scripts de AdSense activos', () => {
  const adsTxt = fs.readFileSync(path.join(ROOT, 'ads.txt'), 'utf8').trim();
  assert.equal(adsTxt, 'google.com, pub-4992310094976917, DIRECT, f08c47fec0942fa0');

  for (const route of PUBLIC_ROUTES) {
    const html = fs.readFileSync(routeToFile(route), 'utf8');
    assert.ok(!/googlesyndication|adsbygoogle/i.test(html), `No debe haber scripts de AdSense activos en ${route}`);
  }
});

test('robots.txt, sitemap.xml y 404.html existen y son consistentes', () => {
  const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  assert.match(robots, /Sitemap:\s*https:\/\/terminalclaro-mx\.pages\.dev\/sitemap\.xml/);

  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  for (const route of PUBLIC_ROUTES) {
    const expectedUrl = `${BASE_URL}${route}`;
    assert.ok(sitemap.includes(`<loc>${expectedUrl}</loc>`), `Falta ${expectedUrl} en sitemap.xml`);
  }

  const page404 = fs.readFileSync(path.join(ROOT, '404.html'), 'utf8');
  assert.match(page404, /<html lang="es-MX">/);
});

for (const route of PUBLIC_ROUTES) {
  test(`Auditoría SEO y contenido de ${route}`, () => {
    const filePath = routeToFile(route);
    assert.ok(fs.existsSync(filePath), `Archivo faltante: ${filePath}`);
    const html = fs.readFileSync(filePath, 'utf8');

    // Idioma es-MX
    assert.match(html, /<html lang="es-MX">/);

    // Title <= 60 caracteres
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    assert.ok(titleMatch, `Falta <title> en ${route}`);
    const title = titleMatch[1].trim();
    assert.ok(title.length > 0 && title.length <= 60, `Title fuera de rango (${title.length} chars) en ${route}: "${title}"`);

    // Meta description 120-160 caracteres
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
    assert.ok(descMatch, `Falta meta description en ${route}`);
    const desc = descMatch[1].trim();
    assert.ok(desc.length >= 120 && desc.length <= 160, `Meta description fuera de 120-160 (${desc.length} chars) en ${route}: "${desc}"`);

    // Canonical absoluto
    const expectedCanonical = `${BASE_URL}${route}`;
    assert.ok(
      html.includes(`<link rel="canonical" href="${expectedCanonical}">`),
      `Canonical inválido en ${route}, esperado ${expectedCanonical}`
    );

    // Open Graph básico
    assert.match(html, /property="og:title"/);
    assert.match(html, /property="og:description"/);
    assert.match(html, /property="og:url"/);

    // Un solo <h1>
    const h1Matches = html.match(/<h1\b[^>]*>/gi) || [];
    assert.equal(h1Matches.length, 1, `Debe haber exactamente 1 <h1> en ${route}, encontrados: ${h1Matches.length}`);

    // JSON-LD válido
    const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
    assert.ok(ldMatches.length >= 1, `Falta JSON-LD en ${route}`);
    for (const m of ldMatches) {
      assert.doesNotThrow(() => JSON.parse(m[1]), `JSON-LD inválido en ${route}`);
    }

    // Fecha de verificación
    assert.ok(
      html.includes('22 de diciembre de 2026'),
      `Falta fecha de verificación "22 de diciembre de 2026" en ${route}`
    );

    // Conteo mínimo de 600 palabras de contenido propio
    const words = extractMainWordCount(html);
    assert.ok(words >= 600, `Contenido insuficiente en ${route}: ${words} palabras (mínimo 600)`);

    // Verificar que todos los enlaces internos existen
    const hrefMatches = [...html.matchAll(/href="(\/[^"#?]*)"/g)];
    for (const hm of hrefMatches) {
      const target = hm[1];
      if (target === '/') continue;
      const diskPath = target.endsWith('/')
        ? path.join(ROOT, target.replace(/^\/|\/$/g, ''), 'index.html')
        : path.join(ROOT, target.replace(/^\//, ''));
      assert.ok(fs.existsSync(diskPath), `Enlace interno roto en ${route}: ${target} -> ${diskPath}`);
    }
  });
}
