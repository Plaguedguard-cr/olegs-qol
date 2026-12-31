# Журнал изменений

## 0.0.52

- **Act Together Assistant** в Oleg’s QoL Macros открывает немодальное окно с общим запасом из трёх действий призывателя и эйдолона.
- Поддерживает пять комбинаций Act Together, ручной расход обычных действий и отмену последнего расхода. В бою счётчик обновляется в начале хода призывателя, вне боя доступен ручной сброс.
- Учитывает Quickened, Slowed и Stunned. Разрешённое действие Quickened отмечается отдельной кнопкой.
- Интерфейс доступен на русском и английском языках. Релиз рассчитан на Foundry VTT 14.371 и PF2e 8.7.2. SocketLib и Sequencer обязательны.

## 0.0.51b

- Xinsala пересчитывает только затронутые регионы и эффекты. Afterimage ищет копии по владельцу и объединяет отложенные проверки статусов. Пассивные руны находят связанные применения и эффекты по идентификаторам.
- Боевые обработчики выбирают активные применения нужного боя и пропускают нерелевантные изменения. Индекс чата связывает карточки Strike, Damage, Save и повторных бросков, включая восстановление связей после перезагрузки.
- Runic Repertoire переиспользует результаты поиска документов и сокращает повторные вычисления при подготовке строк. Индексы создаются по мере обращения. При загрузке убраны повторные сверки и лишнее чтение компендия макросов.
- Ochygholl дожидается снятия истёкшего эффекта перед его повторным применением. У эффекта Xinsala исправлены traits. Rovan применяет Petrified после удаления Entombed без конкурирующих запросов на удаление.
- Проверено на Foundry VTT 14.371 и PF2e 8.7.2, с Workbench 7.7.5 и Toolbelt 3.62.0 и без них. SocketLib и Sequencer обязательны.

## 0.0.51a

- Подтверждена совместимость с Foundry VTT 14.371 и PF2e 8.7.2. SocketLib и Sequencer остаются обязательными. Workbench и Toolbelt поддерживаются опционально, включая координацию автоматического Damage для действий со Strike.
- Runic Repertoire переведён на Application V2. Частичное обновление сохраняет прокрутку, раскрытые описания и геометрию окна. Runic Entry продолжает работать на листе PF2e.
- Оптимизированы 26 статических иконок. Актуальные ссылки используют WebP, прежние пути PNG и SVG доступны для сохранённых документов. Анимации сохранены.
- Обновлены интеграции PF2e для Runesmith, Veil Dancer, Blink Charge и других автоматизаций. Исправлены привязка Strike и Damage у Hush, возврат Aerial Flash и очистка Afterimage.
- Телепортации используют публичный `TokenDocument.move()` Foundry V14. Сохранены проверки конечной позиции, VFX и синхронизация через SocketLib.

## 0.0.50 — Runesmith

Завершена подсистема Runesmith для PF2e. Это единый релиз завершённого этапа,
а не набор промежуточных записей: в него вошли базовый репертуар, все 32
обычные руны, 12 базовых diacritics, поддерживаемые class feats, обработка
переигровок и безопасная уборка устаревших путей. Etch/Trace VFX в этот релиз
не входят.

### Базовая система

- На листе персонажа-Runesmith появился самостоятельный **Runic Repertoire**:
  Known Runes сгруппированы по уровням, имеют раскрываемые описания, счётчики
  Known/Etched и дополнительные ACTIONS. Адаптивный интерфейс и карточки в
  чате располагают несколько рабочих кнопок вертикально, по одной на строку.
- **Manage Repertoire** выбирает допустимые Known Runes с учётом уровня и
  лимита. Известная руна описывает, что знает персонаж и какие действия у неё
  есть; application — конкретное нанесение с bearer/целью, конфигурацией,
  diacritic и состоянием жизненного цикла.
- **Etch**, **Trace** и **Invoke** ведут отдельные applications. Etched и
  Traced используют одинаковую пассивную механику; Trace дополнительно хранит
  свой normal lifecycle, icon, application state, expiry и reconciliation.
  Проблемные и orphan applications остаются видимыми, а не теряются молча.
- Application-specific configuration применяется к нужной руне: например,
  выбранная энергия Kojastri или языковые/Lore-настройки Sertum и Tilus.
  Invoke проверяет точное application, использует текущие данные актёра и
  удаляет само application и связанный Effect ровно один раз.
