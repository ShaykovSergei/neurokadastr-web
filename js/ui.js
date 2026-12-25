/* ==========================================================================
   Нейрокадастр Web 1.0 · js/ui.js
   Итерация №5.7: общие интерфейсные компоненты коммерческого лендинга.
   Мобильное меню, плавная якорная навигация (через CSS), scrollspy,
   кнопка «Наверх», фокус после якорного перехода и единый live-region.
   Без внешних зависимостей, сети и хранилищ. UI Kit не затрагивается.
   ========================================================================== */

(function (global) {
  'use strict';

  var namespace = global.NeuroKadastr = global.NeuroKadastr || {};
  var doc = global.document;
  var initialized = false;
  var liveRegion = null;
  var liveResetTimer = null;
  var requestScrollUpdate = null;

  function qsa(selector, context) {
    return Array.prototype.slice.call((context || doc).querySelectorAll(selector));
  }

  /* Единая вежливая область объявлений. Одинаковая подряд идущая строка не дублируется. */
  function announce(message) {
    if (!liveRegion || typeof message !== 'string') return false;

    var text = message.replace(/\s+/g, ' ').trim();
    if (!text || liveRegion.textContent === text) return false;

    if (liveResetTimer !== null) global.clearTimeout(liveResetTimer);
    liveRegion.textContent = text;
    liveResetTimer = global.setTimeout(function () {
      liveRegion.textContent = '';
      liveResetTimer = null;
    }, 12000);
    return true;
  }

  function initMenu() {
    var details = doc.getElementById('mobile-menu') || doc.querySelector('.menu-toggle');
    var summary = doc.getElementById('mobile-menu-toggle') || (details ? details.querySelector('summary') : null);
    var nav = doc.getElementById('mobile-nav') || doc.querySelector('.mobile-nav');
    if (!details || !summary || !nav) return;

    var label = summary.querySelector('.visually-hidden');
    var desktopQuery = global.matchMedia ? global.matchMedia('(min-width: 1024px)') : null;

    function syncButton(open) {
      summary.setAttribute('aria-expanded', String(open));
      var labelText = open ? 'Закрыть меню разделов' : 'Открыть меню разделов';
      if (label) label.textContent = labelText;
      else summary.setAttribute('aria-label', labelText);
    }

    function setMenu(open) {
      open = Boolean(open);
      if (details.open !== open) details.open = open;
      syncButton(open);
    }

    syncButton(details.open);
    details.addEventListener('toggle', function () {
      syncButton(details.open);
    });

    // Ссылка закрывает верхний слой, но её стандартный переход/прокрутка сохраняются.
    qsa('a[href]', nav).forEach(function (link) {
      link.addEventListener('click', function () {
        if (details.open) setMenu(false);
      });
    });

    doc.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !details.open) return;
      // Меню — верхний открытый слой: этот Escape не должен закрывать панель услуги.
      event.preventDefault();
      event.stopImmediatePropagation();
      setMenu(false);
      summary.focus({ preventScroll: true });
    });

    doc.addEventListener('click', function (event) {
      if (!details.open || details.contains(event.target)) return;
      setMenu(false);
    });

    function closeAtDesktop(event) {
      if (!event.matches) return;
      var focusWasInMenu = details.contains(doc.activeElement);
      setMenu(false);
      if (focusWasInMenu) {
        var headerAction = doc.querySelector('.site-header--landing .site-header__cta');
        var headerBrand = doc.querySelector('.site-header--landing .site-header__brand');
        var focusTarget = headerAction && headerAction.getClientRects().length ? headerAction : headerBrand;
        if (focusTarget) focusTarget.focus({ preventScroll: true });
      }
    }

    if (desktopQuery) {
      if (typeof desktopQuery.addEventListener === 'function') desktopQuery.addEventListener('change', closeAtDesktop);
      else if (typeof desktopQuery.addListener === 'function') desktopQuery.addListener(closeAtDesktop);
    }
  }

  function initNavigation() {
    var sectionIds = ['services', 'specialist', 'process', 'faq', 'contacts'];
    var navLinks = qsa('.site-header--landing .site-nav__link[href^="#"], .site-header--landing .mobile-nav__link[href^="#"]');
    var backToTop = doc.querySelector('.back-to-top');
    var scrollFrame = null;

    function updateScrollState() {
      var header = doc.querySelector('.site-header');
      var headerHeight = header ? header.getBoundingClientRect().height : 0;
      var threshold = headerHeight + Math.max(56, Math.min(240, global.innerHeight * 0.25));
      var activeId = '';

      sectionIds.forEach(function (id) {
        var section = doc.getElementById(id);
        if (section && section.getBoundingClientRect().top <= threshold) activeId = id;
      });

      if (activeId && global.innerHeight + global.scrollY >= doc.documentElement.scrollHeight - 2) {
        activeId = sectionIds[sectionIds.length - 1];
      }

      navLinks.forEach(function (link) {
        if (activeId && link.getAttribute('href') === '#' + activeId) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }

    function updateBackToTop() {
      if (!backToTop) return;
      backToTop.hidden = global.scrollY <= global.innerHeight * 0.8;
    }

    function update() {
      scrollFrame = null;
      updateScrollState();
      updateBackToTop();
    }

    requestScrollUpdate = function () {
      if (scrollFrame !== null) return;
      scrollFrame = global.requestAnimationFrame(update);
    };

    global.addEventListener('scroll', requestScrollUpdate, { passive: true });
    global.addEventListener('resize', requestScrollUpdate);
    global.addEventListener('hashchange', requestScrollUpdate);
    updateScrollState();
    updateBackToTop();
  }

  function initAnchorFocus() {
    doc.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
      if (!link) return;

      var raw = link.getAttribute('href') || '';
      if (raw.charAt(0) !== '#' || raw.length < 2) return;

      var target;
      try {
        target = doc.getElementById(decodeURIComponent(raw.slice(1)));
      } catch (error) {
        target = doc.getElementById(raw.slice(1));
      }
      if (!target) return;

      var destination = target;
      if (target === doc.body || raw === '#top') {
        destination = doc.getElementById('hero-title');
      } else if (!target.hasAttribute('tabindex') && !/^(?:A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(target.tagName)) {
        destination = target.querySelector('h1, h2, h3') || target;
      }
      if (!destination || typeof destination.focus !== 'function') return;

      if (!destination.hasAttribute('tabindex') && !/^(?:A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(destination.tagName)) {
        destination.setAttribute('tabindex', '-1');
      }

      // Переход/прокрутку выполняет нативный якорь и CSS scroll-behavior.
      global.setTimeout(function () {
        if (doc.contains(destination)) destination.focus({ preventScroll: true });
      }, 0);
    });
  }

  function init() {
    if (initialized) return;
    initialized = true;
    liveRegion = doc.getElementById('landing-live-region');
    initMenu();
    initNavigation();
    initAnchorFocus();
  }

  function refreshScrollState() {
    if (typeof requestScrollUpdate === 'function') requestScrollUpdate();
  }

  // Безопасно выделяет текст для предусмотренного резервного ручного копирования.
  function selectText(element) {
    if (!element || typeof global.getSelection !== 'function') return false;
    var selection = global.getSelection();
    if (!selection || typeof doc.createRange !== 'function') return false;
    var range = doc.createRange();
    range.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(range);
    if (typeof element.focus === 'function') element.focus({ preventScroll: false });
    return selection.toString().length > 0;
  }

  namespace.ui = Object.freeze({
    init: init,
    announce: announce,
    refreshScrollState: refreshScrollState,
    selectText: selectText
  });
})(window);
