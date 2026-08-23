# Аудит UI-системы Oleg's QoL

Дата аудита: 2026-08-22.  Это исследовательский снимок текущего исходного
кода; production-код, локализации и content packs не менялись.

## Вывод

**Рекомендация: вариант B — небольшой общий presentation-набор, а не
универсальная UI-система.**

В модуле уже есть один подключаемый stylesheet (`styles/olegs-qol.css`),
однако интерфейсы отличаются не только данными, но и моделью взаимодействия:
таблица журнала, выбор быстрого урона, список боевых действий, инъекция в
sheet и chat-card не являются экземплярами одной формы. Общими являются
локальные визуальные примитивы и несколько безопасных HTML-оболочек. Общий
view model, action registry или Application shell на весь модуль сейчас
привнёс бы связь между несвязанными механиками и не сократил бы существенный
объём кода.

Главные причины:

1. Только три поверхности используют Application V2; две крупные тетради и
   settings по-прежнему являются стабильными `FormApplication`/Application V1.
2. Runesmith действительно имеет повторяемую presentation-структуру: в
   исходниках 45 ссылок на card-класс `olegs-qol-esvadir-invocation` и 24 на
   стек действий `olegs-qol-esvadir-actions`. Это локальный, зрелый кластер,
   а не паттерн всего модуля.
3. Quick Damage, Skill Notebook и Combat Actions имеют собственные
   семантически важные состояния (компоненты урона, матрица рангов, MAP),
   поэтому одинаковая кнопка не означает одинаковый handler или view model.
4. CSS уже в основном scoped через `olegs-qol-*`; наибольшая отдача будет от
   устранения точечных дрейфов и от общих layout-primitives, не от нового
   фреймворка.
5. Большая часть небольших диалогов — короткие механические подтверждения:
   унификация их исполнения создаст риск в authority/cleanup flow при малой
   визуальной выгоде.

## Метод и границы

Проверены шаблоны `templates/`, Application-классы, инъекция sheet, все
создания `Dialog`/`DialogV2`, Runesmith chat-card-разметка и единственный
модульный stylesheet. Под «повторением» ниже понимается совпадение
разметки/поведения, а не только одинаковый цвет Foundry-кнопки. Аудит не
выполнял live-рендер в Foundry и не утверждает, что CSS-кандидаты недостижимы:
это список для последующей проверки DOM/поиска call sites.

## Inventory UI-поверхностей

