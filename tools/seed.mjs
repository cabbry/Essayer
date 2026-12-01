// Remplit CloudKit pour démarrer le calendrier des auteurs :
//   - le catalogue (`ChallengeText`) avec les 400 défis des listes intégrées ;
//   - les brouillons (`Draft`) des N prochains jours, avec le défi et le
//     remplaçant que l'appli aurait choisis.
//
// Ne remplace jamais une fiche existante : on peut le relancer sans écraser
// le travail des auteurs.
//
//   node tools/seed.mjs [jours]        (365 par défaut)

import crypto from 'node:crypto';
import { builtIn, builtInReplacement, catalog, englishOf, addDays } from './challenges.mjs';
import { query, modify, text, dayDate, fields, env } from './cloudkit.mjs';

const days = Number(process.argv[2] ?? 365);
const today = new Date().toISOString().slice(0, 10);

const disabled = new Set(
  (await query('DisabledChallenge', { desiredKeys: ['challenge'] })).map((r) => r.fields.challenge?.value).filter(Boolean),
);
console.log(`Environnement : ${env} — ${disabled.size} défi(s) retiré(s) pris en compte.`);

const textId = (fr) => 'text-' + crypto.createHash('sha1').update(fr).digest('hex').slice(0, 16);

const catalogOps = catalog().map((c) => ({
  operationType: 'create',
  record: {
    recordType: 'ChallengeText',
    recordName: textId(c.fr),
    fields: fields({
      fr: text(c.fr),
      en: text(c.en),
      kind: text(c.kind),
      season: text(c.season),
      active: { value: disabled.has(c.fr) ? 0 : 1 },
    }),
  },
}));

const draftOps = [];
for (let i = 0; i < days; i++) {
  const day = addDays(today, i);
  const fr = builtIn(day, disabled);
  const replacementFr = builtInReplacement(day, disabled);
  draftOps.push({
    operationType: 'create',
    record: {
      recordType: 'Draft',
      recordName: `draft-${day}`,
      fields: fields({
        day: text(day),
        date: dayDate(day),
        fr: text(fr),
        en: text(englishOf.get(fr)),
        replacementFr: text(replacementFr),
        replacementEn: text(englishOf.get(replacementFr)),
      }),
    },
  });
}

for (const [label, operations] of [['Catalogue', catalogOps], ['Brouillons', draftOps]]) {
  const { saved, rejected } = await modify(operations);
  const existing = rejected.filter((r) => r.serverErrorCode === 'CONFLICT').length;
  console.log(`${label} : ${saved.length} créé(s), ${existing} déjà là, ${rejected.length - existing} refus.`);
  for (const r of rejected.filter((r) => r.serverErrorCode !== 'CONFLICT').slice(0, 5)) {
    console.log(`  ${r.recordName} : ${r.serverErrorCode} ${r.reason ?? ''}`);
  }
}
