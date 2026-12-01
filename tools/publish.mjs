// Publie le calendrier : copie les brouillons (`Draft`) d'hier aux
// 10 prochains jours vers les jours publics (`Day`), que l'appli lit.
// Lancé chaque nuit par .github/workflows/publish-days.yml.
//
//   node tools/publish.mjs [jours]     (10 par défaut)

import { addDays } from './challenges.mjs';
import { query, modify, text, dayDate, fields, env } from './cloudkit.mjs';

const ahead = Number(process.argv[2] ?? 10);
const today = new Date().toISOString().slice(0, 10);
const from = addDays(today, -1);
const to = addDays(today, ahead);

const drafts = await query('Draft', {
  filterBy: [
    { fieldName: 'date', comparator: 'GREATER_THAN_OR_EQUALS', fieldValue: dayDate(from) },
    { fieldName: 'date', comparator: 'LESS_THAN_OR_EQUALS', fieldValue: dayDate(to) },
  ],
  sortBy: [{ fieldName: 'date', ascending: true }],
});

const operations = drafts
  .filter((d) => d.fields.day?.value && d.fields.fr?.value)
  .map((d) => {
    const f = d.fields;
    return {
      operationType: 'forceReplace',
      record: {
        recordType: 'Day',
        recordName: `day-${f.day.value}`,
        fields: fields({
          day: text(f.day.value),
          date: dayDate(f.day.value),
          fr: text(f.fr.value),
          en: text(f.en?.value || f.fr.value),
          replacementFr: text(f.replacementFr?.value),
          replacementEn: text(f.replacementEn?.value || f.replacementFr?.value),
        }),
      },
    };
  });

const { saved, rejected } = await modify(operations);
console.log(`Environnement : ${env} — du ${from} au ${to} : ${saved.length} jour(s) publié(s), ${rejected.length} refus.`);
for (const r of rejected) console.log(`  ${r.recordName} : ${r.serverErrorCode} ${r.reason ?? ''}`);

const missing = [];
for (let key = from; key <= to; key = addDays(key, 1)) {
  if (!drafts.some((d) => d.fields.day?.value === key)) missing.push(key);
}
if (missing.length) console.log(`Sans brouillon (l'appli prendra ses listes intégrées) : ${missing.join(', ')}`);
if (rejected.length) process.exit(1);