| Поверхность | Реализация и тип | Шаблон/CSS/помощники | Изоляция и риск общего слоя |
| --- | --- | --- | --- |
| Runic Entry в sheet | Инъекция в PF2e character sheet; Handlebars partial `templates/runesmith/runic-entry.hbs` | `buildRunicEntryViewModel`, `RunicEntryActionRegistry`, `RunicEntryController`, `styles/olegs-qol.css` около `2039` | Presentation отделена лучше всего: view model не содержит DOM, registry хранит routing. Но action handlers запускают Etch/Trace/Invoke и authority; переносить их в общий слой нельзя. Риск общего **рендера** средний, общего **исполнения** высокий. |
| Manage Repertoire | `RunesmithRepertoireApplication`, `HandlebarsApplicationMixin(ApplicationV2)` (`scripts/runesmith/repertoire-app.mjs:285`) | `templates/runesmith/repertoire.hbs`, локальные фильтры/selection limit, `olegs-qol-runesmith-repertoire__*` | Хорошо изолированы фильтрация и выбор, но лимит и сохранение — Runesmith state. Можно разделить только layout/контролы; риск средний. |
| Etch / Trace / passive configuration | Несколько Application V1 `Dialog` с DOM-рендером (`scripts/runesmith/etched-runes.mjs:527,752,1456,1512,1830`) | `olegs-qol-etch__*`, `getApplicationElement`, `escapeHtml`, профиль цели и lifecycle helpers | Диалог — часть многошагового механического flow (цель, applicationId, Effect). Сохранять самостоятельным; общий только CSS choice-row/submit при доказанной идентичности. Высокий риск переноса логики. |
| Runesmith invocation/reminder cards | ChatMessage HTML + делегированные render hooks (`scripts/olegs-qol.mjs:6556–8857`, `scripts/runesmith/xinsala-region.mjs:200`) | `olegs-qol-esvadir-invocation`, `olegs-qol-esvadir-actions`, rune-specific `data-*`; `bindEsvadirChatActions` | Структура card и вертикальный action stack общие, но payload, PF2e rolls и consumption различны. Безопасен presentation-builder; общий action handler — высокий риск. |
| Quick Damage | `QuickDamageApplication`, `HandlebarsApplicationMixin(ApplicationV2)` (`scripts/quick-damage/quick-damage-app.mjs:67`) | `templates/quick-damage.hbs`, локальное component state, `olegs-qol-quick-damage__*` | Самостоятельное состояние трёх component-ов, инкремент/декремент и PF2e `DamageRoll`. Визуально это selectable-button group, но не Runesmith action list. Оставить автономным; риск средний даже для rendering helper. |
| Combat Actions | `DialogV2`, создаёт и обновляет DOM в `openCombatActions` (`scripts/olegs-qol.mjs:13612–14132`) | `olegs-qol.combat-actions` и `combat-actions__*`, локальный `rowsHtml` | V2 shell современный, но rows связаны с PF2e actions, variants и MAP. Отделять можно только dialog sizing/layout; action-list abstraction не оправдана. Высокий риск общего renderer. |
| Skill Notebook | `SkillNotebookApplication extends FormApplicationBase` (`scripts/olegs-qol.mjs:10893`) | общий `templates/skill-notebook.hbs`, `olegs-qol-skill-notebook*` | Таблица, debounce save, Lore CRUD. Шаблон общ с Automated, но поведение отличается; общий layout уже реализован корректно. Не мигрировать ради V2. |
| Skill Notebook Automated | `SkillNotebookAutomatedApplication extends FormApplicationBase` (`scripts/olegs-qol.mjs:11938`) | тот же шаблон, modifier-слои `skill-notebook-automated-window` | Делит markup с обычной тетрадью, но управляет PF2e ranks, revision/dirty/reset. Сохранять независимый controller; риск общего механического helper высокий. |
| Settings | `OlegsQolSettings extends FormApplicationBase` (`scripts/olegs-qol.mjs:13249`) | `templates/settings.hbs`, `olegs-qol-settings*` | Типичная статическая form surface. Может стать ранним потребителем только нейтральных section/layout classes; миграция V2 не нужна. |
| Automation/confirmation dialogs | 21 непосредственное создание `Dialog`/`DialogClass` плюс `Dialog.confirm`: Combat-end, удаление Runic Entry/Lore, Ichelsu, Kojastri/Ti, Guiding Shot, Shared Stratagem, Telekinetic, Whispers, Bloodspray и др. | Локализованный HTML в `scripts/olegs-qol.mjs`, отдельные scopes: `bloodspray-dialog`, `shared-stratagem-dialog`, `strategic-assessment-dialog`, `telekinetic-maneuver-action-dialog` | Повторяется promise/settle-каркас, но содержание и последствия различны. Стандартизировать можно лишь opt-in confirm helper; не объединять callbacks или authority. |
| Другие chat notices | Bloodspray, Whispers, Oracular Warning, Guiding Shot и feature-specific ChatMessage разметка | ранние блоки `olegs-qol.css` и feature code в `scripts/olegs-qol.mjs` | В основном текстовые сообщения, а не интерактивные cards. Общая chat-card action система им не требуется. |

## Повторяющиеся паттерны

