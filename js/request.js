/* ==========================================================================
   Нейрокадастр Web 1.0 · js/request.js
   Итерация №5.8: локальный черновик, Clipboard API, TXT через Blob/Object URL.
   Без сети, хранилищ, аналитики и автоматического копирования/скачивания.
   Пользовательские данные сюда передаёт app.js как простые значения.
   ========================================================================== */

(function (global) {
  'use strict';

  var namespace = global.NeuroKadastr = global.NeuroKadastr || {};
  var PROJECT_NAME = 'Нейрокадастр Web 1.0';
  var DRAFT_HEADING = 'Черновик заявки на кадастровые работы';
  var COST_NOTE = 'Окончательная стоимость кадастровых работ определяется после изучения исходных документов и согласования объёма работ.';
  var UNSENT_NOTE = 'Это черновик заявки. Заявка не отправлена кадастровому инженеру.';
  var FILE_NAME = 'neurokadastr-draft.txt';
  var MIME_TYPE = 'text/plain;charset=utf-8';

  function asText(value) {
    return typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : '';
  }

  /* Возвращает точный отображаемый/копируемый/TXT-текст либо null для неполных данных. */
  function buildDraft(data) {
    if (!data || typeof data !== 'object' || !data.service || typeof data.service !== 'object') return null;
    var service = data.service;
    var serviceId = asText(service.id);
    var serviceTitle = asText(service.title);
    var priceText = asText(service.priceText);
    var name = asText(data.name);
    var phone = asText(data.phone);
    if (!serviceId || !serviceTitle || !priceText || !name || !phone) return null;

    var lines = [
      PROJECT_NAME,
      '',
      DRAFT_HEADING,
      '',
      'Услуга: ' + serviceTitle,
      'Начальная стоимость: ' + priceText,
      'Имя заказчика: ' + name,
      'Телефон: ' + phone
    ];
    var email = asText(data.email);
    var property = asText(data.property);
    var comment = asText(data.comment);
    if (email) lines.push('Электронная почта: ' + email);
    if (property) lines.push('Адрес или кадастровый номер: ' + property);
    if (comment) lines.push('Комментарий: ' + comment);
    lines.push('', COST_NOTE, UNSENT_NOTE);
    return lines.join('\n');
  }

  /* Promise всегда разрешается объектом результата: успех показываем только после фактического выполнения. */
  function copyText(value, options) {
    var content = asText(value);
    if (!content) return Promise.resolve({ ok: false, reason: 'empty' });
    options = options || {};
    var navigatorRef = options.navigator || global.navigator;
    var clipboard = navigatorRef ? navigatorRef.clipboard : null;
    if (!clipboard || typeof clipboard.writeText !== 'function') {
      return Promise.resolve({ ok: false, reason: 'unavailable' });
    }
    try {
      return Promise.resolve(clipboard.writeText(content)).then(
        function () { return { ok: true }; },
        function () { return { ok: false, reason: 'rejected' }; }
      );
    } catch (error) {
      return Promise.resolve({ ok: false, reason: 'error' });
    }
  }

  function downloadTxt(value, options) {
    var content = asText(value);
    if (!content) return { ok: false, reason: 'empty' };
    options = options || {};
    var documentRef = options.document || global.document;
    var urlApi = options.url || global.URL;
    var url = '';
    var link = null;
    try {
      var blob = new global.Blob([content], { type: MIME_TYPE });
      url = urlApi.createObjectURL(blob);
      link = documentRef.createElement('a');
      link.href = url;
      link.download = FILE_NAME;
      link.rel = 'noopener';
      link.hidden = true;
      (documentRef.body || documentRef.documentElement).appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      if (url) {
        try { urlApi.revokeObjectURL(url); } catch (ignore) { /* уже недоступен */ }
      }
      if (link && link.parentNode) link.remove();
      return { ok: false, reason: 'unavailable' };
    }

    var delay = typeof options.revokeDelay === 'number' ? options.revokeDelay : 1000;
    var timer = global.setTimeout(function () {
      try { urlApi.revokeObjectURL(url); } catch (ignore) { /* уже отозван */ }
    }, delay);
    return {
      ok: true,
      filename: FILE_NAME,
      mime: MIME_TYPE,
      url: url,
      revoke: function () {
        global.clearTimeout(timer);
        try { urlApi.revokeObjectURL(url); } catch (ignore) { /* уже отозван */ }
      }
    };
  }

  namespace.request = Object.freeze({
    FILE_NAME: FILE_NAME,
    MIME_TYPE: MIME_TYPE,
    PROJECT_NAME: PROJECT_NAME,
    DRAFT_HEADING: DRAFT_HEADING,
    COST_NOTE: COST_NOTE,
    UNSENT_NOTE: UNSENT_NOTE,
    buildDraft: buildDraft,
    copyText: copyText,
    downloadTxt: downloadTxt
  });
})(window);
