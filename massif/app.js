/* Massif — application (vanilla JS, données stockées sur l'appareil) */
(() => {
  'use strict';

  const KEY = 'massif:v1';
  const app = document.getElementById('app');

  /* ---------- Utilitaires ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
  const fmt1 = (n) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const dayIdx = (d) => (d.getDay() + 6) % 7;
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const monday = (d) => addDays(d, -dayIdx(d));
  const weekKey = (d) => iso(monday(d));
  const weeksBetween = (a, b) => Math.round((parse(b) - parse(a)) / (7 * 864e5));
  const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const longDate = (d) => `${DAYS[dayIdx(d)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const MONTHS_S = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const shortDate = (d) => `${d.getDate()} ${MONTHS_S[d.getMonth()]}`;
  const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };

  const RECIPE = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
  const BY_SLOT = Object.fromEntries(SLOTS.map((s) => [s, RECIPES.filter((r) => r.slot === s)]));

  /* ---------- Stockage ---------- */
  let S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* stockage indisponible */ } };

  // État d'interface (non sauvegardé)
  const UI = { weekTab: 'repas', openDay: null, sheet: null, ob: { step: 0, d: { sex: '', activity: '', place: '', days: 3 } }, err: '' };

  /* ---------- Calculs ---------- */
  function currentWeight() {
    const w = S.weights;
    return w.length ? w[w.length - 1].kg : S.profile.weight;
  }

  function targets(p = S.profile, kg = S ? currentWeight() : p.weight) {
    const bmr = 10 * kg + 6.25 * p.height - 5 * p.age + (p.sex === 'h' ? 5 : -161);
    const tdee = bmr * ACTIVITY[p.activity].f;
    const kcal = Math.round((tdee + 400) / 10) * 10;
    const prot = Math.round(1.8 * kg);
    const fat = Math.round((kcal * 0.25) / 9);
    const carbs = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
    return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, prot, fat, carbs, kg };
  }

  const grams = (id, q) => (ING[id].u ? q * ING[id].u.g : q);
  function nutrition(items) {
    let k = 0, p = 0;
    for (const [id, q] of items) { const g = grams(id, q); k += (ING[id].k * g) / 100; p += (ING[id].p * g) / 100; }
    return { k, p };
  }
  function roundQty(id, q) {
    const i = ING[id];
    if (i.u) { const s = i.u.step; return Math.max(s, Math.round(q / s) * s); }
    const step = i.ml ? 10 : 5;
    return Math.max(step, Math.round(q / step) * step);
  }
  // Ajuste la recette à la part de calories du repas
  function meal(rid, t) {
    const r = RECIPE[rid];
    const target = t.kcal * SHARE[r.slot];
    const f = clamp(target / nutrition(r.ing).k, 0.5, 2.6);
    const items = r.ing.map(([id, q]) => [id, roundQty(id, q * f)]);
    const n = nutrition(items);
    return { r, items, kcal: Math.round(n.k), p: Math.round(n.p) };
  }
  function frac(q) {
    const w = Math.floor(q), h = q - w >= 0.5;
    return w === 0 && h ? '½' : `${w}${h ? ' ½' : ''}`;
  }
  function qtyLabel(id, q) {
    const i = ING[id];
    if (i.u) return `${frac(q)} ${q > 1 ? i.u.pl : i.u.s}`;
    if (i.ml) return q >= 1000 ? `${fmt1(q / 1000)} L` : `${fmt(q)} ml`;
    return q >= 1000 ? `${fmt1(q / 1000)} kg` : `${fmt(q)} g`;
  }

  /* ---------- Plan de repas ---------- */
  function plan(wk) {
    if (!S.plans[wk]) {
      const seed = Math.abs(weeksBetween('2024-01-01', wk));
      S.plans[wk] = Array.from({ length: 7 }, (_, d) => {
        const day = {};
        SLOTS.forEach((s, si) => { const L = BY_SLOT[s]; day[s] = L[(d + seed * 3 + si * 2) % L.length].id; });
        return day;
      });
      const keys = Object.keys(S.plans).sort();
      while (keys.length > 6) delete S.plans[keys.shift()];
      save();
    }
    return S.plans[wk];
  }
  // Recettes du même repas triées par protéines : on avance d'un cran pour une valeur proche
  function swapCandidates(slot, t) {
    return BY_SLOT[slot].map((r) => meal(r.id, t)).sort((a, b) => a.p - b.p || a.kcal - b.kcal);
  }
  function nextSwap(slot, fromId, t) {
    const list = swapCandidates(slot, t);
    const i = list.findIndex((m) => m.r.id === fromId);
    return list[(i + 1) % list.length].r.id;
  }

  /* ---------- Entraînement ---------- */
  const schedule = () => SCHEDULES[S.profile.days];
  const sessionDef = (id) => SESSIONS[S.profile.place][id];
  const uid = (sid, exId) => `${sid}:${exId}`;
  function startLoad(ex) {
    const K = KINDS[ex.kind];
    const v = S.profile.weight * ex.f * (S.profile.sex === 'f' ? 0.7 : 1);
    return Math.max(K.min, Math.round(v / K.round) * K.round);
  }
  function prescription(sid, exId, wk) {
    const ex = EX[exId], key = uid(sid, exId);
    const out = { sets: ex.sets };
    if (ex.type === 'load') { out.load = startLoad(ex); out.reps = ex.reps; }
    if (ex.type === 'reps') out.reps = S.profile.sex === 'f' && ex.baseF ? ex.baseF : ex.base;
    if (ex.type === 'time') out.sec = ex.base;
    for (let w = S.startWeek; w < wk; w = iso(addDays(parse(w), 7))) {
      const log = S.train[w] && S.train[w][key];
      if (!log) continue;
      const all = log.done && log.done.length === ex.sets && log.done.every(Boolean);
      if (ex.type === 'load') {
        if (typeof log.load === 'number' && log.load > 0) out.load = log.load;
        if (all) out.load += KINDS[ex.kind].inc;
      } else if (ex.type === 'reps' && all) out.reps = Math.min(ex.max, out.reps + 1);
      else if (ex.type === 'time' && all) out.sec = Math.min(ex.max, out.sec + 5);
    }
    out.atMax = (ex.type === 'reps' && out.reps >= ex.max) || (ex.type === 'time' && out.sec >= ex.max);
    return out;
  }
  function loadLabel(ex, load) {
    if (ex.kind === 'pack') return `${fmt1(load)} kg dans le sac`;
    return `${fmt1(load)} kg${ex.unit ? ' ' + ex.unit : ''}`;
  }
  function prescLabel(ex, pr) {
    if (ex.type === 'time') return `${pr.sets} × ${pr.sec} s`;
    const reps = `${pr.sets} × ${pr.reps}${ex.repsNote ? ' ' + ex.repsNote : ''}`;
    return ex.type === 'load' ? `${reps} · ${loadLabel(ex, pr.load)}` : `${reps} · poids du corps`;
  }
  function trainLog(wk, sid, exId) {
    S.train[wk] = S.train[wk] || {};
    const k = uid(sid, exId);
    S.train[wk][k] = S.train[wk][k] || { done: Array(EX[exId].sets).fill(false), load: null };
    return S.train[wk][k];
  }
  function defaultOpenDay() {
    const sch = schedule(), di = dayIdx(today());
    return sch[di] ? di : sch.findIndex((x, i) => x && i > di);
  }
  function sessionProgress(wk, sid) {
    let done = 0, total = 0;
    for (const exId of sessionDef(sid).ex) {
      const log = S.train[wk] && S.train[wk][uid(sid, exId)];
      total += EX[exId].sets;
      if (log) done += log.done.filter(Boolean).length;
    }
    return { done, total };
  }

  /* ---------- Icônes ---------- */
  const ICON = {
    today: '<path d="M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3 4.9 4.9M19.1 19.1l-1.4-1.4M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/><circle cx="12" cy="12" r="4"/>',
    week: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    prog: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
    track: '<path d="M4 19h16"/><path d="m5 15 4.5-4.5 3.5 3 6-6.5"/>',
    profile: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.6 4.1-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    swap: '<path d="M7 4 3.5 7.5 7 11M3.5 7.5H16M17 13l3.5 3.5L17 20M20.5 16.5H8"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
  };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
  const checkbox = (checked, action, attrs, label) =>
    `<button class="check ${checked ? 'on' : ''}" data-action="${action}" ${attrs} role="checkbox" aria-checked="${checked}" aria-label="${esc(label)}">${icon('check')}</button>`;
  const bar = (v, max) => `<div class="bar"><span style="width:${max > 0 ? clamp((v / max) * 100, 0, 100) : 0}%"></span></div>`;
  const footer = () => '<footer class="disclaimer">Massif ne remplace pas l’avis d’un médecin ou d’un diététicien.</footer>';

  /* ---------- Onboarding ---------- */
  const OB_STEPS = 5; // étapes après l'accueil

  function obView() {
    const { step, d } = UI.ob;
    if (step === 0) {
      return `<div class="wrap ob ob-welcome">
        <div class="brand">Massif</div>
        <h1 class="hero">Combien manger.<br>Quoi soulever.<br>Chaque jour.</h1>
        <p class="lead">Tu veux prendre du poids et du muscle ? Réponds à quelques questions : Massif calcule tes calories et tes protéines, te propose des repas simples et pas chers, et un programme qui progresse avec toi.</p>
        <button class="btn primary block" data-action="ob-next">Commencer</button>
        <p class="small muted center">Tes réponses restent sur ton téléphone.</p>
        ${footer()}
      </div>`;
    }
    const head = `<div class="ob-head">
        <button class="btn-text" data-action="ob-back">← Retour</button>
        <span class="muted small">${Math.min(step, OB_STEPS)} / ${OB_STEPS}</span>
      </div>${bar(step, OB_STEPS)}`;
    const err = UI.err ? `<p class="error" role="alert">${esc(UI.err)}</p>` : '';
    let body = '';
    if (step === 1) {
      body = `<h1>Faisons connaissance</h1>
        <label class="field"><span>Ton prénom <em>(facultatif)</em></span>
          <input name="name" autocomplete="given-name" value="${esc(d.name || '')}" maxlength="30"></label>
        <fieldset class="field"><legend>Pour le calcul de ta dépense, tu es :</legend>
          <div class="seg">${[['h', 'Un homme'], ['f', 'Une femme']].map(([v, l]) =>
            `<button type="button" class="seg-btn ${d.sex === v ? 'on' : ''}" data-action="ob-set" data-k="sex" data-v="${v}" aria-pressed="${d.sex === v}">${l}</button>`).join('')}</div>
        </fieldset>`;
    } else if (step === 2) {
      body = `<h1>Ton corps aujourd’hui</h1>
        <label class="field"><span>Âge</span><div class="unit-input"><input name="age" type="number" inputmode="numeric" min="18" max="99" value="${d.age || ''}"><b>ans</b></div></label>
        <label class="field"><span>Taille</span><div class="unit-input"><input name="height" type="number" inputmode="numeric" min="130" max="220" value="${d.height || ''}"><b>cm</b></div></label>
        <label class="field"><span>Poids</span><div class="unit-input"><input name="weight" type="number" inputmode="decimal" step="0.1" min="35" max="200" value="${d.weight || ''}"><b>kg</b></div></label>`;
    } else if (step === 3) {
      body = `<h1>Ton niveau d’activité</h1><p class="muted">En dehors des séances que Massif va te proposer.</p>
        <div class="choices">${Object.entries(ACTIVITY).map(([k, a]) =>
          `<button type="button" class="choice ${d.activity === k ? 'on' : ''}" data-action="ob-set" data-k="activity" data-v="${k}" aria-pressed="${d.activity === k}">
            <strong>${a.n}</strong><span>${a.d}</span></button>`).join('')}</div>`;
    } else if (step === 4) {
      body = `<h1>Ton entraînement</h1>
        <fieldset class="field"><legend>Tu t’entraînes :</legend>
          <div class="choices">${[['salle', 'À la salle', 'Barres, haltères et machines.'], ['maison', 'À la maison', 'Poids du corps et un sac à dos.']].map(([v, n, t]) =>
            `<button type="button" class="choice ${d.place === v ? 'on' : ''}" data-action="ob-set" data-k="place" data-v="${v}" aria-pressed="${d.place === v}"><strong>${n}</strong><span>${t}</span></button>`).join('')}</div>
        </fieldset>
        <fieldset class="field"><legend>Séances par semaine :</legend>
          <div class="seg">${[2, 3, 4].map((n) =>
            `<button type="button" class="seg-btn ${Number(d.days) === n ? 'on' : ''}" data-action="ob-set" data-k="days" data-v="${n}" aria-pressed="${Number(d.days) === n}">${n}</button>`).join('')}</div>
          <p class="small muted">3 séances, c’est l’idéal pour débuter.</p>
        </fieldset>`;
    } else if (step === 5) {
      const p = obProfile();
      const t = targets(p, p.weight);
      body = `<h1>${d.name ? esc(d.name) + ', voici' : 'Voici'} ton objectif</h1>
        <div class="card result">
          <div class="big-stat"><span class="num">${fmt(t.kcal)}</span><span class="lbl">kcal par jour</span></div>
          <div class="big-stat"><span class="num">${t.prot}&nbsp;g</span><span class="lbl">de protéines par jour</span></div>
          <div class="macros">
            <div><b>${t.prot} g</b><span>Protéines</span></div>
            <div><b>${t.carbs} g</b><span>Glucides</span></div>
            <div><b>${t.fat} g</b><span>Lipides</span></div>
          </div>
        </div>
        <details class="explain"><summary>Comment c’est calculé</summary>
          <p>Dépense au repos (formule de Mifflin-St Jeor) : <b>${fmt(t.bmr)} kcal</b>.<br>
          Avec ton activité (× ${fmt1(ACTIVITY[p.activity].f)}) : <b>${fmt(t.tdee)} kcal</b>.<br>
          + 400 kcal pour prendre du poids : <b>${fmt(t.kcal)} kcal</b>.</p>
          <p>Protéines : 1,8 g par kilo de poids de corps. Lipides : environ 25 % des calories. Le reste en glucides.</p>
        </details>
        <p class="muted">Un rythme de +0,25 à +0,5 kg par semaine, c’est bien. Pèse-toi une fois par semaine dans l’onglet Suivi : tes besoins seront recalculés avec ton nouveau poids.</p>`;
    }
    return `<div class="wrap ob">${head}<form class="ob-form" data-form="ob" novalidate>${body}${err}
      <button class="btn primary block" type="submit">${step === 5 ? 'C’est parti' : 'Continuer'}</button></form>${footer()}</div>`;
  }

  function obProfile() {
    const d = UI.ob.d;
    return { name: (d.name || '').trim(), sex: d.sex, age: Number(d.age), height: Number(d.height), weight: Number(d.weight), activity: d.activity, place: d.place, days: Number(d.days) };
  }

  function validate(d, step) {
    if (step === 1 && !d.sex) return 'Choisis une option pour continuer.';
    if (step === 2) {
      const age = Number(d.age), h = Number(d.height), w = Number(String(d.weight).replace(',', '.'));
      if (!age) return 'Indique ton âge.';
      if (age < 18) return 'Massif est conçu pour les personnes de 18 ans et plus.';
      if (age > 99) return 'Vérifie ton âge.';
      if (!h || h < 130 || h > 220) return 'Indique ta taille en centimètres (entre 130 et 220).';
      if (!w || w < 35 || w > 200) return 'Indique ton poids en kilos (entre 35 et 200).';
    }
    if (step === 3 && !d.activity) return 'Choisis ton niveau d’activité.';
    if (step === 4 && !d.place) return 'Dis-nous où tu t’entraînes.';
    return '';
  }

  function readForm(form, d) {
    for (const el of form.querySelectorAll('input[name]')) d[el.name] = el.type === 'number' ? el.value.replace(',', '.') : el.value;
  }

  function finishOnboarding() {
    const p = obProfile();
    const t = today();
    S = { v: 1, profile: p, startWeek: weekKey(t), plans: {}, checks: {}, shop: {}, train: {}, weights: [{ date: iso(t), kg: p.weight }] };
    save();
    UI.ob = { step: 0, d: { sex: '', activity: '', place: '', days: 3 } };
    location.hash = '#/aujourdhui';
    render();
  }

  /* ---------- Écran Aujourd'hui ---------- */
  function mealCard(m, { checked, action, attrs, swapAttrs, compact }) {
    return `<article class="card meal ${checked ? 'done' : ''}">
      <div class="meal-top">
        ${checkbox(checked, action, attrs, `${SLOT_NAMES[m.r.slot]} mangé`)}
        <div class="meal-main">
          <span class="eyebrow">${SLOT_NAMES[m.r.slot]}</span>
          <h3>${esc(m.r.n)}</h3>
          <p class="meta"><b>${fmt(m.kcal)} kcal</b> · <b>${m.p} g</b> protéines · ${m.r.t} min</p>
        </div>
      </div>
      ${compact ? '' : `<details class="recipe"><summary>Ingrédients et préparation</summary>
        <ul class="ing">${m.items.map(([id, q]) => `<li><span>${esc(ING[id].n)}</span><b>${qtyLabel(id, q)}</b></li>`).join('')}</ul>
        <ol class="steps">${m.r.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      </details>`}
      <div class="meal-actions"><button class="btn secondary sm" data-action="swap" ${swapAttrs}>${icon('swap')} Échanger</button></div>
    </article>`;
  }

  function todayView() {
    const t = targets();
    const d = today(), wk = weekKey(d), di = dayIdx(d), key = iso(d);
    const day = plan(wk)[di];
    const checks = S.checks[key] || {};
    const meals = SLOTS.map((s) => meal(day[s], t));
    const eatenK = meals.reduce((a, m) => a + (checks[m.r.slot] ? m.kcal : 0), 0);
    const eatenP = meals.reduce((a, m) => a + (checks[m.r.slot] ? m.p : 0), 0);
    const planK = meals.reduce((a, m) => a + m.kcal, 0), planP = meals.reduce((a, m) => a + m.p, 0);

    const sid = schedule()[di];
    let sessionHtml;
    if (sid) {
      const def = sessionDef(sid), pg = sessionProgress(wk, sid);
      sessionHtml = `<article class="card session">
        <span class="eyebrow">Séance du jour${pg.done === pg.total ? ' · terminée' : ''}</span>
        <h3>${def.n}</h3>
        <ul class="ex-mini">${def.ex.map((e) => `<li><span>${EX[e].n}</span><b>${prescLabel(EX[e], prescription(sid, e, wk))}</b></li>`).join('')}</ul>
        ${bar(pg.done, pg.total)}
        <p class="small muted">${pg.done} / ${pg.total} séries faites</p>
        <a class="btn primary block" href="#/programme" data-action="open-day" data-day="${di}">${pg.done ? 'Continuer la séance' : 'Commencer la séance'}</a>
      </article>`;
    } else {
      const sch = schedule();
      let next = null;
      for (let i = 1; i <= 7; i++) { const j = (di + i) % 7; if (sch[j]) { next = { day: j, sid: sch[j] }; break; } }
      sessionHtml = `<article class="card session rest">
        <span class="eyebrow">Séance du jour</span>
        <h3>Repos</h3>
        <p class="muted">Tes muscles grandissent pendant la récupération. Mange tes repas et dors bien.</p>
        ${next ? `<p class="small">Prochaine séance : <b>${DAYS[next.day]}</b> — ${sessionDef(next.sid).n}</p>` : ''}
      </article>`;
    }

    return `<div class="wrap">
      <header class="page-head">
        <p class="muted">${longDate(d)}</p>
        <h1>${S.profile.name ? 'Salut ' + esc(S.profile.name) : 'Aujourd’hui'}</h1>
      </header>
      <section class="card totals" aria-label="Objectifs du jour">
        <div class="total">
          <div class="total-row"><span class="num">${fmt(eatenK)}</span><span class="of">/ ${fmt(t.kcal)} kcal</span></div>
          ${bar(eatenK, t.kcal)}
        </div>
        <div class="total">
          <div class="total-row"><span class="num">${fmt(eatenP)}</span><span class="of">/ ${t.prot} g protéines</span></div>
          ${bar(eatenP, t.prot)}
        </div>
        <p class="small muted">Coche tes repas quand tu les as mangés. Repas prévus aujourd’hui : ${fmt(planK)} kcal · ${planP} g de protéines.</p>
      </section>

      <h2 class="section-title">Tes repas</h2>
      ${meals.map((m) => mealCard(m, {
        checked: !!checks[m.r.slot], action: 'check-meal', attrs: `data-slot="${m.r.slot}"`,
        swapAttrs: `data-wk="${wk}" data-day="${di}" data-slot="${m.r.slot}"`,
      })).join('')}

      <h2 class="section-title">Ta séance</h2>
      ${sessionHtml}
      ${footer()}
    </div>`;
  }

  /* ---------- Écran Semaine ---------- */
  function shoppingList(wk, t) {
    const totals = {};
    for (const day of plan(wk)) for (const s of SLOTS) for (const [id, q] of meal(day[s], t).items) totals[id] = (totals[id] || 0) + q;
    const groups = {};
    for (const [id, q] of Object.entries(totals)) {
      const i = ING[id];
      let label;
      if (i.u && !i.u.noshop) { const n = Math.ceil(q); label = `${n} ${n > 1 ? i.u.pl : i.u.s}`; }
      else if (i.u) label = `${fmt(q * i.u.g)} ${i.ml ? 'ml' : 'g'}`;
      else label = qtyLabel(id, Math.ceil(q / (i.ml ? 50 : 50)) * 50);
      (groups[i.r] = groups[i.r] || []).push({ id, n: i.n, label });
    }
    return Object.keys(RAYONS).filter((r) => groups[r]).map((r) => ({ r, items: groups[r].sort((a, b) => a.n.localeCompare(b.n, 'fr')) }));
  }

  function weekView() {
    const t = targets();
    const d = today(), wk = weekKey(d), di = dayIdx(d), p = plan(wk);
    const tabs = `<div class="seg tabs" role="tablist">
      <button class="seg-btn ${UI.weekTab === 'repas' ? 'on' : ''}" role="tab" aria-selected="${UI.weekTab === 'repas'}" data-action="week-tab" data-v="repas">Repas</button>
      <button class="seg-btn ${UI.weekTab === 'courses' ? 'on' : ''}" role="tab" aria-selected="${UI.weekTab === 'courses'}" data-action="week-tab" data-v="courses">Courses</button>
    </div>`;
    let body;
    if (UI.weekTab === 'repas') {
      body = p.map((day, i) => {
        const date = addDays(parse(wk), i);
        const ms = SLOTS.map((s) => meal(day[s], t));
        const k = ms.reduce((a, m) => a + m.kcal, 0), pr = ms.reduce((a, m) => a + m.p, 0);
        return `<section class="card day ${i === di ? 'is-today' : ''}">
          <header class="day-head"><h3>${DAYS[i]} <span class="muted">${date.getDate()} ${MONTHS[date.getMonth()]}</span></h3>
            <span class="small muted">${fmt(k)} kcal · ${pr} g</span></header>
          <ul class="day-meals">${ms.map((m) => `<li>
            <div><span class="eyebrow">${SLOT_NAMES[m.r.slot]}</span><span class="dm-name">${esc(m.r.n)}</span>
            <span class="small muted">${fmt(m.kcal)} kcal · ${m.p} g</span></div>
            <button class="icon-btn" data-action="swap" data-wk="${wk}" data-day="${i}" data-slot="${m.r.slot}" aria-label="Échanger ${esc(m.r.n)}">${icon('swap')}</button>
          </li>`).join('')}</ul>
        </section>`;
      }).join('');
    } else {
      const groups = shoppingList(wk, t);
      const checked = S.shop[wk] || {};
      const all = groups.flatMap((g) => g.items);
      const n = all.filter((it) => checked[it.id]).length;
      body = `<section class="card">
          <div class="total-row"><span class="num sm">${n}</span><span class="of">/ ${all.length} articles</span></div>
          ${bar(n, all.length)}
          <p class="small muted">Quantités pour les 7 jours de la semaine, ajustées à tes portions. Les épices, le sel et le poivre ne sont pas comptés.</p>
          ${n ? '<button class="btn-text" data-action="shop-reset">Tout décocher</button>' : ''}
        </section>
        ${groups.map((g) => `<section class="card shop">
          <h3>${RAYONS[g.r]}</h3>
          <ul>${g.items.map((it) => `<li class="${checked[it.id] ? 'done' : ''}">
            ${checkbox(!!checked[it.id], 'shop-check', `data-id="${it.id}" data-wk="${wk}"`, it.n)}
            <span class="shop-name">${esc(it.n)}</span><b>${it.label}</b></li>`).join('')}</ul>
        </section>`).join('')}`;
    }
    const start = parse(wk), end = addDays(start, 6);
    return `<div class="wrap">
      <header class="page-head"><p class="muted">Du ${start.getDate()} ${MONTHS[start.getMonth()]} au ${end.getDate()} ${MONTHS[end.getMonth()]}</p><h1>Semaine</h1></header>
      ${tabs}${body}${footer()}</div>`;
  }

  /* ---------- Écran Programme ---------- */
  function programView() {
    const d = today(), wk = weekKey(d), di = dayIdx(d), sch = schedule();
    const weekNum = weeksBetween(S.startWeek, wk) + 1;
    const open = UI.openDay ?? defaultOpenDay();
    const cards = sch.map((sid, i) => {
      if (!sid) return '';
      const def = sessionDef(sid), pg = sessionProgress(wk, sid);
      const isOpen = open === i;
      const exHtml = def.ex.map((exId) => {
        const ex = EX[exId], pr = prescription(sid, exId, wk);
        const log = (S.train[wk] && S.train[wk][uid(sid, exId)]) || { done: Array(ex.sets).fill(false), load: null };
        const sets = Array.from({ length: ex.sets }, (_, s) =>
          `<button class="set ${log.done[s] ? 'on' : ''}" data-action="set" data-sid="${sid}" data-ex="${exId}" data-s="${s}" aria-pressed="${!!log.done[s]}" aria-label="Série ${s + 1}">${log.done[s] ? icon('check') : s + 1}</button>`).join('');
        const loadField = ex.type === 'load'
          ? `<label class="load"><span>Charge utilisée</span><div class="unit-input sm"><input type="number" inputmode="decimal" step="0.5" min="0" data-change="load" data-sid="${sid}" data-ex="${exId}" placeholder="${fmt1(pr.load)}" value="${log.load ?? ''}"><b>kg</b></div></label>`
          : '';
        const harder = pr.atMax && ex.harder ? `<p class="small hint">Tu es au max : passe à la version plus dure (${ex.harder}).</p>` : '';
        return `<li class="ex">
          <div class="ex-head"><h4>${ex.n}</h4><b class="presc">${prescLabel(ex, pr)}</b></div>
          <p class="small muted">${ex.tip}</p>
          <div class="ex-row"><div class="sets" role="group" aria-label="Séries">${sets}</div>${loadField}</div>
          ${harder}
        </li>`;
      }).join('');
      return `<section class="card prog ${i === di ? 'is-today' : ''}">
        <button class="prog-head" data-action="toggle-day" data-day="${i}" aria-expanded="${isOpen}">
          <div><span class="eyebrow">${DAYS[i]}${i === di ? ' · aujourd’hui' : ''}</span><h3>${def.n}</h3>
          <span class="small muted">${pg.done === pg.total ? 'Terminée' : `${pg.done} / ${pg.total} séries`}</span></div>
          ${icon('chevron', isOpen ? 'rot' : '')}
        </button>
        ${bar(pg.done, pg.total)}
        ${isOpen ? `<p class="small muted warm">Échauffement : 5 min de marche rapide ou de vélo, puis une série légère du premier exercice. Repos de 1 min 30 à 2 min entre les séries.</p><ul class="ex-list">${exHtml}</ul>` : ''}
      </section>`;
    }).join('');
    return `<div class="wrap">
      <header class="page-head"><p class="muted">Semaine ${weekNum} · ${S.profile.place === 'salle' ? 'à la salle' : 'à la maison'} · ${S.profile.days} séances</p><h1>Programme</h1></header>
      <p class="muted intro">Coche chaque série faite et note ta charge. Quand toutes les séries d’un exercice sont validées, ${S.profile.place === 'salle' ? 'la charge augmente' : 'la difficulté augmente'} la semaine suivante.</p>
      ${cards}${footer()}</div>`;
  }

  /* ---------- Écran Suivi ---------- */
  function chart(points) {
    if (points.length < 2) return '<div class="chart-empty muted small">La courbe apparaîtra dès ta deuxième pesée.</div>';
    const W = 340, H = 190, L = 34, R = 12, T = 14, B = 26;
    const kgs = points.map((p) => p.kg);
    let min = Math.min(...kgs), max = Math.max(...kgs);
    const padK = Math.max(0.5, (max - min) * 0.2); min -= padK; max += padK;
    const t0 = parse(points[0].date).getTime(), t1 = parse(points[points.length - 1].date).getTime();
    const x = (p) => L + ((parse(p.date).getTime() - t0) / (t1 - t0 || 1)) * (W - L - R);
    const y = (kg) => T + (1 - (kg - min) / (max - min)) * (H - T - B);
    const ticks = [min + padK, (min + max) / 2, max - padK];
    const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(p).toFixed(1)},${y(p.kg).toFixed(1)}`).join(' ');
    const first = points[0], last = points[points.length - 1];
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution du poids de ${fmt1(first.kg)} à ${fmt1(last.kg)} kg">
      ${ticks.map((k) => `<line x1="${L}" x2="${W - R}" y1="${y(k)}" y2="${y(k)}" class="grid"/><text x="${L - 6}" y="${y(k) + 4}" text-anchor="end">${fmt1(k)}</text>`).join('')}
      <path d="${path}" class="line"/>
      ${points.map((p) => `<circle cx="${x(p)}" cy="${y(p.kg)}" r="3.5" class="dot"/>`).join('')}
      <text x="${x(first)}" y="${H - 6}" text-anchor="start">${shortDate(parse(first.date))}</text>
      <text x="${x(last)}" y="${H - 6}" text-anchor="end">${shortDate(parse(last.date))}</text>
    </svg>`;
  }

  function trackView() {
    const w = S.weights, d = today(), wk = weekKey(d);
    const thisWeek = w.find((e) => weekKey(parse(e.date)) === wk);
    const first = w[0], last = w[w.length - 1];
    const diff = last.kg - first.kg;
    const weeks = Math.max(0, weeksBetween(weekKey(parse(first.date)), weekKey(parse(last.date))));
    const rate = weeks ? diff / weeks : null;
    const t = targets();
    const sign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt1(Math.abs(n));
    return `<div class="wrap">
      <header class="page-head"><p class="muted">Une pesée par semaine</p><h1>Suivi</h1></header>
      <form class="card weigh" data-form="weight" novalidate>
        <label class="field"><span>${thisWeek ? 'Ton poids cette semaine (tu peux le corriger)' : 'Ton poids cette semaine'}</span>
          <div class="unit-input"><input name="kg" type="number" inputmode="decimal" step="0.1" min="35" max="200" value="${thisWeek ? thisWeek.kg : ''}" placeholder="${fmt1(last.kg)}"><b>kg</b></div></label>
        ${UI.err ? `<p class="error" role="alert">${esc(UI.err)}</p>` : ''}
        <button class="btn primary block" type="submit">${thisWeek ? 'Mettre à jour' : 'Enregistrer'}</button>
        <p class="small muted">Pèse-toi le même jour, le matin, à jeun, pour comparer d’une semaine à l’autre.</p>
      </form>
      <section class="card">
        <div class="stats">
          <div><span class="num sm">${fmt1(last.kg)}&nbsp;kg</span><span class="small muted">Actuel</span></div>
          <div><span class="num sm">${sign(diff)}&nbsp;kg</span><span class="small muted">Depuis le début</span></div>
          <div><span class="num sm">${rate === null ? '—' : sign(rate)}</span><span class="small muted">kg / semaine</span></div>
        </div>
        ${chart(w)}
        <p class="small muted">Rythme visé : +0,25 à +0,5 kg par semaine. Tes besoins sont recalculés avec ton dernier poids : <b>${fmt(t.kcal)} kcal</b> et <b>${t.prot} g</b> de protéines par jour.</p>
      </section>
      <section class="card">
        <h3>Historique</h3>
        <ul class="history">${w.slice().reverse().map((e) => `<li><span>Semaine du ${shortDate(monday(parse(e.date)))}</span><b>${fmt1(e.kg)} kg</b></li>`).join('')}</ul>
      </section>
      ${footer()}</div>`;
  }

  /* ---------- Écran Profil ---------- */
  function profileView() {
    const p = S.profile, t = targets();
    const opt = (v, cur, label) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${label}</option>`;
    return `<div class="wrap">
      <header class="page-head"><p class="muted">Tes réponses de départ</p><h1>Profil</h1></header>
      <section class="card summary">
        <div class="macros">
          <div><b>${fmt(t.kcal)}</b><span>kcal / jour</span></div>
          <div><b>${t.prot} g</b><span>Protéines</span></div>
          <div><b>${t.carbs} g</b><span>Glucides</span></div>
          <div><b>${t.fat} g</b><span>Lipides</span></div>
        </div>
      </section>
      <form class="card" data-form="profile" novalidate>
        <label class="field"><span>Prénom <em>(facultatif)</em></span><input name="name" value="${esc(p.name)}" maxlength="30"></label>
        <label class="field"><span>Pour le calcul de ta dépense</span><select name="sex">${opt('h', p.sex, 'Homme')}${opt('f', p.sex, 'Femme')}</select></label>
        <div class="grid3">
          <label class="field"><span>Âge</span><div class="unit-input"><input name="age" type="number" inputmode="numeric" value="${p.age}"><b>ans</b></div></label>
          <label class="field"><span>Taille</span><div class="unit-input"><input name="height" type="number" inputmode="numeric" value="${p.height}"><b>cm</b></div></label>
          <label class="field"><span>Poids de départ</span><div class="unit-input"><input name="weight" type="number" inputmode="decimal" step="0.1" value="${p.weight}"><b>kg</b></div></label>
        </div>
        <label class="field"><span>Niveau d’activité</span><select name="activity">${Object.entries(ACTIVITY).map(([k, a]) => opt(k, p.activity, a.n)).join('')}</select></label>
        <label class="field"><span>Lieu d’entraînement</span><select name="place">${opt('salle', p.place, 'À la salle')}${opt('maison', p.place, 'À la maison')}</select></label>
        <label class="field"><span>Séances par semaine</span><select name="days">${[2, 3, 4].map((n) => opt(n, p.days, `${n} séances`)).join('')}</select></label>
        ${UI.err ? `<p class="error" role="alert">${esc(UI.err)}</p>` : ''}
        <button class="btn primary block" type="submit">Enregistrer</button>
      </form>
      <section class="card danger">
        <h3>Supprimer ton compte</h3>
        <p class="small muted">Efface ton profil, tes repas, tes séances et tes pesées de cet appareil. C’est définitif.</p>
        <button class="btn secondary block" data-action="ask-delete">Supprimer mon compte</button>
      </section>
      ${footer()}</div>`;
  }

  /* ---------- Feuilles (modales) ---------- */
  function sheetView() {
    const sh = UI.sheet;
    if (!sh) return '';
    let inner = '';
    if (sh.type === 'swap') {
      const t = targets();
      const cur = meal(plan(sh.wk)[sh.day][sh.slot], t);
      const m = meal(sh.cand, t);
      inner = `<span class="eyebrow">${SLOT_NAMES[sh.slot]} · ${DAYS[sh.day]}</span>
        <h2 id="sheet-title">${esc(m.r.n)}</h2>
        <p class="meta"><b>${fmt(m.kcal)} kcal</b> · <b>${m.p} g</b> protéines · ${m.r.t} min</p>
        <p class="small muted">À la place de : ${esc(cur.r.n)} (${fmt(cur.kcal)} kcal · ${cur.p} g)</p>
        <ul class="ing">${m.items.map(([id, q]) => `<li><span>${esc(ING[id].n)}</span><b>${qtyLabel(id, q)}</b></li>`).join('')}</ul>
        <div class="sheet-actions">
          <button class="btn primary block" data-action="swap-accept">Prendre cette recette</button>
          <button class="btn secondary block" data-action="swap-other">Une autre</button>
          <button class="btn-text center-block" data-action="close-sheet">Annuler</button>
        </div>`;
    } else if (sh.type === 'delete') {
      inner = `<h2 id="sheet-title">Supprimer ton compte ?</h2>
        <p class="muted">Toutes tes données seront effacées de cet appareil : profil, repas, séances et pesées. Tu ne pourras pas les récupérer.</p>
        <div class="sheet-actions">
          <button class="btn dark block" data-action="confirm-delete">Oui, tout supprimer</button>
          <button class="btn-text center-block" data-action="close-sheet">Annuler</button>
        </div>`;
    }
    return `<div class="scrim" data-action="close-sheet"></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="grab"></div>${inner}</div>`;
  }

  /* ---------- Navigation ---------- */
  const ROUTES = {
    aujourdhui: { v: todayView, l: 'Aujourd’hui', i: 'today' },
    semaine: { v: weekView, l: 'Semaine', i: 'week' },
    programme: { v: programView, l: 'Programme', i: 'prog' },
    suivi: { v: trackView, l: 'Suivi', i: 'track' },
    profil: { v: profileView, l: 'Profil', i: 'profile' },
  };
  const route = () => { const r = location.hash.replace(/^#\/?/, ''); return ROUTES[r] ? r : 'aujourdhui'; };

  function nav(cur) {
    return `<nav class="tabbar" aria-label="Navigation principale">${Object.entries(ROUTES).map(([k, r]) =>
      `<a href="#/${k}" class="${k === cur ? 'on' : ''}" ${k === cur ? 'aria-current="page"' : ''}>${icon(r.i)}<span>${r.l}</span></a>`).join('')}</nav>`;
  }

  function render() {
    if (!S || !S.profile) { app.innerHTML = obView(); document.title = 'Massif'; return; }
    const r = route();
    app.innerHTML = `<main>${ROUTES[r].v()}</main>${nav(r)}${sheetView()}`;
    document.title = `${ROUTES[r].l} · Massif`;
    document.body.classList.toggle('locked', !!UI.sheet);
  }

  /* ---------- Événements ---------- */
  app.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const ds = el.dataset;
    switch (a) {
      case 'ob-next': UI.ob.step = 1; UI.err = ''; render(); window.scrollTo(0, 0); break;
      case 'ob-back': {
        const f = app.querySelector('form[data-form="ob"]'); if (f) readForm(f, UI.ob.d);
        UI.ob.step = Math.max(0, UI.ob.step - 1); UI.err = ''; render(); break;
      }
      case 'ob-set': {
        const f = app.querySelector('form[data-form="ob"]'); if (f) readForm(f, UI.ob.d);
        UI.ob.d[ds.k] = ds.v; UI.err = ''; render(); break;
      }
      case 'check-meal': {
        const key = iso(today());
        S.checks[key] = S.checks[key] || {};
        S.checks[key][ds.slot] = !S.checks[key][ds.slot];
        const keys = Object.keys(S.checks).sort(); while (keys.length > 60) delete S.checks[keys.shift()];
        save(); render(); break;
      }
      case 'swap': {
        const wk = ds.wk, day = Number(ds.day), slot = ds.slot;
        UI.sheet = { type: 'swap', wk, day, slot, cand: nextSwap(slot, plan(wk)[day][slot], targets()) };
        render(); break;
      }
      case 'swap-other': {
        const sh = UI.sheet;
        let c = nextSwap(sh.slot, sh.cand, targets());
        if (c === plan(sh.wk)[sh.day][sh.slot]) c = nextSwap(sh.slot, c, targets());
        sh.cand = c; render(); break;
      }
      case 'swap-accept': {
        const sh = UI.sheet; plan(sh.wk)[sh.day][sh.slot] = sh.cand; UI.sheet = null; save(); render(); break;
      }
      case 'close-sheet': UI.sheet = null; render(); break;
      case 'week-tab': UI.weekTab = ds.v; render(); break;
      case 'shop-check': {
        S.shop[ds.wk] = S.shop[ds.wk] || {}; S.shop[ds.wk][ds.id] = !S.shop[ds.wk][ds.id];
        for (const k of Object.keys(S.shop)) if (k !== ds.wk) delete S.shop[k];
        save(); render(); break;
      }
      case 'shop-reset': S.shop[weekKey(today())] = {}; save(); render(); break;
      case 'open-day': UI.openDay = Number(ds.day); break; // le lien change l'onglet
      case 'toggle-day': { const i = Number(ds.day); const cur = UI.openDay ?? defaultOpenDay(); UI.openDay = cur === i ? -1 : i; render(); break; }
      case 'set': {
        const wk = weekKey(today());
        const log = trainLog(wk, ds.sid, ds.ex);
        log.done[Number(ds.s)] = !log.done[Number(ds.s)];
        save(); render(); break;
      }
      case 'ask-delete': UI.sheet = { type: 'delete' }; render(); break;
      case 'confirm-delete':
        try { localStorage.removeItem(KEY); } catch (err) { /* rien */ }
        S = null; UI.sheet = null; document.body.classList.remove('locked'); location.hash = ''; render(); window.scrollTo(0, 0); break;
      default: break;
    }
  });

  app.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.change === 'load') {
      const wk = weekKey(today());
      const log = trainLog(wk, el.dataset.sid, el.dataset.ex);
      const v = parseFloat(el.value.replace(',', '.'));
      log.load = Number.isFinite(v) && v > 0 ? v : null;
      save();
    }
  });

  app.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const kind = form.dataset.form;
    if (kind === 'ob') {
      readForm(form, UI.ob.d);
      const err = validate(UI.ob.d, UI.ob.step);
      if (err) { UI.err = err; render(); return; }
      UI.err = '';
      if (UI.ob.step >= OB_STEPS) { finishOnboarding(); return; }
      UI.ob.step += 1; render(); window.scrollTo(0, 0);
    } else if (kind === 'weight') {
      const v = parseFloat(form.kg.value.replace(',', '.'));
      if (!v || v < 35 || v > 200) { UI.err = 'Indique ton poids en kilos (entre 35 et 200).'; render(); return; }
      UI.err = '';
      const d = today(), wk = weekKey(d);
      const kg = Math.round(v * 10) / 10;
      const i = S.weights.findIndex((x) => weekKey(parse(x.date)) === wk);
      if (i >= 0) S.weights[i] = { date: iso(d), kg }; else S.weights.push({ date: iso(d), kg });
      S.weights.sort((a, b) => a.date.localeCompare(b.date));
      save(); render();
    } else if (kind === 'profile') {
      const d = {}; readForm(form, d);
      for (const el of form.querySelectorAll('select')) d[el.name] = el.value;
      const err = validate(d, 2);
      if (err) { UI.err = err; render(); return; }
      UI.err = '';
      const old = S.profile;
      const p = { name: d.name.trim(), sex: d.sex, age: Number(d.age), height: Number(d.height), weight: Number(d.weight), activity: d.activity, place: d.place, days: Number(d.days) };
      if (p.weight !== old.weight && S.weights.length === 1) S.weights[0].kg = p.weight;
      if (p.place !== old.place || p.days !== old.days) UI.openDay = null;
      S.profile = p; save(); render();
      const btn = app.querySelector('form[data-form="profile"] button[type="submit"]');
      if (btn) { btn.textContent = 'Enregistré ✓'; setTimeout(() => { if (btn.isConnected) btn.textContent = 'Enregistrer'; }, 1600); }
    }
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && UI.sheet) { UI.sheet = null; render(); } });
  window.addEventListener('hashchange', () => { UI.err = ''; UI.sheet = null; render(); window.scrollTo(0, 0); });

  render();
})();
