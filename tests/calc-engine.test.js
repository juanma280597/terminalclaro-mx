'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../assets/js/calc-engine.js');

test('Caso mínimo 1: Clip regular $1,000 → comisión $30.90, IVA $4.94, recibes $964.16', () => {
  const providers = E.createDefaultProviders();
  const clip = providers.clip;
  const res = E.calculateSale({
    monto: 1000,
    ratePct: clip.variants.regular.ratePct,
    fixedFee: clip.variants.regular.fixedFee,
    ivaPct: 16
  });

  assert.equal(res.comision, 30.90);
  assert.equal(res.iva, 4.94);
  assert.equal(res.totalDescontado, 35.84);
  assert.equal(res.recibes, 964.16);
  assert.equal(res.costoEfectivoPct, 3.58);
});

test('Caso mínimo 2: Clip promocional $1,000 → recibes $968.80', () => {
  const providers = E.createDefaultProviders();
  const promo = providers.clip.variants.promo;
  const res = E.calculateSale({
    monto: 1000,
    ratePct: promo.ratePct,
    fixedFee: promo.fixedFee,
    ivaPct: 16
  });

  assert.equal(res.comision, 26.90);
  assert.equal(res.iva, 4.30);
  assert.equal(res.totalDescontado, 31.20);
  assert.equal(res.recibes, 968.80);
  assert.equal(res.costoEfectivoPct, 3.12);
});

test('Caso mínimo 3: Mercado Pago Point $1,000 (3.50 % + IVA) → recibes $959.40', () => {
  const providers = E.createDefaultProviders();
  const mpp = providers.mp_point;
  const res = E.calculateSale({
    monto: 1000,
    ratePct: mpp.ratePct,
    fixedFee: mpp.fixedFee,
    ivaPct: 16
  });

  assert.equal(res.comision, 35.00);
  assert.equal(res.iva, 5.60);
  assert.equal(res.totalDescontado, 40.60);
  assert.equal(res.recibes, 959.40);
  assert.equal(res.costoEfectivoPct, 4.06);
});

test('Caso mínimo 4: Mercado Pago Link de pago $100 (3.49 % + $4 + IVA) → recibes $91.31', () => {
  const providers = E.createDefaultProviders();
  const mpl = providers.mp_link;
  const res = E.calculateSale({
    monto: 100,
    ratePct: mpl.ratePct,
    fixedFee: mpl.fixedFee,
    ivaPct: 16
  });

  assert.equal(res.comision, 7.49);
  assert.equal(res.iva, 1.20);
  assert.equal(res.totalDescontado, 8.69);
  assert.equal(res.recibes, 91.31);
  assert.equal(res.costoEfectivoPct, 8.69);
});

test('Caso mínimo 5: Inverso Clip regular para recibir $1,000 → cobrar $1,037.13', () => {
  const res = E.calculateInverse({
    netoObjetivo: 1000,
    ratePct: 2.99,
    fixedFee: 1.00,
    ivaPct: 16
  });

  assert.equal(res.precioACobrar, 1037.13);
  assert.equal(res.comision, 32.01);
  assert.equal(res.iva, 5.12);
  assert.equal(res.netoVerificado, 1000.00);
});

test('Caso mínimo 6a: MP Point 3 MSI $3,000 → recibes $2,714.99', () => {
  const providers = E.createDefaultProviders();
  const mpp = providers.mp_point;
  const res = E.calculateMsi({
    monto: 3000,
    months: 3,
    baseRatePct: mpp.ratePct,
    surchargePct: mpp.msiSurcharges[3],
    fixedFee: mpp.fixedFee,
    ivaPct: 16
  });

  assert.equal(res.comision, 245.70);
  assert.equal(res.iva, 39.31);
  assert.equal(res.recibes, 2714.99);
  assert.equal(res.mensualidadCliente, 1000.00);
});

test('Caso mínimo 6b: MP Point 12 MSI $3,000 → recibes $2,429.63', () => {
  const providers = E.createDefaultProviders();
  const mpp = providers.mp_point;
  const res = E.calculateMsi({
    monto: 3000,
    months: 12,
    baseRatePct: mpp.ratePct,
    surchargePct: mpp.msiSurcharges[12],
    fixedFee: mpp.fixedFee,
    ivaPct: 16
  });

  assert.equal(res.comision, 491.70);
  assert.equal(res.iva, 78.67);
  assert.equal(res.recibes, 2429.63);
  assert.equal(res.mensualidadCliente, 250.00);
});

test('Clip MSI siempre utiliza la base regular (2.99 % + $1) incluso si contado está en promocional', () => {
  const providers = E.createDefaultProviders();
  providers.clip.variant = 'promo';
  providers.clip.ratePct = 2.59;
  providers.clip.fixedFee = 1.00;

  const base = E.getProviderMsiBase(providers.clip);
  assert.equal(base.baseRatePct, 2.99);
  assert.equal(base.fixedFee, 1.00);

  const msi6 = E.calculateMsi({
    monto: 3000,
    months: 6,
    baseRatePct: base.baseRatePct,
    surchargePct: providers.clip.msiSurcharges[6],
    fixedFee: base.fixedFee,
    ivaPct: 16,
    contadoRatePct: providers.clip.ratePct,
    contadoFixedFee: providers.clip.fixedFee
  });

  // 3000 * (2.99% + 7.57%) + 1 = 3000 * 0.1056 + 1 = 317.80; IVA = 50.85; recibes = 2631.35
  assert.equal(msi6.comision, 317.80);
  assert.equal(msi6.iva, 50.85);
  assert.equal(msi6.recibes, 2631.35);
});

