# TerminalClaro MX

Comparador gratuito, sin registro y 100 % estático (HTML, CSS y JS vanilla, sin paso de build ni dependencias externas) de comisiones de terminales de pago y cobro con tarjeta en México (`es-MX`, montos en MXN).

- **URL objetivo:** `https://terminalclaro-mx.pages.dev`
- **Tarifas verificadas:** 22 de diciembre de 2026
- **Despliegue:** listo para Cloudflare Pages sirviendo directamente desde la raíz del repositorio (sin comando de build).

## Funcionalidades

- **Comparador principal (`/`):** compara Clip (regular `2.99 % + $1 + IVA` o promocional `2.59 % + $1 + IVA`), Mercado Pago Point (`3.50 %`, `3.20 %`, `2.99 %`, `2.79 % + IVA`), Mercado Pago Link de pago (`3.49 % + $4 + IVA` al instante, 7 días o 30 días), transferencia SPEI (`0 %`) y "Otra terminal" editable (Billpocket, Zettle, Getnet, banco). Soporta múltiples montos y marca la opción que deja más dinero.
- **Modo inverso (`/cuanto-cobrar-para-recibir/`):** calcula cuánto cobrar para recibir `$X` limpios incluyendo cargo fijo e IVA.
- **Meses sin intereses (`/meses-sin-intereses/`):** plazos de 3, 6, 9, 12, 18 y 24 MSI con sobretasa por proveedor, costo extra vs contado y precio sugerido para conservar el mismo neto.
- **Efecto del ticket:** tabla y gráfica horizontal en `$50, $100, $200, $500, $1,000, $5,000` mostrando el peso del cargo fijo.
- **Proyección mensual:** volumen mensual, costo contado/MSI, costo anual y ahorro potencial entre terminales.
- **Tarifas editables y compartir sin servidor:** persistencia local en `localStorage`, copia de resumen, WhatsApp y enlaces con query params.

## Pruebas automatizadas

Requiere únicamente Node.js (sin `npm install`):

```bash
node --test
```

Las pruebas verifican:
- `tests/calc-engine.test.js`: todos los casos de prueba mínimos al centavo, fórmulas de MSI, cálculo inverso, efecto del ticket, proyección mensual y serialización de query params.
- `tests/site-audit.test.js`: auditoría SEO y estructural de las 14 páginas públicas (longitud de `<title>` y `<meta description>`, canonical absoluto, Open Graph, único `<h1>`, JSON-LD válido, conteo de palabras ≥ 600, enlaces internos, `ads.txt`, `sitemap.xml` y ausencia de scripts de anuncios activos).

## Vista previa local

```bash
python3 -m http.server 8080
```
