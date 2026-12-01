// Petit client des services web CloudKit, authentifié par une clé serveur
// (« Server-to-Server Key » de la console CloudKit).
//
// Variables d'environnement :
//   CLOUDKIT_KEY_ID           identifiant de la clé, donné par la console
//   CLOUDKIT_PRIVATE_KEY      clé privée PEM (ou CLOUDKIT_PRIVATE_KEY_FILE : chemin du .pem)
//   CLOUDKIT_ENVIRONMENT      development (par défaut) ou production

import crypto from 'node:crypto';
import fs from 'node:fs';

const container = 'iCloud.com.cabbry.essayer';
const environment = process.env.CLOUDKIT_ENVIRONMENT || 'development';
const keyId = process.env.CLOUDKIT_KEY_ID;
const privateKey = process.env.CLOUDKIT_PRIVATE_KEY
  || (process.env.CLOUDKIT_PRIVATE_KEY_FILE && fs.readFileSync(process.env.CLOUDKIT_PRIVATE_KEY_FILE, 'utf8'));

export const env = environment;

if (!['development', 'production'].includes(environment)) {
  throw new Error(`CLOUDKIT_ENVIRONMENT inconnu : ${environment}`);
}

/** Appelle `/database/1/<conteneur>/<environnement>/public/<chemin>`. */
async function call(endpoint, body) {
  if (!keyId || !privateKey) throw new Error('CLOUDKIT_KEY_ID et CLOUDKIT_PRIVATE_KEY sont nécessaires.');
  const subpath = `/database/1/${container}/${environment}/public/${endpoint}`;
  const json = JSON.stringify(body);
  const date = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const bodyHash = crypto.createHash('sha256').update(json).digest('base64');
  const signature = crypto.sign('sha256', Buffer.from(`${date}:${bodyHash}:${subpath}`), privateKey).toString('base64');
  const response = await fetch(`https://api.apple-cloudkit.com${subpath}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Apple-CloudKit-Request-KeyID': keyId,
      'X-Apple-CloudKit-Request-ISO8601Date': date,
      'X-Apple-CloudKit-Request-SignatureV1': signature,
    },
    body: json,
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`CloudKit ${endpoint} : ${response.status} ${text}`);
  return JSON.parse(text);
}

/** Toutes les fiches d'une requête, page après page. */
export async function query(recordType, { filterBy = [], sortBy = [], desiredKeys } = {}) {
  const records = [];
  let continuationMarker;
  do {
    const page = await call('records/query', {
      query: { recordType, filterBy, sortBy },
      desiredKeys,
      resultsLimit: 200,
      continuationMarker,
    });
    for (const record of page.records ?? []) {
      if (record.serverErrorCode) throw new Error(`${recordType} : ${record.serverErrorCode} ${record.reason ?? ''}`);
      records.push(record);
    }
    continuationMarker = page.continuationMarker;
  } while (continuationMarker);
  return records;
}

/**
 * Envoie des opérations par paquets de 200 (la limite de CloudKit).
 * Renvoie les fiches enregistrées et les refus (par exemple une fiche
 * qui existe déjà, pour une opération « create »).
 */
export async function modify(operations) {
  const saved = [];
  const rejected = [];
  for (let i = 0; i < operations.length; i += 200) {
    const page = await call('records/modify', { operations: operations.slice(i, i + 200), atomic: false });
    for (const record of page.records ?? []) (record.serverErrorCode ? rejected : saved).push(record);
  }
  return { saved, rejected };
}

/** Un champ chaîne, ou rien si la valeur est vide. */
export const text = (value) => (value ? { value } : undefined);

/** Un champ date : midi UTC du jour « 2026-12-24 ». */
export const dayDate = (key) => ({ value: Date.parse(`${key}T12:00:00Z`), type: 'TIMESTAMP' });

/** Retire les champs vides d'un objet `fields`. */
export const fields = (object) => Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined));
