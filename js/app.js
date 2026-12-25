/* ==========================================================================
   Нейрокадастр Web 1.0 · js/app.js
   Итерация №5.8: композиция config → ui → validation → services → request,
   эфемерное состояние формы, ошибки, черновик, копирование/TXT, очистка.
   Пользовательские данные остаются только в памяти текущей страницы.
   ========================================================================== */

(function (global) {
  'use strict';

  var namespace = global.NeuroKadastr = global.NeuroKadastr || {};
  var doc = global.document;
  var NEUTRAL_COST_TEXT = 'Выберите услугу, чтобы увидеть начальную стоимость.';
  var DATA_KEYS = ['name', 'phone', 'email', 'property', 'comment'];
  var FIELD_KEYS = ['service'].concat(DATA_KEYS);
  var FIELD_LABELS = {
    service: 'Услуга',
    name: 'Имя заказчика',
    phone: 'Телефон',
    email: 'Электронная почта',
    property: 'Адрес или кадастровый номер',
    comment: 'Комментарий'
  };
  var state = { initialized: false, attempted: false, clearing: false, draft: null, copyRequest: 0, errorSignature: '' };
  var ui = null;
  var validation = null;
  var requestApi = null;
  var services = null;
  var form = null;
  var select = null;
  var cost = null;
  var hint = null;
  var defaultHint = '';
  var fields = {};
  var fieldWrappers = {};
  var errorNodes = {};
  var errorTexts = {};
  var errorsSummary = null;
  var errorsList = null;
  var draftCard = null;
  var draftText = null;
  var draftTitle = null;
  var draftCopy = null;
  var draftDownload = null;
  var draftFeedback = null;
  var draftFeedbackIcon = null;
  var draftFeedbackText = null;
  var draftAction = null;
  var clearAction = null;

  function say(message) {
    if (ui && typeof ui.announce === 'function') ui.announce(message);
  }

  function prefersReducedMotion() {
    return typeof global.matchMedia === 'function' && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function revealRequestForm() {
    if (!select) return;

    if (typeof select.scrollIntoView === 'function') {
      select.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    }
    if (typeof select.focus === 'function') select.focus({ preventScroll: true });
  }

  function refreshScrollState() {
    if (ui && typeof ui.refreshScrollState === 'function') ui.refreshScrollState();
  }

  function setNeutralFormState() {
    if (select) select.value = '';
    if (cost) {
      cost.textContent = NEUTRAL_COST_TEXT;
      cost.setAttribute('data-price-state', 'missing');
    }
    if (hint) hint.textContent = defaultHint;
  }

  function readFields() {
    var data = {};
    DATA_KEYS.forEach(function (key) { data[key] = fields[key] ? fields[key].value : ''; });
    return data;
  }

  function currentService() {
    return services && typeof services.getSelectedService === 'function' ? services.getSelectedService() : null;
  }

  /* ----------------------------- Ошибки полей ----------------------------- */

  function setFieldError(key, message) {
    var input = fields[key];
    var errorNode = errorNodes[key];
    var errorText = errorTexts[key];
    if (!input) return;
    var hasError = Boolean(message);

    if (errorNode) errorNode.hidden = !hasError;
    if (errorText && errorText.textContent !== (message || '')) errorText.textContent = message || '';
    if (hasError) {
      input.setAttribute('aria-invalid', 'true');
      if (fieldWrappers[key]) fieldWrappers[key].classList.add('field--invalid');
    } else {
      input.setAttribute('aria-invalid', 'false');
      if (fieldWrappers[key]) fieldWrappers[key].classList.remove('field--invalid');
    }
  }

  function renderErrorsSummary(errors) {
    if (!errorsSummary || !errorsList) return;
    var keys = FIELD_KEYS.filter(function (key) { return Boolean(errors && errors[key]); });
    var signature = keys.map(function (key) { return key + ':' + errors[key]; }).join('|');
    if (signature === state.errorSignature) {
      errorsSummary.hidden = keys.length === 0;
      return;
    }
    state.errorSignature = signature;

    while (errorsList.firstChild) errorsList.removeChild(errorsList.firstChild);
    keys.forEach(function (key) {
      var item = doc.createElement('li');
      item.textContent = FIELD_LABELS[key] + ': ' + errors[key];
      errorsList.appendChild(item);
    });
    errorsSummary.hidden = keys.length === 0;
  }

  function renderValidation(result, shouldFocusFirst) {
    if (!result) return;
    FIELD_KEYS.forEach(function (key) { setFieldError(key, result.errors && result.errors[key]); });
    renderErrorsSummary(result.errors || {});
    if (!shouldFocusFirst) return;
    var firstInvalid = FIELD_KEYS.filter(function (key) { return Boolean(result.errors && result.errors[key]); })[0];
    if (firstInvalid && fields[firstInvalid] && typeof fields[firstInvalid].focus === 'function') {
      fields[firstInvalid].focus();
    }
  }

  function refreshValidationAfterEdit() {
    if (state.clearing || !state.attempted || !validation) return;
    renderValidation(validation.validateForm(readFields(), currentService()), false);
  }

  function clearDisplayedErrors() {
    FIELD_KEYS.forEach(function (key) { setFieldError(key, ''); });
    renderErrorsSummary({});
  }

  /* ------------------------------- Черновик ------------------------------- */

  function clearDraftFeedback() {
    if (!draftFeedback) return;
    draftFeedback.hidden = true;
    if (draftFeedbackText) draftFeedbackText.textContent = '';
  }

  function showDraftFeedback(kind, message) {
    if (!draftFeedback) return;
    var iconName = kind === 'success' ? 'status-success' : kind === 'warning' ? 'status-warning' : 'status-info';
    draftFeedback.className = 'notice notice--' + kind + ' landing-request__draft-feedback';
    if (draftFeedbackIcon) draftFeedbackIcon.className = 'icon icon--' + iconName;
    if (draftFeedbackText) draftFeedbackText.textContent = message;
    draftFeedback.hidden = false;
  }

  function clearTextSelection() {
    if (typeof global.getSelection !== 'function') return;
    var selection = global.getSelection();
    if (selection && typeof selection.removeAllRanges === 'function') selection.removeAllRanges();
  }

  function invalidateDraft() {
    state.copyRequest += 1;
    if (!state.draft && (!draftCard || draftCard.hidden)) {
      clearDraftFeedback();
      return false;
    }
    state.draft = null;
    if (draftCard) draftCard.hidden = true;
    if (draftText) draftText.textContent = '';
    if (draftCopy) draftCopy.disabled = true;
    if (draftDownload) draftDownload.disabled = true;
    clearDraftFeedback();
    clearTextSelection();
    refreshScrollState();
    return true;
  }

  function normalizeInputs(values) {
    DATA_KEYS.forEach(function (key) {
      if (fields[key] && typeof values[key] === 'string') fields[key].value = values[key];
    });
  }

  function handleDraftAction() {
    if (!validation || !requestApi) return;
    var service = currentService();
    var result = validation.validateForm(readFields(), service);
    if (!result.valid) {
      invalidateDraft();
      state.attempted = true;
      renderValidation(result, true);
      return;
    }

    state.attempted = true;
    normalizeInputs(result.values);
    renderValidation(result, false);
    var text = requestApi.buildDraft({
      service: service,
      name: result.values.name,
      phone: result.values.phone,
      email: result.values.email,
      property: result.values.property,
      comment: result.values.comment
    });
    if (!text) {
      invalidateDraft();
      say('Не удалось сформировать черновик. Проверьте данные и попробуйте снова.');
      return;
    }

    state.copyRequest += 1;
    state.draft = { text: text, serviceId: service.id };
    if (draftText) draftText.textContent = text;
    if (draftCard) draftCard.hidden = false;
    if (draftCopy) draftCopy.disabled = false;
    if (draftDownload) draftDownload.disabled = false;
    clearDraftFeedback();
    say('Черновик заявки сформирован. Заявка не отправлена кадастровому инженеру.');
    if (draftCard && typeof draftCard.scrollIntoView === 'function') {
      draftCard.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
    if (draftTitle && typeof draftTitle.focus === 'function') draftTitle.focus({ preventScroll: true });
    refreshScrollState();
  }

  function handleFormSubmit(event) {
    if (event && typeof event.preventDefault === 'function') event.preventDefault();
    handleDraftAction();
  }

  function handleFieldInput(event) {
    // Маска — только для реального ввода/вставки. Программные тестовые события без
    // inputType не форматируются; удаление не перезаписывает позицию курсора.
    if (event && event.target === fields.phone && typeof event.inputType === 'string' &&
        event.inputType.indexOf('delete') !== 0 && validation && typeof validation.formatPhoneInput === 'function') {
      var masked = validation.formatPhoneInput(fields.phone.value);
      if (masked !== fields.phone.value) fields.phone.value = masked;
    }
    var hadDraft = invalidateDraft();
    if (hadDraft) say('Черновик сброшен: исходные данные изменились. Сформируйте его заново.');
    refreshValidationAfterEdit();
  }

  /* -------------------------- Копирование и TXT --------------------------- */

  function handleCopy() {
    if (!state.draft || !requestApi) return;
    var text = state.draft.text;
    var requestId = ++state.copyRequest;
    var isCurrent = function () {
      return requestId === state.copyRequest && state.draft !== null && state.draft.text === text;
    };
    clearDraftFeedback();
    requestApi.copyText(text).then(function (result) {
      if (!isCurrent()) return;
      if (result && result.ok) {
        var copied = 'Текст черновика скопирован в буфер обмена.';
        showDraftFeedback('success', copied);
        say(copied);
        return;
      }
      var selected = ui && typeof ui.selectText === 'function' ? ui.selectText(draftText) : false;
      var manual = selected
        ? 'Автоматическое копирование недоступно. Текст черновика выделен — нажмите Ctrl+C (Cmd+C), чтобы скопировать его вручную.'
        : 'Автоматическое копирование недоступно. Выделите текст черновика и скопируйте его вручную сочетанием Ctrl+C (Cmd+C).';
      showDraftFeedback('warning', manual);
      say(manual);
    });
  }

  function handleDownload() {
    if (!state.draft || !requestApi) return;
    var text = state.draft.text;
    var result = requestApi.downloadTxt(text);
    if (result && result.ok) {
      var started = 'Скачивание черновика в TXT запущено.';
      showDraftFeedback('info', started);
      say(started);
      return;
    }
    var failed = 'Не удалось подготовить TXT-файл для скачивания. Попробуйте ещё раз.';
    showDraftFeedback('warning', failed);
    say(failed);
  }

  /* ------------------------------- Очистка ------------------------------- */

  function clearForm() {
    if (!form) return;
    state.clearing = true;
    DATA_KEYS.forEach(function (key) { if (fields[key]) fields[key].value = ''; });
    if (services && typeof services.clearSelection === 'function') services.clearSelection('clear-form');
    else setNeutralFormState();
    state.clearing = false;
    state.attempted = false;
    clearDisplayedErrors();
    invalidateDraft();
    state.copyRequest += 1;
    clearDraftFeedback();
    say('Форма очищена. Выбранная услуга, сообщения об ошибках и черновик сброшены.');
    revealRequestForm();
    refreshScrollState();
  }

  /* ----------------------- Синхронизация с services ----------------------- */

  function handleServiceChange(change) {
    if (!change) return;
    var invalidated = false;
    if (change.changed) invalidated = invalidateDraft();

    if (change.id) {
      if (select) select.value = change.id;
      if (cost) services.applyPrice(cost, change.id);
      if (hint) hint.textContent = 'Выбрана услуга «' + change.title + '». Можно изменить выбор.';

      if (change.changed && !state.clearing) {
        var selectedMessage = 'Выбрана услуга «' + change.title + '». Начальная стоимость — ' + change.priceText + '.';
        if (invalidated) selectedMessage += ' Черновик сброшен, так как услуга изменилась. Сформируйте его заново.';
        say(selectedMessage);
      }
      if (change.origin === 'order-card' || change.origin === 'order-panel') revealRequestForm();
    } else {
      setNeutralFormState();
      if (change.changed && !state.clearing) {
        var clearedMessage = 'Выбор услуги снят. Начальная стоимость появится после выбора услуги.';
        if (invalidated) clearedMessage += ' Черновик сброшен, так как услуга изменена. Сформируйте его заново.';
        say(clearedMessage);
      }
    }
    refreshValidationAfterEdit();
  }

  function handleDetailsChange(change) {
    if (!change) return;

    if (change.open) {
      say('Открыты подробные сведения об услуге «' + change.title + '».');
    } else if (change.changed) {
      say('Подробные сведения закрыты.');
    }
    refreshScrollState();
  }

  function handleSelectChange() {
    if (!select || !services) return;
    var requested = select.value;
    var accepted = services.selectService(requested, { origin: 'select' });
    if (!accepted) {
      select.value = services.getSelectedServiceId() || '';
      say('Эта услуга сейчас недоступна для заказа: начальная стоимость не указана.');
    }
  }

  /* ----------------------------- Инициализация ---------------------------- */

  function bindNodes() {
    fields.service = select;
    DATA_KEYS.forEach(function (key) { fields[key] = doc.getElementById('request-' + key); });
    FIELD_KEYS.forEach(function (key) {
      var errorNode = doc.getElementById('request-' + key + '-error');
      errorNodes[key] = errorNode;
      errorTexts[key] = errorNode ? errorNode.querySelector('span:last-child') : null;
      fieldWrappers[key] = fields[key] && fields[key].closest ? fields[key].closest('.field') : null;
    });
    errorsSummary = doc.getElementById('request-errors');
    errorsList = doc.getElementById('request-errors-list');
    draftAction = doc.getElementById('request-draft-action');
    clearAction = doc.getElementById('request-clear-action');
    draftCard = doc.getElementById('request-draft');
    draftText = doc.getElementById('request-draft-text');
    draftTitle = doc.getElementById('request-draft-title');
    draftCopy = doc.getElementById('request-draft-copy');
    draftDownload = doc.getElementById('request-draft-download');
    draftFeedback = doc.getElementById('request-draft-feedback');
    draftFeedbackIcon = doc.getElementById('request-draft-feedback-icon');
    draftFeedbackText = doc.getElementById('request-draft-feedback-text');
  }

  function init() {
    if (state.initialized) return;
    state.initialized = true;

    ui = namespace.ui || null;
    validation = namespace.validation || null;
    requestApi = namespace.request || null;
    services = namespace.services || null;

    if (ui && typeof ui.init === 'function') ui.init();
    if (!services || typeof services.init !== 'function') return;

    form = doc.getElementById('request-form');
    select = doc.getElementById('request-service');
    cost = doc.getElementById('request-cost');
    hint = doc.getElementById('request-service-hint');
    defaultHint = hint ? hint.textContent : '';
    bindNodes();

    services.init({
      onServiceChange: handleServiceChange,
      onDetailsChange: handleDetailsChange
    });
    if (select) select.addEventListener('change', handleSelectChange);

    if (form) form.addEventListener('submit', handleFormSubmit);
    DATA_KEYS.forEach(function (key) {
      if (fields[key]) fields[key].addEventListener('input', handleFieldInput);
    });
    if (draftAction) {
      draftAction.disabled = false;
      draftAction.addEventListener('click', handleDraftAction);
    }
    if (clearAction) {
      clearAction.disabled = false;
      clearAction.addEventListener('click', clearForm);
    }
    if (draftCopy) draftCopy.addEventListener('click', handleCopy);
    if (draftDownload) draftDownload.addEventListener('click', handleDownload);

    setNeutralFormState();
    renderValidation({ valid: true, errors: {} }, false);
  }

  namespace.app = Object.freeze({ init: init });

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})(window);
