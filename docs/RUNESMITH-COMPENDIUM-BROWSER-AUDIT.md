# Runesmith и PF2e Compendium Browser: аудит скрытия

Дата аудита: 2026-08-23
Контекст: Foundry VTT 14, PF2e 8.4.0, Oleg's QoL 0.0.41.

## Вывод

Рекомендуемый вариант — **B: оставить `olegs-qol.content` неизменным и
выключить его загрузку только во вкладке PF2e Compendium Browser `feat`** через
мировую настройку PF2e `compendiumBrowserPacks`.

Это единственный найденный штатный и обратимый механизм, который убирает
внутренние Runesmith Items из результатов браузера, но сохраняет collection,
UUID, `game.packs`, права доступа и работу Repertoire. Перенос pack не нужен и
сам по себе проблему не решает; поддерживаемого фильтра отдельных документов
Browser в PF2e 8.4.0 не обнаружено.

Настройку нельзя безопасно применять молча при каждом `ready`: это GM-owned
world setting PF2e, и её существующие значения могут быть осознанным выбором
мира. Безопасный default — задокументированное действие GM либо явный opt-in
модуля/одноразовое подтверждение GM, меняющее только точный leaf этой настройки.

## Scope и метод

Аудит read-only, кроме создания этого документа. Production-код, `module.json`,
данные pack и настройки мира не изменялись.

Проверены:

- `module.json`, `data/runesmith-content.json`, `tools/build-content-pack.mjs`
  и `tools/verify-content-pack.mjs`;
- фактические записи архивной HEAD-версии `packs/content` через временный
  LevelDB reader: 44 documents, 7 folders, 44 `feat`, 32 `rune`, 12
  `diacritic`, 0 документов без `flags.olegs-qol.runesmith`;
- `scripts/runesmith/rune-registry.mjs`, Repertoire/Etched/Traced/Invoke/chat
  пути и поиск UUID/collection references по исходникам, данным и pack;
- установленный локально PF2e 8.4.0 (`system.json`, `pf2e.mjs`) и документация
  Foundry V14.

Текущий рабочий `packs/content` был занят LevelDB и уже содержал технический
churn до этого аудита. Поэтому он не открывался и не изменялся. Архив HEAD
использован как воспроизводимое подтверждение содержимого последнего
зафиксированного pack; source/verification scripts требуют ровно те же 44
документа.

## 1. Существующие packs и реальное содержимое

`module.json` публикует три pack в папке **Oleg's QoL**:

| Collection | Label | Type | Назначение |
| --- | --- | --- | --- |
| `olegs-qol.effects` | Oleg's QoL Effects | `Item` | Шаблоны module Effects, включая связанные с Runesmith записи; это не каталог обычных рун. |
| `olegs-qol.macros` | Oleg's QoL Macros | `Macro` | Макросы модуля. |
| `olegs-qol.content` | Oleg's QoL Content | `Item` | Только контент Runesmith. |

`olegs-qol.content` — единый pack обычных рун: в нём 32 normal rune Item.
Вместе с ними находятся 12 Runesmith diacritic Item; всего 44 документа в
семи folders. Все 44 имеют `type: "feat"`, Runesmith flag и не содержат
посторонних feats, actions либо другого module content. Следовательно, нет
отдельного «настоящего» feat/action content, который должен оставаться в
Compendium Browser, если весь этот pack будет исключён из `feat` tab.

Исходник `data/runesmith-content.json` и build/verify scripts также задают
точную структуру: 7 folders, 44 Item, 32 `kind: "rune"`, 12
`kind: "diacritic"`. Это source-of-truth для генерируемого pack, но не заменяет
проверку уже установленной LevelDB.

## 2. Почему эти Items попадают в Browser

PF2e 8.4.0 строит список Browser packs в
`CompendiumBrowser.initCompendiumList()`.

1. Берутся все `game.packs`, доступные текущему пользователю как минимум с
   `LIMITED` permission.
