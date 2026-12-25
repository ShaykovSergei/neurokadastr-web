/* ==========================================================================
   Нейрокадастр Web 1.0 · js/config.js
   Единый источник настраиваемых данных. Итерация №5.6.
   Только данные: без DOM, обработчиков, сети и хранилищ.
   Числовая начальная стоимость хранится исключительно в services[].price.
   Остальные группы модели конфигурации будут наполняться по мере согласования.
   ========================================================================== */

(function (global) {
  'use strict';

  var namespace = global.NeuroKadastr = global.NeuroKadastr || {};

  namespace.config = Object.freeze({
    services: Object.freeze([
      Object.freeze({
        id: 'land-survey',
        title: 'Межевые планы',
        price: 15000
      }),
      Object.freeze({
        id: 'technical-plan',
        title: 'Технические планы',
        price: 15000
      }),
      Object.freeze({
        id: 'inspection',
        title: 'Акты обследования',
        price: 8000
      })
    ])
  });
})(window);