- Карточки рун отправляются в чат как справочные. Карточки Invoke используют
  штатные PF2e Save, Damage, Healing, Template/Region и condition links там,
  где это применимо. Операции с не принадлежащими пользователю актёрами
  выполняются через active-GM SocketLib authority с повторной проверкой данных.

### 32 обычные руны

- **Atryl, Rune of Fire** — Etched/Traced уменьшает существующее сопротивление
  огню bearer без изменения иммунитетов; Invoke даёт fire damage с базовым
  Fortitude save и Dazzled при critical failure.
- **Aiuen, The Elf-Gate Key** — пассивный Effect даёт bearer раз в ход заменять
  Stride телепортацией на его Speed; Invoke проверяет Will save и создаёт
  карточку/разрешение для телепортации к другой руне, а фактический выбор
  позиции остаётся ручным.
- **Astillu, Rune of Submersion** — bearer получает underwater breathing, swim
  Speed и отсутствие обычного штрафа melee Strikes в воде; Invoke даёт
  нерепровоцирующее Swim до 60 футов.
- **Baruiel, Rune of Hold's Bravery** — у willing bearer рядом с союзником
  Frightened уменьшается на 2 вместо 1; Invoke распространяет уменьшение
  Frightened на союзников в 10-футовой emanation.
- **Camonica, Rune of Perplexity** — автоматически наносит mental damage при
  первом за раунд concentrate action bearer; Invoke использует Will save,
  mental damage и временный Stupefied на неудаче.
- **Cruonign, Rune of Leeching** — weapon Strikes получают void damage, а
  damage после IWR превращается в temporary HP bearer на раунд; Invoke создаёт
  30-футовый cone, Fortitude save и исцеление при нанесении урона.
- **Esvadir, Rune of Whetstones** — допустимые piercing/slashing Strikes
  получают persistent bleed за каждую weapon die; Invoke даёт adjacent target
  slashing damage с Reflex save.
- **Feikris, Rune of Gravity** — на бронированном bearer даёт Athletics bonus
  и увеличенный допустимый размер целей для combat maneuvers; Invoke создаёт
  15-футовую область с Fortitude save и ручным перемещением притянутых целей.
- **Germantria, Rune of Partnership** — пока источник в пределах мили, урон
  bearer делится после PF2e IWR: одна половина остаётся bearer, другая
  переносится источнику без применения его IWR; Invoke разрывает связь и
  лечит обоих.
- **Holtrik, Rune of Dwarven Ramparts** — поднятый shield bearer получает +1
  status AC; Invoke использует штатное Raise a Shield и сохраняет его обычный
  статус-бонус до начала следующего хода bearer.
- **Ichelsu, Rune of Observation** — даёт see invisibility, all-around vision
  и связанные преимущества против illusion; Invoke помечает существ в
  20-футовой emanation на два раунда, заменяя Invisible на Concealed и снимая
  прочее Concealed по описанной механике.
- **Jurroz, Rune of Dragon Fury** — враг, который Strikes или Steals у bearer,
  получает Off-Guard на раунд; Invoke даёт ручное Fly-перемещение к такому
  врагу и применяет Off-Guard при соседстве.
- **Kojastri, Rune of Insulation** — выбранные при нанесении cold, electricity
  или fire определяют resistance и retaliation damage; Invoke бросает
  выбранный damage type против удерживающего/поглотившего bearer с Reflex save
  и поддерживает освобождение при неудаче.
- **Ledria, Rune of Appeal** — пассивно даёт status bonus к Deception,
  Diplomacy и Performance; Invoke публикует контролируемое PF2e Step ближе к
  bearer для существ в пределах 30 футов.
- **Lyskel, Rune of Frost** — уменьшает Speeds и даёт Clumsy 1 после движения;
  Invoke наносит cold damage с Fortitude save и создаёт на раунд снежную
  difficult terrain вокруг bearer.
- **Marssyl, Rune of Impact** — bludgeoning weapon/unarmed Strike получает
  splash damage за каждую weapon die; Invoke резервирует следующий Strike,
  добавляет одну die damage и даёт цели Fortitude save на push.
- **Ochygholl, The Poisoned Star** — создаёт Doomed 1 у bearer и рядом
  начинающих ход союзников, с контролируемым mental damage при их attack/skill
  checks; Invoke выпускает два слоя meteor damage (bludgeoning и fire) с
  Reflex saves и death trait для doomed creatures.
- **Oljinex, Rune of Cowards' Bane** — shield получает status bonus к Hardness
  против physical ranged damage; Invoke показывает 1-раундовую illusion wall,
  а проверка disbelief и решение о движении остаются в PF2e/у GM.
