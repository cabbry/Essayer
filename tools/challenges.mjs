// Les défis des listes intégrées de l'appli, lus directement dans les
// fichiers Swift, et le même choix du défi du jour que l'appli
// (`Challenges.builtIn(forDay:)` et `builtInReplacement(forDay:)`).
//
// Sert à remplir le premier calendrier des auteurs (voir docs/backend.md) :
// les jours importés sont exactement ceux que l'appli aurait choisis.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'Essayer', 'Model');
const french = fs.readFileSync(path.join(root, 'Challenges.swift'), 'utf8');
const english = fs.readFileSync(path.join(root, 'ChallengesEnglish.swift'), 'utf8');

/** Le tableau de chaînes Swift `name: [String] = [ ... ]` d'un fichier. */
function swiftList(source, name) {
  const start = source.search(new RegExp(`static let ${name}: \\[String\\] = \\[`));
  if (start < 0) throw new Error(`Liste introuvable : ${name}`);
  const body = source.slice(start, source.indexOf('\n    ]', start));
  return [...body.matchAll(/^\s+("(?:[^"\\]|\\.)*"),\s*$/gm)].map((m) => JSON.parse(m[1]));
}

export const seasons = ['spring', 'summer', 'autumn', 'winter'];
const capitalized = (s) => s[0].toUpperCase() + s.slice(1);

export const lists = {
  general: { fr: swiftList(french, 'general'), en: swiftList(english, 'englishGeneral') },
  replacement: { fr: swiftList(french, 'replacements'), en: swiftList(english, 'englishReplacements') },
};
for (const season of seasons) {
  lists[season] = { fr: swiftList(french, season), en: swiftList(english, `english${capitalized(season)}`) };
}
for (const [name, list] of Object.entries(lists)) {
  if (list.fr.length !== list.en.length) {
    throw new Error(`${name} : ${list.fr.length} défis en français, ${list.en.length} en anglais`);
  }
}

/** Le catalogue complet : un élément par défi, avec son type et sa saison. */
export function catalog() {
  const items = [];
  const add = (kind, season, list) => list.fr.forEach((fr, i) => items.push({ fr, en: list.en[i], kind, season }));
  add('general', null, lists.general);
  for (const season of seasons) add('season', season, lists[season]);
  add('replacement', null, lists.replacement);
  return items;
}

export const englishOf = new Map(catalog().map((c) => [c.fr, c.en]));

// --- Le générateur pseudo-aléatoire de l'appli (SplitMix64) et le mélange de
// la bibliothèque standard de Swift (`shuffled(using:)`), à l'identique.

const MASK = (1n << 64n) - 1n;

function splitMix(seed) {
  let state = BigInt(seed) & MASK;
  return () => {
    state = (state + 0x9E3779B97F4A7C15n) & MASK;
    let z = state;
    z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & MASK;
    z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & MASK;
    return z ^ (z >> 31n);
  };
}

/** `RandomNumberGenerator.next(upperBound:)` (méthode de Lemire). */
function nextBelow(next, upperBound) {
  const bound = BigInt(upperBound);
  let product = next() * bound;
  if ((product & MASK) < bound) {
    const threshold = ((MASK + 1n) - bound) % bound;
    while ((product & MASK) < threshold) product = next() * bound;
  }
  return Number(product >> 64n);
}

/** `Array.shuffled(using:)` de Swift. */
function swiftShuffled(array, next) {
  const result = [...array];
  let amount = result.length;
  let current = 0;
  while (amount > 1) {
    const random = nextBelow(next, amount);
    amount -= 1;
    [result[current], result[current + random]] = [result[current + random], result[current]];
    current += 1;
  }
  return result;
}

const order = swiftShuffled([...lists.general.fr.keys()], splitMix(0xE55A1E2));

// --- Le calendrier, en jours entiers (grégorien, sans fuseau horaire).

const dayNumber = (y, m, d) => Date.UTC(y, m - 1, d) / 86400000;
const mod = (a, n) => ((a % n) + n) % n;

/** « 2026-12-24 » → [2026, 12, 24]. */
export const parseDay = (key) => key.split('-').map(Number);

/** Le jour qui suit, au format « 2026-12-24 ». */
export function addDays(key, count) {
  const [y, m, d] = parseDay(key);
  return new Date(Date.UTC(y, m - 1, d + count)).toISOString().slice(0, 10);
}

function seasonStart(y, m) {
  if (m >= 3 && m <= 5) return [y, 3];
  if (m >= 6 && m <= 8) return [y, 6];
  if (m >= 9 && m <= 11) return [y, 9];
  return m === 12 ? [y, 12] : [y - 1, 12];
}

const seasonOf = (m) => (m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter');

/** Le défi du jour des listes intégrées (texte français). */
export function builtIn(key, disabled = new Set()) {
  const [y, m, d] = parseDay(key);
  const [startYear, startMonth] = seasonStart(y, m);
  const dayInSeason = dayNumber(y, m, d) - dayNumber(startYear, startMonth, 1);
  if (dayInSeason % 4 === 0) {
    const pool = lists[seasonOf(m)].fr;
    const candidate = pool[(Math.floor(dayInSeason / 4) + startYear * 7) % pool.length];
    if (!disabled.has(candidate)) return candidate;
  }
  const index = mod(dayNumber(y, m, d) - dayNumber(2026, 1, 1), order.length);
  for (let step = 0; step < order.length; step++) {
    const candidate = lists.general.fr[order[(index + step) % order.length]];
    if (!disabled.has(candidate)) return candidate;
  }
  return lists.general.fr[order[index]];
}

/** Le défi de remplacement des listes intégrées (texte français). */
export function builtInReplacement(key, disabled = new Set()) {
  const [y, m, d] = parseDay(key);
  const list = lists.replacement.fr;
  const index = mod(dayNumber(y, m, d) - dayNumber(2026, 1, 1), list.length);
  for (let step = 0; step < list.length; step++) {
    const candidate = list[(index + step) % list.length];
    if (!disabled.has(candidate)) return candidate;
  }
  return list[index];
}
