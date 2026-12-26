/**
 * TerminalClaro MX — Motor de cálculo de comisiones (100 % client-side)
 * Tarifas verificadas el 22 de diciembre de 2026.
 * Compatible con navegador (window.TerminalClaroEngine) y Node.js (CommonJS).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TerminalClaroEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERIFICATION_DATE = '22 de diciembre de 2026';
  var VERIFICATION_DATE_SHORT = '22 dic 2026';
  var VERIFICATION_DATE_ISO = '2026-12-22';
  var DEFAULT_IVA = 0.16;

  var MSI_TERMS = [3, 6, 9, 12, 18, 24];

  var DEFAULT_TICKETS = [50, 100, 200, 500, 1000, 5000];

  /**
   * Sobretasas oficiales de referencia para Meses Sin Intereses (% adicional antes de IVA).
   */
  var DEFAULT_MSI_SURCHARGES = {
    clip: {
      3: 4.57,
      6: 7.57,
      9: 11.07,
      12: 12.77,
      18: 19.27,
      24: 27.17
    },
    mp_point: {
      3: 4.69,
      6: 7.69,
      9: 11.19,
      12: 12.89,
      18: 19.39,
      24: 27.29
    },
    mp_link: {
      3: 4.69,
      6: 7.69,
      9: 11.19,
      12: 12.89,
      18: 19.39,
      24: 27.29
    },
    otra: {
      3: 4.50,
      6: 7.50,
      9: 10.50,
      12: 12.50,
      18: 18.50,
      24: 25.00
    }
  };

  /**
   * Presets verificados el 22 de diciembre de 2026.
   * Todos los porcentajes se expresan en puntos porcentuales (ej. 2.99 = 2.99 %).
   */
  var DEFAULT_PROVIDERS = {
    clip: {
      id: 'clip',
      name: 'Clip terminal / Tap to Pay',
      shortName: 'Clip',
      category: 'card',
      supportsMsi: true,
      variant: 'regular',
      ratePct: 2.99,
      fixedFee: 1.00,
      ivaPct: 16,
      msiBaseRatePct: 2.99,
      msiBaseFixedFee: 1.00,
      variants: {
        regular: {
          label: 'Tarifa regular (2.99 % + $1 + IVA)',
          ratePct: 2.99,
          fixedFee: 1.00
        },
        promo: {
          label: 'Tarifa promocional (2.59 % + $1 + IVA)',
          ratePct: 2.59,
          fixedFee: 1.00
        }
      },
      msiSurcharges: Object.assign({}, DEFAULT_MSI_SURCHARGES.clip),
      sourceLabel: 'clip.mx — Calculadora de comisiones y blog oficial Clip',
      sourceUrl: 'https://www.clip.mx/como-funciona-clip/calculadora-clip',
      verifiedAt: VERIFICATION_DATE,
      notes: 'En ventas a MSI aplica siempre la base regular (2.99 % + $1) más sobretasa e IVA.'
    },
    mp_point: {
      id: 'mp_point',
      name: 'Mercado Pago Point',
      shortName: 'MP Point',
      category: 'card',
      supportsMsi: true,
      variant: '3.50',
      ratePct: 3.50,
      fixedFee: 0.00,
      ivaPct: 16,
      msiBaseRatePct: 3.50,
      msiBaseFixedFee: 0.00,
      variants: {
        '3.50': { label: '3.50 % + IVA (estándar)', ratePct: 3.50, fixedFee: 0.00 },
        '3.20': { label: '3.20 % + IVA (volumen)', ratePct: 3.20, fixedFee: 0.00 },
        '2.99': { label: '2.99 % + IVA (preferencial)', ratePct: 2.99, fixedFee: 0.00 },
        '2.79': { label: '2.79 % + IVA (alto volumen)', ratePct: 2.79, fixedFee: 0.00 }
      },
      msiSurcharges: Object.assign({}, DEFAULT_MSI_SURCHARGES.mp_point),
      sourceLabel: 'mercadopago.com.mx — Lectores Point y tasas MSI',
      sourceUrl: 'https://www.mercadopago.com.mx/herramientas-para-vender/lectores-point',
      verifiedAt: VERIFICATION_DATE,
      notes: 'Sin cargo fijo por operación; la tasa base depende del nivel de ventas de tu cuenta.'
    },
    mp_link: {
      id: 'mp_link',
      name: 'Mercado Pago Link de pago',
      shortName: 'MP Link',
      category: 'card',
      supportsMsi: true,
      variant: 'instant',
      ratePct: 3.49,
      fixedFee: 4.00,
      ivaPct: 16,
      msiBaseRatePct: 3.49,
      msiBaseFixedFee: 4.00,
      variants: {
        instant: { label: 'Al instante (3.49 % + $4 + IVA)', ratePct: 3.49, fixedFee: 4.00 },
        days7: { label: 'En 7 días (3.19 % + $4 + IVA)', ratePct: 3.19, fixedFee: 4.00 },
        days30: { label: 'En 30 días (2.95 % + $4 + IVA)', ratePct: 2.95, fixedFee: 4.00 }
      },
      msiSurcharges: Object.assign({}, DEFAULT_MSI_SURCHARGES.mp_link),
      sourceLabel: 'mercadopago.com.mx — Link de pago',
      sourceUrl: 'https://www.mercadopago.com.mx/herramientas-para-vender/link-de-pago',
      verifiedAt: VERIFICATION_DATE,
      notes: 'Ideal para cobros a distancia por WhatsApp o redes; el cargo fijo de $4 pesa en tickets bajos.'
    },
    spei: {
      id: 'spei',
      name: 'Transferencia SPEI',
      shortName: 'SPEI',
      category: 'transfer',
      supportsMsi: false,
      variant: 'default',
      ratePct: 0.00,
      fixedFee: 0.00,
      ivaPct: 0,
      msiBaseRatePct: 0.00,
      msiBaseFixedFee: 0.00,
      variants: {
        default: { label: '0 % sin comisión', ratePct: 0.00, fixedFee: 0.00 }
      },
      msiSurcharges: {},
      sourceLabel: 'Banxico — Sistema de Pagos Electrónicos Interbancarios (SPEI)',
      sourceUrl: 'https://www.banxico.org.mx/servicios/sistema-pagos-electronicos-in.html',
      verifiedAt: VERIFICATION_DATE,
      notes: 'Sin comisión de cobro para cuentas personales y la mayoría de cuentas PyME; liquidación en segundos.'
    },
    otra: {
      id: 'otra',
      name: 'Otra terminal (editable)',
      shortName: 'Otra terminal',
      category: 'card',
      supportsMsi: true,
      variant: 'custom',
      ratePct: 3.50,
      fixedFee: 0.00,
      ivaPct: 16,
      msiBaseRatePct: 3.50,
      msiBaseFixedFee: 0.00,
      variants: {
        custom: { label: 'Personalizada (ej. Billpocket, Zettle, Getnet, banco)', ratePct: 3.50, fixedFee: 0.00 }
      },
      msiSurcharges: Object.assign({}, DEFAULT_MSI_SURCHARGES.otra),
      sourceLabel: 'Tarifa configurada por el usuario según contrato o banco',
      sourceUrl: '',
      verifiedAt: VERIFICATION_DATE,
      notes: 'Ajusta el porcentaje, el cargo fijo y el IVA de acuerdo con tu banco o agregador (Billpocket, Zettle, Getnet, BBVA, Banorte, etc.).'
    }
  };

  /**
   * Redondeo comercial a 2 decimales (evitando errores binarios tipo 1.005 * 100).
   */
  function round2(value) {
    if (!Number.isFinite(value)) return 0;
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  /**
   * Sanitiza un número no negativo.
   */
  function sanitizeNonNegative(value, fallback) {
    var num = Number(value);
    if (!Number.isFinite(num) || num < 0) return fallback !== undefined ? fallback : 0;
    return num;
  }

  /**
   * Clona profundamente los proveedores por defecto.
   */
  function createDefaultProviders() {
    return JSON.parse(JSON.stringify(DEFAULT_PROVIDERS));
  }

  /**
   * Calcula comisión, IVA, total descontado, monto neto y costo efectivo %
   * Fórmula oficial:
   *   comision = round2(monto * (ratePct / 100) + fixedFee)
   *   iva = round2(comision * (ivaPct / 100))
   *   totalDescontado = round2(comision + iva)
   *   recibes = round2(monto - comision - iva)
   *   costoEfectivoPct = monto > 0 ? round2((totalDescontado / monto) * 100) : 0
   */
  function calculateSale(params) {
    var monto = sanitizeNonNegative(params.monto, 0);
    var ratePct = sanitizeNonNegative(params.ratePct, 0);
    var fixedFee = sanitizeNonNegative(params.fixedFee, 0);
    var ivaPct = params.ivaPct !== undefined ? sanitizeNonNegative(params.ivaPct, 16) : 16;

    if (monto <= 0) {
      return {
        monto: 0,
        ratePct: ratePct,
        fixedFee: fixedFee,
        ivaPct: ivaPct,
        comisionPorcentual: 0,
        cargoFijo: 0,
        comision: 0,
        iva: 0,
        totalDescontado: 0,
        recibes: 0,
        costoEfectivoPct: 0
      };
    }

    var comisionPorcentual = round2(monto * (ratePct / 100));
    var comision = round2(monto * (ratePct / 100) + fixedFee);
    var iva = round2(comision * (ivaPct / 100));
    var totalDescontado = round2(comision + iva);
    var recibes = round2(monto - comision - iva);
    var costoEfectivoPct = round2((totalDescontado / monto) * 100);

    return {
      monto: round2(monto),
      ratePct: ratePct,
      fixedFee: round2(fixedFee),
      ivaPct: ivaPct,
      comisionPorcentual: comisionPorcentual,
      cargoFijo: round2(fixedFee),
      comision: comision,
      iva: iva,
      totalDescontado: totalDescontado,
      recibes: recibes,
      costoEfectivoPct: costoEfectivoPct
    };
  }

  /**
   * Cálculo inverso: "Quiero recibir $neto limpio, ¿cuánto debo cobrar?"
   * Fórmulas:
   *   Sin cargo fijo: precio = neto / (1 - rate * (1 + ivaRate))
   *   Con cargo fijo: precio = (neto + fixedFee * (1 + ivaRate)) / (1 - rate * (1 + ivaRate))
   */
  function calculateInverse(params) {
    var netoObjetivo = sanitizeNonNegative(params.netoObjetivo, 0);
    var ratePct = sanitizeNonNegative(params.ratePct, 0);
    var fixedFee = sanitizeNonNegative(params.fixedFee, 0);
    var ivaPct = params.ivaPct !== undefined ? sanitizeNonNegative(params.ivaPct, 16) : 16;

    if (netoObjetivo <= 0) {
      return {
        netoObjetivo: 0,
        precioACobrar: 0,
        comision: 0,
        iva: 0,
        totalDescontado: 0,
        netoVerificado: 0,
        sobreprecio: 0,
        sobreprecioPct: 0
      };
    }

    var rate = ratePct / 100;
    var ivaMultiplier = 1 + ivaPct / 100;
    var denominator = 1 - rate * ivaMultiplier;

    if (denominator <= 0) {
      return {
        netoObjetivo: round2(netoObjetivo),
        precioACobrar: NaN,
        comision: NaN,
        iva: NaN,
        totalDescontado: NaN,
        netoVerificado: NaN,
        sobreprecio: NaN,
        sobreprecioPct: NaN,
        error: 'La tasa total con IVA supera o iguala el 100 %.'
      };
    }

    var rawPrice = (netoObjetivo + fixedFee * ivaMultiplier) / denominator;
    var precioACobrar = round2(rawPrice);
    var check = calculateSale({
      monto: precioACobrar,
      ratePct: ratePct,
      fixedFee: fixedFee,
      ivaPct: ivaPct
    });

    return {
      netoObjetivo: round2(netoObjetivo),
      precioACobrar: precioACobrar,
      comision: check.comision,
      iva: check.iva,
      totalDescontado: check.totalDescontado,
      netoVerificado: check.recibes,
      sobreprecio: round2(precioACobrar - netoObjetivo),
      sobreprecioPct: round2(((precioACobrar - netoObjetivo) / netoObjetivo) * 100)
    };
  }

  /**
   * Cálculo de Meses Sin Intereses (MSI).
   * Nota de especificación: Clip MSI usa base regular 2.99 % + $1 (aunque el usuario tenga promo de contado).
   */
  function calculateMsi(params) {
    var monto = sanitizeNonNegative(params.monto, 0);
    var months = Number(params.months) || 3;
    var baseRatePct = sanitizeNonNegative(params.baseRatePct, 0);
    var surchargePct = sanitizeNonNegative(params.surchargePct, 0);
    var fixedFee = sanitizeNonNegative(params.fixedFee, 0);
    var ivaPct = params.ivaPct !== undefined ? sanitizeNonNegative(params.ivaPct, 16) : 16;

    // Contado puede usar una tasa distinta (ej. Clip promocional en contado vs base regular en MSI)
    var contadoRatePct = params.contadoRatePct !== undefined ? sanitizeNonNegative(params.contadoRatePct, baseRatePct) : baseRatePct;
    var contadoFixedFee = params.contadoFixedFee !== undefined ? sanitizeNonNegative(params.contadoFixedFee, fixedFee) : fixedFee;

    var totalRatePct = round2(baseRatePct + surchargePct);
    var saleMsi = calculateSale({
      monto: monto,
      ratePct: totalRatePct,
      fixedFee: fixedFee,
      ivaPct: ivaPct
    });

    var saleContado = calculateSale({
      monto: monto,
      ratePct: contadoRatePct,
      fixedFee: contadoFixedFee,
      ivaPct: ivaPct
    });

    var costoExtraMsi = round2(saleContado.recibes - saleMsi.recibes);
    var mensualidadCliente = months > 0 ? round2(monto / months) : round2(monto);

    // Precio sugerido a MSI para conservar exactamente el mismo neto que de contado
    var suggested = calculateInverse({
      netoObjetivo: saleContado.recibes,
      ratePct: totalRatePct,
      fixedFee: fixedFee,
      ivaPct: ivaPct
    });

    return {
      monto: round2(monto),
      months: months,
      baseRatePct: baseRatePct,
      surchargePct: surchargePct,
      totalRatePct: totalRatePct,
      fixedFee: round2(fixedFee),
      ivaPct: ivaPct,
      comision: saleMsi.comision,
      iva: saleMsi.iva,
      totalDescontado: saleMsi.totalDescontado,
      recibes: saleMsi.recibes,
      costoEfectivoPct: saleMsi.costoEfectivoPct,
      recibesContado: saleContado.recibes,
      costoExtraMsi: costoExtraMsi,
      mensualidadCliente: mensualidadCliente,
      precioSugeridoMsi: suggested.precioACobrar,
      diferenciaPrecioSugerido: round2(suggested.precioACobrar - monto),
      mensualidadPrecioSugerido: months > 0 ? round2(suggested.precioACobrar / months) : round2(suggested.precioACobrar)
    };
  }

  /**
   * Obtiene los parámetros base de MSI para un proveedor.
   * Para Clip, respeta la regla oficial: MSI usa la base regular (2.99 % + $1) si no fue sobreescrita.
   */
  function getProviderMsiBase(provider) {
    if (provider.id === 'clip') {
      return {
        baseRatePct: provider.msiBaseRatePct !== undefined ? provider.msiBaseRatePct : 2.99,
        fixedFee: provider.msiBaseFixedFee !== undefined ? provider.msiBaseFixedFee : 1.00
      };
    }
    return {
      baseRatePct: provider.ratePct,
      fixedFee: provider.fixedFee
    };
  }

  /**
   * Compara todos los proveedores para un monto dado y marca la mejor opción global
   * y la mejor opción con tarjeta (ya que SPEI es 0 %).
   */
  function compareProviders(monto, providersMap) {
    var providers = providersMap || createDefaultProviders();
    var order = ['clip', 'mp_point', 'mp_link', 'spei', 'otra'];
    var rows = [];

    order.forEach(function (id) {
      var p = providers[id];
      if (!p) return;
      var calc = calculateSale({
        monto: monto,
        ratePct: p.ratePct,
        fixedFee: p.fixedFee,
        ivaPct: p.ivaPct
      });
      rows.push({
        id: p.id,
        name: p.name,
        shortName: p.shortName,
        category: p.category,
        variant: p.variant,
        sourceLabel: p.sourceLabel,
        sourceUrl: p.sourceUrl,
        verifiedAt: p.verifiedAt || VERIFICATION_DATE,
        notes: p.notes || '',
        ratePct: calc.ratePct,
        fixedFee: calc.fixedFee,
        ivaPct: calc.ivaPct,
        comisionPorcentual: calc.comisionPorcentual,
        cargoFijo: calc.cargoFijo,
        comision: calc.comision,
        iva: calc.iva,
        totalDescontado: calc.totalDescontado,
        recibes: calc.recibes,
        costoEfectivoPct: calc.costoEfectivoPct,
        isBestOverall: false,
        isBestCard: false
      });
    });

    if (monto > 0 && rows.length > 0) {
      var maxOverall = Math.max.apply(null, rows.map(function (r) { return r.recibes; }));
      var cardRows = rows.filter(function (r) { return r.category === 'card'; });
      var maxCard = cardRows.length > 0
        ? Math.max.apply(null, cardRows.map(function (r) { return r.recibes; }))
        : -Infinity;

      rows.forEach(function (r) {
        if (r.recibes === maxOverall) r.isBestOverall = true;
        if (r.category === 'card' && r.recibes === maxCard) r.isBestCard = true;
      });
    }

    return rows;
  }

  /**
   * Analiza el efecto del tamaño del ticket en el costo efectivo %.
   */
  function calculateTicketEffect(tickets, providersMap) {
    var list = Array.isArray(tickets) && tickets.length > 0 ? tickets : DEFAULT_TICKETS;
    var providers = providersMap || createDefaultProviders();
    var ids = ['clip', 'mp_point', 'mp_link', 'otra'];

    return list.map(function (ticket) {
      var amount = sanitizeNonNegative(ticket, 0);
      var byProvider = {};
      var bestId = null;
      var bestNet = -Infinity;

      ids.forEach(function (id) {
        var p = providers[id];
        if (!p) return;
        var res = calculateSale({
          monto: amount,
          ratePct: p.ratePct,
          fixedFee: p.fixedFee,
          ivaPct: p.ivaPct
        });
        byProvider[id] = res;
        if (res.recibes > bestNet) {
          bestNet = res.recibes;
          bestId = id;
        }
      });

      return {
        ticket: round2(amount),
        byProvider: byProvider,
        bestCardId: bestId
      };
    });
  }

  /**
   * Proyección mensual de costos por proveedor.
   * ventasMes × ticketPromedio con mezcla contado / MSI.
   */
  function calculateMonthlyProjection(params, providersMap) {
    var ventasMes = sanitizeNonNegative(params.ventasMes, 0);
    var ticketPromedio = sanitizeNonNegative(params.ticketPromedio, 0);
    var pctMsi = Math.min(100, sanitizeNonNegative(params.pctMsi, 0));
    var plazoMsi = Number(params.plazoMsi) || 6;
    var providers = providersMap || createDefaultProviders();

    var volumenMensual = round2(ventasMes * ticketPromedio);
    var ventasMsi = ventasMes * (pctMsi / 100);
    var ventasContado = ventasMes - ventasMsi;

    var order = ['clip', 'mp_point', 'mp_link', 'spei', 'otra'];
    var results = [];

    order.forEach(function (id) {
      var p = providers[id];
      if (!p) return;

      var contadoUnit = calculateSale({
        monto: ticketPromedio,
        ratePct: p.ratePct,
        fixedFee: p.fixedFee,
        ivaPct: p.ivaPct
      });

      var msiUnit;
      if (p.supportsMsi && ventasMsi > 0) {
        var base = getProviderMsiBase(p);
        var surcharge = (p.msiSurcharges && p.msiSurcharges[plazoMsi] !== undefined)
          ? p.msiSurcharges[plazoMsi]
          : 0;
        msiUnit = calculateMsi({
          monto: ticketPromedio,
          months: plazoMsi,
          baseRatePct: base.baseRatePct,
          surchargePct: surcharge,
          fixedFee: base.fixedFee,
          ivaPct: p.ivaPct,
          contadoRatePct: p.ratePct,
          contadoFixedFee: p.fixedFee
        });
      } else {
        msiUnit = contadoUnit;
      }

      var costoContado = round2(ventasContado * contadoUnit.totalDescontado);
      var costoMsi = round2(ventasMsi * msiUnit.totalDescontado);
      var costoMensualTotal = round2(costoContado + costoMsi);
      var netoMensual = round2(volumenMensual - costoMensualTotal);
      var costoAnual = round2(costoMensualTotal * 12);
      var tasaEfectivaMensualPct = volumenMensual > 0
        ? round2((costoMensualTotal / volumenMensual) * 100)
        : 0;

      results.push({
        id: p.id,
        name: p.name,
        shortName: p.shortName,
        category: p.category,
        supportsMsi: p.supportsMsi,
        volumenMensual: volumenMensual,
        costoContado: costoContado,
        costoMsi: costoMsi,
        costoMensualTotal: costoMensualTotal,
        netoMensual: netoMensual,
        costoAnual: costoAnual,
        tasaEfectivaMensualPct: tasaEfectivaMensualPct,
        isBestCard: false
      });
    });

    var cardResults = results.filter(function (r) { return r.category === 'card'; });
    if (volumenMensual > 0 && cardResults.length > 0) {
      var minCardCost = Math.min.apply(null, cardResults.map(function (r) { return r.costoMensualTotal; }));
      cardResults.forEach(function (r) {
        if (r.costoMensualTotal === minCardCost) r.isBestCard = true;
      });
    }

    return {
      ventasMes: ventasMes,
      ticketPromedio: round2(ticketPromedio),
      pctMsi: pctMsi,
      plazoMsi: plazoMsi,
      volumenMensual: volumenMensual,
      results: results
    };
  }

  /**
   * Formatea moneda mexicana MXN: "$1,000.00"
   */
  function formatMXN(value) {
    if (!Number.isFinite(value)) return '—';
    var sign = value < 0 ? '-' : '';
    var abs = Math.abs(value);
    var parts = abs.toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return sign + '$' + parts.join('.');
  }

  /**
   * Formatea porcentaje en español de México: "3.58 %"
   */
  function formatPct(value, decimals) {
    if (!Number.isFinite(value)) return '—';
    var d = decimals !== undefined ? decimals : 2;
    return value.toFixed(d) + ' %';
  }

  /**
   * Serializa estado a query params para compartir sin servidor.
   */
  function serializeStateToQuery(state) {
    var params = new URLSearchParams();
    if (state.tab) params.set('modo', state.tab);
    if (state.monto !== undefined) params.set('m', String(state.monto));
    if (state.montosExtra) params.set('extra', state.montosExtra);
    if (state.netoObjetivo !== undefined) params.set('neto', String(state.netoObjetivo));
    if (state.msiMonto !== undefined) params.set('msim', String(state.msiMonto));
    if (state.msiPlazo !== undefined) params.set('plazo', String(state.msiPlazo));
    if (state.msiProvider) params.set('msip', state.msiProvider);
    if (state.clipVariant) params.set('clip', state.clipVariant);
    if (state.mpPointVariant) params.set('mpp', state.mpPointVariant);
    if (state.mpLinkVariant) params.set('mpl', state.mpLinkVariant);
    if (state.otraRate !== undefined) params.set('or', String(state.otraRate));
    if (state.otraFixed !== undefined) params.set('of', String(state.otraFixed));
    if (state.otraIva !== undefined) params.set('oi', String(state.otraIva));
    if (state.ventasMes !== undefined) params.set('vm', String(state.ventasMes));
    if (state.ticketPromedio !== undefined) params.set('tp', String(state.ticketPromedio));
    if (state.pctMsi !== undefined) params.set('pmsi', String(state.pctMsi));
    if (state.projPlazo !== undefined) params.set('pp', String(state.projPlazo));
    return params.toString();
  }

  /**
   * Lee query params y devuelve un objeto parcial con los valores válidos.
   */
  function parseQueryToState(searchString) {
    var params = new URLSearchParams(searchString || '');
    var out = {};
    function readNum(key) {
      if (!params.has(key)) return undefined;
      var n = Number(params.get(key));
      return Number.isFinite(n) && n >= 0 ? n : undefined;
    }
    if (params.has('modo')) out.tab = params.get('modo');
    var m = readNum('m'); if (m !== undefined) out.monto = m;
    if (params.has('extra')) out.montosExtra = params.get('extra');
    var neto = readNum('neto'); if (neto !== undefined) out.netoObjetivo = neto;
    var msim = readNum('msim'); if (msim !== undefined) out.msiMonto = msim;
    var plazo = readNum('plazo'); if (plazo !== undefined) out.msiPlazo = plazo;
    if (params.has('msip')) out.msiProvider = params.get('msip');
    if (params.has('clip')) out.clipVariant = params.get('clip');
    if (params.has('mpp')) out.mpPointVariant = params.get('mpp');
    if (params.has('mpl')) out.mpLinkVariant = params.get('mpl');
    var or = readNum('or'); if (or !== undefined) out.otraRate = or;
    var of = readNum('of'); if (of !== undefined) out.otraFixed = of;
    var oi = readNum('oi'); if (oi !== undefined) out.otraIva = oi;
    var vm = readNum('vm'); if (vm !== undefined) out.ventasMes = vm;
    var tp = readNum('tp'); if (tp !== undefined) out.ticketPromedio = tp;
    var pmsi = readNum('pmsi'); if (pmsi !== undefined) out.pctMsi = Math.min(100, pmsi);
    var pp = readNum('pp'); if (pp !== undefined) out.projPlazo = pp;
    return out;
  }

  return {
    VERIFICATION_DATE: VERIFICATION_DATE,
    VERIFICATION_DATE_SHORT: VERIFICATION_DATE_SHORT,
    VERIFICATION_DATE_ISO: VERIFICATION_DATE_ISO,
    DEFAULT_IVA: DEFAULT_IVA,
    MSI_TERMS: MSI_TERMS,
    DEFAULT_TICKETS: DEFAULT_TICKETS,
    DEFAULT_MSI_SURCHARGES: DEFAULT_MSI_SURCHARGES,
    DEFAULT_PROVIDERS: DEFAULT_PROVIDERS,
    round2: round2,
    createDefaultProviders: createDefaultProviders,
    calculateSale: calculateSale,
    calculateInverse: calculateInverse,
    calculateMsi: calculateMsi,
    getProviderMsiBase: getProviderMsiBase,
    compareProviders: compareProviders,
    calculateTicketEffect: calculateTicketEffect,
    calculateMonthlyProjection: calculateMonthlyProjection,
    formatMXN: formatMXN,
    formatPct: formatPct,
    serializeStateToQuery: serializeStateToQuery,
    parseQueryToState: parseQueryToState
  };
});