| Паттерн | Где и масштаб | Совпадает | Безопасное вынесение |
| --- | --- | --- | --- |
| Вертикальные full-width действия | Runesmith invocation cards, reminders и repertoire-specific actions; базовые правила около `styles/olegs-qol.css:1890–1958` | И разметка `<div> + <button>`, и UX (одна кнопка в строке) | Да, **внутри Runesmith**: `runesmith-action-stack`/`runesmith-action` без изменения `data-*` и handler-ов. Не навязывать Quick Damage/Combat Actions. |
| Компактная синяя action-кнопка | Runic Entry (`.blue` + `__row-action`), invocation card (`.blue` + `__esvadir-action`) | Цвет/базовый Foundry class совпадают, размеры и назначение различаются | Только переменные размеров или scoped modifier. Не вводить модульную «primary button»: Quick Damage использует иной accent, опасные/confirm-кнопки тоже иные. |
| Section heading и panel border | Repertoire group, Runic Entry shell, Settings, Quick Damage type group | Общи ритм/граница, но typography и контраст намеренно разные | Да, нейтральные `ui-section`/`ui-section-heading` как opt-in CSS, с сохранением локальных modifiers. Используют Manage Repertoire, Runic Entry и Settings; риск низкий. |
| Выбираемый control | Quick Damage dice/type, Manage Repertoire checkbox/locked selection, Etch radio choices, Combat tabs | Только состояние `selected/active`; структура разная (button, checkbox, radio, tab) | Нет общего JS. Возможен общий focus-ring token, но не общий selectable component. |
| Badge/status/warning | Repertoire over-limit/lock, Runic Entry status/attention, Etch unavailable, notebook explicit rank | Семантика и severity отличаются | Общие цветовые custom properties допустимы; общий компонент сейчас не даёт выгоды. |
| Scrollable region | Skill Notebook table, Manage Repertoire list, Quick Damage window скрывает горизонтальный overflow | Общая только задача overflow; оси, sticky header и высота разные | Маленькая scoped layout utility возможна, но это не приоритет: Skill Notebook имеет специальный sticky-grid. |
| Responsive layout | Quick Damage flex-wrap, Combat Actions mobile MAP, Repertoire `540/640px`, Etch `540px`, Runic Entry container queries | Поведение зависит от поверхности | Не объединять media queries: container queries у sheet и viewport media у dialog решают разные задачи. |
| Confirmation UI | отдельные Dialog V1 с yes/no или выбором | Общи title/content/buttons и защита от double settle | Один узкий helper может убрать promise boilerplate; callbacks, labels, defaults и authority остаются у feature. Средний риск. |

## CSS-аудит

### Что работает хорошо

- `module.json` подключает ровно один stylesheet, а большинство новых
  selectors namespaced (`olegs-qol-*`) и BEM-подобны. Это уже является
  полезным фундаментом варианта B.
- Runesmith использует container queries для sheet-injection и viewport media
  queries для отдельных окон; это корректнее, чем один глобальный breakpoint.
- Quick Damage локализует accent в CSS custom property, а Skill Notebook
  обособляет Automated overrides через `skill-notebook-automated-window`.
- Chat actions уже следуют обязательной вертикальной раскладке: базовый grid
  имеет одну колонку и action занимает полную ширину.

### Наблюдения и риски

1. **Runic Entry CSS имеет перекрывающиеся поколения правил.** Базовые
   `__rune-row/__rune-main/__row-actions` определены до Repertoire и вновь
   около `2027`, затем основной shell переопределяет структуру начиная с
   `2039`. Это не доказательство мёртвого CSS: старые классы могут быть нужны
   альтернативной sheet-разметке. Но это главный cleanup-кандидат для
   reachability-аудита и visual regression, а не повод удалить правила сейчас.
2. **`combat-actions__*` не namespaced сами по себе.** Корневой `.olegs-qol`
   присутствует в markup, но многие правила (`.combat-actions__actor`,
   `.combat-actions__tab` и т.п.) селектируются глобально. Вероятность
   коллизии невысока, но это единственный заметный scope leak; при касании
   следует префиксовать их корнем в том же изменении с live проверкой.
3. **Название `olegs-qol-esvadir-*` стало общим Runesmith presentation API.**
   Оно используется Ranshu, Camonica, Oraloq, Atryl, Kojastri, Lyskel и многими
   другими рунами. Переименовывать сейчас рискованно; новые правила не должны
   множить имя Esvadir, а будущий alias/нейтральный Runesmith class стоит
   вводить только миграционно.
4. Диалоги полагаются на Foundry `.dialog-buttons` в
   `telekinetic-maneuver-action-dialog`; это оправданный узкий override, но
   не пригодный как глобальный dialog-button style.
5. Жёсткие цвета рангов Skill Notebook и акценты Quick Damage описывают
   доменную информацию. Их нельзя заменить единой «синей кнопкой» без потери
   смысла.

## JS/helper-аудит

### Имеющиеся хорошие границы

Runesmith уже отделяет presentation от маршрутизации:

- `buildRunicEntryViewModel` возвращает immutable snapshot без HTML, DOM и
  listeners (`scripts/runesmith/runic-entry-view-model.mjs`);