test('Inverso sin cargo fijo (MP Point 3.50 % + IVA) para recibir $1,000', () => {
  const res = E.calculateInverse({
    netoObjetivo: 1000,
    ratePct: 3.50,
    fixedFee: 0,
    ivaPct: 16
  });

  assert.equal(res.precioACobrar, 1042.32);
  assert.equal(res.netoVerificado, 1000.00);
});

test('Precio sugerido a MSI conserva el mismo neto que venta de contado (±$0.01 por redondeo)', () => {
  const providers = E.createDefaultProviders();
  const mpp = providers.mp_point;
  const msi12 = E.calculateMsi({
    monto: 3000,
    months: 12,
    baseRatePct: mpp.ratePct,
    surchargePct: mpp.msiSurcharges[12],
    fixedFee: 0,
    ivaPct: 16
  });

  const verify = E.calculateSale({
    monto: msi12.precioSugeridoMsi,
    ratePct: msi12.totalRatePct,
    fixedFee: 0,
    ivaPct: 16
  });

  assert.ok(Math.abs(verify.recibes - msi12.recibesContado) <= 0.01);
});

test('Comparador marca SPEI como mejor global y distingue mejor opción con tarjeta según ticket', () => {
  const smallRows = E.compareProviders(100);
  const speiSmall = smallRows.find((r) => r.id === 'spei');
  const mppSmall = smallRows.find((r) => r.id === 'mp_point');
  const clipSmall = smallRows.find((r) => r.id === 'clip');

  assert.equal(speiSmall.recibes, 100.00);
  assert.equal(speiSmall.isBestOverall, true);
  assert.equal(mppSmall.isBestCard, true);
  assert.equal(clipSmall.isBestCard, false);

  const largeRows = E.compareProviders(1000);
  const clipLarge = largeRows.find((r) => r.id === 'clip');
  const mppLarge = largeRows.find((r) => r.id === 'mp_point');
  assert.equal(clipLarge.isBestCard, true);
  assert.equal(mppLarge.isBestCard, false);
});

test('Efecto del ticket refleja mayor costo efectivo en tickets bajos por el cargo fijo', () => {
  const effect = E.calculateTicketEffect([50, 100, 200, 500, 1000, 5000]);
  assert.equal(effect.length, 6);

  const t50 = effect[0];
  const t5000 = effect[5];
  assert.ok(t50.byProvider.mp_link.costoEfectivoPct > 13);
  assert.ok(t5000.byProvider.mp_link.costoEfectivoPct < 4.2);
  assert.equal(t50.bestCardId, 'mp_point');
  assert.equal(t5000.bestCardId, 'clip');
});

test('Proyección mensual suma correctamente contado y MSI', () => {
  const proj = E.calculateMonthlyProjection({
    ventasMes: 100,
    ticketPromedio: 500,
    pctMsi: 20,
    plazoMsi: 6
  });

  assert.equal(proj.volumenMensual, 50000.00);
  const spei = proj.results.find((r) => r.id === 'spei');
  const clip = proj.results.find((r) => r.id === 'clip');
  const mpp = proj.results.find((r) => r.id === 'mp_point');

  assert.equal(spei.costoMensualTotal, 0);
  assert.equal(spei.netoMensual, 50000.00);
  assert.ok(clip.costoMensualTotal > 0);
  assert.ok(clip.costoMsi > 0);
  assert.ok(clip.costoMensualTotal < mpp.costoMensualTotal);
  assert.equal(clip.isBestCard, true);
});

test('Serialización y lectura de query params conserva estado compartible sin servidor', () => {
  const qs = E.serializeStateToQuery({
    tab: 'msi',
    monto: 1250,
    netoObjetivo: 900,
    msiMonto: 3000,
    msiPlazo: 12,
    msiProvider: 'mp_point',
    clipVariant: 'promo',
    mpPointVariant: '2.99',
    mpLinkVariant: 'days7',
    otraRate: 2.5,
    otraFixed: 0,
    otraIva: 16
  });

  const parsed = E.parseQueryToState('?' + qs);
  assert.equal(parsed.tab, 'msi');
  assert.equal(parsed.monto, 1250);
  assert.equal(parsed.netoObjetivo, 900);
  assert.equal(parsed.msiMonto, 3000);
  assert.equal(parsed.msiPlazo, 12);
  assert.equal(parsed.msiProvider, 'mp_point');
  assert.equal(parsed.clipVariant, 'promo');
  assert.equal(parsed.mpPointVariant, '2.99');
  assert.equal(parsed.mpLinkVariant, 'days7');
  assert.equal(parsed.otraRate, 2.5);
});
