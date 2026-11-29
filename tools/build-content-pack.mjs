import { rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import source from "../data/runesmith-content.json" with { type: "json" };

const require = createRequire(import.meta.url);
const { ClassicLevel } = require("classic-level");
const moduleRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = resolve(moduleRoot, "packs/content");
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

function validateSource(data) {
  assert(data.schemaVersion === 1, "Unsupported content source schema version.");
  assert(data.pack?.name === "content" && data.pack.type === "Item" && data.pack.system === "pf2e", "Invalid content pack metadata.");
  assert(data.folders.length === 7, "The content pack must contain exactly the Runesmith folder structure.");
  assert(data.documents.length === 44, "The content pack must contain exactly 44 rune documents.");

  const folderIds = new Set(data.folders.map((folder) => folder._id));
  const expectedLevels = [1, 5, 9, 13, 17];
  const levelFolders = data.folders.filter((folder) => /^Level \d+$/.test(folder.name));
  assert(levelFolders.map((folder) => Number(folder.name.slice(6))).join(",") === expectedLevels.join(","), "Rune level folders must be ordered 1, 5, 9, 13, 17.");
  assert(levelFolders.every((folder, index) => folder.sort === (index + 1) * 100), "Rune level folder sorting is invalid.");

  const contentIds = new Set();
  const documentIds = new Set();
  const countsByLevel = new Map();
  const countsByKind = new Map();
  for (const document of data.documents) {
    const runesmith = document.flags?.["olegs-qol"]?.runesmith;
    const contentId = document.flags?.["olegs-qol"]?.contentId;
    assert(typeof document.name === "string" && document.name.length > 0, "Rune documents must have names.");
    assert(typeof document.system?.description?.value === "string" && document.system.description.value.length > 0, `${document.name}: missing description.`);
    assert(document.type === "feat", `${document.name}: rune documents must use the PF2e feat item type.`);
    assert(Array.isArray(document.system?.rules) && document.system.rules.length === 0, `${document.name}: Rule Elements are not allowed.`);
    assert(folderIds.has(document.folder), `${document.name}: unknown folder.`);
    assert(typeof document._id === "string" && !documentIds.has(document._id), `${document.name}: _id must be unique.`);
    assert(typeof contentId === "string" && !contentIds.has(contentId), `${document.name}: contentId must be unique.`);
    assert(["rune", "diacritic"].includes(runesmith?.kind), `${document.name}: invalid rune kind.`);
    assert(Number.isInteger(runesmith?.level) && Array.isArray(runesmith?.usage), `${document.name}: invalid runesmith metadata.`);
    assert(document.system.level?.value === runesmith.level, `${document.name}: level flag mismatch.`);
    assert(document.folder === `OQolFldLevel${String(runesmith.level).padStart(3, "0")}x`, `${document.name}: incorrect level folder.`);
    assert(runesmith.usage.length > 0, `${document.name}: missing usage.`);
    assert(document.system.traits?.value?.includes("rune") && document.system.traits.value.includes("runesmith"), `${document.name}: missing common traits.`);
    assert(runesmith.kind === "diacritic" ? document.img === redDiacriticIcon : document.img === blueRuneIcon, `${document.name}: incorrect rune icon.`);
    assert(!document.system.traits?.otherTags?.includes("diacritic"), `${document.name}: diacritic must not be stored in Other Tags.`);
    assert(runesmith.kind !== "diacritic" || runesmith.level !== 5 || document.system.traits.value.includes("magical"), `${document.name}: Level 5 diacritics must have magical.`);
    assert(contentId === `runesmith.${runesmith.kind}.${contentId.split(".").at(-1)}` && /^runesmith\.(rune|diacritic)\.[a-z]+$/.test(contentId), `${document.name}: invalid contentId.`);
    assert(!/[А-Яа-яЁё]/u.test(JSON.stringify(document)), `${document.name}: rune documents must be English only.`);
    documentIds.add(document._id);
    contentIds.add(contentId);
    countsByLevel.set(runesmith.level, (countsByLevel.get(runesmith.level) ?? 0) + 1);
    countsByKind.set(runesmith.kind, (countsByKind.get(runesmith.kind) ?? 0) + 1);
  }
  assert([...levelCounts].every(([level, count]) => countsByLevel.get(level) === count), "Unexpected rune counts by level.");
  assert(countsByKind.get("rune") === 32 && countsByKind.get("diacritic") === 12, "Unexpected rune counts by kind.");
  const inth = data.documents.find((document) => document.flags?.["olegs-qol"]?.contentId === "runesmith.diacritic.inth");
  const sar = data.documents.find((document) => document.flags?.["olegs-qol"]?.contentId === "runesmith.diacritic.sar");
  const eck = data.documents.find((document) => document.flags?.["olegs-qol"]?.contentId === "runesmith.diacritic.eck");
  const nesh = data.documents.find((document) => document.flags?.["olegs-qol"]?.contentId === "runesmith.diacritic.nesh");
  assert(eck?.system.traits.value.includes("magical") && nesh?.system.traits.value.includes("magical"), "Eck- and Nesh- must have magical.");
  assert(!inth?.system.traits.value.includes("magical") && inth?.system.traits.value.includes("divine") && inth.system.traits.value.includes("unholy"), "Inth- traits are incorrect.");
  assert(!sar?.system.traits.value.includes("magical") && sar?.system.traits.value.includes("divine") && sar.system.traits.value.includes("holy"), "Sar- traits are incorrect.");
  for (const [contentId, expected] of controlDocuments) {
    const document = data.documents.find((entry) => entry.flags?.["olegs-qol"]?.contentId === contentId);
    assert(document?._id === expected._id && document.folder === expected.folder, `${contentId}: control document identity changed.`);
  }
}

function folderDocument(folder) {
  return {
    _id: folder._id,
    name: folder.name,
    type: "Item",
    folder: folder.folder,
    sort: folder.sort,
    sorting: folder.sorting,
    color: null,
    flags: {}
  };
}

function itemDocument(document) {
  return {
    ...document,
    ownership: { default: 0 },
    effects: [],
    _stats: {
      coreVersion: "14.364",
      systemId: "pf2e",
      systemVersion: "8.4.0",
      compendiumSource: null,
      duplicateSource: null,
      exportSource: null
    }
  };
}

validateSource(source);
await rm(outputPath, { recursive: true, force: true });

const database = new ClassicLevel(outputPath, { keyEncoding: "utf8", valueEncoding: "json" });
try {
  await database.open();
  const entries = [
    ...source.folders.map((folder) => ({ type: "put", key: `!folders!${folder._id}`, value: folderDocument(folder) })),
    ...source.documents.map((document) => ({ type: "put", key: `!items!${document._id}`, value: itemDocument(document) }))
  ];
  await database.batch(entries);
} finally {
  await database.close();
}

console.log(`Built ${source.documents.length} documents and ${source.folders.length} folders in packs/content.`);