- `RunicEntryActionRegistry` выбирает registration по intent, а не по
  локализованному имени;
- `RunicEntryController` делегирует один click listener, кэширует description
  и управляет busy/disable;
- `RunicInteractionHost` является маленькой границей для direct/dialog/
  application/canvas/flow, а не вторым dispatcher механики.

Это полезно **потреблять внутри Runesmith**, но нельзя переносить как
обязательный контракт на Combat Actions или Notebook: у них отсутствует
множество поверхностей одного и того же действия и иной источник состояния.

### Кандидаты на малую, проверяемую дедупликацию

| Кандидат | Доказательство | Рекомендация и риск |
| --- | --- | --- |
| Нормализация application root | Почти одинаковый `getApplicationElement` есть в Quick Damage, Repertoire, Etched и основном модуле | Малый shared utility, принимающий `HTMLElement`, jQuery-like HTML и V2 `.element`. Мигрировать только с тестом V1/V2; риск низко-средний из-за различий входов. |
| HTML escaping | Почти одинаковый `escapeHtml` есть в Repertoire, Etched, passive effects, Xinsala и основном модуле | Не срочно. Единый pure helper снизит drift, но потребует безопасных import boundaries; риск низкий при отдельной задаче. |
| Двухкнопочное подтверждение | Повторяется `settled`/`finish`/`close` promise pattern у Ichelsu, Whispers, Telekinetic, Kojastri, Skill Notebook и feature dialogs | Только opt-in `confirmDialog({title, content, buttons, default})`; никаких generic callbacks, socket calls или notification policy. Средний риск. |
| Runesmith article/action markup | 45/24 ссылок на общие card/stack classes | Добавить локальный Runesmith `renderInvocationArticle` и `renderActionStack`, принимающие уже подготовленный escaped body/action HTML. Средний риск: оставить формулу, data-attributes, ChatMessage flags и handler-ы в конкретной руне. |

Не подходят для общего helper: `rowsHtml` Combat Actions (MAP и PF2e action
execution), Quick Damage component builder/roll formula, Notebook rank/save
logic, Etch/Trace lifecycle и любой код, который выбирает или потребляет
application/Effect.

## Application V1/V2

| Статус | Поверхности | Рекомендация |
| --- | --- | --- |
| Уже V2 | Quick Damage Application, Manage Repertoire Application, Combat Actions `DialogV2` | Для **новых автономных, resizable** окон выбирать V2 и сохранять собственный template/controller. Можно позднее вынести только V2 root normalization. |
| Стабильный V1 | Skill Notebook, Skill Notebook Automated, Settings | Не мигрировать ради единообразия. Миграция затронет `FormApplication` lifecycle, сохранение и доступность без доказанной UX-пользы. |
| Эфемерный V1 Dialog | confirmations, selectors, Etch/Trace configuration, automation prompts | Оставить Dialog V1, пока flow краткий. Выбор V2 для будущего диалога оправдан только при собственной persistent state/parts/resize, не потому что это «новый» код. |

## Минимальная общая архитектура

Ниже — предельный объём оправданного слоя. Он должен быть opt-in и не
владеть доменными данными, сетевыми операциями, PF2e roll или lifecycle.

| Компонент | Реальные потребители | Что заменяет | Польза / риск |
| --- | --- | --- | --- |
| `styles/ui-primitives.css` либо выделенный блок в существующем stylesheet: spacing, section/panel, focus-ring, neutral status variables | Runic Entry, Manage Repertoire, Settings; частично dialog content | Только повторяющиеся визуальные declarations, не feature classes | Меньше дрейфа и безопасный opt-in. Низкий риск при поочерёдной миграции. |
| Runesmith `action-stack` + `invocation-article` presentation helper | Все Runesmith invocation/reminder cards и shared card decoration | Повторяемую оболочку `<article>`, одну колонку и базовый action button markup | Сокращает самый доказанный объём дубликатов, не трогая механики. Средний риск; сначала одна руна и reminder. |
| `getApplicationElement` utility | Quick Damage, Repertoire, Etched, main module | Четыре варианта boundary conversion | Устраняет маленький drift. Низко-средний риск, требует V1/V2 runtime smoke. |
| Узкий confirm-dialog builder (позже, если останется повторение) | Простые yes/no confirmations: Whispers, Ichelsu, Runic Entry/Lore removal | Promise/close guard, не content и не callbacks | Меньше boilerplate, но не критично. Средний риск; не в первом изменении. |