- **Oraloq, Rune of Inarticulateness** — отслеживает DC 5 flat check для
  linguistic действий и несубтильных spells; Invoke создаёт одноразовый
  mental consequence после подходящего языкового действия с Will save.
- **Piteregrin, Rune of Transposition** — bearer получает временное PF2e Action
  для ручной перестановки с willing rune-bearer в 15 футах; Invoke даёт
  проверяемую Will-save карточку transposition, а выбор клеток и перемещение
  сознательно оставлены ручными.
- **Pluuna, Rune of Illumination** — создаёт bright/dim light и penalty к
  Stealth в emanation; Invoke проводит Fortitude saves, накладывает Dazzled и
  временный dim light на затронутых bearer.
- **Ranshu, Rune of Thunder** — в конце хода без move action bearer получает
  electricity damage; Invoke — electricity damage с базовым Fortitude save.
- **Rehgog, Rune of Bestial Might** — даёт scent 30 футов; Invoke позволяет
  немедленный Step и резервирует следующую unarmed Strike, добавляя ровно одну
  damage die и очищая резервирование после разрешения.
- **Rovan, Seal of the Dead Vault** — пассивно уменьшает land и прочие Speeds;
  Invoke оставляет постоянную 10-футовую difficult terrain, проводит
  incapacitation Fortitude save, создаёт подходящие Slowed/Entombed/immunity
  Effects и ведёт дальнейшее заключение по lifecycle.
- **Sertum, Rune of Preparedness** — выбранная terrain/location Lore и Survival
  получают status bonus, включая Survival initiative; Invoke даёт до трёх
  бесплатных Step. Выбор Lore сохраняется в application configuration.
- **Thullax, Rune of Corrosion** — снижает имеющиеся physical resistances без
  затрагивания иммунитетов; Invoke использует Fortitude save, acid damage и
  persistent acid на critical failure.
- **Tilus, Rune of Vocabulary** — выбранный язык становится понятен bearer,
  а Society/writing Lore получают status bonus; Invoke поддерживает временную
  защиту auditory actions и речь через указанные состояния. Язык и Lore
  хранятся в configuration.
- **Trolistri, Rune of Forlorn Sorrow** — для врагов, идущих к bearer в
  пределах 20 футов, сегменты движения становятся difficult terrain, без
  влияния на уход или поперечное движение; Invoke создаёт 15-футовую область,
  Will saves, Slowed и часовую immunity.
- **Ulgatus, Rune of Restraint** — при попытке получить/увеличить Drained,
  Enfeebled или Sickened выполняется DC 15 flat check; успех предотвращает
  состояние и переводит руну в 10-минутный cooldown. Invoke всё ещё доступен
  и выдаёт временное resistance to critical hits.
- **Xinsala, The Well of Virtues** — Etch/Trace создаёт и поддерживает
  30-футовый Region: союзники получают AC/save против magic и resistance к
  magical damage. Invoke делит 70 HP healing между получателями и даёт на
  раунд Speed/Quickened (Stride или Strike), затем очищает Region и Effects.
- **Yudici, Rune of Remonstrance** — поднятый shield создаёт 10-футовую aura с
  circumstance AC для союзников; Invoke восстанавливает HP shield и даёт
  союзникам в emanation на раунд status bonus к attack rolls и skill checks.
- **Zohk, Rune of Homecoming** — даёт +15-foot Speed, только если движение
  заканчивается ближе к источнику; Invoke публикует проверяемый Will-save
  teleport к источнику, при этом выбор свободной соседней клетки остаётся
  ручным.

### 12 базовых diacritics

- **Av-, Diacritic Rune of Succession** — совместим с базовой руной; после
  Invoke позволяет как free action Invoke одной руны на другом bearer в 15
  футах. Одно применение на персонажа и 10-минутный cooldown.
- **Eck-, Diacritic Rune of Phantasma** — доступен только для проверенного
  набора damaging runes; меняет invocation damage на spirit и добавляет
  adjacent enemies persistent spirit damage (2d8 с 17-го уровня).
- **En-, Diacritic Rune of Expansion** — доступен для поддерживаемых damaging
  Invocation; создаёт 15-футовую emanation/Region вокруг bearer, чтобы
  распространить damage и связанные saves/effects. Разрешение области
  остаётся ручным там, где PF2e не может выбрать получателей однозначно.
- **Fob-, Diacritic Rune of Doubling** — доступен только закрытому списку
  недамажащих рун; вместе с обычным bearer позволяет выбрать источник как
  дополнительного получателя совместимого Invoke.
