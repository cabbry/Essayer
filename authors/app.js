// Page des auteurs : calendrier des défis (Draft), catalogue (ChallengeText)
// et statistiques (Attempt, Dislike), dans la base publique CloudKit.
// Voir docs/backend.md.

'use strict';

(() => {
  const config = window.ESSAYER;
  const params = new URLSearchParams(location.search);
  const env = params.get('env') || (config.tokens.production ? 'production' : 'development');

  const seasonNames = { spring: 'Printemps', summer: 'Été', autumn: 'Automne', winter: 'Hiver' };
  const kindNames = { general: 'Général', season: 'Saison', replacement: 'Remplacement' };

  // --- Petits outils

  const $ = (selector, root = document) => root.querySelector(selector);

  /** Crée un élément : `el('p', { class: 'x', onclick }, 'texte', enfant)`. */
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props ?? {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'class') node.className = value;
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key === 'value') node.value = value;
      else if (key in node && typeof value !== 'string') node[key] = value;
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat(Infinity)) {
      if (child === undefined || child === null || child === false) continue;
      node.append(child instanceof Node ? child : String(child));
    }
    return node;
  }

  const pad = (n) => String(n).padStart(2, '0');
  const localKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = localKey();
  const tomorrow = addDays(today, 1);

  function addDays(key, count) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + count)).toISOString().slice(0, 10);
  }
  const dayMillis = (key) => Date.parse(`${key}T12:00:00Z`);
  const daysBetween = (a, b) => Math.round((dayMillis(b) - dayMillis(a)) / 86400000);
  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const fmtDay = (key, options = { day: 'numeric', month: 'short' }) =>
    new Date(dayMillis(key)).toLocaleDateString('fr-FR', { ...options, timeZone: 'UTC' });
  const longDay = (key) => capitalize(fmtDay(key, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  const normalize = (s) => (s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

  function seasonOf(key) {
    const m = Number(key.slice(5, 7));
    return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
  }

  // Les jours publics (Day) vont d'hier à dans 10 jours, en jours UTC, comme
  // tools/publish.mjs, lancé chaque nuit.
  const utcToday = () => new Date().toISOString().slice(0, 10);
  const inPublicWindow = (key) => key >= addDays(utcToday(), -1) && key <= addDays(utcToday(), 10);

  // --- Champs CloudKit

  const val = (record, name) => record?.fields?.[name]?.value ?? '';
  const str = (value) => (value && value.trim() ? { value: value.trim() } : undefined);
  const compact = (object) => Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined));
  const dateField = (key) => ({ value: dayMillis(key), type: 'TIMESTAMP' });
  const isActive = (record) => val(record, 'active') !== 0;

  const valuesOf = (record) => ({
    fr: val(record, 'fr'), en: val(record, 'en'),
    replacementFr: val(record, 'replacementFr'), replacementEn: val(record, 'replacementEn'),
  });

  const draftFields = (key, v) => compact({
    day: { value: key }, date: dateField(key),
    fr: str(v.fr), en: str(v.en), replacementFr: str(v.replacementFr), replacementEn: str(v.replacementEn),
  });

  /** Ce qu'on publie : l'anglais manquant est remplacé par le français. */
  const publicFields = (key, v) => compact({
    day: { value: key }, date: dateField(key),
    fr: str(v.fr), en: str(v.en) ?? str(v.fr),
    replacementFr: str(v.replacementFr), replacementEn: str(v.replacementEn) ?? str(v.replacementFr),
  });

  function isPublishedAsIs(draft, day) {
    if (!draft || !day) return false;
    const expected = publicFields(val(draft, 'day'), valuesOf(draft));
    return ['fr', 'en', 'replacementFr', 'replacementEn'].every((name) => (expected[name]?.value ?? '') === val(day, name));
  }

  const errorCode = (e) => e?.ckErrorCode || e?.serverErrorCode || e?.code || '';

  function describe(e) {
    switch (errorCode(e)) {
      case 'ACCESS_DENIED': return "Ton compte n'a pas le droit de faire ça (rôle « Auteur » manquant ?).";
      case 'CONFLICT': return "Quelqu'un vient de modifier cette fiche. Clique sur « Actualiser » pour voir sa version.";
      case 'AUTHENTICATION_REQUIRED':
      case 'AUTHENTICATION_FAILED': return 'Ta session a expiré : reconnecte-toi.';
      default: return `${errorCode(e) || 'Erreur'} : ${e?.reason || e?.message || e}`;
    }
  }

  // --- CloudKit

  CloudKit.configure({
    locale: 'fr-fr',
    containers: [{
      containerIdentifier: config.container,
      apiTokenAuth: {
        apiToken: config.tokens[env],
        persist: true,
        signInButton: { id: 'sign-in', theme: 'black' },
        signOutButton: { id: 'sign-out', theme: 'white-with-outline' },
      },
      environment: env,
    }],
  });
  const container = CloudKit.getDefaultContainer();
  const db = container.publicCloudDatabase;

  /** Toutes les fiches d'une requête, page après page. */
  async function queryAll(recordType, { filterBy = [], sortBy = [], desiredKeys } = {}) {
    const records = [];
    let response = await db.performQuery({ recordType, filterBy, sortBy }, { resultsLimit: 200, desiredKeys });
    for (;;) {
      if (response.hasErrors) throw response.errors[0];
      records.push(...response.records);
      if (!response.moreComing) return records;
      response = await db.performQuery(response);
    }
  }

  /** Envoie un lot d'opérations ; renvoie les fiches enregistrées, lève la première erreur. */
  async function commit(build) {
    const response = await build(db.newRecordsBatch()).commit();
    return { records: response.records ?? [], errors: response.hasErrors ? response.errors : [] };
  }

  async function textId(fr) {
    const hash = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(fr));
    return 'text-' + [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
  }

  // --- État

  const state = {
    drafts: new Map(),   // « 2026-12-24 » → Draft
    days: new Map(),     // « 2026-12-24 » → Day (publié)
    catalog: [],         // ChallengeText
    byFr: new Map(),     // texte français → ChallengeText
    usage: new Map(),    // texte français → jours où il est prévu (triés)
    month: today.slice(0, 7),
    tab: 'calendar',
    catalogFilter: 'all',
    catalogSearch: '',
    stats: null,
    authors: null,       // Author (demandes d'accès et auteurs), null si illisible
    grants: new Map(),   // identifiant → AuthorGrant (preuve du rôle)
    userId: '',          // identifiant CloudKit du compte connecté
  };

  async function loadAll() {
    const [drafts, catalog, days] = await Promise.all([
      queryAll('Draft', {
        filterBy: [{ fieldName: 'date', comparator: 'GREATER_THAN_OR_EQUALS', fieldValue: dateField(addDays(today, -60)) }],
        sortBy: [{ fieldName: 'date', ascending: true }],
      }),
      queryAll('ChallengeText'),
      queryAll('Day', {
        filterBy: [{ fieldName: 'date', comparator: 'GREATER_THAN_OR_EQUALS', fieldValue: dateField(addDays(today, -3)) }],
      }),
    ]);
    state.drafts = new Map(drafts.map((r) => [val(r, 'day'), r]));
    state.days = new Map(days.map((r) => [val(r, 'day'), r]));
    state.catalog = catalog;
    reindex();
    await loadAuthors();
  }

  function reindex() {
    state.byFr = new Map(state.catalog.map((r) => [val(r, 'fr'), r]));
    state.usage = new Map();
    for (const [day, record] of state.drafts) {
      for (const name of ['fr', 'replacementFr']) {
        const text = val(record, name);
        if (!text) continue;
        if (!state.usage.has(text)) state.usage.set(text, []);
        state.usage.get(text).push(day);
      }
    }
    for (const list of state.usage.values()) list.sort();
  }

  /** « prochain le 3 mars · prévu 2 fois », sans compter `exceptDay`. */
  function usageLabel(text, exceptDay) {
    const days = (state.usage.get(text) ?? []).filter((d) => d !== exceptDay);
    const future = days.filter((d) => d >= today);
    const past = days.filter((d) => d < today);
    const parts = [];
    if (future.length) parts.push(`prochain le ${fmtDay(future[0])}`);
    else if (past.length) parts.push(`dernier le ${fmtDay(past[past.length - 1])}`);
    else parts.push('jamais prévu');
    if (future.length > 1) parts.push(`prévu ${future.length} fois`);
    return parts.join(' · ');
  }

  // --- Vues

  function show(name) {
    for (const view of document.querySelectorAll('.view')) view.hidden = view.id !== `view-${name}`;
  }

  function fatal(e) {
    console.error(e);
    $('#error-text').textContent = describe(e);
    show('error');
  }

  let toastTimer;
  function toast(message, isError = false) {
    const box = $('#toast');
    box.textContent = message;
    box.className = `show${isError ? ' error' : ''}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.className = ''; }, isError ? 6000 : 2500);
  }

  function selectTab(tab) {
    state.tab = tab;
    for (const button of document.querySelectorAll('[role=tab]')) {
      button.setAttribute('aria-selected', String(button.dataset.tab === tab));
    }
    for (const name of ['calendar', 'catalog', 'stats', 'authors']) $(`#tab-${name}`).hidden = name !== tab;
    render();
  }

  function render() {
    if (state.tab === 'calendar') renderCalendar();
    else if (state.tab === 'catalog') renderCatalog();
    else if (state.tab === 'stats') renderStats();
    else renderAuthors();
  }

  // --- Calendrier

  function renderCalendar() {
    const root = $('#tab-calendar');
    const [y, m] = state.month.split('-').map(Number);
    const title = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const goTo = (month) => { state.month = month; renderCalendar(); };
    const shift = (n) => goTo(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));

    const missing = [];
    for (let i = 1; i <= 60; i++) if (!state.drafts.has(addDays(today, i))) missing.push(addDays(today, i));

    const list = el('ol', { class: 'days' });
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
    for (let d = 1; d <= count; d++) list.append(dayRow(`${state.month}-${pad(d)}`));

    root.replaceChildren(
      el('div', { class: 'toolbar' },
        el('button', { class: 'icon', type: 'button', 'aria-label': 'Mois précédent', onclick: () => shift(-1) }, '‹'),
        el('h2', {}, capitalize(title)),
        el('button', { class: 'icon', type: 'button', 'aria-label': 'Mois suivant', onclick: () => shift(1) }, '›'),
        el('button', { class: 'ghost', type: 'button', onclick: () => goTo(today.slice(0, 7)) }, "Aujourd'hui"),
      ),
      missing.length
        ? el('p', { class: 'notice warn' },
          `${missing.length} jour(s) sans défi dans les 60 prochains jours, le premier le ${fmtDay(missing[0], { weekday: 'long', day: 'numeric', month: 'long' })}. `,
          "Ces jours-là, l'appli reprend ses listes intégrées.")
        : '',
      list,
    );
  }

  function dayStatus(key, draft, day) {
    if (key < today) return { label: 'Passé', tone: '' };
    if (key === today) return { label: "Aujourd'hui", tone: 'accent' };
    if (!draft) return { label: 'Sans défi', tone: 'warn' };
    if (isPublishedAsIs(draft, day)) return { label: 'Publié', tone: 'ok' };
    if (inPublicWindow(key)) return { label: 'Publié cette nuit', tone: 'info' };
    return { label: 'Prévu', tone: '' };
  }

  function warnings(key, draft) {
    if (!draft || key < today) return null;
    const items = [];
    const fr = val(draft, 'fr');
    const close = (state.usage.get(fr) ?? []).filter((d) => d !== key && Math.abs(daysBetween(d, key)) < 90);
    if (close.length) items.push(['warn', `Aussi le ${close.map((d) => fmtDay(d)).join(', ')}`]);
    const text = state.byFr.get(fr);
    if (text && !isActive(text)) items.push(['warn', 'Désactivé dans le catalogue']);
    if (!text) items.push(['', 'Hors catalogue']);
    if (!val(draft, 'en')) items.push(['warn', 'Anglais manquant']);
    if (!val(draft, 'replacementFr')) items.push(['warn', 'Pas de remplacement']);
    else if (!val(draft, 'replacementEn')) items.push(['warn', 'Remplacement sans anglais']);
    if (!items.length) return null;
    return el('ul', { class: 'warnings' }, items.map(([tone, label]) => el('li', { class: `chip ${tone}` }, label)));
  }

  function dayRow(key) {
    const draft = state.drafts.get(key);
    const status = dayStatus(key, draft, state.days.get(key));
    const editable = key >= tomorrow;
    const row = el('li', { class: ['day', key === today && 'today', key < today && 'past', editable && 'editable'].filter(Boolean).join(' ') },
      el('div', { class: 'day-date' },
        el('span', { class: 'weekday' }, fmtDay(key, { weekday: 'short' }).replace('.', '')),
        el('span', { class: 'num' }, Number(key.slice(8)))),
      el('div', { class: 'day-body' },
        draft
          ? [
            el('p', { class: 'fr' }, val(draft, 'fr')),
            val(draft, 'en') ? el('p', { class: 'en' }, val(draft, 'en')) : null,
            el('p', { class: 'replacement' }, el('span', { class: 'label' }, 'Remplacement'), val(draft, 'replacementFr') || '—'),
          ]
          : el('p', { class: 'empty' }, key < today ? 'Pas de brouillon' : "Pas de défi prévu : l'appli prendra ses listes intégrées."),
        warnings(key, draft)),
      el('div', { class: 'day-side' }, el('span', { class: `chip ${status.tone}` }, status.label)),
    );
    if (editable) {
      row.tabIndex = 0;
      row.setAttribute('role', 'button');
      row.setAttribute('aria-label', `Modifier le ${longDay(key)}`);
      row.addEventListener('click', () => openDayEditor(key));
      row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDayEditor(key); } });
    }
    return row;
  }

  const field = (label, control) => el('label', { class: 'field' }, el('span', {}, label), control);
  const textarea = (value, rows = 2) => el('textarea', { rows, value });

  /** Liste de choix dans le catalogue ; `onPick(record)` reçoit le défi choisi. */
  function picker({ kinds, season, exceptDay, onPick }) {
    const input = el('input', { type: 'search', placeholder: 'Chercher (français ou anglais)…' });
    const results = el('ul', { class: 'picker-results' });
    const details = el('details', { class: 'picker' }, el('summary', {}, 'Choisir dans le catalogue'), input, results);

    const update = () => {
      const q = normalize(input.value.trim());
      const items = state.catalog
        .filter((r) => isActive(r) && kinds.includes(val(r, 'kind')))
        .filter((r) => !season || val(r, 'kind') !== 'season' || val(r, 'season') === season)
        .filter((r) => !q || normalize(val(r, 'fr')).includes(q) || normalize(val(r, 'en')).includes(q))
        .map((r) => ({ r, future: (state.usage.get(val(r, 'fr')) ?? []).filter((d) => d >= today && d !== exceptDay).length }))
        // Défis de saison d'abord, puis les moins prévus.
        .sort((a, b) => (val(b.r, 'kind') === 'season') - (val(a.r, 'kind') === 'season') || a.future - b.future
          || val(a.r, 'fr').localeCompare(val(b.r, 'fr'), 'fr'))
        .slice(0, 80);
      results.replaceChildren(...items.map(({ r }) => el('li', {},
        el('button', { type: 'button', onclick: () => { onPick(r); details.open = false; } },
          el('div', { class: 'fr' }, val(r, 'fr'),
            val(r, 'kind') === 'season' ? [' ', el('span', { class: 'chip accent' }, seasonNames[val(r, 'season')] ?? 'Saison')] : null),
          el('div', { class: 'en' }, val(r, 'en')),
          el('div', { class: 'usage' }, usageLabel(val(r, 'fr'), exceptDay))))));
      if (!items.length) results.append(el('li', { class: 'muted', style: 'padding:.5rem .7rem' }, 'Aucun défi trouvé.'));
    };
    input.addEventListener('input', update);
    details.addEventListener('toggle', () => { if (details.open) { update(); input.focus(); } });
    return details;
  }

  function openDialog(content) {
    const dialog = $('#dialog');
    dialog.replaceChildren(content);
    dialog.showModal();
    return dialog;
  }

  function openDayEditor(key) {
    const draft = state.drafts.get(key);
    const v = valuesOf(draft);
    const inputs = {
      fr: textarea(v.fr), en: textarea(v.en),
      replacementFr: textarea(v.replacementFr), replacementEn: textarea(v.replacementEn),
    };
    const error = el('p', { class: 'error' });
    const save = el('button', { class: 'primary', type: 'submit' }, 'Enregistrer');
    const published = inPublicWindow(key);

    const form = el('form', { class: 'editor', method: 'dialog' },
      el('header', {},
        el('h2', {}, longDay(key)),
        el('p', { class: 'muted' }, published
          ? 'Ce jour est déjà dans le calendrier public : il sera mis à jour tout de suite.'
          : 'Ce jour sera publié 10 jours avant, automatiquement.')),
      el('fieldset', {},
        el('legend', {}, 'Défi du jour'),
        field('Français', inputs.fr),
        field('Anglais', inputs.en),
        picker({
          kinds: ['general', 'season'], season: seasonOf(key), exceptDay: key,
          onPick: (r) => { inputs.fr.value = val(r, 'fr'); inputs.en.value = val(r, 'en'); },
        })),
      el('hr'),
      el('fieldset', {},
        el('legend', {}, 'Défi de remplacement'),
        el('p', { class: 'hint' }, "Proposé à qui ne peut pas faire le défi du jour (« Pas applicable »). Il doit convenir à tout le monde."),
        field('Français', inputs.replacementFr),
        field('Anglais', inputs.replacementEn),
        picker({
          kinds: ['replacement'], exceptDay: key,
          onPick: (r) => { inputs.replacementFr.value = val(r, 'fr'); inputs.replacementEn.value = val(r, 'en'); },
        })),
      draft?.modified
        ? el('p', { class: 'hint', style: 'padding: 0 1.25rem' }, `Dernière modification le ${new Date(draft.modified.timestamp).toLocaleString('fr-FR')}.`)
        : null,
      error,
      el('footer', {},
        el('button', { class: 'ghost', type: 'button', onclick: () => $('#dialog').close() }, 'Annuler'),
        save),
    );

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const values = Object.fromEntries(Object.entries(inputs).map(([k, input]) => [k, input.value.trim()]));
      if (!values.fr) { error.textContent = 'Le défi en français est obligatoire.'; return; }
      save.disabled = true;
      error.textContent = '';
      try {
        await saveDraft(key, values);
        $('#dialog').close();
        toast(published ? 'Enregistré et publié.' : 'Enregistré.');
        render();
      } catch (err) {
        console.error(err);
        error.textContent = describe(err);
        save.disabled = false;
      }
    });
    openDialog(form);
    inputs.fr.focus();
  }

  /** Enregistre le brouillon d'un jour, et le publie s'il est déjà dans le calendrier public. */
  async function saveDraft(key, values) {
    const existing = state.drafts.get(key);
    const record = { recordType: 'Draft', recordName: existing?.recordName ?? `draft-${key}`, fields: draftFields(key, values) };
    if (existing) record.recordChangeTag = existing.recordChangeTag;
    const saved = await commit((batch) => (existing ? batch.replace(record) : batch.create(record)));
    if (saved.errors.length) throw saved.errors[0];
    state.drafts.set(key, saved.records[0]);
    reindex();
    if (inPublicWindow(key)) await publish([key]);
  }

  /** Recopie les brouillons de ces jours dans le calendrier public. */
  async function publish(keys) {
    if (!keys.length) return;
    const records = keys.map((key) => ({
      recordType: 'Day', recordName: `day-${key}`, fields: publicFields(key, valuesOf(state.drafts.get(key))),
    }));
    const saved = await commit((batch) => records.reduce((b, r) => b.forceReplace(r), batch));
    for (const r of saved.records) state.days.set(val(r, 'day'), r);
    if (saved.errors.length) throw saved.errors[0];
  }

  // --- Catalogue

  const catalogFilters = [
    ['all', 'Tous les défis'], ['general', 'Généraux'],
    ['spring', 'Printemps'], ['summer', 'Été'], ['autumn', 'Automne'], ['winter', 'Hiver'],
    ['replacement', 'Remplacements'], ['unplanned', 'Pas encore prévus'], ['inactive', 'Désactivés'],
  ];

  function matchesFilter(r, filter) {
    switch (filter) {
      case 'all': return true;
      case 'general': case 'replacement': return val(r, 'kind') === filter;
      case 'inactive': return !isActive(r);
      case 'unplanned': return isActive(r) && !(state.usage.get(val(r, 'fr')) ?? []).some((d) => d >= today);
      default: return val(r, 'kind') === 'season' && val(r, 'season') === filter;
    }
  }

  function renderCatalog() {
    const root = $('#tab-catalog');
    const search = el('input', { type: 'search', placeholder: 'Chercher un défi…', value: state.catalogSearch });
    const filter = el('select', {}, catalogFilters.map(([value, label]) => el('option', { value, selected: value === state.catalogFilter }, label)));
    const list = el('ul', { class: 'texts' });
    const count = el('p', { class: 'muted', style: 'margin-bottom:.6rem' });
    const kindOrder = { general: 0, season: 1, replacement: 2 };

    const update = () => {
      state.catalogSearch = search.value;
      state.catalogFilter = filter.value;
      const q = normalize(search.value.trim());
      const items = state.catalog
        .filter((r) => matchesFilter(r, filter.value))
        .filter((r) => !q || normalize(val(r, 'fr')).includes(q) || normalize(val(r, 'en')).includes(q) || normalize(val(r, 'notes')).includes(q))
        .sort((a, b) => (kindOrder[val(a, 'kind')] ?? 3) - (kindOrder[val(b, 'kind')] ?? 3)
          || val(a, 'fr').localeCompare(val(b, 'fr'), 'fr'));
      count.textContent = `${items.length} défi(s)`;
      list.replaceChildren(...items.map((r) => el('li', {},
        el('button', { type: 'button', class: `text${isActive(r) ? '' : ' inactive'}`, onclick: () => openTextEditor(r) },
          el('div', {},
            el('p', { class: 'fr' }, val(r, 'fr')),
            el('p', { class: 'en' }, val(r, 'en') || '— anglais manquant'),
            val(r, 'notes') ? el('p', { class: 'hint' }, val(r, 'notes')) : null),
          el('div', { class: 'meta' },
            el('span', { class: `chip ${val(r, 'kind') === 'season' ? 'accent' : ''}` },
              val(r, 'kind') === 'season' ? seasonNames[val(r, 'season')] ?? 'Saison' : kindNames[val(r, 'kind')] ?? val(r, 'kind')),
            isActive(r) ? null : el('span', { class: 'chip warn' }, 'Désactivé'),
            el('span', { class: 'usage' }, usageLabel(val(r, 'fr'))))))));
    };
    search.addEventListener('input', update);
    filter.addEventListener('change', update);

    root.replaceChildren(
      el('div', { class: 'toolbar' }, search, filter,
        el('button', { class: 'primary', type: 'button', onclick: () => openTextEditor(null) }, 'Nouveau défi')),
      count, list);
    update();
  }

  function openTextEditor(record) {
    const inputs = {
      fr: textarea(val(record, 'fr')),
      en: textarea(val(record, 'en')),
      kind: el('select', {}, Object.entries(kindNames).map(([value, label]) =>
        el('option', { value, selected: value === (val(record, 'kind') || 'general') }, label))),
      season: el('select', {}, Object.entries(seasonNames).map(([value, label]) =>
        el('option', { value, selected: value === val(record, 'season') }, label))),
      active: el('input', { type: 'checkbox', checked: !record || isActive(record) }),
      notes: textarea(val(record, 'notes')),
    };
    const seasonField = field('Saison', inputs.season);
    const syncSeason = () => { seasonField.hidden = inputs.kind.value !== 'season'; };
    inputs.kind.addEventListener('change', syncSeason);
    syncSeason();

    const oldFr = val(record, 'fr');
    const planned = record ? [...state.drafts].filter(([day, d]) => day >= tomorrow
      && (val(d, 'fr') === oldFr || val(d, 'replacementFr') === oldFr)).map(([day]) => day) : [];
    const propagate = el('input', { type: 'checkbox', checked: true });
    const error = el('p', { class: 'error' });
    const save = el('button', { class: 'primary', type: 'submit' }, 'Enregistrer');

    const form = el('form', { class: 'editor', method: 'dialog' },
      el('header', {}, el('h2', {}, record ? 'Modifier le défi' : 'Nouveau défi'),
        record ? el('p', { class: 'muted' }, usageLabel(oldFr)) : null),
      el('fieldset', {},
        field('Français', inputs.fr),
        field('Anglais', inputs.en),
        el('div', { class: 'row' }, field('Type', inputs.kind), seasonField),
        el('label', { class: 'check' }, inputs.active, 'Proposé dans le choix des défis'),
        field('Notes pour les auteurs', inputs.notes),
        planned.length
          ? el('label', { class: 'check' }, propagate,
            `Si le texte change, mettre aussi à jour ${planned.length === 1 ? 'le jour prévu' : `les ${planned.length} jours prévus`} à partir de demain (${planned.slice(0, 3).map((d) => fmtDay(d)).join(', ')}${planned.length > 3 ? '…' : ''})`)
          : null),
      error,
      el('footer', {},
        el('button', { class: 'ghost', type: 'button', onclick: () => $('#dialog').close() }, 'Annuler'),
        save));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const values = {
        fr: inputs.fr.value.trim(), en: inputs.en.value.trim(), kind: inputs.kind.value,
        season: inputs.season.value, active: inputs.active.checked, notes: inputs.notes.value.trim(),
      };
      if (!values.fr) { error.textContent = 'Le texte français est obligatoire.'; return; }
      const twin = state.byFr.get(values.fr);
      if (twin && twin !== record) { error.textContent = 'Ce défi est déjà dans le catalogue.'; return; }
      save.disabled = true;
      error.textContent = '';
      try {
        const updated = await saveText(record, values, planned.length && propagate.checked ? planned : []);
        $('#dialog').close();
        toast(updated ? `Enregistré, et ${updated} jour(s) mis à jour.` : 'Enregistré.');
        render();
      } catch (err) {
        console.error(err);
        error.textContent = describe(err);
        save.disabled = false;
      }
    });
    openDialog(form);
    inputs.fr.focus();
  }

  /** Enregistre un défi du catalogue ; renvoie le nombre de jours prévus mis à jour. */
  async function saveText(existing, values, plannedDays) {
    const record = {
      recordType: 'ChallengeText',
      recordName: existing?.recordName ?? await textId(values.fr),
      fields: compact({
        fr: str(values.fr), en: str(values.en), kind: str(values.kind),
        season: values.kind === 'season' ? str(values.season) : undefined,
        active: { value: values.active ? 1 : 0 },
        notes: str(values.notes),
      }),
    };
    if (existing) record.recordChangeTag = existing.recordChangeTag;
    const saved = await commit((batch) => (existing ? batch.replace(record) : batch.create(record)));
    if (saved.errors.length) throw saved.errors[0];
    state.catalog = existing
      ? state.catalog.map((r) => (r === existing ? saved.records[0] : r))
      : [...state.catalog, saved.records[0]];

    const oldFr = val(existing, 'fr');
    const oldEn = val(existing, 'en');
    if (!existing || !plannedDays.length || (oldFr === values.fr && oldEn === values.en)) {
      reindex();
      return 0;
    }

    // Les jours prévus qui utilisent ce défi prennent le nouveau texte.
    const drafts = plannedDays.map((key) => {
      const draft = state.drafts.get(key);
      const v = valuesOf(draft);
      if (v.fr === oldFr) { v.fr = values.fr; v.en = values.en; }
      if (v.replacementFr === oldFr) { v.replacementFr = values.fr; v.replacementEn = values.en; }
      return { recordType: 'Draft', recordName: draft.recordName, recordChangeTag: draft.recordChangeTag, fields: draftFields(key, v) };
    });
    const result = await commit((batch) => drafts.reduce((b, r) => b.replace(r), batch));
    for (const r of result.records) state.drafts.set(val(r, 'day'), r);
    reindex();
    await publish(result.records.map((r) => val(r, 'day')).filter(inPublicWindow));
    if (result.errors.length) throw result.errors[0];
    return result.records.length;
  }

  // --- Statistiques

  async function renderStats() {
    const root = $('#tab-stats');
    if (!state.stats) {
      root.replaceChildren(el('p', { class: 'muted' }, 'Chargement des statistiques…'));
      try {
        const [attempts, dislikes] = await Promise.all([
          queryAll('Attempt', { desiredKeys: ['day', 'challenge'] }),
          queryAll('Dislike', { desiredKeys: ['day', 'challenge', 'reason'] }),
        ]);
        state.stats = { attempts, dislikes };
      } catch (e) {
        root.replaceChildren(el('p', { class: 'notice warn' }, describe(e)));
        return;
      }
      if (state.tab !== 'stats') return;
    }

    const { attempts, dislikes } = state.stats;
    const from = addDays(today, -29);
    const recent = (list) => list.filter((r) => val(r, 'day') >= from && val(r, 'day') <= today);
    const byDay = (list) => {
      const map = new Map();
      for (const r of list) map.set(val(r, 'day'), [...(map.get(val(r, 'day')) ?? []), r]);
      return map;
    };
    const attemptsByDay = byDay(recent(attempts));
    const dislikesByDay = byDay(recent(dislikes));
    const max = Math.max(1, ...[...attemptsByDay.values()].map((l) => l.length));

    const tally = (list, key) => {
      const counts = new Map();
      for (const r of list) counts.set(key(r), (counts.get(key(r)) ?? 0) + 1);
      return [...counts].sort((a, b) => b[1] - a[1]);
    };

    const rows = [];
    for (let key = today; key >= from; key = addDays(key, -1)) {
      const dayAttempts = attemptsByDay.get(key) ?? [];
      const dayDislikes = dislikesByDay.get(key) ?? [];
      const challenge = val(state.drafts.get(key), 'fr') || val(state.days.get(key), 'fr') || tally(dayAttempts, (r) => val(r, 'challenge'))[0]?.[0] || '—';
      const reasons = tally(dayDislikes, (r) => val(r, 'reason') || '?').map(([reason, n]) => `${reason} (${n})`).join(', ');
      rows.push(el('tr', {},
        el('td', {}, fmtDay(key, { weekday: 'short', day: 'numeric', month: 'short' })),
        el('td', {}, challenge),
        el('td', { class: 'n' }, el('span', { class: 'bar', style: `width:${Math.round((dayAttempts.length / max) * 60)}px` }), dayAttempts.length),
        el('td', {}, dayDislikes.length ? `${dayDislikes.length} : ${reasons}` : '')));
    }

    const top = (list, n = 8) => el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, 'Défi'), el('th', { class: 'n' }, 'Nombre'))),
      el('tbody', {}, list.slice(0, n).map(([text, count]) => el('tr', {}, el('td', {}, text), el('td', { class: 'n' }, count)))));

    const recentAttempts = recent(attempts);
    const recentDislikes = recent(dislikes);
    const tile = (value, caption) => el('div', { class: 'tile' }, el('div', { class: 'value' }, value), el('div', { class: 'caption' }, caption));

    root.replaceChildren(
      el('div', { class: 'tiles' },
        tile(recentAttempts.length, 'essais sur 30 jours'),
        tile(attemptsByDay.size, 'jours avec au moins un essai'),
        tile(recentDislikes.length, '« Pas pour moi » sur 30 jours'),
        tile(attempts.length, 'essais depuis le début')),
      el('h3', {}, 'Les 30 derniers jours'),
      el('table', {},
        el('thead', {}, el('tr', {}, el('th', {}, 'Jour'), el('th', {}, 'Défi'), el('th', { class: 'n' }, 'Essais'), el('th', {}, 'Pas pour moi'))),
        el('tbody', {}, rows)),
      el('h3', {}, 'Les plus essayés, depuis le début'),
      top(tally(attempts, (r) => val(r, 'challenge'))),
      el('h3', {}, 'Les plus écartés (« Pas pour moi »), depuis le début'),
      top(tally(dislikes, (r) => val(r, 'challenge'))),
    );
  }

  // --- Auteurs
  //
  // Le vrai droit, c'est le rôle « Auteur » de CloudKit, qui ne se donne que
  // dans la console. Deux types de fiches servent à le gérer :
  //
  // - Author (« author-<identifiant> ») : écrite par le compte lui-même (nom,
  //   message, état « pending », « active » ou « removed »). N'importe quel
  //   compte iCloud peut en créer une : elle ne prouve rien, et une fiche créée
  //   par un autre compte que celui qu'elle décrit est signalée.
  // - AuthorGrant (« grant-<identifiant> ») : seuls les comptes qui ont le
  //   rôle peuvent l'écrire. La page l'écrit à chaque connexion d'un auteur :
  //   c'est la preuve qu'il avait le rôle à cette date.

  const authorRecordName = (userId) => `author-${userId}`;
  const grantRecordName = (userId) => `grant-${userId}`;
  const nowField = () => ({ value: Date.now(), type: 'TIMESTAMP' });
  const millis = (record, name) => record?.fields?.[name]?.value || 0;
  const modified = (record) => record?.modified?.timestamp || record?.created?.timestamp || 0;
  const creatorOf = (record) => record?.created?.userRecordName || '';
  const fmtDate = (ms) => (ms ? new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
  const consoleLink = (userId) => {
    const id = encodeURIComponent(userId);
    return `https://icloud.developer.apple.com/dashboard/database/teams/${config.team}/containers/${config.container}`
      + `/environments/${env.toUpperCase()}/records?database=public&zone=_defaultZone&using=fetchRecords&recordNames=${id}&recordName=${id}`;
  };

  /** La fiche Author a été créée par le compte qu'elle décrit. */
  const isGenuine = (record) => {
    const creator = creatorOf(record);
    return Boolean(creator) && record.recordName === authorRecordName(creator) && val(record, 'userRecordName') === creator;
  };

  async function loadAuthors() {
    try {
      const [authors, grants] = await Promise.all([queryAll('Author'), queryAll('AuthorGrant')]);
      state.authors = authors;
      state.grants = new Map(grants.map((r) => [val(r, 'userRecordName'), r]));
    } catch (e) {
      console.warn('Author', e);
      state.authors = null;
    }
    updateAuthorsBadge();
  }

  /**
   * Range les comptes : demandes, auteurs (validés par une AuthorGrant), accès
   * retirés, et fiches suspectes.
   */
  function classifyAuthors() {
    const groups = { pending: [], active: [], removed: [], suspect: [] };
    const described = new Set();
    for (const record of state.authors ?? []) {
      const userId = val(record, 'userRecordName');
      if (!isGenuine(record)) {
        groups.suspect.push({ record, userId, reason: `Fiche créée par un autre compte (${creatorOf(record) || 'inconnu'}) que celui qu'elle décrit.` });
        continue;
      }
      described.add(userId);
      const grant = state.grants.get(userId);
      const status = val(record, 'status');
      if (status === 'removed') groups.removed.push({ record, grant, userId });
      else if (status === 'pending') groups.pending.push({ record, grant, userId });
      else if (grant) groups.active.push({ record, grant, userId });
      else groups.suspect.push({ record, userId, reason: 'Se déclare auteur, mais son rôle n\'a jamais été vérifié.' });
    }
    // Une validation dont la fiche Author a disparu : l'auteur reste listé.
    for (const [userId, grant] of state.grants) {
      if (!described.has(userId)) groups.active.push({ record: null, grant, userId });
    }
    return groups;
  }

  function updateAuthorsBadge() {
    const groups = classifyAuthors();
    const count = groups.pending.length + groups.suspect.length;
    $('#authors-badge').textContent = count;
    $('#authors-badge').hidden = !count;
  }

  // Une requête CloudKit ne voit une fiche créée ou supprimée qu'après
  // quelques secondes : après une écriture, on corrige la liste nous-mêmes.
  function keepAuthor(record) {
    state.authors = [...(state.authors ?? []).filter((r) => r.recordName !== record.recordName), record];
    updateAuthorsBadge();
  }

  function dropAuthor(recordName) {
    state.authors = (state.authors ?? []).filter((r) => r.recordName !== recordName);
    updateAuthorsBadge();
  }

  function keepGrant(record) {
    state.grants.set(val(record, 'userRecordName'), record);
    updateAuthorsBadge();
  }

  function dropGrant(userId) {
    state.grants.delete(userId);
    updateAuthorsBadge();
  }

  /** La fiche Author du compte connecté, ou null. */
  async function fetchOwnAuthor() {
    const response = await db.fetchRecords([authorRecordName(state.userId)]);
    if (response.hasErrors) {
      if (errorCode(response.errors[0]) === 'NOT_FOUND') return null;
      throw response.errors[0];
    }
    return response.records[0] ?? null;
  }

  /** Crée ou réécrit une fiche Author ; `undefined` efface un champ. */
  async function saveAuthor(userId, existing, changes) {
    const fields = { ...(existing?.fields ?? {}), userRecordName: { value: userId }, ...changes };
    for (const [name, value] of Object.entries(fields)) if (value === undefined) delete fields[name];
    const { records, errors } = await commit((batch) =>
      batch.forceReplace({ recordName: authorRecordName(userId), recordType: 'Author', fields }));
    if (errors.length) throw errors[0];
    return records[0];
  }

  const saveOwnAuthor = (existing, changes) => saveAuthor(state.userId, existing, { lastSeen: nowField(), ...changes });

  /** Le compte connecté a le rôle : il le prouve (AuthorGrant) et passe « active ». */
  async function notePresence() {
    const { records, errors } = await commit((batch) => batch.forceReplace({
      recordName: grantRecordName(state.userId), recordType: 'AuthorGrant',
      fields: { userRecordName: { value: state.userId }, confirmedAt: nowField() },
    }));
    if (errors.length) throw errors[0];
    keepGrant(records[0]);

    const own = await fetchOwnAuthor();
    const changes = { status: { value: 'active' } };
    if (val(own, 'status') !== 'active') changes.activeSince = nowField();
    keepAuthor(await saveOwnAuthor(own, changes));
    if (state.tab === 'authors') renderAuthors();
  }

  /** Écran d'un compte sans le rôle : sa demande d'accès. */
  async function showNoRole() {
    show('no-role');
    let own = null;
    try {
      own = await fetchOwnAuthor();
      // Il avait le rôle à sa dernière connexion : on le lui a retiré depuis.
      if (val(own, 'status') === 'active') own = await saveOwnAuthor(own, { status: { value: 'removed' } });
    } catch (e) {
      console.warn('Author', e);
    }
    renderRequest(own);
  }

  function renderRequest(own) {
    const status = val(own, 'status');
    $('#request-name').value = val(own, 'name');
    $('#request-message').value = val(own, 'message');
    $('#request-status').textContent =
      status === 'pending'
        ? `Ta demande d'accès est envoyée (le ${fmtDate(modified(own))}). Le responsable doit encore la valider ; tu peux la compléter ci-dessous.`
        : status === 'removed'
          ? "Ton accès d'auteur a été retiré. Tu peux le redemander :"
          : "Ton compte n'est pas encore autorisé à préparer les défis. Demande l'accès au responsable de l'appli :";
    $('#request-send').textContent = status === 'pending' ? 'Mettre à jour ma demande' : "Demander l'accès";
  }

  async function sendRequest(event) {
    event.preventDefault();
    const name = $('#request-name').value.trim();
    if (!name) return;
    const button = $('#request-send');
    button.disabled = true;
    try {
      const own = await fetchOwnAuthor();
      const saved = await saveOwnAuthor(own, {
        status: { value: 'pending' },
        name: { value: name },
        message: str($('#request-message').value),
      });
      renderRequest(saved);
      toast('Demande envoyée.');
    } catch (e) {
      toast(errorCode(e) === 'ACCESS_DENIED'
        ? "Impossible d'enregistrer ta demande : une fiche à ton nom existe déjà, créée par un autre compte. Préviens le responsable."
        : describe(e), true);
    } finally {
      button.disabled = false;
    }
  }

  /** Bouton à confirmer par un second clic. */
  function confirmButton(label, action) {
    const button = el('button', {
      class: 'ghost small danger', type: 'button',
      onclick: async () => {
        if (!button.dataset.armed) { button.dataset.armed = '1'; button.textContent = `${label} : confirmer ?`; return; }
        button.disabled = true;
        try {
          await action();
        } catch (e) {
          button.disabled = false;
          toast(describe(e), true);
        }
      },
    }, label);
    return button;
  }

  /** Supprime des fiches (Author et/ou AuthorGrant) par leur nom. */
  async function deleteRecords(names) {
    const { errors } = await commit((batch) => names.reduce((b, recordName) => b.forceDelete({ recordName }), batch));
    if (errors.length) throw errors[0];
  }

  function renderAuthors() {
    const root = $('#tab-authors');
    if (state.authors === null) {
      root.replaceChildren(el('p', { class: 'notice warn' },
        "La liste des auteurs n'a pas pu être chargée (types « Author » ou « AuthorGrant » absents du schéma CloudKit ?)."));
      return;
    }
    const groups = classifyAuthors();
    const nameOf = (item) => val(item.record, 'name');
    const byName = (a, b) => (nameOf(a) || '~').localeCompare(nameOf(b) || '~', 'fr');
    groups.pending.sort((a, b) => modified(b.record) - modified(a.record));
    groups.active.sort(byName);
    groups.removed.sort(byName);
    const ownAuthor = (state.authors ?? []).find((r) => r.recordName === authorRecordName(state.userId) && isGenuine(r));

    const refresh = (message) => { renderAuthors(); toast(message); };
    const openButton = (item) => el('a', {
      class: 'ghost small', href: consoleLink(item.userId), target: '_blank', rel: 'noopener',
    }, 'Ouvrir dans la console');
    const copyButton = (item) => el('button', {
      class: 'ghost small', type: 'button',
      onclick: async () => { await navigator.clipboard.writeText(item.userId); toast('Identifiant copié.'); },
    }, "Copier l'identifiant");
    const refuseButton = (item) => confirmButton('Refuser', async () => {
      await deleteRecords([item.record.recordName]);
      dropAuthor(item.record.recordName);
      refresh('Demande refusée.');
    });
    const revokeButton = (item) => confirmButton("Retirer l'accès", async () => {
      await deleteRecords([grantRecordName(item.userId)]);
      dropGrant(item.userId);
      if (item.record) keepAuthor(await saveAuthor(item.userId, item.record, { status: { value: 'removed' } }));
      renderAuthors();
      toast("Retiré de la liste. Décoche aussi « Auteur » dans la console, sinon l'accès reviendra à sa prochaine connexion.", true);
    });
    const forgetButton = (item, label) => confirmButton(label, async () => {
      const names = [item.record?.recordName, state.grants.has(item.userId) && isGenuine(item.record) ? grantRecordName(item.userId) : null].filter(Boolean);
      await deleteRecords(names);
      if (item.record) dropAuthor(item.record.recordName);
      if (names.includes(grantRecordName(item.userId))) dropGrant(item.userId);
      refresh('Supprimé de la liste.');
    });

    const person = (item, meta, actions, extra = '') => el('li', { class: 'person' },
      el('div', { class: 'person-head' },
        el('strong', {}, nameOf(item) || (item.record ? 'Sans nom' : 'Fiche disparue')),
        item.userId === state.userId && !groups.suspect.includes(item) ? el('span', { class: 'chip accent' }, 'toi') : '',
        el('code', {}, item.userId)),
      extra,
      el('div', { class: 'meta' }, meta),
      actions.length ? el('div', { class: 'actions' }, actions) : '');

    const children = [];
    if (ownAuthor && !val(ownAuthor, 'name')) children.push(ownNameForm(ownAuthor));

    if (groups.suspect.length) {
      children.push(el('h3', {}, `Fiches suspectes (${groups.suspect.length})`),
        el('p', { class: 'hint' }, "Ces fiches ne donnent aucun accès (seul le rôle « Auteur » le fait), mais elles ne sont pas fiables : supprime-les."),
        el('ul', { class: 'people' }, groups.suspect.map((item) => person(item, item.reason,
          [forgetButton(item, 'Supprimer')]))));
    }

    children.push(el('h3', {}, `Demandes d'accès (${groups.pending.length})`));
    if (groups.pending.length) {
      children.push(
        el('p', { class: 'hint' }, "Pour accepter : « Ouvrir dans la console », puis dans « Security Roles », coche « Auteur » et clique sur « Save ». "
          + 'La personne passe dans la liste des auteurs à sa prochaine connexion.'),
        el('ul', { class: 'people' }, groups.pending.map((item) => person(item, `Demande du ${fmtDate(modified(item.record))}`,
          [openButton(item), copyButton(item), refuseButton(item)],
          val(item.record, 'message') ? el('p', { class: 'person-message' }, val(item.record, 'message')) : ''))));
    } else {
      children.push(el('p', { class: 'muted' }, 'Aucune demande en attente.'));
    }

    children.push(el('h3', {}, `Auteurs (${groups.active.length})`),
      el('p', { class: 'hint' }, "Pour retirer l'accès : « Ouvrir dans la console », décoche « Auteur » et clique sur « Save », puis « Retirer l'accès » ici."),
      el('ul', { class: 'people' }, groups.active.map((item) => person(item,
        `Rôle vérifié le ${fmtDate(millis(item.grant, 'confirmedAt'))}`
          + (millis(item.record, 'activeSince') ? ` · auteur depuis le ${fmtDate(millis(item.record, 'activeSince'))}` : ''),
        item.userId === state.userId ? [] : [openButton(item), revokeButton(item)]))));

    if (groups.removed.length) {
      children.push(el('h3', {}, `Accès retirés (${groups.removed.length})`),
        el('ul', { class: 'people' }, groups.removed.map((item) => person(item, `Accès retiré, constaté le ${fmtDate(millis(item.record, 'lastSeen') || modified(item.record))}`,
          [forgetButton(item, 'Supprimer de la liste')]))));
    }

    children.push(el('p', { class: 'muted small' },
      "« Rôle vérifié » : date de la dernière connexion de l'auteur avec le rôle. Seul un compte qui a le rôle peut l'écrire. "
      + "Un auteur ajouté dans la console n'apparaît qu'après sa prochaine connexion."));
    root.replaceChildren(...children);
  }

  function ownNameForm(own) {
    const input = el('input', { type: 'text', maxlength: 80, placeholder: 'Ton nom', autocomplete: 'name' });
    return el('form', {
      class: 'notice info inline-form',
      onsubmit: async (event) => {
        event.preventDefault();
        if (!input.value.trim()) return;
        try {
          keepAuthor(await saveOwnAuthor(own, { name: { value: input.value.trim() } }));
          renderAuthors();
          toast('Nom enregistré.');
        } catch (e) {
          toast(describe(e), true);
        }
      },
    }, el('span', {}, 'Indique ton nom, pour que les autres auteurs sachent qui tu es :'), input,
    el('button', { class: 'primary', type: 'submit' }, 'Enregistrer'));
  }

  // --- Connexion

  async function signedIn(user) {
    state.userId = user.userRecordName;
    $('#user-id').textContent = user.userRecordName;
    container.whenUserSignsOut().then(signedOut);
    show('loading');
    try {
      await loadAll();
    } catch (e) {
      if (errorCode(e) === 'ACCESS_DENIED') showNoRole().catch(fatal);
      else fatal(e);
      return;
    }
    show('app');
    render();
    notePresence().catch((e) => console.warn('Author', e));
  }

  function signedOut() {
    show('signed-out');
    container.whenUserSignsIn().then(signedIn).catch(fatal);
  }

  for (const button of document.querySelectorAll('[role=tab]')) {
    button.addEventListener('click', () => selectTab(button.dataset.tab));
  }
  $('#refresh').addEventListener('click', async () => {
    try {
      state.stats = null;
      await loadAll();
      render();
      toast('À jour.');
    } catch (e) {
      toast(describe(e), true);
    }
  });
  $('#request-form').addEventListener('submit', sendRequest);
  $('#copy-id').addEventListener('click', async () => {
    await navigator.clipboard.writeText($('#user-id').textContent);
    toast('Identifiant copié.');
  });

  if (env !== 'production') {
    $('#env').textContent = env === 'development' ? 'Développement' : env;
    $('#env').hidden = false;
  }

  if (!config.tokens[env]) {
    fatal({ reason: `Pas de jeton d'API CloudKit pour l'environnement « ${env} » (authors/config.js).` });
  } else {
    container.setUpAuth().then((user) => (user ? signedIn(user) : signedOut())).catch(fatal);
  }
})();
