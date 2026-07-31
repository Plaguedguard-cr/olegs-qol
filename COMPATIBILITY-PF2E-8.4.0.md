# Аудит совместимости Oleg's QoL 0.0.39 с Foundry VTT 14 и PF2e 8.4.0

Дата аудита: 2026-07-31  
Режим: первый этап, только статический аудит; исправления не вносились.  
Целевая среда: Foundry VTT 14 build 364, PF2e 8.4.0.

## Область проверки и ограничения

- Проанализированы `scripts/olegs-qol.mjs`, `module.json`, обе локализации, шаблоны, стили, исходные NeDB compendium-файлы и созданные Foundry LevelDB-каталоги.
- Фактическая версия Foundry подтверждена последним серверным журналом: `A:/Program Files/FoundryVTT-R/Logs/debug.2026-07-31.log` сообщает `Version 14 Build 364`.
- Фактическая установленная версия системы подтверждена `Data/systems/pf2e/system.json`: `8.4.0`; её собранный код и pack-данные проверялись непосредственно в `Data/systems/pf2e/pf2e.mjs` и `Data/systems/pf2e/packs`.
- Локального git-checkout исходников PF2e 8.3.0 нет, поэтому полный локальный `git diff 8.3.0...8.4.0` выполнить нельзя. Использованы локальный `CHANGELOG.md` 8.4.0, фактический bundle/pack 8.4.0 и официальный [релиз PF2e 8.4.0](https://github.com/foundryvtt/pf2e/releases/tag/pf2e-8.4.0). Где вывод основан на сопоставлении, а не на живом тесте, это отмечено.
- Мир Foundry не запускался в рамках аудита. Никакие результаты ниже не являются подтверждением живого теста в Foundry 14/PF2e 8.4.0.
- Исходный код, `module.json`, локализации, compendium-файлы и версия `0.0.39` не изменялись. Создан только этот отчёт.
- Имеющееся до аудита удаление `Combat Actions.txt` не относится к аудиту и не изменялось.

## 1. Полный инвентарь функций модуля

### 1.1. Загрузка, настройки, API и инфраструктура

| Функция | Реализация | Хранилище/побочные эффекты | Точки интеграции |
|---|---|---|---|
| Выбор языка RU/EN | `scripts/olegs-qol.mjs:219-339`, setting `language` | client setting, требуется reload | `fetch()` собственных JSON, `preCreateChatMessage` ставит язык сообщения |
| Shared Stratagem auto toggle | setting `automaticSharedStratagem` | client, default `true` | обработчик Strike-сообщений |
| Strategic Assessment toggle | setting `strategicAssessmentEnabled` | world, default `true` | GM-only пассивный обработчик Strike |
| Dev mode | hidden settings `debug`, `bloodsprayTriggerMode`; restricted settings menu | world | legacy `FormApplication`, фильтрация SettingsConfig |
| Публичный module API | `scripts/olegs-qol.mjs:3254-3271` | `game.modules.get("olegs-qol").api` | 12 команд: Bloodspray, Whispers, Oracular, Guiding Shot, Combat Actions, два Notebook, Telekinetic handlers, localization |
| Socket RPC | `scripts/olegs-qol.mjs:10449-10596` | `module.olegs-qol`, request/response cache и TTL там, где предусмотрено | единственный listener в `ready`; исполняет только текущий `game.users.activeGM` |
| Hook registration | `scripts/olegs-qol.mjs:3099-3244` | 26 `Hooks.on` внутри одного `Hooks.once("init")` | chat, Actor/Item embedded docs, Combat, canvas |
| Автовосстановление compendium-документов | `scripts/olegs-qol.mjs:10605-10769`, `12018-12086` | добавляет только отсутствующие документы в module packs | не обновляет существующие документы, временно снимает lock |
| Очистка legacy world-макросов | `scripts/olegs-qol.mjs:10771-10790`, `12088-12114` | удаляет только распознанные старые автоматически созданные макросы | новые world macros не создаются |
| Проверка трёх натуральных 1 подряд | `scripts/olegs-qol.mjs:6885-6975` | in-memory streak по user; публичный ChatMessage после третьей 1 | active GM, `message.isCheckRoll`, фактически применённый d20 |

Зарегистрированные hooks:

- `renderSettingsConfig`, `preCreateChatMessage`, `preUpdateActor`;
- шесть обработчиков `createChatMessage`: Telekinetic Maneuver, Guiding Shot, Shared Stratagem, Strategic Assessment, серия натуральных 1, Bloodspray Curse;
- `createItem` для Bloodspray template, Guiding Shot, Shared Stratagem и Automated Lore;
- `updateItem`/`deleteItem` для Automated Lore; `deleteItem` также для временного condition tracker, Guiding Shot и Shared Stratagem;
- `updateCombat`, `deleteCombatant`, `deleteCombat` для Guiding Shot и Shared Stratagem;
- два независимых `updateActor` для обычного и Automated Notebook;
- два независимых `canvasReady` для восстановления Guiding Shot и Shared Stratagem registries.

### 1.2. Bloodspray Curse

- Ручной fallback Effect в `Oleg's QoL Effects`: перенос на актёра открывает неизменённый диалог выбора степени успеха и ранга; отмена удаляет только незавершённую копию.
- Автоматическая привязка только к карточке конкретного cast: регистрирует `spell-cast`, сопоставляет save по `flags.pf2e.origin.messageId`, caster/item/slug/rank и target references, имеет pending/processing/processed guards.
- Результаты save: critical success — без эффекта; success — обычная версия; failure/critical failure — persistent bleed.
- Rank берётся из cast message; шкала 4–5 `2d6`, 6–7 `3d6`, 8–9 `4d6`, 10 `5d6`.
- Триггер урона оборачивает штатный `ActorPF2e#applyDamage`, анализирует `DamageRoll.instances`, учитывает фактический `options.damageTaken` после IWR/hardness/shield, только Strike piercing/slashing не меньше порога, игнорирует persistent и собственный extra damage.
- Режим срабатывания: один раз за раунд либо всегда; extra damage применяется через исходный `applyDamage`, чтобы не рекурсировать.
- Имеются API диагностики, ручного создания/настройки/удаления и сохранён ручной compendium fallback.

### 1.3. Telekinetic Maneuver

- Запускается от созданной кнопкой Cast spell-card, а не от отдельного macro.
- Требует ровно один controlled caster token и одну target; проверяет права на caster.
- Получает `spell.spellcasting.statistic` либо entry по `flags.pf2e.casting.id`.
- Сначала выбирается MAP 0/1/2, затем Disarm, Shove, Reposition или Trip.
- Вызывает modern `game.pf2e.actions.get(slug).use` со spell attack statistic; временно подставляет statistic в `actor.skills[slug]` для action-helper.
- Reposition ничего автоматически не применяет; перемещение Shove остаётся ручным.
- Trip critical success наносит `1d6` bludgeoning штатным DamageRoll/applyDamage и применяет Prone; прочие outcome-эффекты соответствуют текущей таблице реализации.
- Проверяет подготовленные PF2e immunities перед Prone/Off-Guard; для Disarm success ищет штатный effect, иначе создаёт reminder.
- В 8.4 подтверждён штатный `Compendium.pf2e.other-effects.Item.PuDS0DEq0CnaSIFV`, name `Effect: Disarm (Success)`, slug `effect-disarm-success`; module slug fallback его находит. Effect содержит ChoiceSet оружия и EphemeralEffect бонуса к следующему Disarm, поэтому ручной тест GM prompt обязателен.
- Изменения на чужой цели делегируются активному GM через socket, но текущий GM endpoint не подтверждает исходный roll — это отдельный дефект в разделе 4.

### 1.4. Whispers of Weakness, Oracular Warning и Cursebound

Whispers of Weakness:

- Compendium macro вызывает module API; проверяются один caster, одна target, владение, feat, Cursebound cap и 60 feet.
- Active GM читает подготовленные weaknesses/saves цели, создаёт персональный суточный immunity Effect и возвращает только типы weaknesses и имя одного lowest save, без чисел.
- На caster копируется штатный `Effect: Whispers of Weakness`; TokenMark привязывает выбранную target, Cursebound увеличивается транзакционно; при ошибке выполняется rollback.
- Уведомления, chat и immunity description не используют имя цели; отдельного notification об успешном применении нет.

Oracular Warning:

- Проверяет один controlled token, владение и feat; Cursebound cap: 2 на уровнях 1–10, 3 на 11–16, 4 на 17+.
- Клиент отбирает caster и видимые Alliance: Party tokens в пределах 20 feet, проверяя стены доступными Foundry collision APIs; Opposition не включается.
- Active GM повторно проверяет source permission/feat/cap и party alliance, копирует штатный Effect всем уникальным actors и повышает Cursebound.
- В текущем GM endpoint не повторяются range/wall/hidden checks и при клонировании штатного effect не заполняется PF2e `system.context.origin`; оба пункта требуют исправления.

Cursebound:

- Ищется по slug/name в `pf2e.conditionitems`/`pf2e.feat-effects` и на actor.
- Поддерживает condition value (`system.value.value`) и effect badge fallback; создаёт condition со значением 1 либо повышает существующее; rollback возвращает прежнее значение.
- В установленном PF2e 8.4.0 подтверждён condition `cursebound`, valued `system.value.value`, UUID `Compendium.pf2e.conditionitems.Item.zXZjC8HLaRoLR17U`.

### 1.5. Guiding Shot

- Macro требует owned character с feat, активный combat и текущий ход.
- Фильтрует подготовленные `actor.system.actions`: только ready/canAttack ranged weapon Strike, не unarmed и не thrown-melee; предлагает Strike и MAP variant.
- Roll получает уникальный roll option; active GM повторно проверяет message author, context origin/target, option, outcome, combatant/round/turn и feat.
- На target создаётся module Effect с `EphemeralEffect(affects: origin)` и badge +1/+2; bonus effect — circumstance FlatModifier к attack-roll.
- Бонус доступен следующему подходящему атакующему, но не source, расходуется по подтверждённому attack message и удаляется в начале следующего хода source.
- Registries восстанавливаются на `canvasReady`; есть очистка при удалении effect/combatant/combat.

### 1.6. Shared Stratagem

- Пассивно слушает успешный Strike с Devising a Stratagem; client setting может отключить только новое применение, не consumption.
- Проверяет feat, текущий ход и выбирает союзника из `sourceActor.parties`.
- Active GM повторно валидирует roll, combat, source, target и ally; создаёт на target Effect, дающий AC −2/Off-Guard только для actor signature выбранного ally.
- Effect расходуется первым подтверждённым attack выбранного ally по конкретной target и истекает в начале следующего хода source.
- Guards, registries, consumption и combat cleanup отдельны от Strategic Assessment.
- В PF2e 8.4.0 новый Devise a Stratagem больше не создаёт требуемую module-кодом selected substitution, поэтому новое применение фактически не запускается.

### 1.7. Strategic Assessment

- Пассивная автоматизация без macro; world setting; guards полностью отдельны от Shared Stratagem.
- После успешного DAS Strike только active GM получает окно с четырьмя категориями: maximum weakness, maximum resistance, lowest save, одна immunity.
- GM видит target name и численные значения; player их не получает через socket/chat.
- Random среди отмеченных категорий публикует ровно один label result без target name и числового значения; manual/cancel/close/Escape ничего не публикуют.
- Суточный immunity Effect создаётся программно на target и ключуется `sourceActorUuid + targetTokenUuid`; token icon скрыт, asset `assets/strategic-assessment-immunity.svg`.
- `targetTokenUuid` стабилен только пока существует тот же TokenDocument. Перемещение путём удаления/пересоздания или копирование в другую сцену даёт новый UUID и, следовательно, намеренно новую пару immunity; старый effect остаётся на actor с UUID старого token. Автоматической очистки такого stale token reference нет. Это согласуется с требованием различать разные tokens одного linked actor, но сценарии scene transfer/delete/recreate нужно подтвердить вручную.
- При нескольких GM socket принимает только `game.users.activeGM`; при отсутствии active GM trigger выдаёт `gmRequired` и не создаёт immunity/dialog. Failover и отсутствие двойного окна требуют живой проверки.
- Из-за общей функции распознавания DAS также не запускается на нормальном 8.4 Strike.

### 1.8. Combat Actions и Dirty Trick

- DialogV2 для одного owned creature; две вкладки, показывает подготовленные modifiers.
- Через PF2e action registry запускаются Create a Diversion (3 variants), Demoralize, Feint, Seek, Disarm, Grapple, Reposition, Shove, Trip, Tumble Through, Escape, Hide и Sneak; Bon Mot появляется только при feat.
- Для actions с trait `attack` предлагает MAP 0/1/2; legacy function fallback сохранён.
- Dirty Trick появляется только при feat, использует Thievery против Reflex DC, reach/free-hand/rank checks и штатный statistic roll.
- Active GM валидирует message id/author/context/action/origin/target/traits/MAP/outcome/TTL. Outcomes: critical success — Clumsy 1, success — временный Clumsy 1 до следующего хода target, failure — ничего, critical failure — Prone source.
- Временный Clumsy реализован Effect + GrantItem condition с `onDeleteActions: grantee/granter cascade`; UUID Clumsy подтверждён в системном pack.
- В 8.4 bundle подтверждён action roll option `action:bon-mot`; в фактическом feats LevelDB присутствуют `Bon Mot` и `Dirty Trick` (Dirty Trick UUID `Compendium.pf2e.feats-srd.Item.5eNKs6738aykAhK2`). Их ожидаемые slugs `bon-mot`/`dirty-trick` совпадают с module lookups, но из-за сжатия LevelDB clean JSON slug Dirty Trick статически не извлечён — окончательная проверка выполняется через `game.packs.get("pf2e.feats-srd").getIndex({fields:["system.slug"]})` в живом мире.

### 1.9. Skill Notebook

- Только owned character, один controlled token; legacy FormApplication через `foundry.appv1.api.FormApplication`.
- Данные отдельно в `flags.olegs-qol.skillNotebook`: ranks по уровням, произвольные Lore rows со стабильным module ID, notes.
- Никаких записей в PF2e skills/Lore Items; изменение actor level только перерисовывает открытое окно.
- Debounced save, flush при закрытии, подтверждение удаления непустого Lore.

### 1.10. Skill Notebook Automated

- Отдельные данные `flags.olegs-qol.skillNotebookAutomated`; обычный Notebook не используется и не изменяется.
- Explicit rank-change points с inheritance; до первой точки Untrained; explicit Untrained хранится как реальная точка; ограничений классовых уровней нет.
- Источники PF2e: `actor.system.skills.<long-name>.rank`, `actor.skills`, Lore Item `system.proficient.value`, raw actor `_source` при reset verification.
- Редактирование истории синхронизирует effective rank текущего уровня в character sheet; прямое внешнее изменение sheet записывается как change point текущего уровня даже при закрытом окне.
- Notebook→actor и hook→Notebook циклы разделены update options/queues.
- Lore связан по `itemId`/`itemUuid`, создаётся/переименовывается/обновляется через embedded Item APIs; create/update/delete hooks поддерживают связь.
- Reset очищает вручную записанную progression и ranks, но не удаляет feats, Rule Elements, Lore Items, имена или notes; автоматически granted prepared ranks допускаются и не считаются ошибкой reset.

### 1.11. Compendiums, templates, assets и localization

- Единственная верхняя папка `Oleg's QoL` содержит `Oleg's QoL Effects` и `Oleg's QoL Macros`; структура `module.json` корректна.
- Macros pack: Whispers of Weakness, Oracular Warning, Guiding Shot, Skill Notebook, Skill Notebook Automated, Combat Actions. Все шесть — тонкие вызовы module API; Telekinetic, Shared Stratagem и Strategic Assessment macro не имеют.
- Effects pack: ручной Bloodspray fallback, Guiding Shot, Guiding Shot Attack Bonus, Shared Stratagem.
- `ensure*Compendium` создаёт отсутствующие документы, но намеренно не перезаписывает существующие, что сохраняет мир, но требует проверки старых копий после обновления module data.
- `lang/ru.json` и `lang/en.json` имеют по 323 leaf keys; отсутствующих ключей с любой стороны нет.
- UI использует `templates/skill-notebook.hbs`, `templates/settings.hbs`, `styles/olegs-qol.css` и module SVG icons.
- Найден один явно пользовательский hardcoded русский ChatMessage для трёх natural 1 (`scripts/olegs-qol.mjs:132,6926-6933`) и hardcoded English action/statistic labels в Combat Actions; одного совпадения ключей недостаточно для полной двуязычности.

## 2. Изменения PF2e 8.4.0, относящиеся к модулю

### 2.1. Devise a Stratagem — подтверждённая несовместимость

Локальный PF2e `CHANGELOG.md:44` сообщает обновление Devise a Stratagem по errata. Фактический 8.4 bundle (`pf2e.mjs:9605-9730`) и action pack теперь используют:

- toggleable `RollOption` `target:mark:devise-a-stratagem`;
- `FlatModifier` типа `ability`, который заменяет ability на Intelligence для допустимого investigator Strike;
- Shared Stratagem Note, предикат которого основан только на target mark и outcome.

В action rules больше нет `SubstituteRoll` Devise a Stratagem. При обычном 8.4 Strike `flags.pf2e.context.substitutions` поэтому не содержит selected substitution со slug `devise-a-stratagem`.

Модуль в `didUseDeviseAStratagem()` (`scripts/olegs-qol.mjs:5857-5873`) требует одновременно target mark и selected substitution. Эту функцию используют Shared Stratagem и Strategic Assessment как на клиенте, так и при GM revalidation (`5716`, `5928`, `6141`, `7263`). Следствие: обе автоматизации отбрасывают валидный 8.4 DAS Strike до открытия UI/создания effect.

Это вывод из фактических 8.4 rules и module predicate; живой Roll Inspector всё равно обязателен перед выбором минимального нового доказательства DAS.

### 2.2. ApplicationV2 conversions

PF2e 8.4.0 перевёл `AdjustmentDialog`, `CompendiumMigrationStatus`, `LootNPCsPopup`, `MigrationSummary`, `NPCSkillsEditor`, `SpellPreparationSheet` и `TrickMagicItemPopup` на ApplicationV2 (`CHANGELOG.md:12`).

- Модуль не наследуется от этих PF2e классов и не вызывает их private methods, поэтому прямой поломки нет.
- Combat Actions уже использует core DialogV2.
- Settings, оба Notebook и несколько dialogs используют `foundry.appv1.api.FormApplication/Dialog`. В Foundry 14 build 364 compatibility namespace присутствует, но это legacy surface и требует UI smoke test; PF2e-конверсия NPCSkillsEditor сама по себе Automated Notebook не меняет.

### 2.3. Embedded Item/Rule Element fix

PF2e 8.4 исправляет потерю `onDeleteActions` у ChoiceSet rules (`CHANGELOG.md:23`). Модуль напрямую не создаёт ChoiceSet, но использует `onDeleteActions` в GrantItem Dirty Trick. Регрессии из этого изменения не видно; тест удаления tracker/condition остаётся обязательным.

### 2.4. Проверенные фактические структуры 8.4.0

- `game.pf2e.actions` создаётся как `Collection`; modern actions `disarm`, `reposition`, `shove`, `trip` имеют `.use(options)` и возвращают массив `{ actor, message, outcome, roll }`.
- `multipleAttackPenalty` 0/1/2 преобразуется action framework в обычный MAP; текущая передача module корректна.
- Serialized Check context всё ещё содержит `type`, `action/identifier`, `origin`, `target`, `options`, `substitutions`, `outcome`, `dc`.
- Spell card всё ещё получает `flags.pf2e.casting.id` и `flags.pf2e.context.type = "spell-cast"`; spell item восстанавливается из `flags.pf2e.casting.embeddedSpell`/`flags.pf2e.origin`, cast rank — из origin.
- `ActorPF2e#applyDamage({ damage, token, item, rollOptions, skipIWR, shieldBlockRequest, breakdown, notes, outcome, final })` существует; actor update по-прежнему получает `options.damageTaken = totalApplied`.
- `DamageRoll` по-прежнему зарегистрирован в `CONFIG.Dice.rolls`; `game.pf2e.DamageRoll` не является гарантированным export, но module fallback через CONFIG на 8.4 находит класс.
- Character raw skill ranks остаются `system.skills.<long-name>.rank`; prepared `actor.skills` и Lore `system.proficient.value` существуют.
- Prepared IWR остаются в `actor.system.attributes.immunities/weaknesses/resistances`; `actor.saves.<save>.mod` существует.
- Actor `signature`, `parties`, contextual target marks, `EphemeralEffect`, `TokenMark`, `FlatModifier`, `RollOption`, `GrantItem` и effect `system.context.origin/target` присутствуют.
- Системные effects `effect-whispers-of-weakness`, `effect-oracular-warning` и valued condition `cursebound` найдены в фактических 8.4 packs.
- Штатный PF2e apply-effect path явно создаёт `system.context.origin` и `system.context.target`. Это важно для Oracular Warning, где module clone сейчас контекст не задаёт.

### 2.5. Что не удалось подтвердить диффом

- Полный source diff PF2e 8.3.0→8.4.0 не выполнен из-за отсутствия локального 8.3 checkout.
- Не подтверждены живые payload конкретного save, Strike и action message после всех Foundry hooks/modules; bundle показывает ожидаемую схему, но окончательно её подтверждает только Roll Inspector в мире.
- Не проверен результат штатных migrations на копии реального мира 8.3.0, включая module flags и существующие embedded Effects.

## 3. Результат по подсистемам

Статус «совместимо» здесь означает отсутствие найденного статического конфликта, а не выполненный live test.

| Подсистема | Статус | Основание |
|---|---|---|
| Foundry 14 build 364 bootstrap/hooks/settings/API | вероятно совместимо, нужен ручной тест | manifest допускает Foundry 14; hooks/core APIs существуют; AppV1 compatibility surface требует smoke test |
| `module.json` PF2e relationship | требует исправления после тестов | maximum/verified всё ещё `8.3.0`, поэтому 8.4 не объявлена совместимой |
| Packs/folders/bootstrap | вероятно совместимо, нужен ручной тест | logs ранее подтверждают подключение обоих packs; необходимо открыть их уже после запуска 8.4 |
| RU/EN key parity | совместимо | 323/323, расхождений ключей нет |
| Полная пользовательская локализация | требует исправления | публичная фраза natural-1 жёстко русская; часть Combat Actions labels жёстко английская |
| Bloodspray manual fallback | вероятно совместимо, нужен ручной тест | собственный module Effect; диалог и pack не менялись |
| Bloodspray automatic save | вероятно совместимо, нужен полный ручной тест | 8.4 spell/check flags найдены; в 8.3 было проверено, но 8.4 live test отсутствует |
| Bloodspray damage trigger | вероятно совместимо, нужен полный ручной тест | `applyDamage` signature и `options.damageTaken` подтверждены; monkeypatch/internal DamageRoll остаются высокорисковыми |
| Telekinetic Maneuver — нормальный UI путь | вероятно совместимо, нужен ручной тест | action `.use`, result shape, spell statistic и MAP подтверждены |
| Telekinetic Maneuver — authoritative mutation | требует исправления | GM доверяет `actionSlug/outcome/target` без rollMessage/castMessage revalidation |
| Whispers of Weakness — обычный UI/Effect | вероятно совместимо, нужен ручной тест | system effect/condition и prepared IWR/save существуют |
| Whispers of Weakness — hidden-data boundary | требует исправления, блокер | подделанный player socket может запросить hidden target UUID; GM не повторяет feat/cap/range/visibility и возвращает weakness/save |
| Oracular Warning — selection | вероятно совместимо, нужен ручной тест | distance/party/wall APIs существуют с fallback |
| Oracular Warning — effect mechanics/GM validation | требует исправления | отсутствует PF2e origin context; GM не повторяет range/walls/hidden recipient checks |
| Cursebound | вероятно совместимо, нужен ручной тест | 8.4 condition schema и slug подтверждены; caps — собственная логика module |
| Guiding Shot | вероятно совместимо, нужен ручной тест | prepared Strike, signatures, context и EphemeralEffect подтверждены; все surfaces внутренние |
| Shared Stratagem | требует исправления, 8.4 блокер | DAS detector требует удалённый из 8.4 selected substitution |
| Strategic Assessment | требует исправления, 8.4 блокер | тот же DAS detector; остальная GM-only/privacy логика статически разделена корректно |
| Strategic token UUID lifecycle | вероятно совместимо по заявленной token-specific семантике, нужен ручной тест | delete/recreate создаёт новый UUID и новую пару; старый immunity хранит stale UUID до expiry |
| Strategic multi-GM/no-GM | вероятно совместимо, нужен ручной тест | только active GM обслуживает socket; без active GM выдаётся отказ без mutation |
| Shared + Strategic independence | архитектурно совместимо, функционально заблокировано DAS | отдельные hooks, pending/processed guards и try/catch; после ремонта detector нужен совместный тест |
| Combat Actions standard actions | вероятно совместимо, нужен ручной тест | modern action registry/traits/use/MAP подтверждены |
| Dirty Trick | вероятно совместимо, нужен ручной тест | roll context и GM revalidation сильнее остальных socket paths; condition/GrantItem нужно проверить live |
| Skill Notebook manual | совместимо, нужен UI smoke test | module-only flags, не зависит от PF2e skill schema |
| Skill Notebook Automated | вероятно совместимо, нужен migration/manual test | 8.4 skill/Lore paths существуют, но используются prepared и private raw structures |
| Мир 8.3.0 → 8.4.0 | не удалось проверить | нужна копия реального мира и запуск штатной migration; статически module flag namespaces не конфликтуют |
| Серия трёх natural 1 | вероятно совместимо, нужна локализация | CheckRoll/dice structures существуют; состояние только in-memory и сбрасывается при reload |

Итог: модуль нельзя объявлять полностью совместимым с PF2e 8.4.0 до исправления блокеров и выполнения матрицы раздела 6.

## 4. Таблица проблем и минимальных будущих исправлений

Исправления ниже — рекомендации следующего этапа; в рамках аудита они не применялись.

| Severity | Функция | Файл и строки | Зависимость/причина | Наблюдаемый эффект | Минимальное будущее исправление |
|---|---|---|---|---|---|
| BLOCKER | Shared Stratagem + Strategic Assessment | `scripts/olegs-qol.mjs:116-119,5716,5857-5873,5928,6141,7263` | PF2e 8.4 DAS errata заменяет SubstituteRoll на target mark + Int ability FlatModifier | валидный успешный DAS Strike отвергается, обе автоматизации молчат | Версионно совместимо распознавать 8.4 DAS по фактическим 8.4 roll evidence; сохранить 8.3 fallback. Перед кодом снять Roll Inspector payload для допустимого/недопустимого оружия и обычного Strike |
| BLOCKER | Whispers hidden NPC data | `scripts/olegs-qol.mjs:9542-9760,9767-9866,10521-10525` | GM endpoint доверяет UUID player request и проверяет только source ownership | подделанный request может получить weakness types/lowest save скрытой или недоступной NPC target и создать immunity | На active GM повторить feat, Cursebound cap, same-scene, range и законность/видимость target до чтения IWR/saves; не возвращать данные при любой ошибке; добавить негативный socket test |
| HIGH | Oracular Warning origin | `scripts/olegs-qol.mjs:9231-9408,9423-9484` | штатный 8.4 Effect использует `@item.origin.level` и origin/granter roll options, а module clone оставляет `system.context` исходным `null` | Temp HP союзника может считаться от уровня получателя; Cursebound-зависимый initiative bonus может смотреть не на source Oracle | При клонировании задать штатный `system.context.origin` (source actor/token/feat/rollOptions), target и roll; сравнить source с PF2e apply-effect payload |
| HIGH | Oracular recipient authority | `scripts/olegs-qol.mjs:9098-9225,9231-9373` | range/walls/hidden фильтруются только на player client; GM проверяет scene и Party, но не расстояние/стены | подделанный request применяет эффект Party actors вне 20 feet/за стеной | Active GM должен заново вычислять recipients из source scene, alliance, 20 feet, hidden policy и line of effect; payload считать только предложением |
| HIGH | Telekinetic outcome authority | `scripts/olegs-qol.mjs:8116-8370,10489-10540` | socket payload не содержит cast/roll message id, TTL и доказательство outcome | владелец source actor может попросить GM применить произвольный Prone/Off-Guard/1d6 к любой resolvable target | Передавать cast message и action roll message IDs, timestamp; active GM повторно проверяет author, spell, statistic, action, origin, target и outcome. Для non-owned actor мутирует только active GM |
| MEDIUM | Multi-GM direct paths | `scripts/olegs-qol.mjs:8230-8238,9198-9207,9667-9680` | любой GM идёт по local branch, не обязательно `activeGM` | в multi-GM сессии неактивный GM может выполнить изменение параллельно active GM | Для authoritative операций использовать единый executor: active GM; local execution только если `game.users.activeGM === game.user` либо actor действительно owned и изменение локально допустимо |
| MEDIUM | Bloodspray monkeypatch | `scripts/olegs-qol.mjs:12331-12562,13123-13210` | undocumented `ActorPF2e#applyDamage`, DamageRoll instances/options и `preUpdateActor options.damageTaken` | любое будущее изменение PF2e может отключить триггер или неверно вычислить qualifying damage | В 8.4 код не менять без live regression; добавить feature detection/diagnostics и тесты всех IWR/shield/mixed/persistent путей. Не «упрощать» recognition без нового Foundry теста |
| MEDIUM | Guiding Shot internal strike/effect contract | `scripts/olegs-qol.mjs:4420-5665` | prepared `actor.system.actions`, `actor.signature`, message flags, EphemeralEffect alterations | тихая потеря bonus/consumption/expiry при изменении внутреннего PF2e contract | Снять 8.4 Roll Inspector/effect source в live test; затем при необходимости изолировать adapters, не менять tabletop semantics |
| MEDIUM | Shared Stratagem party/signature contract | `scripts/olegs-qol.mjs:6978-7833` | prepared `actor.parties`, Party members, actor signature, contextual roll options | неверный список союзников или Off-Guard не только выбранному ally | После DAS fix проверить две parties, unlinked token и two tokens same actor; при необходимости versioned adapter |
| MEDIUM | Automated Notebook raw schema | `scripts/olegs-qol.mjs:982-2970` | `_source.system.skills`, prepared `system.skills`, `actor.skills`, Lore `system.proficient.value` | migration/reset/sync может записать неверный rank или принять auto-grant за ошибку | Сначала выполнить migration/reset matrix на копии персонажа; любые изменения делать только в Automated namespace, сохранив loop guards и stable Lore IDs |
| MEDIUM | PF2e compatibility declaration | `module.json:19-28`, `scripts/olegs-qol.mjs:3286-3289` | maximum/verified и runtime warning жёстко 8.3.0 | 8.4 помечается неподтверждённой/несовместимой; console всегда предупреждает | Только после исправлений и полного теста обновить verified/maximum и version-aware warning; module version не менять без отдельного запроса |
| LOW | AppV1 compatibility layer | `scripts/olegs-qol.mjs:458-460,680,1726,3038` | Foundry 14 legacy AppV1 surface | сейчас доступно, но будущая версия может удалить; UI event semantics требуют smoke test | Для 8.4 достаточно теста; ApplicationV2 migration планировать отдельно, без смешивания с mechanics fix |
| LOW | Неполная localization | `scripts/olegs-qol.mjs:132,3330-3710,6926-6933`; `packs/effects.db` | hardcoded Russian/English user-facing strings вне parity-checked JSON | English client видит русскую фразу; Russian UI видит English action labels; manual effect description только RU | Перенести строки в одинаковые RU/EN keys и применять module localization; не переименовывать stable slugs/IDs |
| INFO | Pack source metadata | `packs/effects.db`, `packs/macros.db` | `_stats.systemVersion` отражает 8.3.0; manifest paths legacy `.db`, live LevelDB уже создавался Foundry | само по себе не ломает документы, но source/live copies могут расходиться | После тестов экспортировать/сверить оба live packs, не менять top-level folder и не удалять manual Bloodspray fallback |

## 5. Внутренние и недокументированные API

| Surface | Использование модулем | Статус в 8.4.0 | Риск |
|---|---|---|---|
| `game.pf2e.actions` Collection и `SingleCheckAction.use` | Combat Actions, Telekinetic | существует; options/results подтверждены bundle | средний: публично доступно, но не стабильный versioned API |
| Legacy `game.pf2e.actions.<function>` | fallback Combat Actions | функции всё ещё примешиваются к Collection | средний/высокий: compatibility surface может исчезнуть |
| Prepared `actor.system.actions` и Strike `.variants[].roll` | Guiding Shot, отображение unarmed modifier | существует | высокий: prepared transient data, не schema source |
| `actor.skills` и временная запись `actor.skills[spellStatisticSlug]` | Telekinetic action-helper | существует | высокий: мутируется prepared object вне официальной команды |
| `actor.signature` | Guiding Shot/Shared predicates | существует и вычисляется из UUID | высокий: internal implementation detail |
| `actor.parties`, `party.members` | Oracular/Shared ally detection | существует | высокий: prepared Party API без compatibility guarantee |
| `flags.pf2e.context` (`origin`, `target`, `options`, `substitutions`, `outcome`) | Bloodspray, Guiding, Shared, Strategic, Dirty Trick | serializer подтверждён | высокий: chat flag contract не заявлен как module API |
| `flags.pf2e.casting`, `flags.pf2e.origin.castRank/messageId/rollOptions` | Telekinetic и Bloodspray linkage | текущие spell cards поддерживают casting/origin | высокий: exact save linkage требует live payload |
| `ActorPF2e#applyDamage` + `options.damageTaken` | Bloodspray interception и Telekinetic damage | signature и update option подтверждены | критический: monkeypatch системного prototype |
| `DamageRoll.instances`, instance `type/persistent/total` | Bloodspray qualifying damage | существует | высокий: internal roll model |
| `CONFIG.Dice.rolls` поиск `DamageRoll` | Telekinetic Trip | работает в 8.4 | средний: fallback по имени класса |
| Prepared IWR и saves | Whispers/Strategic/condition immunity | структуры существуют | средний/высокий: presentation labels/custom entries могут меняться |
| `_source.system.skills`, prepared long-form skills, Lore `system.proficient.value` | Automated Notebook | существуют | высокий: raw/private + prepared data смешаны намеренно для sync/reset |
| PF2e Rule Elements `EphemeralEffect`, `TokenMark`, `FlatModifier`, `RollOption`, `GrantItem` | Guiding, Whispers, Shared, Dirty Trick | зарегистрированы | высокий: JSON fields/selectors/roll options являются PF2e-specific contract |
| Effect `system.context.origin/target` | штатные PF2e effects | существует; module корректно не задаёт его в Oracular | высокий и уже реализовавшийся дефект |
| PF2e pack IDs/names/slugs | поиск Cursebound/Whispers/Oracular/Disarm/conditions | фактические 8.4 docs найдены; поиск имеет slug/name fallback | средний: pack moves/data errata возможны |
| `CONFIG.Canvas.polygonBackends.sight.testCollision` и `canvas.walls.checkCollision` | Oracular line of effect | оба предусмотрены с fallback | средний: Foundry internal canvas surface |
| `foundry.appv1.api.FormApplication/Dialog` | Settings, Notebook, confirmation dialogs | присутствует в Foundry 14 | средний в перспективе, низкий для текущего build |
| `CompendiumCollection#getIndex({fields})`, embedded document CRUD, UUID APIs | packs/effects/conditions | официальные Foundry document APIs | низкий; PF2e item schema внутри них остаётся system-specific |

Основной архитектурный вывод: document CRUD, permissions, UUID resolution и core hooks используются разумно; самые хрупкие места — message flags, prepared actor data, Rule Element JSON и prototype wrapping. Все они должны иметь отдельные live regression cases.

## 6. Полная матрица ручных тестов в Foundry

Тестировать на копии мира, сначала с одним GM и одним player, затем с двумя GM. Для всех тестов сохранять console, Roll Inspector и экспорт затронутых embedded Items. Фиксировать отдельно результат на RU и EN client.

### 6.1. Предварительные условия и migration

- [ ] Сделать backup мира PF2e 8.3.0 до запуска 8.4.0.
- [ ] Зафиксировать `flags.olegs-qol.skillNotebook`, `flags.olegs-qol.skillNotebookAutomated`, все module Effects и compendium contents до migration.
- [ ] Запустить копию на Foundry 14 build 364 + PF2e 8.4.0; подтвердить завершение штатной migration без ошибок.
- [ ] Убедиться, что module активируется при текущем manifest relationship; записать warning/ошибку compatibility UI.
- [ ] Сравнить все module flags и embedded Items после migration; IDs/UUIDs/Lore links должны сохраниться.
- [ ] Проверить один linked и один unlinked token; разные tokens одного actor должны сохранять token-specific semantics там, где это требуется.
- [ ] Проверить active GM failover: отключить первого GM, назначить второго, повторить одну socket operation; mutation должна происходить ровно один раз.

### 6.2. Startup, packs, settings, API, hooks

- [ ] Оба packs подключаются; папка только `Oleg's QoL`, внутри ровно Effects и Macros.
- [ ] Effects содержит 4 ожидаемых документа, Macros — 6; недостающий документ восстанавливается, существующий пользовательски изменённый не перезаписывается.
- [ ] Ни при первом старте, ни при reload не создаётся world macro.
- [ ] Распознанный старый generated macro удаляется; пользовательский одноимённый macro с другим command сохраняется.
- [ ] Все 12 module API entries доступны после `ready`.
- [ ] Смена RU/EN после reload меняет module UI; все setting labels и notifications корректны.
- [ ] Dev menu видит только exact Gamemaster; Assistant/Player не видят и не могут открыть.
- [ ] `automaticSharedStratagem` client-specific; `strategicAssessmentEnabled` world-specific.
- [ ] После двух reload/canvasReady каждое событие обрабатывается один раз; нет дублированных dialogs/chat/effects/socket responses.

### 6.3. Bloodspray Curse — manual fallback

- [ ] Перетащить manual Effect на actor: диалог конфигурации открывается только инициатору; cancel удаляет незавершённый effect.
- [ ] Success создаёт normal configuration; failure/critical failure — persistent bleed; critical success не оставляет effect.
- [ ] Проверить rank inputs 4–10 и текущую неизменённую presentation/flags.
- [ ] `diagnoseBloodsprayCurse`, ручное удаление и повторная конфигурация работают.

### 6.4. Bloodspray Curse — automatic save linkage

Для каждого cast rank 4, 5, 6, 7, 8, 9, 10:

- [ ] Critical Success: effect отсутствует.
- [ ] Success: normal effect; rank/dice: 4–5 `2d6`, 6–7 `3d6`, 8–9 `4d6`, 10 `5d6`.
- [ ] Failure: persistent bleed с той же шкалой.
- [ ] Critical Failure: persistent bleed с той же шкалой.

Дополнительные linkage cases:

- [ ] Save от другой spell card, ручной save и unrelated save никогда не применяют Bloodspray.
- [ ] Два Bloodspray casts разных casters/targets рядом по времени сопоставляются только со своей карточкой.
- [ ] Повторная обработка/перерисовка одного save message не создаёт дубль.
- [ ] Смена target после cast не перепривязывает уже созданный save.
- [ ] Player-owned save обрабатывается active GM; без GM допустимый author fallback работает только при update permission.
- [ ] Roll Inspector подтверждает `spell-cast`, save `origin.messageId`, castRank и target refs, на которых строится recognition.

### 6.5. Bloodspray Curse — damage trigger

- [ ] Strike piercing ровно ниже/на/выше threshold; аналогично slashing.
- [ ] Mixed damage: qualifying type не первый instance; сумма нескольких non-persistent instances одного типа.
- [ ] Persistent piercing/slashing не считается qualifying direct damage.
- [ ] Spell/non-Strike damage не запускает Curse.
- [ ] IWR, hardness, shield block и HP remaining: используется фактический `damageTaken`, а не raw roll/срез по оставшимся HP.
- [ ] First-per-round: только первое допустимое срабатывание; новый round разрешает снова. Always: каждое допустимое.
- [ ] Extra Bloodspray damage не рекурсирует; другой Bloodspray effect не удаляется ошибочно.
- [ ] Удаление/expiry source effect прекращает trigger.

### 6.6. Telekinetic Maneuver

- [ ] Только spell Cast card запускает окна; item-to-chat без casting id и отдельный macro не запускают.
- [ ] 0/2 controlled tokens и 0/2 targets дают ожидаемые предупреждения; wrong caster token отклоняется.
- [ ] На spontaneous/prepared/innate spellcasting используется именно spell attack statistic, не Athletics.
- [ ] Для Disarm, Shove, Reposition, Trip выполнить MAP 0/1/2 и сверить modifier/outcome в Roll Inspector.
- [ ] Reposition не создаёт condition; Shove movement остаётся ручным.
- [ ] Trip success/critical success применяет Prone; critical success дополнительно ровно `1d6` bludgeoning штатным IWR path; critical failure применяет Prone source.
- [ ] Disarm success применяет штатный effect/reminder; critical failure Off-Guard source истекает в нужный turn.
- [ ] Immunity к Prone/Off-Guard предотвращает condition, не ломая остальной outcome.
- [ ] Player caster против неowned NPC: mutation выполняет только active GM и ровно один раз.
- [ ] Негативный security test: forged socket без реального roll должен быть отклонён. Текущий код этот тест не проходит — повторить после исправления.

### 6.7. Whispers of Weakness

- [ ] Без feat, без ownership, при 0/2 tokens/targets, >60 feet, Cursebound cap — отказ без target data.
- [ ] На 60 feet — успех; 60+ — отказ. Проверить large tokens и gridless scene.
- [ ] Target с несколькими weaknesses и tie lowest saves: chat содержит types/один save, без чисел и без target name.
- [ ] Target без weaknesses: локализованное «нет слабостей»; отсутствие saves обрабатывается без утечки.
- [ ] Первый use создаёт source effect, target-specific TokenMark и персональный immunity; повтор того же source до expiry отклоняется.
- [ ] Другой Oracle против той же target не блокируется; после day/expiry старый immunity очищается.
- [ ] Нет отдельного success notification; notifications/chat/immunity name/description не содержат target name.
- [ ] Player не получает raw numeric IWR/save ни через response, ни console/chat.
- [ ] Forged request на hidden/unseen/out-of-range token отклоняется active GM до чтения характеристик. Текущий код этот тест не проходит.
- [ ] Ошибка на любом шаге откатывает immunity, source effect и Cursebound.

### 6.8. Oracular Warning и Cursebound

- [ ] Без feat/ownership и при Cursebound cap — отказ без частичных effects.
- [ ] Level 1/10 cap 2; 11/16 cap 3; 17/20 cap 4; создание и повышение valued condition корректны.
- [ ] Caster всегда recipient; видимые Party tokens ≤20 feet получают effect; Opposition и >20 feet не получают.
- [ ] Стена блокирует recipient при доступном collision API; large tokens проходят, если существует разрешённая линия.
- [ ] Hidden Party token не включается для player request.
- [ ] Два tokens одного linked actor не создают два одинаковых effects.
- [ ] Союзники разных уровней получают Temp HP от уровня source Oracle, не от собственного уровня.
- [ ] Initiative bonus +2/+3/+4 масштабируется по Cursebound source Oracle; экспорт effect показывает корректный `system.context.origin`.
- [ ] Forged recipients за стеной/вне range отклоняются active GM. Текущий код этот тест не проходит.
- [ ] Ошибка на одном recipient откатывает все новые effects и Cursebound, сохраняя старые effects.

### 6.9. Guiding Shot

- [ ] Без feat, вне combat, не в свой ход, без ranged Strike — корректный отказ.
- [ ] В списке есть ready ranged weapon, нет melee/unarmed/thrown-melee/unready.
- [ ] MAP variant соответствует выбору; failure/critical failure не создаёт effect; success/critical success дают ожидаемый +1/+2.
- [ ] Effect target содержит правильные source/target/combat/round/turn flags и configured EphemeralEffect.
- [ ] Source не может получить собственный bonus; другой actor получает его только против конкретной target.
- [ ] Первый валидный attack расходует effect один раз; attack по другой target, save, damage message и чужой user не расходуют.
- [ ] Effect удаляется в начале следующего хода source, при delete combatant/combat и после canvasReady registry rebuild.
- [ ] Player→NPC application/consumption повторно подтверждаются active GM по message context.

### 6.10. Shared Stratagem и Strategic Assessment

Подготовить investigator с DAS, Shared Stratagem и Strategic Assessment; несколько Party allies; target с IWR/save data.

- [ ] В Roll Inspector 8.4 DAS Strike записать target mark, modifiers/options и отсутствие/наличие substitutions.
- [ ] Success и critical success допустимым DAS weapon запускают обе автоматизации независимо; failure/critical failure — ни одну.
- [ ] Обычный Strike, target mark без допустимого DAS attack и недопустимое weapon не запускают автоматизации.
- [ ] Ошибка/cancel Shared не блокирует Strategic; cancel/manual/close Strategic не блокирует Shared.
- [ ] Shared client setting off отключает новое Shared, но Strategic продолжает работать; Strategic world setting off не влияет на Shared.
- [ ] Shared предлагает только Party allies; другой party/opposition/сам source исключены по ожидаемым правилам.
- [ ] Выбранный ally получает Off-Guard только против конкретной target; другой ally и другой token same linked target не используют effect.
- [ ] Shared consumption и expiry происходят ровно один раз; registries восстанавливаются после reload.
- [ ] Strategic dialog видит только active GM; player не получает dialog, target name, numeric values или immunity details.
- [ ] Random по выбранным категориям создаёт ровно одно public message без target name/чисел; manual/cancel/X/Escape — ноль messages.
- [ ] Strategic immunity: та же пара source actor + target token блокируется; другой investigator и другой token того же linked actor не блокируются.
- [ ] Переместить token между сценами, удалить/пересоздать и скопировать linked token: новый TokenDocument получает новую независимую immunity pair; старый stale UUID не блокирует новый token и не раскрывается player.
- [ ] Immunity icon виден в actor effect list и скрыт на token; world setting off не удаляет существующий immunity.
- [ ] При двух GM окно открывается ровно у active GM; при смене active GM следующий Strike обслуживает новый active GM; без active GM нет окна, immunity и public chat.
- [ ] До исправления DAS detector ожидаемо зафиксировать провал первых двух success cases как известный blocker.

### 6.11. Combat Actions и Dirty Trick

- [ ] Dialog открывается только для одного owned creature; Actor/0/2 selections отклоняются.
- [ ] Все 16 standard entries запускают штатный PF2e action/variant; Bon Mot и Dirty Trick видимы только с feats.
- [ ] Attack actions показывают MAP 0/1/2 и фактически применяют его; non-attack actions не показывают MAP.
- [ ] Escape показывает лучший из Unarmed/Athletics/Acrobatics и штатно выбирает statistic.
- [ ] Dirty Trick проверяет free hand, reach, target, Thievery и Reflex DC.
- [ ] Все четыре Dirty Trick outcomes соответствуют реализации; temporary Clumsy истекает вместе с tracker; cascade delete не оставляет orphan condition/effect.
- [ ] Forged/stale/mismatched Dirty Trick socket request отклоняется GM.

### 6.12. Skill Notebook manual

- [ ] Открывается только для одного owned character; NPC и чужой actor отклоняются.
- [ ] Rank cells, add/rename/delete Lore, notes, debounce и close flush сохраняются в `flags.olegs-qol.skillNotebook`.
- [ ] Изменение character level перерисовывает columns; прежние level data не теряются.
- [ ] Данные manual Notebook не изменяют character sheet и не меняются Automated Notebook.
- [ ] RU/EN window, confirmations и errors отображаются корректно через AppV1 compatibility layer.

### 6.13. Skill Notebook Automated

- [ ] Первый запуск level 1 и level >1 создаёт ожидаемую baseline/history; backup сохраняет исходные ranks.
- [ ] До первой point effective Untrained; missing point наследует; explicit Untrained перебивает inheritance.
- [ ] Early Expert/Master/Legendary сохраняются без class-level restrictions и синхронизируются на текущем уровне.
- [ ] Редактирование прошлого/будущего пересчитывает current effective rank и sheet.
- [ ] Прямое изменение standard skill на sheet при закрытом Notebook создаёт point текущего уровня.
- [ ] Прямое изменение Lore proficiency при закрытом Notebook создаёт point и сохраняет stable item ID/UUID.
- [ ] Lore add/rename/rank/delete с обеих сторон не дублирует строки и не привязывает их только по имени.
- [ ] Reset очищает progression/ranks, но сохраняет feats, Rule Elements, Lore Items, Lore names и notes.
- [ ] Auto-granted prepared rank после reset не считается failure и не записывается как ложная external edit.
- [ ] Нет рекурсивного цикла Notebook→actor→hook→Notebook, двойных writes и notification storm.
- [ ] Migration реального flag data 8.3.0 сохраняет explicit points, reset history и links.

### 6.14. Локализация и серия natural 1

- [ ] RU и EN clients проходят все user-facing dialogs/notifications/chat; отсутствуют untranslated key strings.
- [ ] Три последовательных реально применённых natural 1 одного user создают один public message; любая не-1 сбрасывает streak; discarded die не учитывается.
- [ ] Streak разных users независим; reload обнуляет in-memory streak.
- [ ] English client получает английскую версию сообщения. Текущий код этот тест не проходит.

## 7. Поля `module.json`, которые можно обновить только после тестов

Сейчас менять ничего нельзя. После устранения blocker/high issues и полного прохождения раздела 6 допустимо рассмотреть:

| Поле | Сейчас | После успешных тестов | Условие |
|---|---|---|---|
| `relationships.systems[0].compatibility.verified` | `8.3.0` | `8.4.0` | все обязательные PF2e mechanics/privacy/migration cases прошли |
| `relationships.systems[0].compatibility.maximum` | `8.3.0` | `8.4.0` | то же; не ставить незатестированный широкий диапазон |
| `relationships.systems[0].compatibility.minimum` | `8.3.0` | оставить `8.3.0`, если сохранён DAS 8.3 fallback; иначе поднять только по явному решению | backward compatibility должна быть доказана отдельным 8.3 regression test |
| `compatibility.verified` (Foundry) | `14.364` | оставить `14.364` для фактической среды либо поставить конкретный реально протестированный build, например `14.365` | не выводить из PF2e manifest; нужен реальный запуск этого core build |
| `compatibility.minimum` | `14.361` | обычно оставить | менять только если исправление реально использует API более нового build |
| `compatibility.maximum` | `14` | оставить `14` | аудит не покрывает Foundry 15 |
| `description` | RU-текст | при желании локализовать/сделать нейтральным отдельной задачей | не связано с mechanics compatibility |
| `version` | `0.0.39` | не менять без прямого запроса пользователя | критическое ограничение репозитория |

Также после тестов следует заменить exact runtime comparison `game.system.version !== "8.3.0"` на осмысленную проверку поддерживаемого диапазона. Это изменение относится к следующему этапу и не выполнено здесь.

## Заключение

Foundry 14.364 и основные PF2e 8.4 document/action structures, на которые опирается модуль, всё ещё присутствуют. Bloodspray, Guiding Shot, Combat Actions и оба Notebook не имеют найденной прямой 8.4 регрессии, но требуют живой матрицы из-за внутренних API.

Текущая сборка не готова к объявлению совместимости с PF2e 8.4.0: новое представление Devise a Stratagem блокирует Shared Stratagem и Strategic Assessment. Дополнительно до релиза необходимо закрыть уже существующие authoritative/privacy defects Whispers, Telekinetic и Oracular, а для Oracular — сформировать штатный PF2e origin context. Обновлять `module.json` можно только после этих исправлений и реального теста на копии мира.