- **Inth-, Diacritic Rune of Corruption** — может быть прикреплён к базовой
  руне, придаёт ей и её урону unholy trait, создаёт Enfeebled 2 у holy bearer
  и добавляет persistent fire к Invoke.
- **Kit-, Diacritic Rune of Mercy** — для damaging runes без death/void trait:
  делает Invoke nonlethal, но даёт bearer –1 status penalty к saving throws.
- **Nesh-, Diacritic Rune of Contingency** — сохраняет выбранный trigger и
  позволяет реакционный Invoke при его выполнении; сложные условия по RAW
  остаются решением GM. Одно применение и 10-минутный cooldown.
- **Per-, Diacritic Rune of Continuum** — после Invoke даёт controlled Trace
  базовой руны на другого выбранного bearer в 15 футах; сохраняет обычные
  проверки Trace, допускает специальное разрешение для этой руны и имеет
  single-copy/10-минутный cooldown.
- **Sar-, Diacritic Rune of Righteousness** — придаёт base rune и её урону holy
  trait, даёт Enfeebled 2 unholy bearer и добавляет Drained 1 к Invoke.
- **Sun-, Diacritic Rune of Preservation** — возвращает базовую руну на того
  же bearer после Invoke, сохраняя lifecycle приложения; один экземпляр и
  10-минутный cooldown.
- **Ti-, Diacritic Rune of Fundaments** — только для acid/cold/electricity/fire
  damaging runes; при Invoke предлагает один из этих четырёх типов и заменяет
  соответствующие компоненты урона.
- **Ur-, Diacritic Rune of Intensity** — для damaging runes; добавляет к Invoke
  status bonus к damage, равный `2 + половина уровня Runesmith`.

Совместимость вычисляется для конкретной базовой руны и application. Av-, Per-,
Sun- и Nesh- являются single-copy даже между Etched и Traced placements;
Attach, Replace и Remove поддерживают корректный lifecycle. Diacritic от feat
**By Your Name** существует отдельно и не считается тринадцатой базовой записью.

### 8 поддерживаемых Runesmith feats

- **Expanded Glossary** — вводит отдельные слоты `EG`: максимум 2 руны не выше
  9-го уровня, полностью независимо от обычных Known slots.
- **Living Lexicon** — увеличивает обычный максимум Known Runes; он не меняет
  и не расходует список Expanded Glossary.
- **Distant Invocation** — прибавляет 30 футов к реальной дистанции подходящей
  Invocation, но не увеличивает burst, cone, emanation или template.
- **Generational Rune-Singer** — повышает обычную ranged Trace distance до 60
  футов; исполнение песни и action economy не автоматизируются дополнительно.
- **Drawn in Vital Ink** — использует штатный PF2e Free Action/Use, валидирует
  цель, хранит её до конца временного Effect и даёт этой цели 60-футовый Trace
  override; выбор и законность цели остаются обычной RAW-проверкой.
- **Runic Tattoo** — создаёт отдельное persistent Tattoo Application из
  ограниченного whitelist, с собственным bearer resolution, configuration и
  diacritic. После Invoke оно становится dormant и восстанавливается через
  Rest for the Night.
- **By Your Name** — использует штатные PF2e Action и Frequency, проверяет
  конкретную цель Crafting или Performance, создаёт source-specific Effects и
  immunity только на ней, а также добавляет feat-granted diacritic. Успешные
  последствия не распространяются на других существ с тем же именем.
- **Orbiting Runestone** — создаёт максимум один special application с 10 HP и
  whitelist damaging runes/diacritics. Поглощение damage встроено в PF2e IWR и
  Shield Block, учитывает flat check, поддерживает Invoke и сохраняет ручные
  fallback controls там, где система не может определить решение автоматически.

### PF2e reroll integration

- Поддержаны штатные PF2e **Reroll** и **Reroll Using Hero Point** для
  интегрированных module degree-of-success flows. Новый результат заменяет
  старый: созданные старым outcome Effects/state очищаются и пересоздаются
  только для актуального outcome. Это не заявление о глобальной поддержке всех
  бросков PF2e.

### Post-Runesmith cleanup

- Удалены подтверждённо устаревшие paths и неиспользуемые legacy
  handlers/binders, при этом необходимые chat и invocation flows сохранены.
- Presentation унифицирован там, где это безопасно; рабочие live-tested
  механики не переписывались только ради архитектурной чистоты.

## 0.0.40 — PF2e 8.4.0 Compatibility

