/* ==========================================================================
   Нейрокадастр Web 1.0 · js/validation.js
   Итерация №5.8: утверждённые правила U-13 (TECHNICAL_SPEC §5.2.1).
   Чистые функции без DOM, сети, хранилищ и хранения пользовательских данных.
   Цену и допустимость услуги подтверждает services.js по актуальной config.
   ========================================================================== */

(function (global) {
  'use strict';

  var namespace = global.NeuroKadastr = global.NeuroKadastr || {};
  var LIMITS = Object.freeze({ name: 100, phoneDigits: 10, email: 254, property: 300, comment: 1000 });
  var SERVICE_IDS = Object.freeze(['land-survey', 'technical-plan', 'inspection']);
  var PHONE_FORMAT_ERROR = 'Проверьте количество цифр и формат: используйте +7 и 10 цифр, 8 и 10 цифр либо 10 цифр без кода страны. Допустимы пробелы, дефисы и скобки.';
  var ERRORS = Object.freeze({
    serviceMissing: 'Выберите услугу для заявки.',
    serviceUnavailable: 'Выбранная услуга недоступна: не удалось подтвердить её начальную стоимость.',
    nameRequired: 'Введите имя заказчика.',
    nameLength: 'Имя не должно превышать 100 символов.',
    nameLetter: 'Имя должно содержать хотя бы одну букву.',
    phoneRequired: 'Введите номер телефона.',
    phoneCharacters: 'Телефон содержит недопустимые символы. Используйте цифры, обычные пробелы, дефисы, скобки и «+» только в начале номера.',
    emailFormat: 'Введите корректный адрес электронной почты, например name@example.com.',
    emailLength: 'Электронная почта не должна превышать 254 символа.',
    propertyLength: 'Адрес или кадастровый номер не должен превышать 300 символов.',
    commentLength: 'Комментарий не должен превышать 1000 символов.'
  });

  function text(value) {
    return typeof value === 'string' ? value : '';
  }

  function clean(value) {
    return text(value).trim();
  }

  function characterCount(value) {
    return Array.from(value).length;
  }

  /* Возвращает +7XXXXXXXXXX либо пустую строку. Это проверка формата, не существования номера. */
  function normalizePhone(value) {
    var phone = clean(value);
    if (!phone || !/^[0-9+() -]+$/.test(phone)) return '';

    var firstPlus = phone.indexOf('+');
    if (firstPlus !== -1 && (firstPlus !== 0 || phone.indexOf('+', 1) !== -1)) return '';

    var digits = phone.replace(/[^0-9]/g, '');
    if (firstPlus === 0) {
      if (phone.charAt(1) !== '7' || digits.length !== 11) return '';
      return '+' + digits;
    }
    if (digits.length === 11 && digits.charAt(0) === '8') return '+7' + digits.slice(1);
    if (digits.length === 10) return '+7' + digits;
    return '';
  }

  /*
   Нативная маска телефона для событий реального ввода. Она не удаляет буквы/лишние
   символы и не исправляет неверное число цифр: такие значения остаются для U-13.
   Поддерживает ввод +7…, 8… и десяти национальных цифр; готовая строка затем
   проверяется normalizePhone/validateForm. Буквы и сообщения об ошибках не теряются.
  */
  function formatPhoneInput(raw) {
    var phone = text(raw).trim();
    if (!phone || !/^[0-9+() -]+$/.test(phone)) return text(raw);
    var firstPlus = phone.indexOf('+');
    if (firstPlus !== -1 && (firstPlus !== 0 || phone.indexOf('+', 1) !== -1)) return text(raw);
    var digits = phone.replace(/[^0-9]/g, '');
    if (!digits) return text(raw);

    function grouped(prefix, national) {
      if (!national.length) return prefix;
      if (national.length <= 3) return prefix + ' (' + national + (national.length === 3 ? ')' : '');
      var result = prefix + ' (' + national.slice(0, 3) + ')';
      if (national.length <= 6) return result + ' ' + national.slice(3);
      result += ' ' + national.slice(3, 6);
      if (national.length <= 8) return result + '-' + national.slice(6);
      return result + '-' + national.slice(6, 8) + '-' + national.slice(8);
    }

    if (firstPlus === 0) {
      if (digits.charAt(0) !== '7' || digits.length > 11) return text(raw);
      return grouped('+7', digits.slice(1));
    }
    if (digits.charAt(0) === '8' && digits.length !== 10) {
      if (digits.length > 11) return text(raw);
      return grouped('8', digits.slice(1));
    }
    if (digits.charAt(0) === '7' || digits.length > 10) return text(raw);
    if (digits.length <= 3) return '(' + digits + (digits.length === 3 ? ')' : '');
    var local = '(' + digits.slice(0, 3) + ')';
    if (digits.length <= 6) return local + ' ' + digits.slice(3);
    local += ' ' + digits.slice(3, 6);
    if (digits.length <= 8) return local + '-' + digits.slice(6);
    return local + '-' + digits.slice(6, 8) + '-' + digits.slice(8);
  }

  function validateName(value) {
    var name = clean(value);
    if (!name) return { value: name, error: ERRORS.nameRequired };
    if (characterCount(name) > LIMITS.name) return { value: name, error: ERRORS.nameLength };
    if (!/\p{L}/u.test(name)) return { value: name, error: ERRORS.nameLetter };
    return { value: name, error: null };
  }

  function validatePhone(value) {
    var phone = clean(value);
    if (!phone) return { value: '', error: ERRORS.phoneRequired };
    if (!/^[0-9+() -]+$/.test(phone)) return { value: phone, error: ERRORS.phoneCharacters };

    var firstPlus = phone.indexOf('+');
    if (firstPlus !== -1 && (firstPlus !== 0 || phone.indexOf('+', 1) !== -1)) {
      return { value: phone, error: ERRORS.phoneCharacters };
    }

    var digits = phone.replace(/[^0-9]/g, '');
    var accepted = false;
    if (firstPlus === 0) accepted = phone.charAt(1) === '7' && digits.length === 11;
    else if (digits.length === 11) accepted = digits.charAt(0) === '8';
    else if (digits.length === 10) accepted = true;

    if (!accepted) return { value: phone, error: PHONE_FORMAT_ERROR };
    return { value: normalizePhone(phone), error: null };
  }

  function isValidEmail(value) {
    if (/[\s\u0000-\u001f\u007f]/.test(value)) return false;
    var at = value.indexOf('@');
    if (at <= 0 || at !== value.lastIndexOf('@')) return false;
    var local = value.slice(0, at);
    var domain = value.slice(at + 1);
    if (local.length > 64 || domain.length > 253) return false;
    if (!/^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/.test(local)) return false;
    var labels = domain.split('.');
    if (labels.length < 2 || labels[labels.length - 1].length < 2) return false;
    return labels.every(function (label) {
      return label.length >= 1 && label.length <= 63 &&
        /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label);
    });
  }

  function validateEmail(value) {
    var email = clean(value);
    if (!email) return { value: '', error: null };
    if (characterCount(email) > LIMITS.email) return { value: email, error: ERRORS.emailLength };
    if (!isValidEmail(email)) return { value: email, error: ERRORS.emailFormat };
    return { value: email, error: null };
  }

  function validateLimited(value, limit, message) {
    var cleaned = clean(value);
    if (characterCount(cleaned) > limit) return { value: cleaned, error: message };
    return { value: cleaned, error: null };
  }

  function validateService(service) {
    if (!service || typeof service !== 'object') return ERRORS.serviceUnavailable;
    if (SERVICE_IDS.indexOf(text(service.id)) === -1) return ERRORS.serviceUnavailable;
    if (!clean(service.title)) return ERRORS.serviceUnavailable;
    if (!/^от (?:[1-9]\d{0,2})(?: \d{3})* ₽$/.test(text(service.priceText))) return ERRORS.serviceUnavailable;
    return null;
  }

  /* data: {name, phone, email, property, comment}; service — канонический объект из services.js. */
  function validateForm(data, service) {
    data = data && typeof data === 'object' ? data : {};
    var errors = {};
    var serviceError = service ? validateService(service) : ERRORS.serviceMissing;
    if (serviceError) errors.service = serviceError;

    var name = validateName(data.name);
    var phone = validatePhone(data.phone);
    var email = validateEmail(data.email);
    var property = validateLimited(data.property, LIMITS.property, ERRORS.propertyLength);
    var comment = validateLimited(data.comment, LIMITS.comment, ERRORS.commentLength);
    if (name.error) errors.name = name.error;
    if (phone.error) errors.phone = phone.error;
    if (email.error) errors.email = email.error;
    if (property.error) errors.property = property.error;
    if (comment.error) errors.comment = comment.error;

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      values: {
        serviceId: serviceError ? null : service.id,
        name: name.value,
        phone: phone.error ? null : phone.value,
        email: email.value,
        property: property.value,
        comment: comment.value
      }
    };
  }

  namespace.validation = Object.freeze({
    LIMITS: LIMITS,
    normalizePhone: normalizePhone,
    formatPhoneInput: formatPhoneInput,
    validateForm: validateForm,
    validateService: validateService
  });
})(window);
