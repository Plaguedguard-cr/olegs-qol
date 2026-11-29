import { access } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import source from "../data/runesmith-content.json" with { type: "json" };

const require = createRequire(import.meta.url);
const { ClassicLevel } = require("classic-level");
const moduleRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packPath = resolve(moduleRoot, "packs/content");
const levelCounts = new Map([[1, 16], [5, 8], [9, 12], [13, 4], [17, 4]]);
const blueRuneIcon = "systems/pf2e/icons/abilities/blue-rune-ancient.webp";
const redDiacriticIcon = "modules/olegs-qol/assets/icons/runesmith-diacritic-red.webp";
const controlDocuments = new Map([
  ["runesmith.rune.atryl", { _id: "OQolRunAtryl001x", folder: "OQolFldLevel001x" }],
  ["runesmith.diacritic.av", { _id: "OQolRuneAv0001xx", folder: "OQolFldLevel005x" }],
  ["runesmith.rune.aiuen", { _id: "OQolRunAiuen001x", folder: "OQolFldLevel017x" }]
]);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

await access(packPath);
const database = new ClassicLevel(packPath, { keyEncoding: "utf8", valueEncoding: "json" });
try {
  await database.open({ createIfMissing: false });
  const folders = [];
  const documents = [];
  for await (const [key, value] of database.iterator()) {
    if (key.startsWith("!folders!")) folders.push(value);
    if (key.startsWith("!items!")) documents.push(value);
  }

  assert(folders.length === 7, "Expected seven Runesmith folders.");
  assert(documents.length === 44, "Expected exactly 44 rune documents.");
  assert(folders.filter((folder) => /^Level \d+$/.test(folder.name)).sort((left, right) => left.sort - right.sort).map((folder) => folder.name).join(",") === "Level 1,Level 5,Level 9,Level 13,Level 17", "Level folders are not in the required order.");

  const expected = new Map(source.documents.map((document) => [document.flags["olegs-qol"].contentId, document]));
  const seen = new Set();
  const documentIds = new Set();
  const countsByLevel = new Map();
  const countsByKind = new Map();
  for (const document of documents) {
    const content = document.flags?.["olegs-qol"];
    const expectedDocument = expected.get(content?.contentId);
    assert(expectedDocument, `${document.name}: unknown contentId.`);
    assert(!seen.has(content.contentId), `${document.name}: duplicate contentId.`);
    assert(!documentIds.has(document._id), `${document.name}: duplicate _id.`);
    assert(document.type === "feat", `${document.name}: incorrect item type.`);
    assert(document.name && document.system.description?.value, `${document.name}: missing name or description.`);
    assert(content.schemaVersion === 1, `${document.name}: invalid schema version.`);
    assert(document.system.level.value === content.runesmith.level, `${document.name}: level flag mismatch.`);
    assert(document.folder === `OQolFldLevel${String(content.runesmith.level).padStart(3, "0")}x`, `${document.name}: incorrect level folder.`);
    assert(JSON.stringify(document.system.traits.value) === JSON.stringify(expectedDocument.system.traits.value), `${document.name}: trait mismatch.`);
    assert(JSON.stringify(content.runesmith.usage) === JSON.stringify(expectedDocument.flags["olegs-qol"].runesmith.usage), `${document.name}: usage mismatch.`);
    assert(content.runesmith.usage.length > 0, `${document.name}: missing usage.`);
    assert(document.system.traits.value.includes("rune") && document.system.traits.value.includes("runesmith"), `${document.name}: missing common traits.`);
    assert(content.runesmith.kind === "diacritic" ? document.img === redDiacriticIcon : document.img === blueRuneIcon, `${document.name}: incorrect rune icon.`);
    assert(!document.system.traits?.otherTags?.includes("diacritic"), `${document.name}: diacritic must not be stored in Other Tags.`);
    assert(content.runesmith.kind !== "diacritic" || content.runesmith.level !== 5 || document.system.traits.value.includes("magical"), `${document.name}: Level 5 diacritics must have magical.`);
    assert(Array.isArray(document.system.rules) && document.system.rules.length === 0, `${document.name}: Rule Elements are not allowed.`);
    assert(!/[А-Яа-яЁё]/u.test(`${document.name}${document.system.description.value}`), `${document.name}: rune content must be English only.`);
    seen.add(content.contentId);
    documentIds.add(document._id);
    countsByLevel.set(content.runesmith.level, (countsByLevel.get(content.runesmith.level) ?? 0) + 1);
    countsByKind.set(content.runesmith.kind, (countsByKind.get(content.runesmith.kind) ?? 0) + 1);
  }
  assert(seen.size === expected.size && seen.size === 44, "One or more runes are missing.");
  assert([...levelCounts].every(([level, count]) => countsByLevel.get(level) === count), "Unexpected rune counts by level.");
  assert(countsByKind.get("rune") === 32 && countsByKind.get("diacritic") === 12, "Unexpected rune counts by kind.");
  const inth = documents.find((document) => document.flags?.["olegs-qol"]?.contentId === "runesmith.diacritic.inth");
  const sar = documents.find((document) => document.flags?.["olegs-qol"]?.contentId === "runesmith.diacritic.sar");
  const eck = documents.find((document) => document.flags?.["olegs-qol"]?.contentId === "runesmith.diacritic.eck");
  const nesh = documents.find((document) => document.flags?.["olegs-qol"]?.contentId === "runesmith.diacritic.nesh");
  assert(eck?.system.traits.value.includes("magical") && nesh?.system.traits.value.includes("magical"), "Eck- and Nesh- must have magical.");
  assert(!inth?.system.traits.value.includes("magical") && inth?.system.traits.value.includes("divine") && inth.system.traits.value.includes("unholy"), "Inth- traits are incorrect.");
  assert(!sar?.system.traits.value.includes("magical") && sar?.system.traits.value.includes("divine") && sar.system.traits.value.includes("holy"), "Sar- traits are incorrect.");
  for (const [contentId, expectedControl] of controlDocuments) {
    const document = documents.find((entry) => entry.flags?.["olegs-qol"]?.contentId === contentId);
    assert(document?._id === expectedControl._id && document.folder === expectedControl.folder, `${contentId}: control document identity changed.`);
  }
} finally {
  await database.close();
}

console.log("Oleg's QoL Content pack verification passed.");
