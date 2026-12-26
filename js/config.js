/* ==========================================================================
   Нейрокадастр Web 1.0 · js/config.js
   Единый источник настраиваемых данных. Итерации №5.6, №6.1, №6.2.
   Только данные: без DOM, обработчиков, сети и хранилищ.
   Числовая начальная стоимость хранится исключительно в services[].price.
   В №6.2 заполнены подтверждённые пользователем группы specialist, geography,
   contacts, trust и региональные seo для синхронизации со статическим HTML.
   Неподтверждённые сведения и регистрационные номера не добавляются.
   ========================================================================== */

(function (global) {
  'use strict';

  var namespace = global.NeuroKadastr = global.NeuroKadastr || {};

  var seoTitle = 'Кадастровые услуги в Нижегородской области | Нейрокадастр';
  var seoDescription = 'Межевые и технические планы, акты обследования в Нижегородской области. Кадастровый инженер Сергей Шайков, в кадастровой деятельности с 2011 года.';
  var specialistDescription = 'Специализируюсь на подготовке межевых и технических планов, актов обследования объектов недвижимости на территории Нижегородской области.\n\nВ работе сочетаю профессиональный опыт, современные цифровые технологии и индивидуальный подход к задачам заказчиков. Помогаю разобраться в необходимых документах, условиях и порядке выполнения кадастровых работ.';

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
    ]),
    specialist: Object.freeze({
      fullName: 'Шайков Сергей Валентинович',
      specialization: 'Кадастровый инженер',
      experience: 'В кадастровой деятельности с 2011 года.',
      description: specialistDescription,
      portrait: Object.freeze({
        src: 'assets/images/specialist-portrait.webp',
        width: 640,
        height: 800,
        alt: 'Шайков Сергей Валентинович — кадастровый инженер'
      })
    }),
    geography: Object.freeze({
      region: 'Нижегородская область'
    }),
    contacts: Object.freeze({
      phone: Object.freeze({
        display: '+7 (903) 041-42-22',
        href: 'tel:+79030414222'
      }),
      email: Object.freeze({
        display: 'shaikoff.serzh@yandex.ru',
        href: 'mailto:shaikoff.serzh@yandex.ru'
      })
    }),
    trust: Object.freeze({
      sro: Object.freeze({
        title: 'Членство в СРО',
        name: 'А СРО „Кадастровые инженеры“'
      }),
      registryProfile: Object.freeze({
        title: 'Профиль в реестре СРО',
        description: 'Сведения о кадастровом инженере доступны в реестре членов Ассоциации.',
        linkLabel: 'Посмотреть профиль кадастрового инженера',
        url: 'https://reestr.roscadastre.ru/Members/39310'
      })
    }),
    seo: Object.freeze({
      title: seoTitle,
      description: seoDescription,
      robots: 'noindex, nofollow',
      openGraph: Object.freeze({
        type: 'website',
        siteName: 'Нейрокадастр',
        locale: 'ru_RU',
        image: 'assets/images/og-neurokadastr-1200x630.png',
        imageType: 'image/png',
        imageWidth: 1200,
        imageHeight: 630,
        imageAlt: 'Логотип «Нейрокадастр» и перечень услуг: межевые планы, технические планы, акты обследования; иллюстрация загородного дома'
      })
    })
  });
})(window);