2. По index каждого pack определяются document `type`.
3. `feat` documents добавляют collection в tab `feat`.
4. Значение `game.settings.get("pf2e", "compendiumBrowserPacks")` решает,
   загружать ли collection; отсутствие явного значения эквивалентно `load: true`.

Во вкладке Feats затем `packLoader.loadPacks("Item", browser.loadedPacks("feat"),
fields)` загружает выбранные packs и отбрасывает только не-`feat` документы.
В этой ветке нет проверки `flags.olegs-qol.runesmith`, content ID или другого
поддерживаемого module-level document filter. Поэтому 44 внутренние Items
естественно видны в Browser как feats.

Текущая ownership-модель `olegs-qol.content` даёт Player/Trusted как минимум
Observer, поэтому игрок проходит permission gate. Это необходимо оставить:
Repertoire и открытие source Item могут выполняться клиентом игрока.

## 3. Зависимости от collection и UUID

### Идентичность pack

Единственная прямая code-константа collection — в
`scripts/runesmith/rune-registry.mjs`:

```js
const PACK_ID = "olegs-qol.content";
```

Registry берёт `game.packs.get(PACK_ID)`, требует Item pack, читает index и
строит record с тремя разными идентичностями:

- `documentId` — стабилен внутри pack;
- `contentId` — стабильный механический ключ Runesmith content;
- `uuid` — полный compendium UUID, полученный от collection/document ID.

Поиск не выявил других жёстко заданных `Compendium.olegs-qol.content` или
`olegs-qol.content` ссылок в module code, templates, data, Effects и macros.
Effects/macros не содержат отдельной прямой ссылки на этот pack.

### Что хранится и что исполняется

| Поверхность | Используемая идентичность | Следствие при переносе pack |
| --- | --- | --- |
| Repertoire known/etched/traced и application lifecycle | `contentId`, `applicationId`, actor/token/item UUID носителя | Существующие Actor applications должны rehydrate после обновления registry, если `contentId` и document IDs сохранены. |
| Passive Effects, reconciliation и rune-specific authority validation | В первую очередь `contentId` и application identity | Механическая связь rune с application не основана на старом pack UUID. |
| Source sheet, rune chat card, enriched description | `record.uuid` через `fromUuid()` | Работают без изменений, пока collection остаётся `olegs-qol.content`. |
| Invoke/chat и socket payloads | `runeUuid` вместе с `contentId` | Новые сообщения будут брать UUID из registry; сохранённые старые chat cards могут содержать прежний UUID. |

Таким образом, **смена collection ID не является безопасной миграцией без
последствий**. `contentId` защищает основной Actor lifecycle, но не сохраняет
полный UUID: `Compendium.olegs-qol.content.Item.<id>` изменится при новом pack
имени даже при сохранении Item `_id`. Исторические chat messages, внешние
ссылки/макросы и любые сохранённые UUID должны быть отдельно найдены и
мигрированы или признаны устаревшими.

## 4. Foundry V14 metadata и права

В текущих pack definitions используются обычные поля `name`, `label`, `path`,
`type`, `system` и `ownership`. В Foundry V14 не найдено декларативного поля
module manifest/pack metadata вида «не показывать этот pack в PF2e Compendium
Browser». Browser принадлежит PF2e и выбирает pack по типу, праву и своей
world setting, а не по module metadata.

`private` не является решением: современная модель Foundry использует
`ownership`; legacy `private` был заменён этой моделью. Установка Player в
`NONE` исключит pack у игроков по permission gate, но также сломает доступ
клиентских Runesmith source documents; GM всё равно сможет видеть pack.
Менять ownership ради чистоты Browser нельзя.

## 5. Варианты

