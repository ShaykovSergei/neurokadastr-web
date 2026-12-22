/* ==========================================================================
   Нейрокадастр Web 1.0 · js/ui-kit.js
   ТОЛЬКО демонстрационные сценарии вспомогательной ui-kit.html (итерация 4.7).
   IIFE, strict mode, без внешних зависимостей, сети, хранилищ и глобальных данных.
   Это не производственная логика сайта: форма ничего не отправляет, черновик —
   обезличенный статический образец. Не подключается к index.html.
   ========================================================================== */

(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;

  function qs(selector, context) {
    return (context || doc).querySelector(selector);
  }

  function qsa(selector, context) {
    return Array.prototype.slice.call((context || doc).querySelectorAll(selector));
  }

  /* ---------------------------------------------------------------------
     Видимый результат демонстрационного действия. aria-live объявлен в HTML.
     --------------------------------------------------------------------- */

  var live = qs('#kit-live');
  var liveText = qs('#kit-live-text');
  var liveIcon = qs('#kit-live-icon');
  var liveTimer = null;
  var toneIcons = {
    info: 'status-info',
    success: 'status-success',
    warning: 'status-warning',
    error: 'status-error'
  };

  function announce(message, tone) {
    if (!live || !liveText || !liveIcon) return;
    var safeTone = toneIcons[tone] ? tone : 'info';
    live.classList.remove('notice--info', 'notice--success', 'notice--warning', 'notice--error');
    live.classList.add('notice--' + safeTone);
    liveIcon.className = 'icon icon--' + toneIcons[safeTone];
    liveText.textContent = message;
    live.hidden = false;

    if (liveTimer !== null) window.clearTimeout(liveTimer);
    liveTimer = window.setTimeout(function () {
      live.hidden = true;
      liveTimer = null;
    }, 9000);
  }

  /* ---------------------------------------------------------------------
     Фактические значения CSS-переменных в образцах токенов (есть статический
     fallback в HTML). Никаких новых значений здесь не определяется.
     --------------------------------------------------------------------- */

  qsa('[data-kit-token]').forEach(function (card) {
    var token = card.getAttribute('data-kit-token');
    var value = window.getComputedStyle(root).getPropertyValue(token).trim();
    var out = qs('.kit-swatch__value', card);
    if (out && value) out.textContent = value;
  });

  /* ---------------------------------------------------------------------
     Мобильное меню: aria-expanded + aria-controls + hidden, Escape возвращает
     фокус на кнопку. Закрытие по выбору пункта и клику вне меню.
     --------------------------------------------------------------------- */

  var menuToggle = qs('#kit-menu-toggle');
  var mobileNav = qs('#kit-mobile-nav');

  function setMenu(open) {
    if (!menuToggle || !mobileNav) return;
    mobileNav.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть содержание' : 'Открыть содержание');
  }

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', function () {
      setMenu(mobileNav.hidden);
    });

    qsa('a', mobileNav).forEach(function (link) {
      link.addEventListener('click', function () {
        if (!mobileNav.hidden) setMenu(false);
        var targetId = (link.getAttribute('href') || '').slice(1);
        var targetSection = targetId ? doc.getElementById(targetId) : null;
        if (!targetSection) return;

        var destination = qs('h2', targetSection) || targetSection;
        if (!destination.hasAttribute('tabindex')) destination.setAttribute('tabindex', '-1');
        var focusDelivered = false;
        var focusDestination = function () {
          if (focusDelivered) return;
          focusDelivered = true;
          window.removeEventListener('scrollend', focusDestination);
          destination.focus({ preventScroll: true });
        };
        window.addEventListener('scrollend', focusDestination, { once: true });
        if (!('onscrollend' in window)) {
          window.setTimeout(focusDestination, 1200);
        } else {
          window.setTimeout(focusDestination, 3000);
        }
      });
    });

    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !mobileNav.hidden) {
        setMenu(false);
        menuToggle.focus();
        // Меню — верхний открытый слой: этот Escape не должен закрывать
        // панель услуги под ним. Следующий Escape закроет уже её.
        event.stopImmediatePropagation();
      }
    });

    doc.addEventListener('click', function (event) {
      if (mobileNav.hidden) return;
      if (mobileNav.contains(event.target) || menuToggle.contains(event.target)) return;
      setMenu(false);
    });

    var desktopQuery = window.matchMedia('(min-width: 1024px)');
    var closeMenuOnDesktop = function (event) {
      if (event.matches) setMenu(false);
    };
    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', closeMenuOnDesktop);
    } else if (typeof desktopQuery.addListener === 'function') {
      desktopQuery.addListener(closeMenuOnDesktop);
    }
  }

  /* ---------------------------------------------------------------------
     Scrollspy: активный пункт содержания и соответствующей группы в шапке.
     --------------------------------------------------------------------- */

  var trackedSections = qsa('.kit-section[id]');
  var tocLinks = qsa('[data-kit-toc-link]');
  var groupLinks = qsa('[data-kit-group-link]');
  var scrollFrame = null;

  function updateScrollState() {
    scrollFrame = null;
    if (!trackedSections.length) return;

    var header = qs('.site-header');
    var headerHeight = header ? header.getBoundingClientRect().height : 0;
    // Активный раздел — тот, что уже вошёл в верхнюю четверть экрана.
    // При небольшом окне оставляем минимум 56 px после шапки.
    var threshold = headerHeight + Math.max(56, Math.min(240, window.innerHeight * 0.25));
    var active = trackedSections[0];

    trackedSections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= threshold) active = section;
    });

    if ((window.innerHeight + window.scrollY) >= (root.scrollHeight - 2)) {
      active = trackedSections[trackedSections.length - 1];
    }

    tocLinks.forEach(function (link) {
      if (link.getAttribute('href') === '#' + active.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    var group = active.getAttribute('data-kit-group');
    groupLinks.forEach(function (link) {
      if (link.getAttribute('data-kit-group-link') === group) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function requestScrollUpdate() {
    if (scrollFrame === null) scrollFrame = window.requestAnimationFrame(updateScrollState);
  }

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);
  window.addEventListener('hashchange', requestScrollUpdate);
  updateScrollState();

  /* ---------------------------------------------------------------------
     Кнопка «Наверх»: показывается после первого экрана. Ссылка остаётся
     рабочей и без JS (но в исходном HTML скрыта, пока сценарий не подключён).
     --------------------------------------------------------------------- */

  var backToTop = qs('#kit-back-to-top');

  function updateBackToTop() {
    if (!backToTop) return;
    backToTop.hidden = window.scrollY <= window.innerHeight * 0.8;
  }

  if (backToTop) {
    window.addEventListener('scroll', updateBackToTop, { passive: true });
    updateBackToTop();
    backToTop.addEventListener('click', function () {
      window.setTimeout(function () {
        var title = qs('#kit-title');
        if (title) title.focus({ preventScroll: true });
      }, 450);
    });
  }

  /* ---------------------------------------------------------------------
     Демонстрационные кнопки: только реальный факт нажатия, без имитации
     отправки или иных производственных операций.
     --------------------------------------------------------------------- */

  qsa('[data-kit-demo-action]').forEach(function (button) {
    button.addEventListener('click', function () {
      var label = button.getAttribute('data-kit-demo-action') || button.textContent.trim();
      announce('Демонстрационное действие «' + label + '» выполнено. Данные никуда не отправлены.', 'info');
    });
  });

  /* ---------------------------------------------------------------------
     Карточки услуг: одна выбранная услуга, общая панель подробностей.
     --------------------------------------------------------------------- */

  var serviceCards = qsa('[data-kit-service]');
  var serviceSelect = qs('#kit-service-select');
  var serviceFeedback = qs('#kit-service-feedback');
  var servicePanel = qs('#kit-service-details');
  var servicePanelTitle = qs('#kit-service-panel-title');
  var detailButtons = qsa('[data-kit-service-details]');
  var panelOpeners = new Map();

  function serviceCard(id) {
    return serviceCards.filter(function (card) { return card.getAttribute('data-kit-service') === id; })[0] || null;
  }

  function serviceTitle(card) {
    var title = qs('.service-card__title', card);
    return title ? title.textContent.trim() : '';
  }

  function selectService(id) {
    var chosen = serviceCard(id);
    if (!chosen) return;

    serviceCards.forEach(function (card) {
      card.setAttribute('data-selected', String(card === chosen));
    });

    if (serviceSelect) serviceSelect.value = id;
    if (serviceFeedback) {
      serviceFeedback.textContent = 'Демонстрационно выбрана услуга «' + serviceTitle(chosen) + '». Это не заказ и не отправка данных.';
    }
    announce('Выбрана услуга «' + serviceTitle(chosen) + '». Демонстрационное состояние; заявка не отправлялась.', 'success');
  }

  qsa('[data-kit-select-service]').forEach(function (button) {
    button.addEventListener('click', function () {
      selectService(button.getAttribute('data-kit-select-service'));
    });
  });

  if (serviceSelect) {
    serviceSelect.addEventListener('change', function () {
      selectService(serviceSelect.value);
    });
  }

  function setDetails(open, id, opener) {
    if (!servicePanel) return;
    if (!open) {
      servicePanel.hidden = true;
      servicePanel.removeAttribute('data-kit-open-service');
      detailButtons.forEach(function (button) { button.setAttribute('aria-expanded', 'false'); });
      return;
    }

    var chosen = serviceCard(id);
    if (!chosen) return;
    var title = serviceTitle(chosen);

    if (servicePanelTitle) servicePanelTitle.textContent = title + ': подробнее';
    qsa('[data-kit-detail-name]', servicePanel).forEach(function (node) { node.textContent = title; });

    detailButtons.forEach(function (button) {
      button.setAttribute('aria-expanded', String(button.getAttribute('data-kit-service-details') === id));
    });

    servicePanel.hidden = false;
    servicePanel.setAttribute('data-kit-open-service', id);
    if (opener) panelOpeners.set(id, opener);
    announce('Раскрыта общая панель подробностей услуги «' + title + '».', 'info');
  }

  detailButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var id = button.getAttribute('data-kit-service-details');
      var expanded = button.getAttribute('aria-expanded') === 'true';
      if (expanded && !servicePanel.hidden) {
        setDetails(false, id, button);
      } else {
        setDetails(true, id, button);
      }
    });
  });

  qsa('[data-kit-service-close]').forEach(function (serviceClose) {
    serviceClose.addEventListener('click', function () {
      var openId = servicePanel ? servicePanel.getAttribute('data-kit-open-service') : null;
      var opener = openId ? panelOpeners.get(openId) : null;
      setDetails(false, openId, opener);
      if (opener) opener.focus({ preventScroll: true });
    });
  });

  if (servicePanel) {
    var panelObserver = new MutationObserver(function () {
      if (!servicePanel.hidden) return;
      detailButtons.forEach(function (button) { button.setAttribute('aria-expanded', 'false'); });
    });
    panelObserver.observe(servicePanel, { attributes: true, attributeFilter: ['hidden'] });
  }

  doc.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || !servicePanel || servicePanel.hidden) return;
    var openId = servicePanel.getAttribute('data-kit-open-service');
    var opener = openId ? panelOpeners.get(openId) : null;
    setDetails(false, openId, opener);
    if (opener) opener.focus({ preventScroll: true });
  });

  /* ---------------------------------------------------------------------
     Демонстрационная форма: без бизнес-валидации. Кнопки лишь явно
     переключают подготовленные модельные состояния ошибки/фокуса.
     --------------------------------------------------------------------- */

  var demoForm = qs('#kit-demo-form');
  var errorSummary = qs('#kit-error-summary');
  var invalidFields = qsa('[data-kit-demo-invalid]');

  function setDemoErrors(visible) {
    invalidFields.forEach(function (field) {
      var control = qs('.field__control', field);
      var error = qs('.field__error', field);
      if (!control) return;

      if (visible) {
        field.classList.add('field--invalid');
        control.setAttribute('aria-invalid', 'true');
        if (error) error.hidden = false;
      } else {
        field.classList.remove('field--invalid');
        control.removeAttribute('aria-invalid');
        if (error) error.hidden = true;
      }
    });

    if (errorSummary) errorSummary.hidden = !visible;

    if (visible) {
      var firstField = invalidFields[0] ? qs('.field__control', invalidFields[0]) : null;
      if (firstField) firstField.focus();
      announce('Показаны демонстрационные ошибки. Фокус переведён на первое невалидное поле.', 'error');
    }
  }

  if (demoForm) {
    demoForm.addEventListener('submit', function (event) {
      event.preventDefault();
      announce('Демонстрационная форма не отправляется. Данные никуда не передаются.', 'info');
    });
  }

  qsa('[data-kit-action="show-errors"]').forEach(function (button) {
    button.addEventListener('click', function () { setDemoErrors(true); });
  });

  qsa('[data-kit-action="clear-errors"]').forEach(function (button) {
    button.addEventListener('click', function () {
      setDemoErrors(false);
      announce('Демонстрационные ошибки сброшены.', 'info');
    });
  });

  qsa('[data-kit-focus-target]').forEach(function (button) {
    button.addEventListener('click', function () {
      var target = qs(button.getAttribute('data-kit-focus-target'));
      if (!target) return;
      target.focus();
      announce('Фокус переведён в демонстрационное поле «Фокус на поле».', 'info');
    });
  });

  qsa('#kit-error-summary a').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var id = (link.getAttribute('href') || '').slice(1);
      var target = id ? doc.getElementById(id) : null;
      if (!target) return;
      event.preventDefault();
      target.focus();
    });
  });

  /* ---------------------------------------------------------------------
     Демонстрационный черновик. Только статический обезличенный текст:
     копирование в буфер, локальный TXT и очистка. Без сети и без хранилищ.
     --------------------------------------------------------------------- */

  var draftCard = qs('#kit-draft-card');
  var draftText = qs('#kit-draft-text');
  var draftFeedback = qs('#kit-draft-feedback');
  var draftCopy = qs('#kit-draft-copy');
  var draftDownload = qs('#kit-draft-download');
  var draftClear = qs('#kit-draft-clear');
  var draftBadge = qs('#kit-draft-badge');
  var draftBadgeText = qs('#kit-draft-badge-text');
  var draftOriginal = draftText ? draftText.textContent.trim() : '';
  var draftIsCleared = false;
  var copyRequest = 0;

  function setDraftFeedback(message) {
    if (draftFeedback) draftFeedback.textContent = message;
  }

  function selectDraftText() {
    if (!draftText) return;
    var selection = window.getSelection ? window.getSelection() : null;
    if (!selection) return;
    var range = doc.createRange();
    range.selectNodeContents(draftText);
    selection.removeAllRanges();
    selection.addRange(range);
    draftText.focus({ preventScroll: false });
  }

  function handleDraftCopy() {
    if (!draftText || draftIsCleared) return;
    var requestId = ++copyRequest;
    var isCurrent = function () { return requestId === copyRequest && !draftIsCleared; };
    var text = draftText.textContent.trim();
    var clipboard = navigator.clipboard;

    if (!clipboard || typeof clipboard.writeText !== 'function') {
      selectDraftText();
      var manualMessage = 'Автоматическое копирование недоступно. Демонстрационный текст выделен — нажмите Ctrl+C (Cmd+C), чтобы скопировать его вручную.';
      setDraftFeedback(manualMessage);
      announce(manualMessage, 'warning');
      return;
    }

    clipboard.writeText(text).then(function () {
      if (!isCurrent()) return;
      var copiedMessage = 'Демонстрационный текст скопирован в буфер обмена.';
      setDraftFeedback(copiedMessage);
      announce(copiedMessage, 'success');
    }).catch(function () {
      if (!isCurrent()) return;
      selectDraftText();
      var failedMessage = 'Автоматическое копирование недоступно. Демонстрационный текст выделен — нажмите Ctrl+C (Cmd+C), чтобы скопировать его вручную.';
      setDraftFeedback(failedMessage);
      announce(failedMessage, 'warning');
    });
  }

  function handleDraftDownload() {
    if (!draftText || draftIsCleared) return;
    var text = draftText.textContent.trim();
    var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = doc.createElement('a');
    link.href = url;
    link.download = 'neurokadastr-uikit-demo-draft.txt';
    link.hidden = true;
    doc.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    var message = 'Скачивание демонстрационного TXT запущено браузером.';
    setDraftFeedback(message);
    announce(message, 'info');
  }

  function handleDraftClear() {
    if (!draftText || draftIsCleared) return;
    draftIsCleared = true;
    copyRequest += 1;
    draftText.textContent = 'Демонстрационный черновик очищен. Данные не сохранялись.';
    if (draftCopy) draftCopy.disabled = true;
    if (draftDownload) draftDownload.disabled = true;
    if (draftClear) draftClear.disabled = true;
    if (draftBadge) draftBadge.classList.remove('badge--warning');
    if (draftBadgeText) draftBadgeText.textContent = 'Очищено';
    var message = 'Демонстрационный черновик очищен. Данные не сохранялись; обновите страницу, чтобы вернуть пример.';
    setDraftFeedback(message);
    announce(message, 'info');
  }

  if (draftCopy) draftCopy.addEventListener('click', handleDraftCopy);
  if (draftDownload) draftDownload.addEventListener('click', handleDraftDownload);
  if (draftClear) draftClear.addEventListener('click', handleDraftClear);

  // Начальный текст сохраняем для проверки консистентности без записи наружу.
  if (draftCard) draftCard.setAttribute('data-kit-draft-demo', 'true');
  if (draftText && draftOriginal) draftText.setAttribute('data-kit-draft-original', 'true');
})();
