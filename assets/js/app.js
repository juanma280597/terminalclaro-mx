/**
 * TerminalClaro MX — Controlador de interfaz 100 % client-side
 * Sin cookies de terceros; guarda preferencias de tarifas únicamente en localStorage.
 */
(function () {
  'use strict';

  var E = window.TerminalClaroEngine;
  if (!E) return;

  var STORAGE_KEY = 'terminalclaro_mx_prefs_v1';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadStoredPrefs() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function saveStoredPrefs(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        providers: state.providers,
        monto: state.monto,
        netoObjetivo: state.netoObjetivo,
        msiMonto: state.msiMonto,
        msiPlazo: state.msiPlazo,
        msiProvider: state.msiProvider,
        ventasMes: state.ventasMes,
        ticketPromedio: state.ticketPromedio,
        pctMsi: state.pctMsi,
        projPlazo: state.projPlazo
      }));
    } catch (_) {
      // Ignorar si localStorage no está disponible en modo privado estricto
    }
  }

  function clearStoredPrefs() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (_) {
      // noop
    }
  }

  /**
   * Estado inicial fusionando: defaults -> localStorage -> query params de URL
   */
  function createInitialState() {
    var providers = E.createDefaultProviders();
    var state = {
      tab: 'comparador',
      monto: 1000,
      montosExtra: '',
      netoObjetivo: 1000,
      msiMonto: 3000,
      msiPlazo: 3,
      msiProvider: 'clip',
      ventasMes: 80,
      ticketPromedio: 450,
      pctMsi: 20,
      projPlazo: 6,
      providers: providers
    };

    var stored = loadStoredPrefs();
    if (stored) {
      if (stored.monto !== undefined) state.monto = Number(stored.monto) || 1000;
      if (stored.netoObjetivo !== undefined) state.netoObjetivo = Number(stored.netoObjetivo) || 1000;
      if (stored.msiMonto !== undefined) state.msiMonto = Number(stored.msiMonto) || 3000;
      if (stored.msiPlazo !== undefined) state.msiPlazo = Number(stored.msiPlazo) || 3;
      if (stored.msiProvider) state.msiProvider = stored.msiProvider;
      if (stored.ventasMes !== undefined) state.ventasMes = Number(stored.ventasMes) || 80;
      if (stored.ticketPromedio !== undefined) state.ticketPromedio = Number(stored.ticketPromedio) || 450;
      if (stored.pctMsi !== undefined) state.pctMsi = Number(stored.pctMsi) || 0;
      if (stored.projPlazo !== undefined) state.projPlazo = Number(stored.projPlazo) || 6;

      if (stored.providers) {
        Object.keys(providers).forEach(function (id) {
          if (stored.providers[id]) {
            var sp = stored.providers[id];
            if (sp.name) providers[id].name = sp.name;
            if (sp.variant) providers[id].variant = sp.variant;
            if (sp.ratePct !== undefined) providers[id].ratePct = Number(sp.ratePct);
            if (sp.fixedFee !== undefined) providers[id].fixedFee = Number(sp.fixedFee);
            if (sp.ivaPct !== undefined) providers[id].ivaPct = Number(sp.ivaPct);
            if (sp.msiBaseRatePct !== undefined) providers[id].msiBaseRatePct = Number(sp.msiBaseRatePct);
            if (sp.msiBaseFixedFee !== undefined) providers[id].msiBaseFixedFee = Number(sp.msiBaseFixedFee);
            if (sp.msiSurcharges) {
              providers[id].msiSurcharges = Object.assign({}, providers[id].msiSurcharges, sp.msiSurcharges);
            }
          }
        });
      }
    }

    // Prioridad máxima: query params en la URL compartida
    var q = E.parseQueryToState(window.location.search);
    if (q.tab) state.tab = q.tab;
    if (q.monto !== undefined) state.monto = q.monto;
    if (q.montosExtra !== undefined) state.montosExtra = q.montosExtra;
    if (q.netoObjetivo !== undefined) state.netoObjetivo = q.netoObjetivo;
    if (q.msiMonto !== undefined) state.msiMonto = q.msiMonto;
    if (q.msiPlazo !== undefined) state.msiPlazo = q.msiPlazo;
    if (q.msiProvider) state.msiProvider = q.msiProvider;
    if (q.ventasMes !== undefined) state.ventasMes = q.ventasMes;
    if (q.ticketPromedio !== undefined) state.ticketPromedio = q.ticketPromedio;
    if (q.pctMsi !== undefined) state.pctMsi = q.pctMsi;
    if (q.projPlazo !== undefined) state.projPlazo = q.projPlazo;

    if (q.clipVariant && providers.clip.variants[q.clipVariant]) {
      providers.clip.variant = q.clipVariant;
      providers.clip.ratePct = providers.clip.variants[q.clipVariant].ratePct;
      providers.clip.fixedFee = providers.clip.variants[q.clipVariant].fixedFee;
    }
    if (q.mpPointVariant && providers.mp_point.variants[q.mpPointVariant]) {
      providers.mp_point.variant = q.mpPointVariant;
      providers.mp_point.ratePct = providers.mp_point.variants[q.mpPointVariant].ratePct;
      providers.mp_point.fixedFee = providers.mp_point.variants[q.mpPointVariant].fixedFee;
    }
    if (q.mpLinkVariant && providers.mp_link.variants[q.mpLinkVariant]) {
      providers.mp_link.variant = q.mpLinkVariant;
      providers.mp_link.ratePct = providers.mp_link.variants[q.mpLinkVariant].ratePct;
      providers.mp_link.fixedFee = providers.mp_link.variants[q.mpLinkVariant].fixedFee;
    }
    if (q.otraRate !== undefined) providers.otra.ratePct = q.otraRate;
    if (q.otraFixed !== undefined) providers.otra.fixedFee = q.otraFixed;
    if (q.otraIva !== undefined) providers.otra.ivaPct = q.otraIva;

    return state;
  }

  /**
   * Copia texto al portapapeles con fallback seguro.
   */
  function copyText(text, feedbackEl, okMessage) {
    function showDone() {
      if (feedbackEl) {
        feedbackEl.textContent = okMessage;
        window.setTimeout(function () {
          if (feedbackEl.textContent === okMessage) feedbackEl.textContent = '';
        }, 3200);
      }
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showDone).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }

    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showDone();
      } catch (_) {
        if (feedbackEl) feedbackEl.textContent = 'No se pudo copiar automáticamente. Copia desde la barra de direcciones.';
      }
      document.body.removeChild(ta);
    }
  }

  /**
   * Construye la URL compartible actual con query params.
   */
  function buildShareUrl(state) {
    var base = window.location.origin + window.location.pathname;
    var qs = E.serializeStateToQuery({
      tab: state.tab,
      monto: state.monto,
      montosExtra: state.montosExtra,
      netoObjetivo: state.netoObjetivo,
      msiMonto: state.msiMonto,
      msiPlazo: state.msiPlazo,
      msiProvider: state.msiProvider,
      clipVariant: state.providers.clip.variant,
      mpPointVariant: state.providers.mp_point.variant,
      mpLinkVariant: state.providers.mp_link.variant,
      otraRate: state.providers.otra.ratePct,
      otraFixed: state.providers.otra.fixedFee,
      otraIva: state.providers.otra.ivaPct,
      ventasMes: state.ventasMes,
      ticketPromedio: state.ticketPromedio,
      pctMsi: state.pctMsi,
      projPlazo: state.projPlazo
    });
    return qs ? base + '?' + qs : base;
  }

  /**
   * Parsea lista de montos extra escritos por el usuario ("100, 500, 2500").
   */
  function parseExtraAmounts(text) {
    if (!text || !text.trim()) return [];
    return text
      .split(/[,;\s]+/)
      .map(function (s) { return Number(s.replace(/[^0-9.]/g, '')); })
      .filter(function (n) { return Number.isFinite(n) && n > 0; })
      .slice(0, 8);
  }

  function formatRateSpec(p) {
    if (p.ratePct === 0 && p.fixedFee === 0) return '0 % sin comisión';
    var parts = [p.ratePct.toFixed(2) + ' %'];
    if (p.fixedFee > 0) parts.push('+ ' + E.formatMXN(p.fixedFee));
    if (p.ivaPct > 0) parts.push('+ IVA (' + p.ivaPct + ' %)');
    return parts.join(' ');
  }

  /**
   * Inicializa menú móvil en cualquier página.
   */
  function initMobileNav() {
    var toggle = document.querySelector('[data-nav-toggle]');
    var nav = document.querySelector('[data-site-nav]');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  /**
   * =========================================================================
   * WIDGET 1: Comparador completo (página de inicio /)
   * =========================================================================
   */
  function initFullSuite(root) {
    var state = createInitialState();

    // Pestañas
    var tabButtons = root.querySelectorAll('[role="tab"]');
    var tabPanels = root.querySelectorAll('[role="tabpanel"]');

    function setActiveTab(tabId) {
      state.tab = tabId;
      tabButtons.forEach(function (btn) {
        var active = btn.getAttribute('data-tab') === tabId;
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      tabPanels.forEach(function (panel) {
        var active = panel.getAttribute('data-panel') === tabId;
        panel.hidden = !active;
      });
    }

    tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setActiveTab(btn.getAttribute('data-tab'));
      });
    });

    // Referencias del DOM
    var elMonto = root.querySelector('#tc-monto');
    var elExtra = root.querySelector('#tc-montos-extra');
    var elClipVariant = root.querySelector('#tc-clip-variant');
    var elMpPointVariant = root.querySelector('#tc-mpp-variant');
    var elMpLinkVariant = root.querySelector('#tc-mpl-variant');

    // Inputs del editor de tarifas
    var elClipRate = root.querySelector('#edit-clip-rate');
    var elClipFixed = root.querySelector('#edit-clip-fixed');
    var elClipIva = root.querySelector('#edit-clip-iva');

    var elMppRate = root.querySelector('#edit-mpp-rate');
    var elMppFixed = root.querySelector('#edit-mpp-fixed');
    var elMppIva = root.querySelector('#edit-mpp-iva');

    var elMplRate = root.querySelector('#edit-mpl-rate');
    var elMplFixed = root.querySelector('#edit-mpl-fixed');
    var elMplIva = root.querySelector('#edit-mpl-iva');

    var elOtraName = root.querySelector('#edit-otra-name');
    var elOtraRate = root.querySelector('#edit-otra-rate');
    var elOtraFixed = root.querySelector('#edit-otra-fixed');
    var elOtraIva = root.querySelector('#edit-otra-iva');

    // Inverso
    var elNetoObj = root.querySelector('#tc-neto-objetivo');

    // MSI
    var elMsiMonto = root.querySelector('#tc-msi-monto');
    var elMsiProvider = root.querySelector('#tc-msi-provider');
    var elMsiPlazo = root.querySelector('#tc-msi-plazo');
    var elMsiCustomSurcharge = root.querySelector('#tc-msi-surcharge');

    // Proyección mensual
    var elVentasMes = root.querySelector('#tc-ventas-mes');
    var elTicketProm = root.querySelector('#tc-ticket-prom');
    var elPctMsi = root.querySelector('#tc-pct-msi');
    var elProjPlazo = root.querySelector('#tc-proj-plazo');

    function syncInputsFromState() {
      if (elMonto) elMonto.value = state.monto;
      if (elExtra) elExtra.value = state.montosExtra;
      if (elClipVariant) elClipVariant.value = state.providers.clip.variant;
      if (elMpPointVariant) elMpPointVariant.value = state.providers.mp_point.variant;
      if (elMpLinkVariant) elMpLinkVariant.value = state.providers.mp_link.variant;

      if (elClipRate) elClipRate.value = state.providers.clip.ratePct;
      if (elClipFixed) elClipFixed.value = state.providers.clip.fixedFee;
      if (elClipIva) elClipIva.value = state.providers.clip.ivaPct;

      if (elMppRate) elMppRate.value = state.providers.mp_point.ratePct;
      if (elMppFixed) elMppFixed.value = state.providers.mp_point.fixedFee;
      if (elMppIva) elMppIva.value = state.providers.mp_point.ivaPct;

      if (elMplRate) elMplRate.value = state.providers.mp_link.ratePct;
      if (elMplFixed) elMplFixed.value = state.providers.mp_link.fixedFee;
      if (elMplIva) elMplIva.value = state.providers.mp_link.ivaPct;

      if (elOtraName) elOtraName.value = state.providers.otra.name;
      if (elOtraRate) elOtraRate.value = state.providers.otra.ratePct;
      if (elOtraFixed) elOtraFixed.value = state.providers.otra.fixedFee;
      if (elOtraIva) elOtraIva.value = state.providers.otra.ivaPct;

      if (elNetoObj) elNetoObj.value = state.netoObjetivo;
      if (elMsiMonto) elMsiMonto.value = state.msiMonto;
      if (elMsiProvider) elMsiProvider.value = state.msiProvider;
      if (elMsiPlazo) elMsiPlazo.value = String(state.msiPlazo);
      syncMsiSurchargeInput();

      if (elVentasMes) elVentasMes.value = state.ventasMes;
      if (elTicketProm) elTicketProm.value = state.ticketPromedio;
      if (elPctMsi) elPctMsi.value = state.pctMsi;
      if (elProjPlazo) elProjPlazo.value = String(state.projPlazo);
    }

    function syncMsiSurchargeInput() {
      if (!elMsiCustomSurcharge) return;
      var prov = state.providers[state.msiProvider] || state.providers.clip;
      var s = prov.msiSurcharges && prov.msiSurcharges[state.msiPlazo] !== undefined
        ? prov.msiSurcharges[state.msiPlazo]
        : 0;
      elMsiCustomSurcharge.value = s;
    }

    function renderComparator() {
      var rows = E.compareProviders(state.monto, state.providers);
      var tbody = root.querySelector('#tc-compare-tbody');
      var kpiWrap = root.querySelector('#tc-compare-kpis');
      var multiWrap = root.querySelector('#tc-multi-amounts');

      var bestCard = rows.find(function (r) { return r.isBestCard; });
      var worstCard = rows
        .filter(function (r) { return r.category === 'card'; })
        .sort(function (a, b) { return a.recibes - b.recibes; })[0];

      if (kpiWrap && bestCard) {
        var ahorroPorVenta = worstCard ? E.round2(bestCard.recibes - worstCard.recibes) : 0;
        kpiWrap.innerHTML =
          '<div class="kpi-box kpi-box--highlight">' +
            '<div class="kpi-label">Mejor opción con tarjeta</div>' +
            '<div class="kpi-value">' + E.formatMXN(bestCard.recibes) + '</div>' +
            '<div class="kpi-sub">' + escapeHtml(bestCard.shortName) + ' · costo efectivo ' + E.formatPct(bestCard.costoEfectivoPct) + '</div>' +
          '</div>' +
          '<div class="kpi-box">' +
            '<div class="kpi-label">Con transferencia SPEI</div>' +
            '<div class="kpi-value">' + E.formatMXN(state.monto) + '</div>' +
            '<div class="kpi-sub">0.00 % de comisión · recibes el 100 %</div>' +
          '</div>' +
          '<div class="kpi-box kpi-box--cost">' +
            '<div class="kpi-label">Diferencia entre tarjetas</div>' +
            '<div class="kpi-value">' + E.formatMXN(ahorroPorVenta) + '</div>' +
            '<div class="kpi-sub">Por venta entre ' + escapeHtml(bestCard.shortName) + ' y ' + escapeHtml(worstCard ? worstCard.shortName : '') + '</div>' +
          '</div>';
      }

      if (tbody) {
        tbody.innerHTML = rows.map(function (r) {
          var badges = '';
          if (r.isBestOverall) {
            badges += '<span class="badge badge--best">Deja más dinero</span>';
          }
          if (r.isBestCard) {
            badges += '<span class="badge badge--card-best">Mejor con tarjeta</span>';
          }
          var rowClass = r.isBestOverall ? 'row-best' : (r.isBestCard ? 'row-best-card' : '');
          var pObj = state.providers[r.id];
          return (
            '<tr class="' + rowClass + '">' +
              '<td>' +
                '<div class="provider-cell">' +
                  '<div class="provider-title">' + escapeHtml(r.name) + ' ' + badges + '</div>' +
                  '<div class="provider-rate-note">' + escapeHtml(formatRateSpec(pObj)) + '</div>' +
                '</div>' +
              '</td>' +
              '<td data-label="Comisión %" class="num-muted">' + E.formatMXN(r.comisionPorcentual) + '</td>' +
              '<td data-label="Cargo fijo" class="num-muted">' + E.formatMXN(r.cargoFijo) + '</td>' +
              '<td data-label="IVA (16 %)" class="num-muted">' + E.formatMXN(r.iva) + '</td>' +
              '<td data-label="Total descontado" class="num-cost">−' + E.formatMXN(r.totalDescontado) + '</td>' +
              '<td data-label="Lo que recibes" class="num-net">' + E.formatMXN(r.recibes) + '</td>' +
              '<td data-label="Costo efectivo">' + E.formatPct(r.costoEfectivoPct) + '</td>' +
            '</tr>'
          );
        }).join('');
      }

      // Múltiples montos opcionales
      if (multiWrap) {
        var extras = parseExtraAmounts(state.montosExtra);
        if (extras.length === 0) {
          multiWrap.hidden = true;
          multiWrap.innerHTML = '';
        } else {
          multiWrap.hidden = false;
          var allAmounts = [state.monto].concat(extras);
          var headerCells = ['Clip', 'MP Point', 'MP Link', 'SPEI', state.providers.otra.shortName]
            .map(function (label) { return '<th>' + escapeHtml(label) + '</th>'; })
            .join('');
          var bodyRows = allAmounts.map(function (amt) {
            var res = E.compareProviders(amt, state.providers);
            var cells = res.map(function (r) {
              var cls = r.isBestCard ? ' class="num-net"' : '';
              return '<td' + cls + '>' + E.formatMXN(r.recibes) + '<br><small class="num-muted">' + E.formatPct(r.costoEfectivoPct) + '</small></td>';
            }).join('');
            return '<tr><td><strong>' + E.formatMXN(amt) + '</strong></td>' + cells + '</tr>';
          }).join('');
          multiWrap.innerHTML =
            '<h3>Comparación rápida de varios montos (lo que recibes y costo efectivo)</h3>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th>Monto</th>' + headerCells + '</tr></thead><tbody>' + bodyRows + '</tbody></table></div>';
        }
      }
    }

    function renderInverse() {
      var tbody = root.querySelector('#tc-inverse-tbody');
      if (!tbody) return;
      var order = ['clip', 'mp_point', 'mp_link', 'spei', 'otra'];
      var items = order.map(function (id) {
        var p = state.providers[id];
        var res = E.calculateInverse({
          netoObjetivo: state.netoObjetivo,
          ratePct: p.ratePct,
          fixedFee: p.fixedFee,
          ivaPct: p.ivaPct
        });
        return { p: p, res: res };
      });

      var cardItems = items.filter(function (x) { return x.p.category === 'card' && Number.isFinite(x.res.precioACobrar); });
      var minCardPrice = cardItems.length > 0
        ? Math.min.apply(null, cardItems.map(function (x) { return x.res.precioACobrar; }))
        : Infinity;

      tbody.innerHTML = items.map(function (item) {
        var p = item.p;
        var r = item.res;
        var isBestCard = p.category === 'card' && r.precioACobrar === minCardPrice;
        var badge = p.id === 'spei'
          ? '<span class="badge badge--best">Sin recargo</span>'
          : (isBestCard ? '<span class="badge badge--card-best">Menor precio a cobrar</span>' : '');
        return (
          '<tr class="' + (isBestCard ? 'row-best-card' : '') + '">' +
            '<td><div class="provider-cell"><div class="provider-title">' + escapeHtml(p.name) + ' ' + badge + '</div><div class="provider-rate-note">' + escapeHtml(formatRateSpec(p)) + '</div></div></td>' +
            '<td data-label="Debes cobrar" class="num-net">' + E.formatMXN(r.precioACobrar) + '</td>' +
            '<td data-label="Comisión">' + E.formatMXN(r.comision) + '</td>' +
            '<td data-label="IVA (16 %)">' + E.formatMXN(r.iva) + '</td>' +
            '<td data-label="Total descontado" class="num-cost">−' + E.formatMXN(r.totalDescontado) + '</td>' +
            '<td data-label="Recibes neto">' + E.formatMXN(r.netoVerificado) + '</td>' +
            '<td data-label="Diferencia vs neto">+' + E.formatMXN(r.sobreprecio) + ' (' + E.formatPct(r.sobreprecioPct) + ')</td>' +
          '</tr>'
        );
      }).join('');
    }

    function renderMsi() {
      var tbody = root.querySelector('#tc-msi-tbody');
      var kpiWrap = root.querySelector('#tc-msi-kpis');
      var noteEl = root.querySelector('#tc-msi-base-note');
      if (!tbody) return;

      var prov = state.providers[state.msiProvider] || state.providers.clip;
      var base = E.getProviderMsiBase(prov);

      if (noteEl) {
        noteEl.textContent = prov.id === 'clip'
          ? 'Clip aplica su base regular (2.99 % + $1) + sobretasa por plazo + 16 % IVA en ventas a MSI.'
          : 'Base aplicada para MSI: ' + base.baseRatePct.toFixed(2) + ' %' + (base.fixedFee > 0 ? ' + ' + E.formatMXN(base.fixedFee) : '') + ' + sobretasa por plazo + ' + prov.ivaPct + ' % IVA.';
      }

      var selectedRow = null;
      var htmlRows = E.MSI_TERMS.map(function (term) {
        var surcharge = prov.msiSurcharges && prov.msiSurcharges[term] !== undefined ? prov.msiSurcharges[term] : 0;
        var res = E.calculateMsi({
          monto: state.msiMonto,
          months: term,
          baseRatePct: base.baseRatePct,
          surchargePct: surcharge,
          fixedFee: base.fixedFee,
          ivaPct: prov.ivaPct,
          contadoRatePct: prov.ratePct,
          contadoFixedFee: prov.fixedFee
        });
        if (term === Number(state.msiPlazo)) selectedRow = res;
        var rowCls = term === Number(state.msiPlazo) ? 'row-best-card' : '';
        return (
          '<tr class="' + rowCls + '">' +
            '<td><strong>' + term + ' MSI</strong><br><small class="num-muted">+' + surcharge.toFixed(2) + ' % sobretasa</small></td>' +
            '<td data-label="Mensualidad cliente">' + E.formatMXN(res.mensualidadCliente) + '/mes</td>' +
            '<td data-label="Comisión + IVA" class="num-cost">−' + E.formatMXN(res.totalDescontado) + '</td>' +
            '<td data-label="Lo que recibes" class="num-net">' + E.formatMXN(res.recibes) + '</td>' +
            '<td data-label="Costo extra vs contado" class="num-cost">−' + E.formatMXN(res.costoExtraMsi) + '</td>' +
            '<td data-label="Costo efectivo">' + E.formatPct(res.costoEfectivoPct) + '</td>' +
            '<td data-label="Precio sugerido MSI"><strong>' + E.formatMXN(res.precioSugeridoMsi) + '</strong><br><small class="num-muted">' + E.formatMXN(res.mensualidadPrecioSugerido) + '/mes</small></td>' +
          '</tr>'
        );
      }).join('');

      tbody.innerHTML = htmlRows;

      if (kpiWrap && selectedRow) {
        kpiWrap.innerHTML =
          '<div class="kpi-box kpi-box--highlight">' +
            '<div class="kpi-label">Recibes a ' + selectedRow.months + ' MSI (' + escapeHtml(prov.shortName) + ')</div>' +
            '<div class="kpi-value">' + E.formatMXN(selectedRow.recibes) + '</div>' +
            '<div class="kpi-sub">De contado recibirías ' + E.formatMXN(selectedRow.recibesContado) + '</div>' +
          '</div>' +
          '<div class="kpi-box kpi-box--cost">' +
            '<div class="kpi-label">Costo de ofrecer ' + selectedRow.months + ' MSI</div>' +
            '<div class="kpi-value">' + E.formatMXN(selectedRow.costoExtraMsi) + '</div>' +
            '<div class="kpi-sub">Costo efectivo total: ' + E.formatPct(selectedRow.costoEfectivoPct) + '</div>' +
          '</div>' +
          '<div class="kpi-box">' +
            '<div class="kpi-label">Precio sugerido para mismo neto</div>' +
            '<div class="kpi-value">' + E.formatMXN(selectedRow.precioSugeridoMsi) + '</div>' +
            '<div class="kpi-sub">Mensualidad de ' + E.formatMXN(selectedRow.mensualidadPrecioSugerido) + ' a ' + selectedRow.months + ' meses</div>' +
          '</div>';
      }
    }

    function renderTicketEffect() {
      var chartEl = root.querySelector('#tc-ticket-chart');
      var tbody = root.querySelector('#tc-ticket-tbody');
      if (!chartEl || !tbody) return;

      var data = E.calculateTicketEffect(E.DEFAULT_TICKETS, state.providers);
      var maxPct = 0;
      data.forEach(function (d) {
        ['clip', 'mp_point', 'mp_link', 'otra'].forEach(function (id) {
          if (d.byProvider[id] && d.byProvider[id].costoEfectivoPct > maxPct) {
            maxPct = d.byProvider[id].costoEfectivoPct;
          }
        });
      });
      maxPct = Math.max(maxPct, 10);

      chartEl.innerHTML = data.map(function (row) {
        var bars = [
          { id: 'clip', label: 'Clip', cls: 'bar-fill--clip' },
          { id: 'mp_point', label: 'MP Point', cls: 'bar-fill--mp-point' },
          { id: 'mp_link', label: 'MP Link', cls: 'bar-fill--mp-link' }
        ].map(function (b) {
          var pct = row.byProvider[b.id].costoEfectivoPct;
          var width = Math.min(100, (pct / maxPct) * 100).toFixed(1);
          return (
            '<div class="bar-row">' +
              '<span>' + b.label + '</span>' +
              '<div class="bar-track"><div class="bar-fill ' + b.cls + '" style="width:' + width + '%"></div></div>' +
              '<span class="bar-val">' + E.formatPct(pct) + '</span>' +
            '</div>'
          );
        }).join('');

        var bestName = state.providers[row.bestCardId] ? state.providers[row.bestCardId].shortName : '';
        return (
          '<div class="bar-group">' +
            '<div class="bar-group-head">' +
              '<span>Ticket de ' + E.formatMXN(row.ticket) + '</span>' +
              '<span class="badge badge--card-best">Menor costo: ' + escapeHtml(bestName) + '</span>' +
            '</div>' +
            bars +
          '</div>'
        );
      }).join('');

      tbody.innerHTML = data.map(function (row) {
        var c = row.byProvider.clip;
        var mp = row.byProvider.mp_point;
        var ml = row.byProvider.mp_link;
        var ot = row.byProvider.otra;
        return (
          '<tr>' +
            '<td><strong>' + E.formatMXN(row.ticket) + '</strong></td>' +
            '<td data-label="Clip">' + E.formatPct(c.costoEfectivoPct) + '<br><small class="num-muted">Recibes ' + E.formatMXN(c.recibes) + '</small></td>' +
            '<td data-label="MP Point">' + E.formatPct(mp.costoEfectivoPct) + '<br><small class="num-muted">Recibes ' + E.formatMXN(mp.recibes) + '</small></td>' +
            '<td data-label="MP Link">' + E.formatPct(ml.costoEfectivoPct) + '<br><small class="num-muted">Recibes ' + E.formatMXN(ml.recibes) + '</small></td>' +
            '<td data-label="' + escapeHtml(state.providers.otra.shortName) + '">' + E.formatPct(ot.costoEfectivoPct) + '<br><small class="num-muted">Recibes ' + E.formatMXN(ot.recibes) + '</small></td>' +
          '</tr>'
        );
      }).join('');
    }

    function renderProjection() {
      var tbody = root.querySelector('#tc-proj-tbody');
      var kpiWrap = root.querySelector('#tc-proj-kpis');
      if (!tbody) return;

      var proj = E.calculateMonthlyProjection({
        ventasMes: state.ventasMes,
        ticketPromedio: state.ticketPromedio,
        pctMsi: state.pctMsi,
        plazoMsi: state.projPlazo
      }, state.providers);

      var cardRows = proj.results.filter(function (r) { return r.category === 'card'; });
      var bestCard = cardRows.find(function (r) { return r.isBestCard; });
      var worstCard = cardRows.slice().sort(function (a, b) { return b.costoMensualTotal - a.costoMensualTotal; })[0];
      var ahorroAnual = (bestCard && worstCard) ? E.round2(worstCard.costoAnual - bestCard.costoAnual) : 0;

      if (kpiWrap) {
        kpiWrap.innerHTML =
          '<div class="kpi-box">' +
            '<div class="kpi-label">Facturación mensual estimada</div>' +
            '<div class="kpi-value">' + E.formatMXN(proj.volumenMensual) + '</div>' +
            '<div class="kpi-sub">' + proj.ventasMes + ' ventas · ' + (100 - proj.pctMsi) + ' % contado / ' + proj.pctMsi + ' % a ' + proj.plazoMsi + ' MSI</div>' +
          '</div>' +
          '<div class="kpi-box kpi-box--highlight">' +
            '<div class="kpi-label">Menor costo mensual con tarjeta</div>' +
            '<div class="kpi-value">' + (bestCard ? E.formatMXN(bestCard.costoMensualTotal) : '—') + '</div>' +
            '<div class="kpi-sub">' + (bestCard ? escapeHtml(bestCard.shortName) + ' · tasa efectiva ' + E.formatPct(bestCard.tasaEfectivaMensualPct) : '') + '</div>' +
          '</div>' +
          '<div class="kpi-box kpi-box--cost">' +
            '<div class="kpi-label">Ahorro anual potencial</div>' +
            '<div class="kpi-value">' + E.formatMXN(ahorroAnual) + '</div>' +
            '<div class="kpi-sub">Al elegir ' + escapeHtml(bestCard ? bestCard.shortName : '') + ' frente a ' + escapeHtml(worstCard ? worstCard.shortName : '') + '</div>' +
          '</div>';
      }

      tbody.innerHTML = proj.results.map(function (r) {
        var badge = r.id === 'spei'
          ? '<span class="badge badge--best">0 % comisión</span>'
          : (r.isBestCard ? '<span class="badge badge--card-best">Menor costo tarjeta</span>' : '');
        return (
          '<tr class="' + (r.isBestCard ? 'row-best-card' : '') + '">' +
            '<td><div class="provider-cell"><div class="provider-title">' + escapeHtml(r.name) + ' ' + badge + '</div></div></td>' +
            '<td data-label="Costo contado">' + E.formatMXN(r.costoContado) + '</td>' +
            '<td data-label="Costo MSI">' + E.formatMXN(r.costoMsi) + '</td>' +
            '<td data-label="Costo mensual total" class="num-cost">−' + E.formatMXN(r.costoMensualTotal) + '</td>' +
            '<td data-label="Recibes al mes" class="num-net">' + E.formatMXN(r.netoMensual) + '</td>' +
            '<td data-label="Costo anual estimado">' + E.formatMXN(r.costoAnual) + '</td>' +
            '<td data-label="Tasa efectiva">' + E.formatPct(r.tasaEfectivaMensualPct) + '</td>' +
          '</tr>'
        );
      }).join('');
    }

    function renderAll() {
      renderComparator();
      renderInverse();
      renderMsi();
      renderTicketEffect();
      renderProjection();
      saveStoredPrefs(state);
    }

    // Eventos de entradas principales
    if (elMonto) {
      elMonto.addEventListener('input', function () {
        state.monto = Math.max(0, Number(elMonto.value) || 0);
        renderComparator();
        saveStoredPrefs(state);
      });
    }
    if (elExtra) {
      elExtra.addEventListener('input', function () {
        state.montosExtra = elExtra.value;
        renderComparator();
      });
    }

    root.querySelectorAll('[data-quick-monto]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var v = Number(chip.getAttribute('data-quick-monto'));
        state.monto = v;
        if (elMonto) elMonto.value = v;
        renderComparator();
        saveStoredPrefs(state);
      });
    });

    root.querySelectorAll('[data-quick-neto]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var v = Number(chip.getAttribute('data-quick-neto'));
        state.netoObjetivo = v;
        if (elNetoObj) elNetoObj.value = v;
        renderInverse();
        saveStoredPrefs(state);
      });
    });

    // Selectores de variantes
    if (elClipVariant) {
      elClipVariant.addEventListener('change', function () {
        var v = elClipVariant.value;
        var preset = state.providers.clip.variants[v];
        if (preset) {
          state.providers.clip.variant = v;
          state.providers.clip.ratePct = preset.ratePct;
          state.providers.clip.fixedFee = preset.fixedFee;
          syncInputsFromState();
          renderAll();
        }
      });
    }
    if (elMpPointVariant) {
      elMpPointVariant.addEventListener('change', function () {
        var v = elMpPointVariant.value;
        var preset = state.providers.mp_point.variants[v];
        if (preset) {
          state.providers.mp_point.variant = v;
          state.providers.mp_point.ratePct = preset.ratePct;
          state.providers.mp_point.fixedFee = preset.fixedFee;
          syncInputsFromState();
          renderAll();
        }
      });
    }
    if (elMpLinkVariant) {
      elMpLinkVariant.addEventListener('change', function () {
        var v = elMpLinkVariant.value;
        var preset = state.providers.mp_link.variants[v];
        if (preset) {
          state.providers.mp_link.variant = v;
          state.providers.mp_link.ratePct = preset.ratePct;
          state.providers.mp_link.fixedFee = preset.fixedFee;
          syncInputsFromState();
          renderAll();
        }
      });
    }

    // Editor libre de tarifas
    function bindRateEdit(el, providerId, field, isText) {
      if (!el) return;
      el.addEventListener('input', function () {
        if (isText) {
          state.providers[providerId][field] = el.value.trim() || 'Otra terminal';
          state.providers[providerId].shortName = state.providers[providerId][field].slice(0, 16);
        } else {
          state.providers[providerId][field] = Math.max(0, Number(el.value) || 0);
        }
        renderAll();
      });
    }
    bindRateEdit(elClipRate, 'clip', 'ratePct');
    bindRateEdit(elClipFixed, 'clip', 'fixedFee');
    bindRateEdit(elClipIva, 'clip', 'ivaPct');
    bindRateEdit(elMppRate, 'mp_point', 'ratePct');
    bindRateEdit(elMppFixed, 'mp_point', 'fixedFee');
    bindRateEdit(elMppIva, 'mp_point', 'ivaPct');
    bindRateEdit(elMplRate, 'mp_link', 'ratePct');
    bindRateEdit(elMplFixed, 'mp_link', 'fixedFee');
    bindRateEdit(elMplIva, 'mp_link', 'ivaPct');
    bindRateEdit(elOtraName, 'otra', 'name', true);
    bindRateEdit(elOtraRate, 'otra', 'ratePct');
    bindRateEdit(elOtraFixed, 'otra', 'fixedFee');
    bindRateEdit(elOtraIva, 'otra', 'ivaPct');

    // Botón restablecer tarifas por defecto
    var resetBtn = root.querySelector('#tc-reset-rates');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        clearStoredPrefs();
        state.providers = E.createDefaultProviders();
        syncInputsFromState();
        renderAll();
        var fb = root.querySelector('#tc-share-feedback');
        if (fb) fb.textContent = 'Tarifas restablecidas a los valores verificados del 22 de diciembre de 2026.';
      });
    }

    // Inverso input
    if (elNetoObj) {
      elNetoObj.addEventListener('input', function () {
        state.netoObjetivo = Math.max(0, Number(elNetoObj.value) || 0);
        renderInverse();
        saveStoredPrefs(state);
      });
    }

    // MSI inputs
    if (elMsiMonto) {
      elMsiMonto.addEventListener('input', function () {
        state.msiMonto = Math.max(0, Number(elMsiMonto.value) || 0);
        renderMsi();
        saveStoredPrefs(state);
      });
    }
    if (elMsiProvider) {
      elMsiProvider.addEventListener('change', function () {
        state.msiProvider = elMsiProvider.value;
        syncMsiSurchargeInput();
        renderMsi();
        saveStoredPrefs(state);
      });
    }
    if (elMsiPlazo) {
      elMsiPlazo.addEventListener('change', function () {
        state.msiPlazo = Number(elMsiPlazo.value) || 3;
        syncMsiSurchargeInput();
        renderMsi();
        saveStoredPrefs(state);
      });
    }
    if (elMsiCustomSurcharge) {
      elMsiCustomSurcharge.addEventListener('input', function () {
        var prov = state.providers[state.msiProvider] || state.providers.clip;
        prov.msiSurcharges[state.msiPlazo] = Math.max(0, Number(elMsiCustomSurcharge.value) || 0);
        renderMsi();
        renderProjection();
        saveStoredPrefs(state);
      });
    }

    // Proyección mensual inputs
    if (elVentasMes) {
      elVentasMes.addEventListener('input', function () {
        state.ventasMes = Math.max(0, Number(elVentasMes.value) || 0);
        renderProjection();
        saveStoredPrefs(state);
      });
    }
    if (elTicketProm) {
      elTicketProm.addEventListener('input', function () {
        state.ticketPromedio = Math.max(0, Number(elTicketProm.value) || 0);
        renderProjection();
        saveStoredPrefs(state);
      });
    }
    if (elPctMsi) {
      elPctMsi.addEventListener('input', function () {
        state.pctMsi = Math.min(100, Math.max(0, Number(elPctMsi.value) || 0));
        renderProjection();
        saveStoredPrefs(state);
      });
    }
    if (elProjPlazo) {
      elProjPlazo.addEventListener('change', function () {
        state.projPlazo = Number(elProjPlazo.value) || 6;
        renderProjection();
        saveStoredPrefs(state);
      });
    }

    // Compartir: copiar texto, WhatsApp, copiar enlace
    var feedbackEl = root.querySelector('#tc-share-feedback');
    function buildSummaryText() {
      var rows = E.compareProviders(state.monto, state.providers);
      var lines = [
        'TerminalClaro MX — Comparación para venta de ' + E.formatMXN(state.monto) + ' MXN:',
        ''
      ];
      rows.forEach(function (r) {
        lines.push('• ' + r.shortName + ': recibes ' + E.formatMXN(r.recibes) + ' (descuento ' + E.formatMXN(r.totalDescontado) + ' · ' + E.formatPct(r.costoEfectivoPct) + ')');
      });
      lines.push('');
      lines.push('Estimación con tarifas verificadas el 22 dic 2026: ' + buildShareUrl(state));
      return lines.join('\n');
    }

    var btnCopyText = root.querySelector('#tc-copy-summary');
    if (btnCopyText) {
      btnCopyText.addEventListener('click', function () {
        copyText(buildSummaryText(), feedbackEl, 'Resultado copiado al portapapeles.');
      });
    }
    var btnCopyLink = root.querySelector('#tc-copy-link');
    if (btnCopyLink) {
      btnCopyLink.addEventListener('click', function () {
        copyText(buildShareUrl(state), feedbackEl, 'Enlace con tus valores copiado.');
      });
    }
    var btnWhatsapp = root.querySelector('#tc-share-whatsapp');
    if (btnWhatsapp) {
      btnWhatsapp.addEventListener('click', function () {
        var url = 'https://wa.me/?text=' + encodeURIComponent(buildSummaryText());
        window.open(url, '_blank', 'noopener,noreferrer');
      });
    }

    // Arranque inicial
    syncInputsFromState();
    setActiveTab(state.tab);
    renderAll();
  }

  /**
   * =========================================================================
   * WIDGET 2: Calculadora enfocada de un solo proveedor
   * (Clip, Mercado Pago Point, Link de pago Mercado Pago)
   * =========================================================================
   */
  function initSingleProviderWidget(root) {
    var providerId = root.getAttribute('data-provider') || 'clip';
    var state = createInitialState();
    var p = state.providers[providerId] || state.providers.clip;

    var elMonto = root.querySelector('[data-field="monto"]');
    var elVariant = root.querySelector('[data-field="variant"]');
    var elRate = root.querySelector('[data-field="rate"]');
    var elFixed = root.querySelector('[data-field="fixed"]');
    var elIva = root.querySelector('[data-field="iva"]');
    var elPlazo = root.querySelector('[data-field="plazo"]');
    var elKpis = root.querySelector('[data-out="kpis"]');
    var elDetail = root.querySelector('[data-out="detail"]');
    var elMsiBody = root.querySelector('[data-out="msi-tbody"]');
    var elFeedback = root.querySelector('[data-out="feedback"]');

    var monto = Number(root.getAttribute('data-default-amount')) || 1000;
    var q = E.parseQueryToState(window.location.search);
    if (q.monto !== undefined) monto = q.monto;

    if (elMonto) elMonto.value = monto;
    if (elVariant && p.variant) elVariant.value = p.variant;
    if (elRate) elRate.value = p.ratePct;
    if (elFixed) elFixed.value = p.fixedFee;
    if (elIva) elIva.value = p.ivaPct;

    function render() {
      var plazo = elPlazo ? Number(elPlazo.value) : 0;
      var sale;
      var inverse;

      if (plazo > 0) {
        var base = E.getProviderMsiBase(p);
        var surcharge = (p.msiSurcharges && p.msiSurcharges[plazo] !== undefined) ? p.msiSurcharges[plazo] : 0;
        sale = E.calculateMsi({
          monto: monto,
          months: plazo,
          baseRatePct: base.baseRatePct,
          surchargePct: surcharge,
          fixedFee: base.fixedFee,
          ivaPct: p.ivaPct,
          contadoRatePct: p.ratePct,
          contadoFixedFee: p.fixedFee
        });
        inverse = E.calculateInverse({
          netoObjetivo: monto,
          ratePct: base.baseRatePct + surcharge,
          fixedFee: base.fixedFee,
          ivaPct: p.ivaPct
        });
      } else {
        sale = E.calculateSale({
          monto: monto,
          ratePct: p.ratePct,
          fixedFee: p.fixedFee,
          ivaPct: p.ivaPct
        });
        inverse = E.calculateInverse({
          netoObjetivo: monto,
          ratePct: p.ratePct,
          fixedFee: p.fixedFee,
          ivaPct: p.ivaPct
        });
      }

      if (elKpis) {
        elKpis.innerHTML =
          '<div class="kpi-box kpi-box--highlight">' +
            '<div class="kpi-label">Lo que recibes' + (plazo > 0 ? ' (' + plazo + ' MSI)' : ' (contado)') + '</div>' +
            '<div class="kpi-value">' + E.formatMXN(sale.recibes) + '</div>' +
            '<div class="kpi-sub">Costo efectivo: ' + E.formatPct(sale.costoEfectivoPct) + '</div>' +
          '</div>' +
          '<div class="kpi-box kpi-box--cost">' +
            '<div class="kpi-label">Total descontado (comisión + IVA)</div>' +
            '<div class="kpi-value">−' + E.formatMXN(sale.totalDescontado) + '</div>' +
            '<div class="kpi-sub">Comisión ' + E.formatMXN(sale.comision) + ' + IVA ' + E.formatMXN(sale.iva) + '</div>' +
          '</div>' +
          '<div class="kpi-box">' +
            '<div class="kpi-label">Para recibir ' + E.formatMXN(monto) + ' limpios</div>' +
            '<div class="kpi-value">' + E.formatMXN(inverse.precioACobrar) + '</div>' +
            '<div class="kpi-sub">Diferencia: +' + E.formatMXN(inverse.sobreprecio) + '</div>' +
          '</div>';
      }

      if (elDetail) {
        elDetail.innerHTML =
          '<tr><td>Monto de la venta</td><td><strong>' + E.formatMXN(monto) + '</strong></td></tr>' +
          '<tr><td>Comisión base + cargo fijo</td><td>' + E.formatMXN(sale.comision) + '</td></tr>' +
          '<tr><td>IVA sobre la comisión (' + p.ivaPct + ' %)</td><td>' + E.formatMXN(sale.iva) + '</td></tr>' +
          '<tr><td>Total descontado</td><td class="num-cost">−' + E.formatMXN(sale.totalDescontado) + '</td></tr>' +
          '<tr class="row-best"><td><strong>Monto neto que recibes</strong></td><td class="num-net">' + E.formatMXN(sale.recibes) + '</td></tr>';
      }

      if (elMsiBody && p.supportsMsi) {
        var baseMsi = E.getProviderMsiBase(p);
        elMsiBody.innerHTML = E.MSI_TERMS.map(function (t) {
          var s = p.msiSurcharges[t] || 0;
          var r = E.calculateMsi({
            monto: monto,
            months: t,
            baseRatePct: baseMsi.baseRatePct,
            surchargePct: s,
            fixedFee: baseMsi.fixedFee,
            ivaPct: p.ivaPct,
            contadoRatePct: p.ratePct,
            contadoFixedFee: p.fixedFee
          });
          return (
            '<tr>' +
              '<td><strong>' + t + ' MSI</strong> (+' + s.toFixed(2) + ' %)</td>' +
              '<td data-label="Comisión + IVA" class="num-cost">−' + E.formatMXN(r.totalDescontado) + '</td>' +
              '<td data-label="Recibes" class="num-net">' + E.formatMXN(r.recibes) + '</td>' +
              '<td data-label="Costo extra MSI">−' + E.formatMXN(r.costoExtraMsi) + '</td>' +
              '<td data-label="Precio sugerido">' + E.formatMXN(r.precioSugeridoMsi) + '</td>' +
            '</tr>'
          );
        }).join('');
      }
    }

    if (elMonto) {
      elMonto.addEventListener('input', function () {
        monto = Math.max(0, Number(elMonto.value) || 0);
        render();
      });
    }
    if (elVariant) {
      elVariant.addEventListener('change', function () {
        var v = elVariant.value;
        if (p.variants && p.variants[v]) {
          p.variant = v;
          p.ratePct = p.variants[v].ratePct;
          p.fixedFee = p.variants[v].fixedFee;
          if (elRate) elRate.value = p.ratePct;
          if (elFixed) elFixed.value = p.fixedFee;
          render();
        }
      });
    }
    if (elRate) elRate.addEventListener('input', function () { p.ratePct = Math.max(0, Number(elRate.value) || 0); render(); });
    if (elFixed) elFixed.addEventListener('input', function () { p.fixedFee = Math.max(0, Number(elFixed.value) || 0); render(); });
    if (elIva) elIva.addEventListener('input', function () { p.ivaPct = Math.max(0, Number(elIva.value) || 0); render(); });
    if (elPlazo) elPlazo.addEventListener('change', render);

    root.querySelectorAll('[data-quick-monto]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        monto = Number(chip.getAttribute('data-quick-monto'));
        if (elMonto) elMonto.value = monto;
        render();
      });
    });

    var btnCopy = root.querySelector('[data-action="copy"]');
    if (btnCopy) {
      btnCopy.addEventListener('click', function () {
        var s = E.calculateSale({ monto: monto, ratePct: p.ratePct, fixedFee: p.fixedFee, ivaPct: p.ivaPct });
        var text = p.name + ' (' + formatRateSpec(p) + ') en venta de ' + E.formatMXN(monto) + ': comisión ' + E.formatMXN(s.comision) + ', IVA ' + E.formatMXN(s.iva) + ', recibes ' + E.formatMXN(s.recibes) + ' (' + E.formatPct(s.costoEfectivoPct) + '). ' + window.location.origin + window.location.pathname + '?m=' + monto;
        copyText(text, elFeedback, 'Resumen copiado al portapapeles.');
      });
    }

    var btnWa = root.querySelector('[data-action="whatsapp"]');
    if (btnWa) {
      btnWa.addEventListener('click', function () {
        var s = E.calculateSale({ monto: monto, ratePct: p.ratePct, fixedFee: p.fixedFee, ivaPct: p.ivaPct });
        var text = p.name + ' en venta de ' + E.formatMXN(monto) + ': recibes ' + E.formatMXN(s.recibes) + ' (descuento ' + E.formatMXN(s.totalDescontado) + '). Simulado en TerminalClaro MX: ' + window.location.origin + window.location.pathname + '?m=' + monto;
        window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
      });
    }

    render();
  }

  /**
   * =========================================================================
   * WIDGET 3: Comparador directo Clip vs Mercado Pago (/clip-vs-mercado-pago/)
   * =========================================================================
   */
  function initHeadToHeadWidget(root) {
    var state = createInitialState();
    var elMonto = root.querySelector('[data-field="monto"]');
    var elClipVar = root.querySelector('[data-field="clip-variant"]');
    var elMppVar = root.querySelector('[data-field="mpp-variant"]');
    var elVentas = root.querySelector('[data-field="ventas"]');
    var elKpis = root.querySelector('[data-out="kpis"]');
    var elTbody = root.querySelector('[data-out="tbody"]');

    var monto = 1000;
    var ventas = 100;

    function render() {
      var clip = state.providers.clip;
      var mpp = state.providers.mp_point;
      var mpl = state.providers.mp_link;

      var rClip = E.calculateSale({ monto: monto, ratePct: clip.ratePct, fixedFee: clip.fixedFee, ivaPct: clip.ivaPct });
      var rMpp = E.calculateSale({ monto: monto, ratePct: mpp.ratePct, fixedFee: mpp.fixedFee, ivaPct: mpp.ivaPct });
      var rMpl = E.calculateSale({ monto: monto, ratePct: mpl.ratePct, fixedFee: mpl.fixedFee, ivaPct: mpl.ivaPct });

      var diff = E.round2(rClip.recibes - rMpp.recibes);
      var winner = diff > 0 ? 'Clip' : (diff < 0 ? 'Mercado Pago Point' : 'Empate');
      var monthlyDiff = E.round2(Math.abs(diff) * ventas);

      // Punto de equilibrio entre Clip (con $1 fijo) y MP Point (sin fijo)
      var breakEvenText = 'No aplica con estas tasas';
      var rateDiff = (mpp.ratePct - clip.ratePct) / 100;
      if (rateDiff > 0 && clip.fixedFee > 0) {
        var be = E.round2(clip.fixedFee / rateDiff);
        breakEvenText = 'A partir de ' + E.formatMXN(be) + ' conviene Clip; abajo conviene MP Point.';
      } else if (rateDiff <= 0 && clip.fixedFee >= mpp.fixedFee) {
        breakEvenText = 'Con estas tasas seleccionadas, MP Point resulta igual o más barato en cualquier monto.';
      }

      if (elKpis) {
        elKpis.innerHTML =
          '<div class="kpi-box kpi-box--highlight">' +
            '<div class="kpi-label">Deja más dinero en ' + E.formatMXN(monto) + '</div>' +
            '<div class="kpi-value">' + winner + '</div>' +
            '<div class="kpi-sub">Diferencia por venta: ' + E.formatMXN(Math.abs(diff)) + '</div>' +
          '</div>' +
          '<div class="kpi-box">' +
            '<div class="kpi-label">Diferencia en ' + ventas + ' ventas/mes</div>' +
            '<div class="kpi-value">' + E.formatMXN(monthlyDiff) + '/mes</div>' +
            '<div class="kpi-sub">' + E.formatMXN(E.round2(monthlyDiff * 12)) + ' al año</div>' +
          '</div>' +
          '<div class="kpi-box">' +
            '<div class="kpi-label">Punto de equilibrio</div>' +
            '<div class="kpi-value" style="font-size:1.05rem;">' + escapeHtml(breakEvenText) + '</div>' +
          '</div>';
      }

      if (elTbody) {
        var list = [
          { p: clip, r: rClip },
          { p: mpp, r: rMpp },
          { p: mpl, r: rMpl }
        ];
        var bestNet = Math.max(rClip.recibes, rMpp.recibes, rMpl.recibes);
        elTbody.innerHTML = list.map(function (item) {
          var isBest = item.r.recibes === bestNet;
          return (
            '<tr class="' + (isBest ? 'row-best-card' : '') + '">' +
              '<td><strong>' + escapeHtml(item.p.name) + '</strong>' + (isBest ? ' <span class="badge badge--card-best">Mejor</span>' : '') + '<br><small class="num-muted">' + escapeHtml(formatRateSpec(item.p)) + '</small></td>' +
              '<td data-label="Comisión">' + E.formatMXN(item.r.comision) + '</td>' +
              '<td data-label="IVA">' + E.formatMXN(item.r.iva) + '</td>' +
              '<td data-label="Total descontado" class="num-cost">−' + E.formatMXN(item.r.totalDescontado) + '</td>' +
              '<td data-label="Recibes" class="num-net">' + E.formatMXN(item.r.recibes) + '</td>' +
              '<td data-label="Costo efectivo">' + E.formatPct(item.r.costoEfectivoPct) + '</td>' +
            '</tr>'
          );
        }).join('');
      }
    }

    if (elMonto) elMonto.addEventListener('input', function () { monto = Math.max(0, Number(elMonto.value) || 0); render(); });
    if (elVentas) elVentas.addEventListener('input', function () { ventas = Math.max(0, Number(elVentas.value) || 0); render(); });
    if (elClipVar) {
      elClipVar.addEventListener('change', function () {
        var pr = state.providers.clip.variants[elClipVar.value];
        if (pr) { state.providers.clip.variant = elClipVar.value; state.providers.clip.ratePct = pr.ratePct; state.providers.clip.fixedFee = pr.fixedFee; render(); }
      });
    }
    if (elMppVar) {
      elMppVar.addEventListener('change', function () {
        var pr = state.providers.mp_point.variants[elMppVar.value];
        if (pr) { state.providers.mp_point.variant = elMppVar.value; state.providers.mp_point.ratePct = pr.ratePct; state.providers.mp_point.fixedFee = pr.fixedFee; render(); }
      });
    }

    render();
  }

  /**
   * =========================================================================
   * WIDGET 4: Calculadora dedicada de Meses Sin Intereses (/meses-sin-intereses/)
   * =========================================================================
   */
  function initMsiDedicatedWidget(root) {
    var state = createInitialState();
    var elMonto = root.querySelector('[data-field="monto"]');
    var elPlazo = root.querySelector('[data-field="plazo"]');
    var elKpis = root.querySelector('[data-out="kpis"]');
    var elTbody = root.querySelector('[data-out="tbody"]');
    var elFeedback = root.querySelector('[data-out="feedback"]');

    var monto = 3000;
    var plazo = 12;
    var q = E.parseQueryToState(window.location.search);
    if (q.msiMonto !== undefined) monto = q.msiMonto;
    if (q.msiPlazo !== undefined) plazo = q.msiPlazo;

    if (elMonto) elMonto.value = monto;
    if (elPlazo) elPlazo.value = String(plazo);

    function render() {
      var ids = ['clip', 'mp_point', 'mp_link', 'otra'];
      var rows = ids.map(function (id) {
        var p = state.providers[id];
        var base = E.getProviderMsiBase(p);
        var surcharge = p.msiSurcharges[plazo] || 0;
        var calc = E.calculateMsi({
          monto: monto,
          months: plazo,
          baseRatePct: base.baseRatePct,
          surchargePct: surcharge,
          fixedFee: base.fixedFee,
          ivaPct: p.ivaPct,
          contadoRatePct: p.ratePct,
          contadoFixedFee: p.fixedFee
        });
        return { p: p, calc: calc };
      });

      var bestNet = Math.max.apply(null, rows.map(function (r) { return r.calc.recibes; }));
      var best = rows.find(function (r) { return r.calc.recibes === bestNet; });

      if (elKpis && best) {
        elKpis.innerHTML =
          '<div class="kpi-box kpi-box--highlight">' +
            '<div class="kpi-label">Mejor neto a ' + plazo + ' MSI</div>' +
            '<div class="kpi-value">' + E.formatMXN(best.calc.recibes) + '</div>' +
            '<div class="kpi-sub">' + escapeHtml(best.p.shortName) + ' · costo efectivo ' + E.formatPct(best.calc.costoEfectivoPct) + '</div>' +
          '</div>' +
          '<div class="kpi-box">' +
            '<div class="kpi-label">Mensualidad del cliente</div>' +
            '<div class="kpi-value">' + E.formatMXN(best.calc.mensualidadCliente) + '</div>' +
            '<div class="kpi-sub">' + plazo + ' pagos sin intereses en ' + E.formatMXN(monto) + '</div>' +
          '</div>' +
          '<div class="kpi-box kpi-box--cost">' +
            '<div class="kpi-label">Precio sugerido (' + escapeHtml(best.p.shortName) + ')</div>' +
            '<div class="kpi-value">' + E.formatMXN(best.calc.precioSugeridoMsi) + '</div>' +
            '<div class="kpi-sub">Para conservar el mismo neto que de contado</div>' +
          '</div>';
      }

      if (elTbody) {
        elTbody.innerHTML = rows.map(function (r) {
          var isBest = r.calc.recibes === bestNet;
          return (
            '<tr class="' + (isBest ? 'row-best-card' : '') + '">' +
              '<td><strong>' + escapeHtml(r.p.name) + '</strong>' + (isBest ? ' <span class="badge badge--card-best">Mayor neto</span>' : '') + '<br><small class="num-muted">Base ' + r.calc.baseRatePct.toFixed(2) + ' % + ' + r.calc.surchargePct.toFixed(2) + ' %' + (r.calc.fixedFee > 0 ? ' + ' + E.formatMXN(r.calc.fixedFee) : '') + ' + IVA</small></td>' +
              '<td data-label="Comisión + IVA" class="num-cost">−' + E.formatMXN(r.calc.totalDescontado) + '</td>' +
              '<td data-label="Lo que recibes" class="num-net">' + E.formatMXN(r.calc.recibes) + '</td>' +
              '<td data-label="Costo extra vs contado">−' + E.formatMXN(r.calc.costoExtraMsi) + '</td>' +
              '<td data-label="Costo efectivo">' + E.formatPct(r.calc.costoEfectivoPct) + '</td>' +
              '<td data-label="Precio sugerido MSI"><strong>' + E.formatMXN(r.calc.precioSugeridoMsi) + '</strong></td>' +
            '</tr>'
          );
        }).join('');
      }
    }

    if (elMonto) elMonto.addEventListener('input', function () { monto = Math.max(0, Number(elMonto.value) || 0); render(); });
    if (elPlazo) elPlazo.addEventListener('change', function () { plazo = Number(elPlazo.value) || 3; render(); });

    root.querySelectorAll('[data-quick-monto]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        monto = Number(chip.getAttribute('data-quick-monto'));
        if (elMonto) elMonto.value = monto;
        render();
      });
    });

    var btnCopy = root.querySelector('[data-action="copy"]');
    if (btnCopy) {
      btnCopy.addEventListener('click', function () {
        var clipMsi = E.calculateMsi({
          monto: monto,
          months: plazo,
          baseRatePct: 2.99,
          surchargePct: state.providers.clip.msiSurcharges[plazo],
          fixedFee: 1,
          ivaPct: 16
        });
        var mpMsi = E.calculateMsi({
          monto: monto,
          months: plazo,
          baseRatePct: state.providers.mp_point.ratePct,
          surchargePct: state.providers.mp_point.msiSurcharges[plazo],
          fixedFee: 0,
          ivaPct: 16
        });
        var txt = 'Simulación ' + plazo + ' MSI por ' + E.formatMXN(monto) + ':\n• Clip: recibes ' + E.formatMXN(clipMsi.recibes) + ' (precio sugerido ' + E.formatMXN(clipMsi.precioSugeridoMsi) + ')\n• MP Point: recibes ' + E.formatMXN(mpMsi.recibes) + ' (precio sugerido ' + E.formatMXN(mpMsi.precioSugeridoMsi) + ')';
        copyText(txt, elFeedback, 'Comparación MSI copiada.');
      });
    }

    render();
  }

  /**
   * =========================================================================
   * WIDGET 5: Calculadora dedicada de Modo Inverso (/cuanto-cobrar-para-recibir/)
   * =========================================================================
   */
  function initInverseDedicatedWidget(root) {
    var state = createInitialState();
    var elNeto = root.querySelector('[data-field="neto"]');
    var elPlazo = root.querySelector('[data-field="plazo"]');
    var elTbody = root.querySelector('[data-out="tbody"]');
    var elKpis = root.querySelector('[data-out="kpis"]');
    var elFeedback = root.querySelector('[data-out="feedback"]');

    var neto = 1000;
    var plazo = 0;
    var q = E.parseQueryToState(window.location.search);
    if (q.netoObjetivo !== undefined) neto = q.netoObjetivo;
    if (elNeto) elNeto.value = neto;

    function render() {
      var order = ['clip', 'mp_point', 'mp_link', 'spei', 'otra'];
      var rows = order.map(function (id) {
        var p = state.providers[id];
        var rate = p.ratePct;
        var fixed = p.fixedFee;
        if (plazo > 0 && p.supportsMsi) {
          var base = E.getProviderMsiBase(p);
          rate = base.baseRatePct + (p.msiSurcharges[plazo] || 0);
          fixed = base.fixedFee;
        }
        var res = E.calculateInverse({
          netoObjetivo: neto,
          ratePct: rate,
          fixedFee: fixed,
          ivaPct: p.ivaPct
        });
        return { p: p, rate: rate, fixed: fixed, res: res };
      });

      var cardRows = rows.filter(function (r) { return r.p.category === 'card'; });
      var minPrice = Math.min.apply(null, cardRows.map(function (r) { return r.res.precioACobrar; }));
      var bestCard = cardRows.find(function (r) { return r.res.precioACobrar === minPrice; });

      if (elKpis && bestCard) {
        elKpis.innerHTML =
          '<div class="kpi-box kpi-box--highlight">' +
            '<div class="kpi-label">Menor precio con tarjeta</div>' +
            '<div class="kpi-value">' + E.formatMXN(bestCard.res.precioACobrar) + '</div>' +
            '<div class="kpi-sub">' + escapeHtml(bestCard.p.shortName) + ' · recibes ' + E.formatMXN(bestCard.res.netoVerificado) + '</div>' +
          '</div>' +
          '<div class="kpi-box">' +
            '<div class="kpi-label">Meta de dinero limpio</div>' +
            '<div class="kpi-value">' + E.formatMXN(neto) + '</div>' +
            '<div class="kpi-sub">' + (plazo > 0 ? 'Modalidad ' + plazo + ' MSI' : 'Venta de contado') + '</div>' +
          '</div>' +
          '<div class="kpi-box">' +
            '<div class="kpi-label">Con SPEI (0 %)</div>' +
            '<div class="kpi-value">' + E.formatMXN(neto) + '</div>' +
            '<div class="kpi-sub">Sin comisión ni cargo fijo</div>' +
          '</div>';
      }

      if (elTbody) {
        elTbody.innerHTML = rows.map(function (item) {
          var isBestCard = item.p.category === 'card' && item.res.precioACobrar === minPrice;
          var badge = item.p.id === 'spei'
            ? '<span class="badge badge--best">0 %</span>'
            : (isBestCard ? '<span class="badge badge--card-best">Menor precio</span>' : '');
          return (
            '<tr class="' + (isBestCard ? 'row-best-card' : '') + '">' +
              '<td><strong>' + escapeHtml(item.p.name) + '</strong> ' + badge + '<br><small class="num-muted">' + item.rate.toFixed(2) + ' %' + (item.fixed > 0 ? ' + ' + E.formatMXN(item.fixed) : '') + (item.p.ivaPct > 0 ? ' + IVA' : '') + '</small></td>' +
              '<td data-label="Debes cobrar" class="num-net">' + E.formatMXN(item.res.precioACobrar) + '</td>' +
              '<td data-label="Comisión">' + E.formatMXN(item.res.comision) + '</td>' +
              '<td data-label="IVA">' + E.formatMXN(item.res.iva) + '</td>' +
              '<td data-label="Recibes neto">' + E.formatMXN(item.res.netoVerificado) + '</td>' +
              '<td data-label="Diferencia">+' + E.formatMXN(item.res.sobreprecio) + '</td>' +
            '</tr>'
          );
        }).join('');
      }
    }

    if (elNeto) elNeto.addEventListener('input', function () { neto = Math.max(0, Number(elNeto.value) || 0); render(); });
    if (elPlazo) elPlazo.addEventListener('change', function () { plazo = Number(elPlazo.value) || 0; render(); });
    root.querySelectorAll('[data-quick-neto]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        neto = Number(chip.getAttribute('data-quick-neto'));
        if (elNeto) elNeto.value = neto;
        render();
      });
    });

    var btnCopy = root.querySelector('[data-action="copy"]');
    if (btnCopy) {
      btnCopy.addEventListener('click', function () {
        var clipInv = E.calculateInverse({ netoObjetivo: neto, ratePct: 2.99, fixedFee: 1, ivaPct: 16 });
        var mpInv = E.calculateInverse({ netoObjetivo: neto, ratePct: 3.50, fixedFee: 0, ivaPct: 16 });
        var linkInv = E.calculateInverse({ netoObjetivo: neto, ratePct: 3.49, fixedFee: 4, ivaPct: 16 });
        var txt = 'Para recibir ' + E.formatMXN(neto) + ' limpios:\n• Clip regular: cobrar ' + E.formatMXN(clipInv.precioACobrar) + '\n• MP Point (3.5 %): cobrar ' + E.formatMXN(mpInv.precioACobrar) + '\n• MP Link: cobrar ' + E.formatMXN(linkInv.precioACobrar);
        copyText(txt, elFeedback, 'Cálculo inverso copiado.');
      });
    }

    render();
  }

  // Arranque al cargar el DOM
  document.addEventListener('DOMContentLoaded', function () {
    initMobileNav();

    var suiteRoot = document.querySelector('[data-widget="full-suite"]');
    if (suiteRoot) initFullSuite(suiteRoot);

    document.querySelectorAll('[data-widget="single-provider"]').forEach(initSingleProviderWidget);
    document.querySelectorAll('[data-widget="head-to-head"]').forEach(initHeadToHeadWidget);
    document.querySelectorAll('[data-widget="msi-dedicated"]').forEach(initMsiDedicatedWidget);
    document.querySelectorAll('[data-widget="inverse-dedicated"]').forEach(initInverseDedicatedWidget);
  });
})();