| Вариант | Реализация | Плюсы | Риски и совместимость | Итог |
| --- | --- | --- | --- | --- |
| A. Ничего не менять | Оставить текущий default Browser | Нулевой риск, нет migration. | Внутренние 44 feat Items засоряют поиск и могут быть импортированы как обычные. | Допустимо только если UI-шум принят. |
| B. Исключить pack в PF2e setting | `compendiumBrowserPacks.feat["olegs-qol.content"].load = false` | Сохраняет pack, UUID, `game.packs`, `fromUuid`, ownership и Repertoire. Обратимо. | GM должен выбрать setting; скрывает весь pack во `feat`, то есть и 32 rune, и 12 diacritic. | **Рекомендовано.** Низкий риск, migration не нужна. |
| C. Перенести/переименовать внутренний pack | Новый collection ID и rebuild/migration | Может сделать разделение content семантически явнее. | Сам по себе Browser не скрывает `feat` pack. Ломает полный UUID; потребуется migration registry/manifest/build/verify, исторических chat UUID, внешних ссылок и тщательная compatibility проверка. | Не рекомендуется. Высокая цена без выигрыша над B. |
| D. Фильтровать отдельные documents кодом | Patch Browser internals, DOM/Svelte filter или непубличный hook | Теоретически точное исключение по flag. | В PF2e 8.4.0 не найден поддерживаемый public API/hook. Patch private internals хрупок при обновлениях и может расходиться с поиском/индексом. | Не делать. |

## 6. Корректное владение настройкой

PF2e регистрирует `compendiumBrowserPacks` как `scope: "world"`; Browser
settings UI доступен GM. Поэтому module не должен перезаписывать этот object
на `ready`, удалять соседние tab/pack entries или считать пустой object
согласием GM.

Без code change GM может открыть **PF2e Compendium Browser Settings**, перейти
к **Feats** и снять загрузку у **Oleg's QoL Content**. Это создаёт ровно
нужное значение для collection. `game.packs.get("olegs-qol.content")`,
`pack.getDocument()` и `fromUuid()` при этом остаются доступны: меняется только
список packs, который Browser загружает в tab.

Если позже потребуется module UI, он должен быть opt-in и GM-only:

1. Считать весь object и deep-clone его.
2. Изменить только `feat["olegs-qol.content"].load`.
3. Записать setting только после явного согласия GM.
4. Для выключения вернуть только этот leaf в `true` (либо удалить только его
   после согласованной политики), не трогая остальные PF2e entries.

Не существует безопасного декларативного module default, который автоматически
сделает это за каждый мир, не меняя чужую world setting.

## 7. Рекомендуемый план

1. **Сейчас:** не менять collection, `module.json`, ownership, document IDs и
   контент. Попросить GM отключить `Oleg's QoL Content` в Feats settings
   Browser.
2. **Если нужна автоматизация:** отдельно согласовать маленькую opt-in GM
   настройку/диалог, реализующий только алгоритм из раздела 6. Это отдельная
   функциональная задача, а не миграция pack.
3. **Регрессия после выбора B:** под GM и player проверить отсутствие results
   из `olegs-qol.content` в Feat Browser, затем 44 записей Repertoire, source
   sheet, Etch/Trace/Invoke, reload и уже существующее application. Проверить,
   что `game.packs.get("olegs-qol.content")` и `fromUuid(record.uuid)` всё ещё
   возвращают документы.

План не требует migration существующих worlds: UUID и pack identity не меняются.

## 8. Источники

- [Foundry V14 PackageCompendiumData API](https://foundryvtt.com/api/v14/interfaces/foundry.packages.types.PackageCompendiumData.html)
- [Foundry Module Development guide](https://foundryvtt.com/article/module-development/)
- [Foundry V11.297 release notes: ownership model](https://foundryvtt.com/releases/11.297)
- [Foundry Packaging guide](https://foundryvtt.com/article/packaging-guide/)
- Локальный PF2e 8.4.0: `systems/pf2e/pf2e.mjs` (`initCompendiumList`,
  `CompendiumBrowserSettingsApp`, Feat tab `loadData`).
