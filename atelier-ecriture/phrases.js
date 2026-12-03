/* Faire des phrases — 千里 Mille li. Des « moules » (structures) à remplir, en 4 étapes comme l'écriture :
 * ① comprendre · ② ranger les étiquettes d'un exemple entendu · ③ changer (autre phrase, sans l'entendre avant) · ④ de tête.
 * On touche les étiquettes dans l'ordre (rien à faire glisser). Une erreur = l'étiquette tremble ; après 2 erreurs
 * sur la même place, la bonne étiquette s'allume. Répétition espacée par moule (clé phrases_srs_v1). */
(function (racine) {
  'use strict';
  const MIN = 60e3, JOUR = 864e5;
  const PONCT = /^[。？！，、；：?!,.]$/;

  // ---------- moteur (sans DOM) ----------
  function creerMoteurPhrases(opts) {
    const stock = opts.stockage, CLE = 'phrases_srs_v1', maintenant = opts.maintenant || (() => Date.now());
    let S = stock.lire(CLE) || {};
    const sauver = () => stock.ecrire(CLE, S);
    function nouveauxDuJour() { const d = new Date(maintenant()); d.setHours(0, 0, 0, 0); return Object.values(S).filter(k => k.vu >= d.getTime()).length; }
    /* fin d'une séquence sur un moule : erreurs des étapes 3 et 4 (celles qui comptent) */
    function noter(id, erreurs, nouveau) {
      const t = maintenant(), k = S[id] || { vu: t, ivl: 0, reps: 0, lapses: 0 };
      if (nouveau) { k.ivl = erreurs <= 1 ? 1 : 0; }
      else if (erreurs === 0) k.ivl = Math.max(3, Math.round((k.ivl || 1) * 2.5));
      else if (erreurs <= 2) k.ivl = Math.max(1, Math.round((k.ivl || 1) * 1.2));
      else { k.ivl = 0; k.lapses++; }
      k.due = t + (k.ivl ? k.ivl * JOUR : 10 * MIN);
      k.reps++; S[id] = k; sauver();
      return k;
    }
    /* prochain moule : révisions dues d'abord, puis un nouveau dans l'ordre de la leçon */
    function prochain(moules, parJour, exclure) {
      const t = maintenant();
      const dus = moules.filter(m => S[m.id] && S[m.id].due <= t && m.id !== exclure).sort((a, b) => S[a.id].due - S[b.id].due);
      if (dus.length) return { m: dus[0], type: 'revision' };
      if (nouveauxDuJour() < parJour) { const n = moules.find(m => !S[m.id]); if (n) return { m: n, type: 'nouveau' }; }
      return null;
    }
    const vus = () => Object.keys(S);
    function compteurs(moules) {
      const t = maintenant();
      return { vus: moules.filter(m => S[m.id]).length, dus: moules.filter(m => S[m.id] && S[m.id].due <= t).length, total: moules.length };
    }
    const prochaineEcheance = () => { const d = Object.values(S).map(k => k.due).filter(x => x > maintenant()); return d.length ? Math.min(...d) : null; };
    return { noter, prochain, vus, compteurs, prochaineEcheance, etat: () => S, carte: id => S[id] };
  }
  racine.MoteurPhrases = { creerMoteurPhrases };

  // ---------- interface ----------
  function installer(api) {
    const $ = id => document.getElementById(id);
    const R = api.R, MOULES = racine.MOULES || [];
    if (R.phrasesParJour === undefined) R.phrasesParJour = 2;
    const moteur = creerMoteurPhrases({ stockage: api.stock });
    const esc = s => String(s || '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
    const melanger = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const texte = p => p.zh.join('');
    // pinyin des étiquettes pièges, pris dans les autres phrases (sinon le piège se repère : il n'aurait pas de pinyin)
    const PY = {};
    MOULES.forEach(m => m.exemples.concat(m.defis).forEach(p => p.zh.forEach((t, j) => { if (p.py[j] && !PY[t]) PY[t] = p.py[j]; })));
    Object.assign(PY, { 不: 'bù', 来: 'lái', 也: 'yě', 吗: 'ma', 是: 'shì', 前面: 'qiánmiàn', 后面: 'hòumiàn', 外面: 'wàimiàn', 里: 'lǐ', 想: 'xiǎng', 觉得: 'juéde', 你: 'nǐ', 我的: 'wǒ de', 你的: 'nǐ de', 给: 'gěi', 找: 'zhǎo', 在: 'zài', 哪儿: 'nǎr', 这儿: 'zhèr', 那儿: 'nàr' });
    let seq = null;   // { m, type, etapes:[1,2,3,4], i, erreurs34, phrase, ... }

    function duree(ms) { const mn = Math.round(ms / MIN); if (mn < 60) return Math.max(1, mn) + ' min'; const h = Math.round(mn / 60); if (h < 24) return h + ' h'; return Math.round(ms / JOUR) + ' j'; }

    function majCompteurs() {
      const n = moteur.compteurs(MOULES);
      $('pCompteurs').innerHTML = `<span>Moules vus <b>${n.vus}</b> / ${n.total}</span><span class="fc-r">À réviser <b>${n.dus}</b></span>`;
    }

    // phrases disponibles pour l'étape 4 : défis du moule dont les moules requis sont déjà vus
    function defisPossibles(m) {
      const vus = new Set(moteur.vus().concat(m.id));
      return m.defis.filter(d => !(d.requis || []).some(r => !vus.has(r)));
    }

    function demarrer() {
      const r = moteur.prochain(MOULES, R.phrasesParJour, seq && seq.m.id);
      majCompteurs();
      if (!r) return repos();
      const ex = melanger(r.m.exemples);
      seq = { m: r.m, type: r.type, etapes: r.type === 'nouveau' ? [1, 2, 3, 4] : [3, 4], i: 0, erreurs34: 0, ex2: ex[0], ex3: ex[1] || ex[0], debut: Date.now() };
      etape();
    }
    function repos() {
      seq = null;
      $('pZone').innerHTML = '';
      const p = moteur.prochaineEcheance();
      const reste = MOULES.some(m => !moteur.carte(m.id));
      $('pZone').innerHTML = `<div class="feuille"><h2>Bravo, c'est fini pour aujourd'hui</h2>
        <p>${p ? 'Le prochain moule revient dans ' + duree(p - Date.now()) + '.' : ''}</p>
        <div class="boutons" style="justify-content:flex-start">
          ${reste ? '<button class="btn principal" id="pPlus" type="button">Un moule de plus</button>' : ''}
          <button class="btn" id="pListe" type="button">Voir tous les moules</button></div></div>`;
      if ($('pPlus')) $('pPlus').onclick = () => { R.phrasesParJour++; api.sauverR(); demarrer(); };
      $('pListe').onclick = liste;
    }
    function liste() {
      $('pZone').innerHTML = `<div class="feuille"><h2>Les moules de la leçon 1</h2>${MOULES.map(m => {
        const k = moteur.carte(m.id);
        return `<button class="p-ligne" type="button" data-m="${m.id}"><span class="p-schema">${schemaHtml(m)}</span><span>${esc(m.titre)}</span><small>${k ? (k.due <= Date.now() ? 'à réviser' : 'revient dans ' + duree(k.due - Date.now())) : 'nouveau'}</small></button>`;
      }).join('')}</div>`;
      document.querySelectorAll('.p-ligne').forEach(b => b.onclick = () => {
        const m = MOULES.find(x => x.id === b.dataset.m), ex = melanger(m.exemples);
        seq = { m, type: moteur.carte(m.id) ? 'revision' : 'nouveau', etapes: [1, 2, 3, 4], i: 0, erreurs34: 0, ex2: ex[0], ex3: ex[1] || ex[0], debut: Date.now(), libre: !!moteur.carte(m.id) };
        etape();
      });
    }
    function schemaHtml(m) {
      return m.schema.map(s => s.slot ? `<span class="p-slot">${esc(s.slot)}</span>` : `<span class="p-fixe">${esc(s.t)}</span>`).join('');
    }
    function ariane() {
      const noms = { 1: 'Comprendre', 2: 'Ranger', 3: 'Changer', 4: 'De tête' };
      return `<ol class="p-etapes">${seq.etapes.map((e, j) => `<li class="${j < seq.i ? 'fait' : j === seq.i ? 'actif' : ''}">${'①②③④'[e - 1]} ${noms[e]}</li>`).join('')}</ol>`;
    }

    function etape() {
      const e = seq.etapes[seq.i], m = seq.m;
      window.scrollTo(0, 0);
      if (e === 1) {
        $('pZone').innerHTML = `${ariane()}<div class="feuille p-moule">
          <div class="p-titre">${esc(m.titre)}</div>
          <div class="p-schema grand">${schemaHtml(m)}</div>
          <p>${esc(m.regle)}</p>${m.attention ? `<p class="p-attention">${esc(m.attention)}</p>` : ''}
          ${m.exemples.slice(0, 3).map((p, j) => `<div class="p-ex"><button class="btn son discret petit" type="button" data-j="${j}">Écouter</button>
            <div><div class="zh">${esc(texte(p))}</div>${R.pinyin ? `<div class="py">${esc(p.py.filter(Boolean).join(' '))}</div>` : ''}<div class="fr">${esc(p.fr)}</div></div></div>`).join('')}
          <div class="boutons"><button class="btn principal" id="pSuite" type="button">J'ai compris → ranger</button></div></div>`;
        document.querySelectorAll('.p-ex button').forEach(b => b.onclick = () => { const p = m.exemples[+b.dataset.j]; api.jouer(p.vo, texte(p), 1, 'phrase'); });
        $('pSuite').onclick = suivant;
        api.journal.ajouter({ evenement: 'phrase_moule', mode: 'phrase_1', caractere: m.id });
        return;
      }
      let p, consigne;
      if (e === 2) { p = seq.ex2; consigne = 'Écoute, puis touche les étiquettes dans l\'ordre.'; }
      else if (e === 3) { p = seq.ex3; consigne = 'Même moule, autre phrase : touche les étiquettes dans l\'ordre.'; }
      else { const d = defisPossibles(m); p = d.length ? d[Math.floor(Math.random() * d.length)] : seq.ex3; consigne = 'De tête : construis la phrase.'; }
      exercice(p, e, consigne);
    }

    function exercice(p, e, consigne) {
      const m = seq.m;
      const places = p.zh.map((t, j) => ({ t, py: p.py[j], ponct: PONCT.test(t) }));
      const nbFaux = e === 2 ? 1 : 2;
      const tas = melanger(places.filter(x => !x.ponct).map(x => ({ t: x.t, py: x.py })).concat((p.faux || []).slice(0, nbFaux).map(t => ({ t, py: PY[t] || '', faux: true }))));
      const ex = { p, e, places, tas, pos: 0, erreurs: 0, ici: 0, debut: Date.now(), fini: false };
      seq.ex = ex;
      $('pZone').innerHTML = `${ariane()}<div class="feuille p-exo">
        <div class="p-schema">${schemaHtml(m)}</div>
        <div class="p-consigne">${esc(consigne)}</div>
        <div class="p-fr">${esc(p.fr)}</div>
        ${e === 2 ? '<div class="boutons"><button class="btn son discret petit" id="pEcouter" type="button">Écouter</button></div>' : ''}
        <div class="p-ligne-rep" id="pRep" aria-live="polite"></div>
        <div class="p-tas" id="pTas"></div>
        <div class="p-bilan" id="pBilan" hidden></div>
        <div class="boutons"><button class="btn discret petit" id="pAide" type="button">Je ne sais pas</button>
          <button class="btn" id="pEncore" type="button" hidden>↻ Encore</button>
          <button class="btn principal" id="pSuite" type="button" hidden>Suite</button></div></div>`;
      if ($('pEcouter')) { $('pEcouter').onclick = () => api.jouer(p.vo, texte(p), 1, 'phrase'); api.jouer(p.vo, texte(p), 1, 'phrase'); }
      $('pAide').onclick = () => { ex.erreurs += 2; montrerBonne(true); api.journal.ajouter({ evenement: 'phrase_aide', mode: 'phrase_' + e, caractere: m.id, detail: texte(p) }); };
      $('pEncore').onclick = () => exercice(p, e, consigne);
      $('pSuite').onclick = suivant;
      avancerPonct(); dessiner();
    }
    function avancerPonct() { const ex = seq.ex; while (ex.pos < ex.places.length && ex.places[ex.pos].ponct) ex.pos++; }
    function dessiner() {
      const ex = seq.ex;
      $('pRep').innerHTML = ex.places.map((x, j) => x.ponct
        ? (j < ex.pos ? `<span class="p-ponct">${esc(x.t)}</span>` : '')
        : j < ex.pos ? `<span class="p-etiq pose">${esc(x.t)}${R.pinyin && x.py ? `<small>${esc(x.py)}</small>` : ''}</span>`
          : `<span class="p-vide${j === ex.pos ? ' actif' : ''}"></span>`).join('');
      $('pTas').innerHTML = ex.tas.map((x, j) => x.pris ? '' : `<button class="p-etiq" type="button" data-j="${j}">${esc(x.t)}${R.pinyin && x.py ? `<small>${esc(x.py)}</small>` : ''}</button>`).join('');
      document.querySelectorAll('#pTas .p-etiq').forEach(b => b.onclick = () => toucher(+b.dataset.j, b));
    }
    function toucher(j, bouton) {
      const ex = seq.ex; if (ex.fini) return;
      const x = ex.tas[j], attendu = ex.places[ex.pos].t;
      if (x.t === attendu) {
        x.pris = true; ex.pos++; ex.ici = 0; avancerPonct(); dessiner();
        if (ex.pos >= ex.places.length) finir();
      } else {
        ex.erreurs++; ex.ici++;
        bouton.classList.remove('tremble'); void bouton.offsetWidth; bouton.classList.add('tremble');
        if (ex.ici >= 2) montrerBonne(false);
      }
    }
    function montrerBonne(poser) {
      const ex = seq.ex, attendu = ex.places[ex.pos] && ex.places[ex.pos].t;
      const j = ex.tas.findIndex(x => !x.pris && x.t === attendu);
      if (j < 0) return;
      if (poser) { toucher(j, null); return; }
      const b = document.querySelector(`#pTas .p-etiq[data-j="${j}"]`); if (b) b.classList.add('indice');
    }
    function finir() {
      const ex = seq.ex, p = ex.p; ex.fini = true;
      if (ex.e >= 3 && !ex.rejoue) seq.erreurs34 += ex.erreurs;
      api.journal.ajouter({ evenement: 'phrase', mode: 'phrase_' + ex.e, caractere: seq.m.id, erreurs: ex.erreurs, duree_ms: Date.now() - ex.debut, detail: texte(p), resultat: ex.erreurs === 0 ? 'parfait' : ex.erreurs <= 2 ? 'bien' : 'a_revoir', pinyin_visible: R.pinyin });
      api.jouer(p.vo, texte(p), 1, 'phrase');
      ex.voirPy = false;
      $('pBilan').innerHTML = `<div class="zh">${esc(texte(p))}</div><div id="pBilanPy"></div>
        <div class="p-note">${ex.erreurs === 0 ? 'Parfait, du premier coup.' : ex.erreurs <= 2 ? 'Bien : ' + ex.erreurs + ' erreur' + (ex.erreurs > 1 ? 's' : '') + '.' : ex.erreurs + ' erreurs : ce moule reviendra bientôt.'}</div>
        <div class="boutons"><button class="btn son discret petit" id="pReecouter" type="button">Écouter</button><button class="btn discret petit" id="pLent" type="button">Plus lent</button></div>`;
      majBilanPy();
      $('pBilan').hidden = false; $('pAide').hidden = true; $('pEncore').hidden = false; $('pSuite').hidden = false;
      $('pReecouter').onclick = () => api.jouer(p.vo, texte(p), 1, 'phrase');
      $('pLent').onclick = () => api.jouer(p.vo, texte(p), 0.72, 'phrase');
      $('pSuite').focus({ preventScroll: true });
      // « Encore » rejoue la même phrase : entraînement libre, non compté
      $('pEncore').onclick = () => { const e = ex.e, c = document.querySelector('.p-consigne').textContent; exercice(p, e, c); seq.ex.rejoue = true; };
    }
    // pinyin de la phrase finie : suit le réglage de l'élève ; masqué → petit bouton « Voir le pinyin » pour cette phrase seulement
    function majBilanPy() {
      const ex = seq && seq.ex, z = $('pBilanPy'); if (!ex || !z) return;
      const py = esc(ex.p.py.filter(Boolean).join(' '));
      z.innerHTML = (R.pinyin || ex.voirPy) ? `<div class="py">${py}</div>` : '<button class="btn discret petit" id="pVoirPy" type="button">Voir le pinyin</button>';
      if ($('pVoirPy')) $('pVoirPy').onclick = () => { ex.voirPy = true; majBilanPy(); api.journal.ajouter({ evenement: 'pinyin_phrase', mode: 'phrase_' + ex.e, caractere: seq.m.id, detail: texte(ex.p) }); };
    }
    function suivant() {
      seq.i++;
      if (seq.i < seq.etapes.length) return etape();
      if (!seq.libre) {
        const k = moteur.noter(seq.m.id, seq.erreurs34, seq.type === 'nouveau');
        api.journal.ajouter({ evenement: 'phrase_fin', mode: 'phrase', caractere: seq.m.id, erreurs: seq.erreurs34, duree_ms: Date.now() - seq.debut, prochain_intervalle_j: k.ivl, type_carte: seq.type });
      }
      demarrer();
    }

    return {
      ouvrir() { if (!seq) demarrer(); else majCompteurs(); },
      rafraichir() {
        if (seq && seq.ex && seq.etapes[seq.i] > 1) { dessiner(); if (seq.ex.fini) { seq.ex.voirPy = false; majBilanPy(); } }
        else if (seq && seq.etapes[seq.i] === 1) etape();
      },
      resume() { return moteur.compteurs(MOULES); },
      moteur, seq: () => seq, liste,
    };
  }
  racine.Phrases = { installer };
})(typeof window !== 'undefined' ? window : globalThis);
