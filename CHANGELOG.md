# Журнал изменений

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
