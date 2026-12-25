# Фактические проверки этапа5 — Нейрокадастр Web 1.0

> Назначение: предусмотренное [ARCHITECTURE.md](../docs/ARCHITECTURE.md) описание тестовых сценариев и фактических результатов. Сами QA‑скрипты, JSON, скриншоты и логи находятся **вне рабочего репозитория**, в соседней `neurokadastr-final-acceptance-5.9-qa` (и архивных `neurokadastr-*qa` для более ранних итераций). В репозитории нет тестовых зависимостей; ссылки на внешние файлы не входят в публикацию. Нормативные статусы — [ACCEPTANCE.md](../ACCEPTANCE.md), реальное улучшение — [IMPROVEMENT.md](../docs/IMPROVEMENT.md).

## Как выполнялись фактические5.9‑проверки

- Среда: Windows, установленные Edge159.0.4402.78, Яндекс26.11.3.960, Firefox162.0.2. Edge/Яндекс запускались headless через CDP (`cdp.mjs`, временные профили удалены); Firefox — headless WebDriver BiDi. Node/Python использованы только для QA‑обвязки; браузеры/зависимости не устанавливались.
- Только синтетические данные: `Демо Заказчик`, `+7 (900) 000-00-00`, `demo@example.test`, `77:01:0000001:1` и т.п. Реальные ПДн не применялись.
- Команды запускаются из внешней QA‑папки: `node audit-e2e-real-5.9.mjs` (Яндекс: установить `QA_LABEL=yandex`, `QA_BROWSER=C:\Program Files\Yandex\YandexBrowser\Application\browser.exe`), `node audit-mask-5.9.mjs`, `node audit-runtime-quality-5.9.mjs`, `node capture-final-5.9.mjs`, `node smoke-firefox-full-5.9.mjs`, `python audit-content-regression-5.8.py`. Для повторной регрессии скопированы неизменённые внешние скрипты5.8 с обновлённым unit‑контрактом нового API маски. Команды относятся к внешним QA‑файлам, не к обязательному инструменту поставки.
- Реальный E2E использует `Input.dispatchMouseEvent`, `Input.insertText`, `Input.dispatchKeyEvent`, native Clipboard после разрешения браузера и фактическую загрузку файла; DOM не подменяет успешные значения. Программная прокрутка применяется только для кадрирования PNG после достижения состояния. Специальные QA‑копии конфигурации и stubs Promise Clipboard находятся исключительно внешне.

## Матрица выполненных наборов

| Набор/артефакт | Edge | Яндекс | Что фактические проверено |
| --- | ---: | ---: | --- |
| `audit-e2e-real-5.9.mjs` → `e2e-real-5.9-{edge,yandex}.json` |42/42|42/42|Для land/technical/inspection: file://, header→Услуги, панель, выбор карточкой/select/панелью, все поля мышью/keyboard с маской, submit, точный draft/цена/normalize, native copy→readText, actual TXT bytes, edit→invalid, reform, clear, reload, local requests/console. |
| `audit-mask-5.9.mjs` → `mask-5.9-*.json` |13/13|13/13|Реальный посимвольный ввод +7/8/10 цифр, Backspace/retype, сохранение букв и конкретная ошибка, успешная нормализация. Firefox14/14 smoke включает чистую проверку маски. |
| unit U‑13 |90/90|общий Node VM|Границы/форматы/trim/optional/услуги, исходные90 проверок; API маски добавлен и проверяется отдельными реальными тестами. |
| Регрессия5.8 core/state/async/config |20/20,41/41,25/25,18/18|20/20,41/41,25/25,18/18|Все формы/валидация/состояния/Clipboard Promise/цены и QA‑config copy. Повтор после D‑5.9‑01. |
| `audit-responsive-5.8.mjs` (регрессия) |66/66|66/66|11 ширин×normal/text200, ошибки/максимальный черновик2056 символов: без overflow/clipping/targets<48. |
| `audit-accessibility-5.8.mjs` (регрессия) |23/23|23/23|AX invalid/alert/name/group, Tab37, Enter/Space/Escape (прежние UI Kit/5.7 тесты), контраст8 пар, focus,48px. |
| `audit-autonomy-5.8.mjs` (регрессия) |9/9|9/9|Offline/native Clipboard fallback/no‑JS/reduced motion/локальные запросы. |
| `audit-runtime-quality-5.9.mjs` → `runtime-quality-5.9-edge.json` |31/31|— (данные5.9 для Edge; другие браузеры покрыты выше)|11 ширин×normal/text200 активных: меню, selected, details, FAQ, backtop; draft/уведомления text200; фактический Ctrl++ до200%; Ctrl+0; blocked fonts320/375/1440; performance. |
| Firefox `smoke-firefox-full-5.9.mjs` → `firefox-form-audit-5.9.json` |—|14/14 Firefox|Все3 услуги, точный draft/цены, invalid/reform/clear/reload, fallback выделения, real TXT UTF‑8; native Clipboard headless недоступен и не заявляется. |
| UI Kit main/a11y/deep/zoom |202/202,15/15,14/14,7/7|—|Регрессия текущего кода; UI Kit не изменялся. |
| `audit-content-regression-5.8.py` |82/82|—|Утверждённые тексты/цены/структура/6 скриптов/71 ID; только интерфейсные ожидания5.8, нормативный контент не переписан. |
| Hero `audit-hero-5.8.mjs` |139/139|—|Hero/header/изображения/ресурсы; текущие text enlargement данные обновлены 25.12. |

## Что требует ручного/внешнего ограничения

- Скринридер: NVDA не установлен, автоматизированный запуск Windows Narrator не выполнялся. AX‑дерево, клавиатура, контраст и фокус проверены программно/пользовательскими приёмками; это не WCAG‑сертификация.
- Firefox Clipboard API в headless отсутствует — реальный fallback/selection/TXT проверены; native copy подтверждён только в Edge/Яндексе.
- Реальный Ctrl++ работает:1440@100→1309@110→1152@125→960@150→823@175→720@200 (DPR2); это не DPR‑имитация и не подмена viewport. Text‑only200 (`root font-size:32px`) проверяется отдельно по заданию.
- `file://` в Edge не отдаёт resource entries (0); размеры считаются по файловой системе, Navigation Timing/локален. Performance — единичный headless‑замер, не Lighthouse/оценка для всех устройств.
- Блокировка локальных шрифтов: `document.fonts` statuses `error`, применяется системный fallback; контент/изображения читаемы, горизонтального overflow нет. Это намеренная деградация, не дефект.
- Touch/мобильная клавиатура и реальный скринридер — ручная приёмка пользователя; уже подтверждённые ручные приёмки: UI Kit9/9,5.7 8/8,5.8 10/10. Финальная приёмка5.9 ожидается.
- Открытые U‑данные/права/SEO/публикация перечислены в ACCEPTANCE; они не тестировались как предоставленные и не маскируются тестами заглушек. Внешние9 PNG/демо‑TXT/реестр/матрица/машинный отчёт перечислены в `README-5.9.md` QA‑папки.