- Shared Stratagem и Strategic Assessment адаптированы к новому формату
  Devise a Stratagem в PF2e 8.4.0; сохранён fallback для формата PF2e 8.3.0.
- Active-GM обработчик Whispers of Weakness повторно проверяет источник, цель,
  дистанцию, видимость, фит, Cursebound и иммунитет до чтения скрытых данных.
- Oracular Warning пересчитывает допустимых получателей на active GM и создаёт
  Effect с корректным PF2e origin от Oracle.
- Telekinetic Maneuver связывает последствия с реальными сообщениями заклинания
  и броска, проверяет outcome на active GM и защищён от повторного применения.
- Второе окно Telekinetic Maneuver использует адаптивную сетку кнопок; названия
  Disarm, Shove, Reposition и Trip остаются английскими в обеих локализациях.
- Подтверждена совместимость с PF2e 8.4.0.

## 0.0.39 — Skill Notebook Automated

- Добавлен compendium-макрос Combat Actions с единым меню Mental Actions и
  Physical Actions.
- Bon Mot и Dirty Trick отображаются условно по Item slug соответствующих фит.
- Для системных attack actions добавлен выбор MAP 0, MAP 1 и MAP 2.
- Добавлена пассивная автоматизация Strategic Assessment после успешного Strike с
  Devising a Stratagem.
- Выбор выполняется в GM-only окне; Random публикует ровно одну категорию и один
  результат, а Choose Manually и Cancel не создают сообщений.
- Добавлен бессрочный программный иммунитет для пары Investigator и конкретного
  target token.
- Strategic Assessment и Shared Stratagem используют независимые guards и могут
  срабатывать от одного Strike параллельно.
- Добавлена включённая по умолчанию GM-only world-настройка автоматизации
  Strategic Assessment; её выключение не удаляет существующие эффекты иммунитета.
- Добавлен отдельный compendium-макрос синхронизируемого журнала навыков.
- Текущий столбец синхронизируется со стандартными навыками и Lore Item
  персонажа в обе стороны; исторические столбцы остаются ручными.
- Добавлена безопасная инициализация с предварительной резервной копией рангов.
- Добавлена синхронизация создания, переименования и удаления Lore.
- Данные хранятся отдельно в `flags.olegs-qol.skillNotebookAutomated`.
- Добавлены локализации ru/en и оригинальная SVG-иконка.

## 0.0.38 — Skill Notebook

- Добавлен ручной журнал навыков, открываемый compendium-макросом.
- Добавлена прокручиваемая таблица уровней с независимыми цветными рангами.
- Добавлены произвольные Lore-строки со стабильными ID и свободные заметки.
- Данные автоматически сохраняются на actor во флаге
  `flags.olegs-qol.skillNotebook`.
- Добавлены локализации ru/en и оригинальная SVG-иконка.

## 0.0.37 — Shared Stratagem

- Добавлена выключенная по умолчанию client-настройка автоматизации.
- Срабатывание использует системный roll option Devise a Stratagem.
- Выбор союзника ограничен реальными персонажами из той же PF2e Party.
- Off-Guard применяется контекстно только к следующей атаке выбранного союзника.
- Эффект расходуется после подходящей атаки или истекает в начале следующего
  хода автора.
- Добавлены локализации ru/en, compendium-эффект и оригинальная SVG-иконка.

## 0.0.36 — Guiding Shot

- Добавлен compendium-макрос Guiding Shot как dispatcher публичного API модуля.
- Добавлен выбор подготовленного дистанционного Strike и системного MAP-варианта.
- Success отмечает цель с бонусом +1, Critical Success — с бонусом +2.
- Бонус реализован через EphemeralEffect и circumstance FlatModifier.
- Источник исключается по PF2e actor signature.
- Эффект расходуется следующим подходящим attack roll или истекает в начале
  следующего хода источника.
- Добавлены локализации ru/en и оригинальная SVG-иконка.

## 0.0.3 — Bloodspray Curse: автоматический спасбросок

- Добавлена реакция на saving throw из карточки Bloodspray Curse.
- Добавлена проверка связи с конкретной карточкой spell-cast.
- Степень успеха читается из `flags.pf2e.context.outcome`.
- Ранг читается из `flags.pf2e.origin.castRank`.
- Success автоматически создаёт обычный вариант эффекта.
- Failure и Critical Failure создают вариант с persistent bleed.
- Critical Success не создаёт эффект.
- Добавлена поддержка нечётных рангов согласно Heightened (+2).
- Обработку NPC выполняет активный ведущий.
- Ручной эффект и его меню не изменены.
- Версия модуля осталась 0.0.3.
