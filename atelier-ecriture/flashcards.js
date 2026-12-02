/* Flashcards de 千里 Mille li — révision à la manière d'Anki, à côté de l'atelier d'écriture.
 * Même paquet que l'écriture (lexique du jeu, cours importés, ordre du cours), mais une répétition espacée À PART :
 * reconnaître un caractère et savoir l'écrire sont deux compétences différentes (une « voie » chacune).
 *
 * Trois sens de carte : Lire (字 → sens et pinyin), Retrouver (sens → 字), Écouter (voix → 字 et sens).
 * Deux sortes de cartes : les caractères, ou les mots (护照, 欢迎…).
 * Quatre réponses : À revoir · Difficile · Bien · Facile, avec le prochain délai affiché sur chaque bouton. */
(function (racine) {
  'use strict';
  const MIN = 60e3, JOUR = 864e5;

  // ---------- moteur (sans DOM) ----------
  function creerMoteurFlash(opts) {
    const stock = opts.stockage, CLE = 'flash_srs_v1', maintenant = opts.maintenant || (() => Date.now());
    let S = stock.lire(CLE) || {};
    const sauver = () => stock.ecrire(CLE, S);
    const carte = id => S[id] || { etat: 'nouveau', pas: 0, ivl: 0, facilite: 2.5, due: 0, vu: 0, reps: 0, lapses: 0 };
    const ETAPES = [1 * MIN, 10 * MIN];   // apprentissage : 1 min, puis 10 min, puis le lendemain

    /* Calcule l'état suivant d'une carte pour une note 0 (À revoir) … 3 (Facile), sans l'enregistrer. */
    function simuler(k0, note, t) {
      const k = Object.assign({}, k0);
      if (k.etat === 'nouveau' || k.etat === 'appr') {
        if (note === 0) { k.etat = 'appr'; k.pas = 0; k.due = t + ETAPES[0]; }
        else if (note === 1) { k.etat = 'appr'; k.due = t + (k.pas === 0 ? 6 * MIN : ETAPES[1]); }
        else if (note === 2) {
          k.pas = (k.pas || 0) + 1;
          if (k.pas >= ETAPES.length) { k.etat = 'rev'; k.ivl = Math.max(1, k.ivlApres || 1); delete k.ivlApres; k.due = t + k.ivl * JOUR; }
          else { k.etat = 'appr'; k.due = t + ETAPES[k.pas]; }
        } else { k.etat = 'rev'; k.ivl = Math.max(4, k.ivlApres || 0); delete k.ivlApres; k.due = t + k.ivl * JOUR; }
      } else {   // carte en révision
        if (note === 0) {
          k.lapses++; k.facilite = Math.max(1.3, k.facilite - 0.2);
          k.ivlApres = Math.max(1, Math.round(k.ivl * 0.5)); k.etat = 'appr'; k.pas = 1; k.due = t + ETAPES[1];
        } else {
          if (note === 1) { k.ivl = Math.max(k.ivl + 1, Math.round(k.ivl * 1.2)); k.facilite = Math.max(1.3, k.facilite - 0.15); }
          if (note === 2) { k.ivl = Math.max(k.ivl + 1, Math.round(k.ivl * k.facilite)); }
          if (note === 3) { k.ivl = Math.max(k.ivl + 2, Math.round(k.ivl * k.facilite * 1.3)); k.facilite = Math.min(3.2, k.facilite + 0.15); }
          k.due = t + k.ivl * JOUR;
        }
      }
      return k;
    }
    function noter(id, note) {
      const t = maintenant(), avant = carte(id);
      const k = simuler(avant, note, t);
      if (!k.vu) k.vu = t;
      k.reps++;
      S[id] = k; sauver();
      return { avant, carte: k };
    }
    function delai(id, note) { const t = maintenant(); return simuler(carte(id), note, t).due - t; }
    /* compté par sens et par sorte de carte : passer de « 字 → sens » à « sens → 字 » donne ses propres nouvelles */
    function nouvellesDuJour(ids) {
      const d = new Date(maintenant()); d.setHours(0, 0, 0, 0);
      return (ids || Object.keys(S)).filter(id => S[id] && S[id].vu >= d.getTime()).length;
    }
    /* Prochaine carte : d'abord les cartes en apprentissage arrivées à échéance, puis révisions et nouvelles mélangées
       (comme l'écriture), puis, s'il ne reste rien, une carte en apprentissage un peu en avance (jamais d'attente vide). */
    let depuisNouvelle = 0;
    function prochaine(ids, parJour, exclure) {
      const t = maintenant();
      const appr = ids.filter(id => S[id] && S[id].etat === 'appr' && S[id].due <= t && id !== exclure).sort((a, b) => S[a].due - S[b].due);
      if (appr.length) return { id: appr[0], type: 'apprentissage' };
      const dues = ids.filter(id => S[id] && S[id].etat === 'rev' && S[id].due <= t && id !== exclure).sort((a, b) => S[a].due - S[b].due);
      const quota = parJour - nouvellesDuJour(ids);
      const neuve = quota > 0 ? ids.find(id => !S[id] && id !== exclure) : null;
      if (dues.length && neuve) {
        const rythme = Math.min(4, Math.max(1, Math.round(dues.length / quota)));
        if (depuisNouvelle >= rythme) { depuisNouvelle = 0; return { id: neuve, type: 'nouvelle' }; }
        depuisNouvelle++; return { id: dues[0], type: 'revision' };
      }
      if (dues.length) return { id: dues[0], type: 'revision' };
      if (neuve) { depuisNouvelle = 0; return { id: neuve, type: 'nouvelle' }; }
      const bientot = ids.filter(id => S[id] && S[id].etat === 'appr' && S[id].due - t < 20 * MIN && id !== exclure).sort((a, b) => S[a].due - S[b].due);
      if (bientot.length) return { id: bientot[0], type: 'apprentissage' };
      return null;
    }
    function compteurs(ids, parJour) {
      const t = maintenant();
      return {
        nouvelles: Math.min(ids.filter(id => !S[id]).length, Math.max(0, parJour - nouvellesDuJour(ids))),
        apprentissage: ids.filter(id => S[id] && S[id].etat === 'appr').length,
        revisions: ids.filter(id => S[id] && S[id].etat === 'rev' && S[id].due <= t).length,
      };
    }
    function prochaineEcheance(ids) {
      const d = ids.filter(id => S[id]).map(id => S[id].due).filter(x => x > maintenant());
      return d.length ? Math.min(...d) : null;
    }
    return { carte, noter, delai, prochaine, compteurs, prochaineEcheance, nouvellesDuJour, etat: () => S, reinitialiser() { S = {}; sauver(); } };
  }

  racine.MoteurFlash = { creerMoteurFlash };

  // ---------- interface ----------
  function installer(api) {
    const $ = id => document.getElementById(id);
    const R = api.R;
    if (R.flashSens === undefined) R.flashSens = 'lire';
    if (R.flashType === undefined) R.flashType = 'car';
    if (R.flashParJour === undefined) R.flashParJour = 10;
    if (R.flashSon === undefined) R.flashSon = true;
    const moteur = creerMoteurFlash({ stockage: api.stock });
    let courante = null;

    // les cartes du paquet choisi dans le Carnet, dans le même ordre que l'écriture
    function cartes() {
      const PAR = api.PAR, l = api.liste();
      if (R.flashType === 'car') {
        return l.filter(c => PAR[c] && PAR[c].sens).map(c => {
          const d = PAR[c], m = d.mots.find(x => x.zh === c && x.vo) || d.mots.find(x => x.vo);
          return { id: 'car:' + c + ':' + R.flashSens, zh: c, py: d.pinyin, fr: d.sens, vo: m ? m.vo : '', synth: !m, mots: d.mots.filter(x => x.zh !== c), contextes: d.contextes, car: c };
        });
      }
      const vus = new Set(), res = [];
      l.forEach(c => (PAR[c] ? PAR[c].mots : []).forEach(m => {
        if (!m.fr || vus.has(m.zh)) return; vus.add(m.zh);
        const ctx = [];
        [...new Set([...m.zh].filter(x => PAR[x]))].forEach(x => PAR[x].contextes.forEach(k => { if (k.zh.includes(m.zh) && !ctx.some(y => y.zh === k.zh)) ctx.push(k); }));
        res.push({ id: 'mot:' + m.zh + ':' + R.flashSens, zh: m.zh, py: m.py, fr: m.fr, vo: m.vo || '', synth: !m.vo, mots: [], contextes: ctx, car: [...m.zh].find(x => PAR[x]) });
      }));
      return res;
    }
    const parId = () => { const o = {}; cartes().forEach(k => { o[k.id] = k; }); return o; };

    function duree(ms) {
      const mn = Math.round(ms / MIN);
      if (mn < 1) return '< 1 min';
      if (mn < 60) return mn + ' min';
      const h = Math.round(mn / 60); if (h < 24) return h + ' h';
      const j = Math.round(ms / JOUR); if (j < 31) return j + ' j';
      const mo = Math.round(j / 30); return mo + ' mois';
    }
    const esc = s => String(s || '').replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));

    function majCompteurs() {
      const ids = cartes().map(k => k.id), n = moteur.compteurs(ids, R.flashParJour);
      $('fCompteurs').innerHTML = `<span class="fc-n">Nouvelles <b>${n.nouvelles}</b></span><span class="fc-a">En apprentissage <b>${n.apprentissage}</b></span><span class="fc-r">À réviser <b>${n.revisions}</b></span>`;
    }
    function segments() {
      document.querySelectorAll('#fType button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === R.flashType)));
      document.querySelectorAll('#fSens button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === R.flashSens)));
      document.querySelectorAll('#fParJour button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === R.flashParJour)));
      $('fSon').setAttribute('aria-pressed', String(R.flashSon));
      $('fPinyin').setAttribute('aria-pressed', String(R.pinyin));
      $('fPinyin').textContent = R.pinyin ? 'Pinyin : affiché' : 'Pinyin : masqué';
      $('fSon').textContent = R.flashSon ? 'Son automatique : oui' : 'Son automatique : non';
    }

    function suivante() {
      const tous = parId(), ids = Object.keys(tous);
      const r = moteur.prochaine(ids, R.flashParJour, courante && courante.k.id);
      majCompteurs();
      if (!r) return repos(ids);
      courante = { k: tous[r.id], type: r.type, debut: Date.now(), revelee: false, ctx: choisirCtx(tous[r.id]) };
      afficher();
    }
    function choisirCtx(k) {
      const ctx = (k.contextes || []).filter(x => x.zh && x.zh.length > 1);
      return ctx.length ? ctx[Math.floor(Math.random() * ctx.length)] : null;
    }
    function repos(ids) {
      $('fCarte').hidden = true; $('fRepos').hidden = false;
      const p = moteur.prochaineEcheance(ids);
      $('fRepos').innerHTML = `<h2>Bravo, c'est fini pour l'instant</h2><p>Plus de carte à revoir${p ? ' : la prochaine revient dans ' + duree(p - Date.now()) : ''}.</p>
        <div class="boutons" style="justify-content:flex-start"><button class="btn principal" id="fPlus" type="button">10 cartes de plus</button>
        <button class="btn" id="fVersEcrire" type="button">Écrire les caractères</button></div>`;
      $('fPlus').onclick = () => { R.flashParJour += 10; api.sauverR(); segments(); suivante(); };
      $('fVersEcrire').onclick = () => api.montrerVue('reviser');
    }

    function afficher() {
      const c = courante, k = c.k, sens = R.flashSens;
      $('fRepos').hidden = true; $('fCarte').hidden = false;
      const etiquette = { nouvelle: 'nouvelle', apprentissage: 'en apprentissage', revision: 'révision' }[c.type];
      let recto = '';
      if (sens === 'lire') recto = `<div class="f-zh">${esc(k.zh)}</div>`;
      else if (sens === 'retrouver') recto = `<div class="f-fr">${esc(k.fr)}</div>${R.pinyin && k.py ? '<div class="f-py">' + esc(k.py) + '</div>' : ''}<div class="aide">Trouve le ${R.flashType === 'car' ? 'caractère' : 'mot'}, dis-le, ou trace-le du doigt sur la table.</div>`;
      else recto = `<button class="btn son principal" id="fEcouterRecto" type="button">Écouter</button><div class="aide">Qu'as-tu entendu ? Pense au ${R.flashType === 'car' ? 'caractère' : 'mot'} et à son sens.</div>`;
      $('fRecto').innerHTML = `<div class="f-etiquette">${etiquette}</div>${recto}`;
      $('fVerso').hidden = true; $('fVerso').innerHTML = '';
      $('fNotes').hidden = true; $('fVoir').hidden = false;
      const er = $('fEcouterRecto'); if (er) er.onclick = () => ecouter();
      if (sens === 'ecouter') ecouter();
      $('fVoir').focus({ preventScroll: true });
    }
    function ecouter(vitesse) {
      const k = courante.k; api.jouer(k.vo, k.zh, vitesse || 1, 'flash');
    }
    function reveler(sansSon) {
      if (!courante || (courante.revelee && !sansSon)) return;
      courante.revelee = true;
      const k = courante.k, d = api.PAR[k.car] || {}, x = courante.ctx;
      const surligne = s => esc(s).split(esc(k.zh)).join('<span class="vise">' + esc(k.zh) + '</span>');
      const mots = (k.mots || []).filter((m, i, a) => a.findIndex(y => y.zh === m.zh) === i).slice(0, 3)
        .map(m => `<span class="hz">${surligne(m.zh)}</span> ${esc(m.fr)}`).join(' · ');
      $('fVerso').innerHTML = `
        ${R.flashSens !== 'lire' ? '<div class="f-zh">' + esc(k.zh) + '</div>' : ''}
        ${k.py ? (R.pinyin ? '<div class="f-py">' + esc(k.py) + '</div>' : '<button class="btn discret petit" id="fVoirPy" type="button">Voir le pinyin</button>') : ''}
        <div class="f-fr">${esc(k.fr)}</div>
        <div class="boutons"><button class="btn son discret petit" id="fEcouter" type="button">Écouter</button>
          <button class="btn discret petit" id="fLent" type="button">Plus lent</button></div>
        ${mots ? '<div class="mots">' + mots + '</div>' : ''}
        ${x ? `<div class="contexte"><div class="zh">${surligne(x.zh)}</div>${x.fr ? '<div class="fr">' + esc(x.fr) + '</div>' : ''}
          <div class="boutons"><button class="btn son discret petit" id="fPhrase" type="button">${x.vo ? 'Phrase' : 'Phrase (voix du téléphone)'}</button></div></div>` : ''}
        <div class="boutons">
          ${R.flashType === 'car' ? '<button class="btn petit" id="fHistoire" type="button">Histoire et mnémo</button>' : ''}
          <button class="btn petit" id="fEcrire" type="button">Écrire ${R.flashType === 'car' ? 'ce caractère' : esc(k.car)}</button>
        </div>
        <div class="histoire" id="fHistoireBloc" hidden></div>`;
      $('fVerso').hidden = false; $('fVoir').hidden = true; $('fNotes').hidden = false;
      $('fEcouter').onclick = () => ecouter(); $('fLent').onclick = () => ecouter(0.72);
      if ($('fVoirPy')) $('fVoirPy').onclick = () => { $('fVoirPy').outerHTML = '<div class="f-py">' + esc(k.py) + '</div>'; api.journal.ajouter({ evenement: 'pinyin_carte', mode: 'flash', caractere: k.zh }); };
      if ($('fPhrase')) $('fPhrase').onclick = () => api.jouer(x.vo, x.zh, 1, 'flash_phrase');
      if ($('fHistoire')) $('fHistoire').onclick = () => {
        const b = $('fHistoireBloc'); if (!b.hidden) { b.hidden = true; return; }
        b.innerHTML = api.htmlHistoire(d); b.hidden = false;
        api.journal.ajouter({ evenement: 'histoire', mode: 'flash', caractere: k.car });
      };
      $('fEcrire').onclick = () => { api.journal.ajouter({ evenement: 'flash_vers_ecriture', caractere: k.car }); api.ecrire(k.car); };
      // le délai que donnera chaque réponse
      [0, 1, 2, 3].forEach(n => { $('fNote' + n).querySelector('small').textContent = duree(moteur.delai(k.id, n)); });
      if (R.flashSon && R.flashSens !== 'ecouter' && !sansSon) ecouter();
      $('fNote2').focus({ preventScroll: true });
    }
    function noter(n) {
      if (!courante || !courante.revelee) return;
      const k = courante.k, r = moteur.noter(k.id, n);
      api.journal.ajouter({
        evenement: 'flashcard', mode: 'flash_' + R.flashSens, caractere: k.zh, type_carte: (r.avant.etat || 'nouveau') + '/' + R.flashType,
        resultat: ['a_revoir', 'difficile', 'bien', 'facile'][n], duree_ms: Date.now() - courante.debut,
        prochain_intervalle_j: r.carte.etat === 'rev' ? r.carte.ivl : '', contexte: courante.ctx ? courante.ctx.zh : '', pinyin_visible: R.pinyin,
      });
      suivante();
    }

    // ---------- branchements ----------
    document.querySelectorAll('#fType button').forEach(b => b.onclick = () => { R.flashType = b.dataset.v; api.sauverR(); segments(); courante = null; suivante(); });
    document.querySelectorAll('#fSens button').forEach(b => b.onclick = () => { R.flashSens = b.dataset.v; api.sauverR(); segments(); courante = null; suivante(); });
    document.querySelectorAll('#fParJour button').forEach(b => b.onclick = () => { R.flashParJour = +b.dataset.v; api.sauverR(); segments(); majCompteurs(); if (!courante) suivante(); });
    $('fSon').onclick = () => { R.flashSon = !R.flashSon; api.sauverR(); segments(); };
    $('fVoir').onclick = () => reveler();
    $('fRecto').onclick = e => { if (e.target.closest('button')) return; reveler(); };
    // le pinyin se règle ici aussi (même réglage que « Masquer le pinyin » en haut), et reste choisi d'une fois sur l'autre
    $('fPinyin').onclick = () => $('btnPinyin').click();
    [0, 1, 2, 3].forEach(n => { $('fNote' + n).onclick = () => noter(n); });
    document.addEventListener('keydown', e => {
      if (api.vueActive() !== 'cartes' || e.target.closest('input, textarea')) return;
      if ((e.key === ' ' || e.key === 'Enter') && courante && !courante.revelee) { e.preventDefault(); reveler(); }
      else if (['1', '2', '3', '4'].includes(e.key) && courante && courante.revelee) { e.preventDefault(); noter(+e.key - 1); }
    });

    segments();
    return {
      // en revenant sur l'onglet : on garde la carte en cours si elle est toujours dans le paquet choisi
      ouvrir() { segments(); if (courante && cartes().some(k => k.id === courante.k.id)) majCompteurs(); else { courante = null; suivante(); } },
      rafraichir() {
        segments();
        if (!courante) return;
        if (courante.revelee) reveler(true); else afficher();
      },
      resume() { const ids = cartes().map(k => k.id); return moteur.compteurs(ids, R.flashParJour); },
      moteur, cartes, courante: () => courante,
    };
  }

  racine.Flashcards = { installer };
})(typeof window !== 'undefined' ? window : globalThis);