Не предлагать: общий Application base class, module-wide action registry,
универсальный form renderer, общий state store, конвертацию V1 в V2, или
generic PF2e action/chat handler.

## Стоимость и порядок миграции

### Низкий риск

- Ввести нейтральные scoped CSS variables/layout-primitives без изменения
  существующих классов.
- Добавить отдельный pure `getApplicationElement` после V1/V2 smoke.
- Использовать новую section/focus primitive сначала в Settings или одном
  неинтерактивном блоке Manage Repertoire.

### Средний риск

- Ввести Runesmith-only article/action-stack renderer и мигрировать одну
  простую reminder-card, затем одну Save/Damage card.
- Вынести promise-shell для строго простых confirmation dialogs после
  тестов default/close/double-click behavior.
- Перевести локальные Runesmith `esvadir` presentation aliases на нейтральное
  имя постепенно, сохраняя исходные classes в переходный период.

### Высокий риск — исключить из первой волны

- Массовая миграция `FormApplication`/Dialog V1 в V2.
- Перенос Etch/Trace, invocation consumption, SocketLib/authority или
  Effect cleanup за новую UI-абстракцию.
- Обобщение Combat Actions / Quick Damage / Notebook action handlers.
- Изменение chat-card `data-*`, ChatMessage flags или порядка roll/consume.

## Что сознательно оставить независимым

- **Quick Damage:** видимые selectable dice/type controls — часть локального
  редактирования формулы, а не общий набор action buttons.
- **Combat Actions:** tab/list/MAP создаются из PF2e action data и должны
  остаться в одном feature controller.
- **Skill Notebook и Automated:** общий шаблон уже даёт нужную унификацию;
  различия autosave/автоматизации важнее общего controller.
- **Etch/Trace:** presentation можно слегка подчистить, но multi-step UI
  остаётся рядом с validation, application state и authority boundary.
- **Feature dialogs и non-Runesmith chat notices:** использовать native
  Foundry Dialog/ChatMessage, пока нет подтверждённого одинакового flow.

## Staged plan

1. **Foundation.** Зафиксировать соглашение: все новые selectors namespaced,
   новые повторяемые значения — через scoped custom properties; добавить
   только нейтральные CSS primitives и V1/V2 root utility. Без миграции
   существующих механик.
2. **PoC на 1–2 простых потребителях.** Применить section/focus primitive к
   Settings и одному статическому блоку Manage Repertoire; отдельно применить
   Runesmith action-stack к одной reminder-card. Проверить keyboard focus,
   narrow window и chat click outcome.
3. **Оценка.** Сравнить фактически удалённые visual declarations и новые
   imports с числом variants. Если shared code начинает принимать rune/actor/
   authority state, остановить расширение.
4. **Только затем.** Мигрировать следующие Runesmith cards малыми группами;
   confirmation helper — отдельной задачей. Остальные поверхности остаются
   feature-owned до появления повторяемого доказательства.

## Cleanup-кандидаты для Post-Runesmith cleanup

Это не задачи текущего изменения и не доказательства удаления.

1. Проверить достижимость и каскад двух наборов ранних Runic Entry rules
   против shell-правил (`styles/olegs-qol.css` около `863`, `1671–2032` и
   `2039+`). Вероятен historical overlap.
2. Проверить, нужны ли глобально заданные `.combat-actions__*`; если нет,
   сделать их root-scoped в отдельной visual-regression задаче.
3. Зафиксировать `olegs-qol-esvadir-*` как устаревающий presentation alias:
   имя уже обслуживает весь Runesmith и вводит неверную ownership-семантику
   для будущего кода.
4. Инвентаризовать одинаковые `escapeHtml`, `localize` и
   `getApplicationElement` в подмодулях. Объединять только pure/UI-boundary
   helpers, не импортировать `scripts/olegs-qol.mjs` как library.
5. Для строковой chat-card HTML выделить список входов, которые уже escaped,
   и покрыть его тестом/ревью при будущей миграции: механическая обработка
   `data-*` должна остаться неизменной.
