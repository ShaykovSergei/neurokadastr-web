/* ==========================================================================
   Нейрокадастр Web 1.0 · js/services.js
   Итерация №5.6: единый формат/отображение начальных цен из config.js.
   Итерация №5.7: подробные панели, выбор одной услуги, цена в панели,
   события изменения для app.js. Числовые цены модуль не хранит.
   Итерация №5.8: для черновика добавлен канонический снимок выбранной
   услуги из config; валидация и хранение введённых полей остаются в app.
   ========================================================================== */

(function (global) {
  'use strict';

  var namespace = global.NeuroKadastr = global.NeuroKadastr || {};
  var doc = global.document;
  var FALLBACK_TEXT = 'Начальная стоимость временно недоступна.';
  var PRICE_TARGET_SELECTOR = '[data-service-price]';
  var state = {
    initialized: false,
    selectedId: null,
    detailsId: null,
    nodes: null,
    hooks: {}
  };

  function qsa(selector, context) {
    return Array.prototype.slice.call((context || doc).querySelectorAll(selector));
  }

  function isValidPrice(value) {
    return typeof value === 'number' && Number.isFinite(value) && value > 0 && Math.floor(value) === value;
  }

  // Единый формат всех начальных цен: «от» + целое число с разрядами + «₽».
  function formatInitialPrice(value) {
    if (!isValidPrice(value)) {
      return '';
    }

    var grouped = String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return 'от ' + grouped + ' ₽';
  }

  function getServices() {
    var config = namespace.config;

    if (!config || !Array.isArray(config.services) || config.services.length !== 3) {
      return null;
    }

    return config.services;
  }

  function getServicePrice(serviceId) {
    var services = getServices();

    if (!services || typeof serviceId !== 'string') {
      return null;
    }

    var matches = services.filter(function (service) {
      return service && service.id === serviceId;
    });

    if (matches.length !== 1 || !isValidPrice(matches[0].price)) {
      return null;
    }

    return matches[0].price;
  }

  // Единый публичный способ получить строку цены для карточек, панели, формы, черновика.
  function getPriceText(serviceId) {
    var price = getServicePrice(serviceId);
    var text = price === null ? '' : formatInitialPrice(price);
    return text || null;
  }

  // Единый способ записать стоимость в заранее подготовленный элемент интерфейса.
  function applyPrice(target, serviceId) {
    if (!target || typeof target.setAttribute !== 'function') {
      return false;
    }

    var text = getPriceText(serviceId);

    if (text === null) {
      target.textContent = FALLBACK_TEXT;
      target.setAttribute('data-price-state', 'missing');
      return false;
    }

    target.textContent = text;
    target.setAttribute('data-price-state', 'initial');
    return true;
  }
  function renderInitialPrices() {
    var targets = doc.querySelectorAll(PRICE_TARGET_SELECTOR);
    var rendered = 0;
    var missing = 0;

    for (var index = 0; index < targets.length; index += 1) {
      var target = targets[index];
      var serviceId = target.getAttribute('data-service-price');

      if (applyPrice(target, serviceId)) {
        rendered += 1;
      } else {
        missing += 1;
      }
    }

    return { rendered: rendered, missing: missing };
  }

  /* ------------------------------------------------------------------------
     Интерфейс услуг: карточки, подробная панель, выбор для формы.
     ------------------------------------------------------------------------ */

  function collectNodes() {
    var panel = doc.getElementById('service-details');
    return {
      cards: qsa('.service-card[data-service-id]'),
      detailButtons: qsa('.service-card [data-service-action="details"]'),
      orderButtons: qsa('.service-card [data-service-action="order"]'),
      select: doc.getElementById('request-service'),
      selectOptions: doc.getElementById('request-service') ? qsa('option', doc.getElementById('request-service')) : [],
      panel: panel,
      variants: panel ? qsa('[data-service-details]', panel) : [],
      panelTitle: doc.getElementById('service-details-title'),
      panelPrice: doc.getElementById('service-details-price'),
      panelClose: doc.getElementById('service-details-close'),
      panelOrder: doc.getElementById('service-details-order')
    };
  }

  function findCard(serviceId) {
    if (!state.nodes || typeof serviceId !== 'string') return null;
    var found = state.nodes.cards.filter(function (card) {
      return card.getAttribute('data-service-id') === serviceId;
    });
    return found.length === 1 ? found[0] : null;
  }

  function findVariant(serviceId) {
    if (!state.nodes) return null;
    var found = state.nodes.variants.filter(function (variant) {
      return variant.getAttribute('data-service-details') === serviceId;
    });
    return found.length === 1 ? found[0] : null;
  }

  function serviceIdFromButton(button) {
    if (!button || !button.closest) return null;
    var card = button.closest('.service-card[data-service-id]');
    return card ? card.getAttribute('data-service-id') : null;
  }

  function detailButtonFor(serviceId) {
    if (!state.nodes) return null;
    var found = state.nodes.detailButtons.filter(function (button) {
      return serviceIdFromButton(button) === serviceId;
    });
    return found.length === 1 ? found[0] : null;
  }

  function titleFor(serviceId) {
    var card = findCard(serviceId);
    var title = card ? card.querySelector('.service-card__title') : null;
    if (title && title.textContent.trim()) return title.textContent.trim();
    var variant = findVariant(serviceId);
    if (variant && variant.getAttribute('aria-label')) return variant.getAttribute('aria-label');
    return '';
  }

  // Цена обязательна для выбора услуги; просмотр подробностей от неё не зависит.
  function isOrderable(serviceId) {
    return getPriceText(serviceId) !== null && Boolean(findCard(serviceId));
  }

  // Единый доверенный снимок выбранной услуги для валидации и черновика (без цены-числа).
  function getSelectedService() {
    if (state.selectedId === null) return null;
    var services = getServices();
    if (!services) return null;
    var found = services.filter(function (service) {
      return service && service.id === state.selectedId;
    });
    if (found.length !== 1) return null;
    var title = typeof found[0].title === 'string' ? found[0].title.trim() : '';
    var priceText = getPriceText(state.selectedId);
    if (!title || priceText === null) return null;
    return Object.freeze({ id: state.selectedId, title: title, priceText: priceText });
  }

  function syncCardSelection() {
    if (!state.nodes) return;
    state.nodes.cards.forEach(function (card) {
      card.setAttribute('data-selected', String(card.getAttribute('data-service-id') === state.selectedId));
    });
  }

  function syncDetailsExpanded() {
    if (!state.nodes) return;
    state.nodes.detailButtons.forEach(function (button) {
      button.setAttribute('aria-expanded', String(state.detailsId !== null && serviceIdFromButton(button) === state.detailsId));
    });
  }

  function syncControls() {
    if (!state.nodes) return;

    state.nodes.detailButtons.forEach(function (button) {
      var id = serviceIdFromButton(button);
      button.disabled = !(state.nodes.panel && findVariant(id));
    });

    state.nodes.orderButtons.forEach(function (button) {
      button.disabled = !isOrderable(serviceIdFromButton(button));
    });

    state.nodes.selectOptions.forEach(function (option) {
      if (option.value) option.disabled = !isOrderable(option.value);
    });

    if (state.nodes.panelClose) state.nodes.panelClose.disabled = !state.nodes.panel;
    if (state.nodes.panelOrder) {
      state.nodes.panelOrder.disabled = !(state.nodes.panel && state.detailsId !== null && isOrderable(state.detailsId));
    }
  }

  function notifySelection(detail) {
    if (typeof state.hooks.onServiceChange === 'function') state.hooks.onServiceChange(detail);
  }

  function notifyDetails(detail) {
    if (typeof state.hooks.onDetailsChange === 'function') state.hooks.onDetailsChange(detail);
  }

  function clearSelection(origin) {
    var previous = state.selectedId;
    var changed = previous !== null;
    state.selectedId = null;
    syncCardSelection();
    notifySelection({ id: null, title: '', priceText: null, changed: changed, origin: origin, previousId: previous });
    return true;
  }

  function selectService(serviceId, options) {
    var origin = options && options.origin ? options.origin : 'api';

    if (serviceId === '' || serviceId === null || typeof serviceId === 'undefined') {
      return clearSelection(origin);
    }

    if (!isOrderable(serviceId)) return false;

    var previous = state.selectedId;
    var changed = previous !== serviceId;
    state.selectedId = serviceId;
    syncCardSelection();
    notifySelection({
      id: serviceId,
      title: titleFor(serviceId),
      priceText: getPriceText(serviceId),
      changed: changed,
      origin: origin,
      previousId: previous
    });
    return true;
  }

  function openDetails(serviceId, opener, origin) {
    if (!state.nodes || !state.nodes.panel || !findVariant(serviceId)) return false;

    if (state.detailsId === serviceId && !state.nodes.panel.hidden) return true;

    var previous = state.detailsId;
    state.detailsId = serviceId;

    state.nodes.panel.hidden = false;
    state.nodes.panel.setAttribute('data-open-service', serviceId);
    state.nodes.variants.forEach(function (variant) {
      variant.hidden = variant !== findVariant(serviceId);
    });
    if (state.nodes.panelTitle) state.nodes.panelTitle.textContent = titleFor(serviceId);
    applyPrice(state.nodes.panelPrice, serviceId);
    syncDetailsExpanded();
    syncControls();

    notifyDetails({ id: serviceId, title: titleFor(serviceId), open: true, changed: previous !== serviceId, previousId: previous, origin: origin || 'details-button', opener: opener || null });
    return true;
  }

  function closeDetails(options) {
    options = options || {};
    if (!state.nodes || !state.nodes.panel) return false;

    var closingId = state.detailsId;
    var wasOpen = closingId !== null || !state.nodes.panel.hidden;
    if (!wasOpen) return false;

    state.detailsId = null;
    state.nodes.panel.hidden = true;
    state.nodes.panel.removeAttribute('data-open-service');
    state.nodes.variants.forEach(function (variant) {
      variant.hidden = true;
    });
    if (state.nodes.panelTitle) state.nodes.panelTitle.textContent = 'Подробнее об услуге';
    applyPrice(state.nodes.panelPrice, null);
    syncDetailsExpanded();
    syncControls();

    notifyDetails({ id: closingId, title: closingId ? titleFor(closingId) : '', open: false, changed: true, origin: options.origin || 'api' });

    if (options.restoreFocus && closingId !== null) {
      var trigger = detailButtonFor(closingId);
      if (trigger && !trigger.disabled) trigger.focus({ preventScroll: true });
    }
    return true;
  }

  function onDetailsButtonClick(event) {
    var button = event.currentTarget;
    var serviceId = serviceIdFromButton(button);
    if (!serviceId) return;

    if (state.detailsId === serviceId && !state.nodes.panel.hidden) {
      closeDetails({ origin: 'details-toggle', restoreFocus: true });
    } else {
      openDetails(serviceId, button, 'details-button');
    }
  }

  function onOrderButtonClick(event) {
    var serviceId = serviceIdFromButton(event.currentTarget);
    if (serviceId) selectService(serviceId, { origin: 'order-card' });
  }

  function onPanelOrderClick() {
    if (state.detailsId === null) return;
    selectService(state.detailsId, { origin: 'order-panel' });
  }

  function onPanelCloseClick() {
    closeDetails({ origin: 'close-button', restoreFocus: true });
  }

  function onDocumentKeyDown(event) {
    if (event.key !== 'Escape' || event.defaultPrevented || state.detailsId === null) return;
    event.preventDefault();
    closeDetails({ origin: 'escape', restoreFocus: true });
  }

  function init(hooks) {
    if (state.initialized) return;
    state.hooks = hooks || {};
    state.nodes = collectNodes();
    state.selectedId = null;
    state.detailsId = null;

    renderInitialPrices();

    if (state.nodes.panel) {
      state.nodes.panel.hidden = true;
      state.nodes.panel.removeAttribute('data-open-service');
      state.nodes.variants.forEach(function (variant) { variant.hidden = true; });
    }
    if (state.nodes.panelPrice) applyPrice(state.nodes.panelPrice, null);
    syncCardSelection();
    syncDetailsExpanded();
    syncControls();

    state.nodes.detailButtons.forEach(function (button) { button.addEventListener('click', onDetailsButtonClick); });
    state.nodes.orderButtons.forEach(function (button) { button.addEventListener('click', onOrderButtonClick); });
    if (state.nodes.panelClose) state.nodes.panelClose.addEventListener('click', onPanelCloseClick);
    if (state.nodes.panelOrder) state.nodes.panelOrder.addEventListener('click', onPanelOrderClick);
    doc.addEventListener('keydown', onDocumentKeyDown);

    state.initialized = true;
  }

  namespace.services = Object.freeze({
    FALLBACK_TEXT: FALLBACK_TEXT,
    formatInitialPrice: formatInitialPrice,
    getPriceText: getPriceText,
    applyPrice: applyPrice,
    renderInitialPrices: renderInitialPrices,
    init: init,
    selectService: selectService,
    clearSelection: function (origin) { return clearSelection(origin || 'api'); },
    getSelectedServiceId: function () { return state.selectedId; },
    getSelectedService: getSelectedService,
    getOpenDetailsId: function () { return state.detailsId; },
    openDetails: function (serviceId, origin) { return openDetails(serviceId, null, origin || 'api'); },
    closeDetails: function (origin) { return closeDetails({ origin: origin || 'api', restoreFocus: false }); }
  });
})(window);
