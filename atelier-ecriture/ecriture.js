/* Atelier d'écriture — interface (téléphone, tablette, ordinateur).
 * Données : donnees/caracteres.js (généré depuis le lexique et les scènes du jeu) + ajouts importés d'Excel.
 * Tracé : Hanzi Writer, données de traits servies depuis traits/ (hors ligne) ou, à défaut, jsDelivr. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const VO = '../assets/audio/vo/zh/';
  const CDN_TRAITS = 'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/';
  const HAN = /[㐀-䶿一-鿿]/;

  // ---------- stockage ----------
  const stock = {
    lire(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage plein ou interdit */ } },
  };
  const R = Object.assign({ tolerance: 1.5, parJour: 5, epaisseur: 0.085, pinyin: true, niveaux: ['1'], eleve: '', dictee: 'mot' },
    stock.lire('ecriture_reglages_v1') || {});
  const sauverR = () => stock.ecrire('ecriture_reglages_v1', R);

  const moteur = MoteurEcriture.creerMoteur({ stockage: stock });
  const journal = MoteurEcriture.creerJournal({ stockage: stock, eleve: () => R.eleve });
  if (!stock.lire('ecriture_migre_v1')) {
    const n = moteur.migrerPrototype(stock.lire('hanzi_srs_v1'));
    stock.ecrire('ecriture_migre_v1', { le: Date.now(), cartes: n });
  }

  // ---------- paquet : caractères du jeu + ajouts (Excel, Anki) ----------
  // ajouts[c] = { c, pinyin, sens, histoire, mnemo, noteProf, niveau, paquets:[nom], contextes:[{zh, fr, py, vo, synth, paquet}], mots:[…] }
  let PAR = {}, ORDRE = [];
  function lireAjouts() {
    const aj = stock.lire('ecriture_ajouts_v1') || {};
    Object.values(aj).forEach(a => { if (!a.paquets || !a.paquets.length) a.paquets = ['Excel']; a.mots = a.mots || []; a.contextes = a.contextes || []; });
    return aj;
  }
  let construirePaquet = function () {
    PAR = {}; ORDRE = [];
    (window.CARACTERES || []).forEach(d => { PAR[d.c] = JSON.parse(JSON.stringify(d)); PAR[d.c].paquets = []; ORDRE.push(d.c); });
    Object.values(lireAjouts()).forEach(a => {
      let d = PAR[a.c];
      if (!d) { d = PAR[a.c] = { c: a.c, pinyin: '', sens: '', niveau: 0, source: 'import', histoire: '', mnemo: '', mots: [], contextes: [], paquets: [] }; ORDRE.push(a.c); }
      ['histoire', 'mnemo', 'noteProf'].forEach(k => { if (a[k]) d[k] = a[k]; });
      if (a.histoire || a.mnemo) d.statut = 'import';
      const dejaA = new Set((d.analyses || []).map(x => x.mot + '|' + x.paquet));
      d.analyses = (d.analyses || []).concat((a.analyses || []).filter(x => !dejaA.has(x.mot + '|' + x.paquet)));
      ['pinyin', 'sens'].forEach(k => { if (a[k] && (a.force || !d[k] || d.source === 'import')) d[k] = a[k]; });
      if (a.niveau) d.niveau = a.niveau;
      d.importe = true;
      d.paquets = [...new Set(d.paquets.concat(a.paquets))];
      // rang dans le paquet (ordre du cours). Imports d'avant la v0.8 : on le retrouve par les fiches (identifiants croissants)
      d.rangs = Object.assign(d.rangs || {}, a.rangs || {});
      a.paquets.forEach(pq => {
        if (d.rangs[pq] !== undefined) return;
        const ids = a.mots.filter(x => x.paquet === pq).map(x => parseFloat(String(x.id).split('-').pop())).filter(x => !isNaN(x));
        d.rangs[pq] = ids.length ? Math.min(...ids) : 1e15;
      });
      const deja = new Set(d.contextes.map(x => x.zh));
      d.contextes = a.contextes.filter(x => !deja.has(x.zh)).concat(d.contextes);
      const dejaM = new Set(d.mots.map(x => x.zh));
      d.mots = d.mots.concat(a.mots.filter(x => !dejaM.has(x.zh)));
    });
  };
  // corrections de Nuwa importées depuis le fichier de relecture (colonne « statut ») : elles priment
  function appliquerCorrections() {
    const corr = stock.lire('ecriture_corrections_v1') || {};
    Object.entries(corr).forEach(([c, v]) => {
      const d = PAR[c]; if (!d) return;
      if (v.histoire) d.histoire = v.histoire; if (v.mnemo) d.mnemo = v.mnemo; d.statut = v.statut || 'corrigé';
    });
  }
  const construireBase = construirePaquet;
  construirePaquet = function () { construireBase(); appliquerCorrections(); };
  if (R.niveaux.includes('ajouts')) { R.niveaux = R.niveaux.filter(x => x !== 'ajouts').concat('p:Excel'); }
  construirePaquet();
  function etiquettes(d) {
    const t = d.paquets.map(n => 'p:' + n);
    if (d.source !== 'import' || d.niveau) t.push(d.niveau >= 1 && d.niveau <= 3 ? String(d.niveau) : 'autres');
    return t;
  }
  /* Ordre de présentation :
     - paquets du jeu (HSK 1, 2, 3, autres) : l'ordre où le jeu enseigne les caractères ;
     - dès qu'un paquet importé (cours de la prof) est choisi, ses caractères passent d'abord, DANS L'ORDRE DU COURS
       (même ceux que le jeu connaît déjà, comme 我 ou 你) ; les autres groupes choisis suivent. */
  function liste() {
    const choisis = ORDRE.filter(c => etiquettes(PAR[c]).some(t => R.niveaux.includes(t)));
    const pq = R.niveaux.filter(g => g.startsWith('p:')).map(g => g.slice(2));
    if (!pq.length) return choisis;
    const rang = c => { const d = PAR[c]; let m = Infinity; pq.forEach(n => { if (d.paquets.includes(n) && d.rangs && d.rangs[n] !== undefined) m = Math.min(m, d.rangs[n]); }); return m; };
    const pos = new Map(choisis.map((c, i) => [c, i]));
    return choisis.slice().sort((a, b) => (rang(a) - rang(b)) || (pos.get(a) - pos.get(b)));
  }
  function paquetsImportes() {
    const n = {}; Object.values(PAR).forEach(d => d.paquets.forEach(p => { n[p] = (n[p] || 0) + 1; })); return n;
  }

  // ---------- sons importés (IndexedDB : trop gros pour le stockage simple) ----------
  const sonsDB = {
    base: null,
    ouvrir() {
      if (this.base) return this.base;
      this.base = new Promise((ok, ko) => {
        const r = indexedDB.open('atelier-ecriture', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('sons');
        r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
      });
      return this.base;
    },
    async op(mode, f) { const db = await this.ouvrir(); return new Promise((ok, ko) => { const t = db.transaction('sons', mode); const r = f(t.objectStore('sons')); t.oncomplete = () => ok(r && r.result); t.onerror = () => ko(t.error); }); },
    mettre(k, blob) { return this.op('readwrite', st => st.put(blob, k)); },
    lire(k) { return this.op('readonly', st => st.get(k)); },
    async retirerPrefixe(p) { const db = await this.ouvrir(); return new Promise(ok => { const t = db.transaction('sons', 'readwrite'); t.objectStore('sons').delete(IDBKeyRange.bound(p, p + '￿')); t.oncomplete = ok; t.onerror = ok; }); },
  };

  // ---------- traceur (Hanzi Writer dans une grille 米字格) ----------
  const DONNEES = {};   // données de traits par caractère (pour le diagnostic)
  function chargerTraits(c, ok0, ko) {
    const ok = d => { DONNEES[c] = d; ok0(d); };
    const local = (window.TRAITS_EMBARQUES || '').includes(c);
    fetch((local ? 'traits/' : CDN_TRAITS) + encodeURIComponent(c) + '.json')
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(ok)
      .catch(e => { if (local) { fetch(CDN_TRAITS + encodeURIComponent(c) + '.json').then(r => r.json()).then(ok).catch(ko); } else ko(e); });
  }
  // la grille entière doit tenir à l'écran sous le sens et le pinyin, sans faire défiler pendant qu'on écrit
  function taille(zone) {
    const larg = document.querySelector('.page').clientWidth - 30;
    const haut = zone ? innerHeight - (zone.getBoundingClientRect().top + scrollY) - 14 : innerHeight * 0.5;
    return Math.max(240, Math.floor(Math.min(larg, haut < 240 ? innerHeight - 24 : haut, 520)));
  }
  function grilleVisible(zone) {
    const r = zone.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) zone.scrollIntoView({ block: r.height > innerHeight - 40 ? 'start' : 'end' });
  }
  let saisie = 'inconnue';
  function creerTraceur(zone, c, etape, rappels) {
    zone.innerHTML = '';
    const t = taille(zone), NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('id', zone.id === 'zone' ? 'cible' : 'dCible'); svg.setAttribute('width', t); svg.setAttribute('height', t);
    svg.style.cssText = 'display:block;background:#fffefa;border:2px solid var(--cinabre);border-radius:6px;touch-action:none';
    const lignes = [[0, 0, t, t], [t, 0, 0, t], [t / 2, 0, t / 2, t], [0, t / 2, t, t / 2]];
    lignes.forEach(([a, b, c2, d], i) => {
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', a); l.setAttribute('y1', b); l.setAttribute('x2', c2); l.setAttribute('y2', d);
      l.setAttribute('stroke', i < 2 ? '#efe6e3' : '#e6d6d2'); l.setAttribute('stroke-dasharray', '6 6');
      svg.appendChild(l);
    });
    zone.appendChild(svg);
    svg.addEventListener('pointerdown', e => { saisie = e.pointerType || 'inconnue'; }, { capture: true });
    const w = HanziWriter.create(svg, c, {
      width: t, height: t, padding: Math.round(t * 0.06), showCharacter: false, showOutline: etape === 1,
      outlineColor: '#d8cbbf', strokeColor: '#1c2220', highlightColor: '#b4412e', drawingColor: '#2a2a2a',
      drawingWidth: Math.max(10, Math.round(t * R.epaisseur)), strokeAnimationSpeed: 1.2, delayBetweenStrokes: 220,
      showHintAfterMisses: etape === 3 ? 3 : 1, highlightOnComplete: true,
      charDataLoader: (car, onLoad, onError) => chargerTraits(car, onLoad, e => { onError(e); rappels.erreur && rappels.erreur(e); }),
    });
    function quiz() {
      w.quiz({
        leniency: R.tolerance,
        onMistake: s => rappels.erreurTrait && rappels.erreurTrait(s),
        onCorrectStroke: s => rappels.traitJuste && rappels.traitJuste(s),
        onComplete: s => rappels.fini && rappels.fini(s),
      });
    }
    quiz();
    requestAnimationFrame(() => grilleVisible(zone));
    return { w, quiz, taille: t };
  }

  // ---------- audio : voix du jeu, synthèse du navigateur en secours ----------
  let audioCourant = null, enonce = null, voixZh = null, avisSilence = 0;
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  /* La voix de synthèse du téléphone (phrases sans enregistrement) : on choisit une voix chinoise explicitement.
     Sur iPhone, elle est COUPÉE quand le téléphone est en mode silencieux (les enregistrements, eux, passent). */
  function chercherVoix() {
    try { const v = speechSynthesis.getVoices(); voixZh = v.find(x => /^zh[-_]CN/i.test(x.lang)) || v.find(x => /^(zh|cmn)/i.test(x.lang)) || null; return v.length; } catch (e) { return 0; }
  }
  if ('speechSynthesis' in window) { chercherVoix(); try { speechSynthesis.addEventListener('voiceschanged', chercherVoix); } catch (e) { speechSynthesis.onvoiceschanged = chercherVoix; } }
  function avertir(texte, ms) {
    let t = $('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.onclick = () => { t.hidden = true; }; document.body.appendChild(t); }
    t.textContent = texte; t.hidden = false; clearTimeout(avertir.minuteur);
    avertir.minuteur = setTimeout(() => { t.hidden = true; }, ms || 4500);
  }
  // voix de la prof (IndexedDB) préchargées : sur iPhone, un son doit partir DANS le toucher, pas après une lecture de base
  const urlsIdb = {};
  function prechargerSons() {
    const cles = new Set();
    Object.values(PAR).forEach(d => { d.contextes.forEach(x => x.vo && x.vo.startsWith('idb:') && cles.add(x.vo.slice(4))); d.mots.forEach(m => m.vo && m.vo.startsWith('idb:') && cles.add(m.vo.slice(4))); });
    cles.forEach(k => { if (!urlsIdb[k]) sonsDB.lire(k).then(b => { if (b) urlsIdb[k] = URL.createObjectURL(b); }).catch(() => {}); });
  }
  function jouer(vo, texte, vitesse, quoi) {
    if (audioCourant) { audioCourant.pause(); audioCourant = null; }
    journal.ajouter({ evenement: 'ecoute', mode: vueActive, caractere: (etat && etat.c) || '', detail: (quoi || '') + ':' + (vo || 'synthese') + (vitesse && vitesse < 1 ? ':lent' : '') });
    const synthese = () => {
      if (!('speechSynthesis' in window) || !texte) return avertir('Pas de voix pour cette phrase sur cet appareil.');
      const nb = chercherVoix();
      if (nb && !voixZh) return avertir('Cet appareil n\'a pas de voix chinoise installée : la phrase ne peut pas être lue.');
      // annuler puis parler aussitôt fait taire la voix sur iPhone : on n'annule que si elle parle déjà
      if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texte); u.lang = 'zh-CN'; if (voixZh) u.voice = voixZh; u.rate = (vitesse || 1) * 0.85;
      u.onerror = e => { if (e.error !== 'interrupted' && e.error !== 'canceled') avertir('La voix du téléphone n\'a pas pu lire la phrase (' + e.error + ').'); };
      enonce = u;  // garder une référence : sinon certains navigateurs coupent la voix en route
      speechSynthesis.speak(u);
      if (IOS && avisSilence < 3) { avisSilence++; avertir('Cette phrase n\'a pas d\'enregistrement : c\'est la voix de l\'iPhone. Si tu n\'entends rien, enlève le mode silencieux (bouton sur le côté).', 6000); }
    };
    if (!vo) return synthese();
    const lancer = url => { const a = new Audio(url); a.playbackRate = vitesse || 1; audioCourant = a; a.play().catch(synthese); };
    if (vo.startsWith('idb:')) {
      const k = vo.slice(4);
      if (urlsIdb[k]) return lancer(urlsIdb[k]);
      sonsDB.lire(k).then(b => { if (!b) return synthese(); urlsIdb[k] = URL.createObjectURL(b); lancer(urlsIdb[k]); }).catch(synthese);
      return;
    }
    lancer(VO + vo + '.mp3');
  }

  // ---------- pinyin ----------
  function majPinyin() {
    $('btnPinyin').textContent = R.pinyin ? 'Masquer le pinyin' : 'Afficher le pinyin';
    $('btnPinyin').setAttribute('aria-pressed', String(R.pinyin));
    $('pinyin').classList.toggle('cache', !R.pinyin && !(etat && etat.fini));
  }
  $('btnPinyin').onclick = () => {
    R.pinyin = !R.pinyin; sauverR(); majPinyin(); if (flash) flash.rafraichir(); if (phrases) phrases.rafraichir(); if (familles) familles.rafraichir();
    journal.ajouter({ evenement: 'pinyin', mode: vueActive, caractere: (etat && etat.c) || '', pinyin_visible: R.pinyin });
  };

  // ---------- aide pédagogique : dire ce qui ne va pas ----------
  function diagnostic(c, s) {
    try {
      const d = DONNEES[c]; if (!d || !window.DiagnosticTraits) return null;
      return DiagnosticTraits.diagnostiquer(d.medians, s.strokeNum, s.drawnPath && s.drawnPath.points);
    } catch (e) { return null; }
  }
  function direErreur(el, diag, s) {
    el.className = 'retour moyen';
    el.textContent = (diag ? diag.message : 'Trait ' + (s.strokeNum + 1) + ' : pas tout à fait.') + (s.mistakesOnStroke >= 3 ? ' Le bon trait clignote : suis-le.' : '');
  }
  const cap1 = t => t ? t[0].toUpperCase() + t.slice(1) : t;
  const codesDiag = diags => diags.map(x => 't' + x.trait + ':' + x.code).join('|');
  /* Bilan après le tracé : planche avec les traits à revoir et ce qu'il faut corriger, trait par trait. */
  /* Bilan compact : la planche (traits à revoir en rouge, numéro, départ, sens) et UNE ligne courte par trait.
     Les conseils de geste sont repliés dans « Comment les écrire ». « Voir le geste » anime les traits ratés
     DANS le bilan (la grande grille est souvent hors de l'écran à ce moment-là). */
  function bilan(el, c, diags) {
    if (!diags.length || !DONNEES[c]) { el.hidden = true; el.innerHTML = ''; return; }
    const parTrait = new Map();
    diags.forEach(x => { const p = parTrait.get(x.trait) || { n: 0, codes: [] }; parTrait.set(x.trait, { ...x, n: p.n + 1, codes: p.codes.includes(x.code) ? p.codes : p.codes.concat(x.code), premier: p.premier || x }); });
    const traits = [...parTrait.keys()].sort((a, b) => a - b);
    const lignes = traits.map(t => {
      const x = parTrait.get(t), y = x.premier;   // la première erreur sur ce trait est la plus parlante
      return `<li><span class="num">${t}</span>${x.nom ? '<span class="nom">' + x.nom + '</span>' : ''} ${cap1(y.court || y.message.replace(/^Trait \d+ : /, ''))}</li>`;
    }).join('');
    const conseils = traits.map(t => { const x = parTrait.get(t); return `<li><span class="num">${t}</span> ${cap1(x.fr)}, ${x.ou} : ${x.conseil}.</li>`; }).join('');
    el.innerHTML = `<h3>Ce qui a coincé</h3><div class="bilan-corps"><div class="planche">${DiagnosticTraits.planche(DONNEES[c], traits, 130)}</div><ol>${lignes}</ol></div>
      <details class="conseils"><summary>Comment ${traits.length > 1 ? 'les ' : "l'"}écrire</summary><ol>${conseils}</ol></details>
      <div class="boutons" style="justify-content:flex-start"><button class="btn son" type="button">Voir le geste</button></div>`;
    const bouton = el.querySelector('.boutons button'), zone = el.querySelector('.planche');
    bouton.onclick = () => {
      journal.ajouter({ evenement: 'revoir_traits', caractere: c, detail: traits.join('-') });
      animerTraits(zone, c, traits, () => { bouton.textContent = 'Revoir le geste'; });
    };
    el.hidden = false;
  }
  /* Petit tableau animé : le caractère en gris clair, puis chaque trait raté dessiné lentement en rouge, dans l'ordre. */
  function animerTraits(zone, c, traits, fini) {
    zone.innerHTML = '';
    const t = 130, boite = document.createElement('div');
    boite.style.cssText = `width:${t}px;height:${t}px;background:#fffefa;border:2px solid #e6d6d2;border-radius:6px`;
    zone.appendChild(boite);
    const legende = document.createElement('div'); legende.className = 'legende-anim'; zone.appendChild(legende);
    const w = HanziWriter.create(boite, c, {
      width: t, height: t, padding: 8, showCharacter: false, showOutline: true, outlineColor: '#d8cbbf',
      strokeColor: '#b4412e', strokeAnimationSpeed: 0.55, delayBetweenStrokes: 400,
      charDataLoader: (car, onLoad) => onLoad(DONNEES[car]),
    });
    let p = Promise.resolve();
    traits.forEach(n => {
      p = p.then(() => { legende.textContent = 'Trait ' + n; return new Promise(ok => w.animateStroke(n - 1, { onComplete: ok })); })
           .then(() => new Promise(ok => setTimeout(ok, 500)));
    });
    p.then(() => { legende.textContent = traits.length > 1 ? 'Traits ' + traits.join(', ') : 'Trait ' + traits[0]; if (fini) fini(); });
  }

  // ---------- RÉVISER ----------
  let etat = null, traceur = null;
  const CONSIGNES = {
    1: 'Repasse sur le modèle, trait après trait.',
    2: 'Écris-le. Si un trait se trompe, le bon s\'allume.',
    3: 'De mémoire. Après trois erreurs, un indice apparaît.',
  };
  const cacher = (s, c) => s.split(c).join('\u0000');
  function htmlContexte(zh, c, revele) {
    const esc = s => s.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
    return cacher(zh, c).split('\u0000').map(esc).join(revele ? '<span class="vise">' + c + '</span>' : '<span class="trou"></span>');
  }
  function majCompteurs() {
    const l = liste(), S = moteur.etat(), t = Date.now();
    const dues = l.filter(c => S[c] && S[c].vu && S[c].etape === 3 && S[c].due <= t).length;
    const appris = l.filter(c => S[c] && S[c].reps > 0).length;
    const nv = Math.max(0, R.parJour - moteur.nouveauxDuJour());
    $('compteurs').innerHTML = `<span>À réviser <b>${dues}</b></span><span>Nouveaux aujourd'hui <b>${nv}</b></span><span>Écrits de mémoire <b>${appris}</b>/${l.length}</span>`;
  }
  function majEtapes(e) {
    document.querySelectorAll('#etapes .etape').forEach(x => {
      const n = +x.dataset.e;
      x.classList.toggle('active', n === e); x.classList.toggle('faite', n < e);
    });
  }
  function afficherMots(d, revele) {
    const vus = new Set();
    const m = d.mots.filter(x => x.zh !== d.c && !vus.has(x.zh) && vus.add(x.zh)).slice(0, 3);
    $('mots').innerHTML = m.map(x => `<span class="hz">${revele ? x.zh.split(d.c).join('<span style="color:var(--cinabre)">' + d.c + '</span>') : x.zh.split(d.c).join('＿')}</span> ${x.fr}`).join(' · ');
  }
  function afficherContexte(revele) {
    const d = PAR[etat.c], x = etat.ctx;
    if (!x) {
      $('contexte').innerHTML = d.mots.length ? '' : '<div class="vide">Pas encore de phrase du jeu pour ce caractère.</div>';
      return;
    }
    $('contexte').innerHTML = `<div class="zh">${htmlContexte(x.zh, d.c, revele)}</div>${revele && R.pinyin && x.py ? '<div class="fr" style="color:var(--cinabre)">' + x.py + '</div>' : ''}<div class="fr">${revele ? x.fr : x.fr.split(d.c).join('＿')}</div>${x.paquet ? '<div class="aide">' + x.paquet + '</div>' : ''}
      <div class="boutons" style="margin-top:6px"><button class="btn son discret" id="btnPhrase" type="button">Phrase</button>
      ${d.contextes.length > 1 ? '<button class="btn discret" id="btnAutre" type="button">Autre phrase</button>' : ''}</div>`;
    const bp = $('btnPhrase'); if (bp && !x.vo) bp.textContent = 'Phrase (voix du téléphone)'; if (bp) bp.onclick = () => jouer(x.vo, x.zh, 1, 'phrase');
    const ba = $('btnAutre'); if (ba) ba.onclick = () => {
      const avant = etat.ctx.zh; let essai = 0;
      do { etat.ctx = moteur.choisirContexte(etat.c, d.contextes).ctx; } while (etat.ctx.zh === avant && ++essai < 8);
      etat.ctxNouveau = moteur.choisirContexte(etat.c, [etat.ctx]).nouveau;
      afficherContexte(revele);
    };
  }
  function motAudio(d) { return d.mots.find(m => m.zh === d.c && m.vo) || d.mots.find(m => m.vo) || null; }

  function ouvrir(c, type, etapeForcee) {
    const d = PAR[c]; if (!d) return;
    const k = moteur.carte(c);
    let e = etapeForcee || (type === 'nouveau' ? 1 : k.etape || 1);
    const ch = moteur.choisirContexte(c, d.contextes);
    etat = { c, type, etape: e, rattrapage: !!k.retourMemoire && e === 2, ctx: ch.ctx, ctxNouveau: ch.nouveau };
    $('repos').hidden = true; $('carte').hidden = false;
    lancerEtape(e);
  }
  /* entrainement = repasser librement la même étape (le cahier d'écriture) : rien n'est noté,
     et quand on a fini, la pédagogie reprend là où elle en était (etat.suite). */
  function lancerEtape(e, entrainement) {
    const d = PAR[etat.c];
    scrollTo(0, 0);
    Object.assign(etat, { etape: e, debut: Date.now(), erreurs: 0, parTrait: [], diags: [], indices: 0, ordreMontre: false, fini: false, traitCourant: 0, entrainement: !!entrainement });
    $('btnReessayer').hidden = true;
    $('bilan').hidden = true;
    majEtapes(e); majCompteurs();
    $('sens').textContent = e >= 2 ? (d.sens || '—').split(d.c).join('＿') : (d.sens || '—');  // « dans 手机 » ne doit pas donner la réponse
    $('pinyin').textContent = d.pinyin || '';
    majPinyin();
    const ma = motAudio(d);
    $('btnMot').hidden = !ma && !d.pinyin;
    $('btnMot').onclick = () => ma ? jouer(ma.vo, ma.zh, 1, 'mot') : jouer('', d.c, 1, 'mot');
    $('btnMot').textContent = ma && ma.zh !== d.c ? ma.zh.split(d.c).join('＿') : 'Écouter';
    afficherMots(d, e === 1); afficherContexte(e === 1);
    $('retour').className = 'retour'; $('retour').textContent = (entrainement ? 'Entraînement libre (non noté). ' : '') + CONSIGNES[e];
    $('btnSuite').hidden = true; $('histoire').hidden = true; $('aides').hidden = false;
    $('btnHistoire').hidden = false; $('btnHistoire').setAttribute('aria-pressed', 'false');
    $('btnHistoire').textContent = aHistoire(d) ? 'Histoire et mnémo' : 'Histoire et mnémo (vide)';
    traceur = creerTraceur($('zone'), etat.c, e, {
      erreurTrait: s => {
        etat.erreurs++; etat.parTrait[s.strokeNum] = (etat.parTrait[s.strokeNum] || 0) + 1;
        const dg = diagnostic(etat.c, s); if (dg) etat.diags.push(dg);
        direErreur($('retour'), dg, s);
      },
      traitJuste: s => {
        etat.traitCourant = s.strokeNum + 1;
        if (etat.parTrait[s.strokeNum] && s.strokesRemaining > 0) { $('retour').className = 'retour ok'; $('retour').textContent = 'Oui, trait ' + (s.strokeNum + 1) + ' réussi. Continue.'; }
      },
      fini: () => finTrace(),
      erreur: () => { $('retour').className = 'retour ko'; $('retour').textContent = 'Données de traits introuvables pour ce caractère (connexion ?).'; },
    });
  }
  function finTrace() {
    if (etat.fini) return; etat.fini = true;
    const d = PAR[etat.c], e = etat.etape;
    if (etat.entrainement) return finEntrainement(d, e);
    const aide = e === 3 && (etat.indices > 0 || etat.ordreMontre);
    const nbT = traceur.w._character ? traceur.w._character.strokes.length : 0;
    const r = moteur.noter(etat.c, e, etat.erreurs, aide, { nbTraits: nbT, traitsKO: etat.parTrait.filter(Boolean).length, grave: etat.ordreMontre });
    moteur.marquerContexte(etat.c, etat.ctx && etat.ctx.zh);
    const nbTraits = traceur.w._character ? traceur.w._character.strokes.length : '';
    journal.ajouter({
      evenement: 'trace', mode: 'revision', caractere: etat.c, etape: e, type_carte: etat.rattrapage ? 'rattrapage' : etat.type,
      nb_traits: nbTraits, erreurs: etat.erreurs, erreurs_par_trait: Array.from({ length: nbTraits || etat.parTrait.length }, (_, i) => etat.parTrait[i] || 0).join('-'),
      indices: etat.indices, ordre_montre: etat.ordreMontre, duree_ms: Date.now() - etat.debut, resultat: r.resultat,
      prochain_intervalle_j: e === 3 ? r.carte.ivl : '', contexte: etat.ctx ? etat.ctx.zh : '', contexte_nouveau: etat.ctx ? etat.ctxNouveau : '',
      pinyin_visible: R.pinyin, tolerance: R.tolerance, saisie, ecran: innerWidth + 'x' + innerHeight, diagnostics: codesDiag(etat.diags),
    });
    bilan($('bilan'), etat.c, etat.diags);
    $('sens').textContent = d.sens || '—';
    afficherMots(d, true); afficherContexte(true); majPinyin(); majCompteurs();
    const b = $('btnSuite'), m = $('retour');
    $('aides').hidden = true; b.hidden = false;
    // l'histoire ne s'ouvre d'elle-même que si tout s'est bien passé (sinon le bilan suffit ; le bouton reste là)
    if (aHistoire(d) && !etat.diags.length) afficherHistoire(d, false);
    if (e < 3) {
      if (etat.rattrapage) {
        moteur.finRattrapage(etat.c);
        m.className = 'retour ok'; m.textContent = 'Bien. Tu le réécriras de mémoire dans 10 minutes.';
        b.textContent = 'Suite →'; b.onclick = () => suivante();
      } else {
        m.className = 'retour ok'; m.textContent = (etat.erreurs === 0 ? 'Parfait. ' : 'Bien. ') + 'Étape suivante : ' + (e === 1 ? 'guidé.' : 'de mémoire.');
        b.textContent = 'Étape ' + (e + 1) + ' : ' + (e === 1 ? 'guidé' : 'de mémoire') + ' →'; b.onclick = () => lancerEtape(e + 1);
      }
    } else {
      if (r.resultat === 'a_revoir') {
        m.className = 'retour ko'; m.textContent = 'Pas encore : un petit passage par l\'étape guidée.';
        b.textContent = 'Étape 2 : guidé →'; b.onclick = () => { etat.rattrapage = true; lancerEtape(2); };
      } else if (r.resultat === 'fragile') {
        m.className = 'retour moyen'; m.textContent = 'Presque ! Il revient dans quelques minutes, de mémoire.';
        b.textContent = 'Suite →'; b.onclick = () => suivante();
      } else {
        m.className = 'retour ok';
        const quand = r.rappel ? 'Petit rappel dans 10 minutes, puis dans ' + r.carte.ivl + (r.carte.ivl > 1 ? ' jours.' : ' jour.') : 'Prochaine fois dans ' + r.carte.ivl + (r.carte.ivl > 1 ? ' jours.' : ' jour.');
        m.textContent = (r.resultat === 'parfait' ? 'Parfait ! ' : 'Réussi. ') + quand;
        b.textContent = 'Suite →'; b.onclick = () => suivante();
      }
    }
    etat.suite = { texte: b.textContent, action: b.onclick, message: m.textContent, classe: m.className };
    $('btnReessayer').hidden = false; $('btnReessayer').textContent = '↻ Réessayer';
    b.focus({ preventScroll: true });
  }
  function finEntrainement(d, e) {
    etat.reps = (etat.reps || 0) + 1;
    const nbT = traceur.w._character ? traceur.w._character.strokes.length : '';
    journal.ajouter({
      evenement: 'trace', mode: 'entrainement', caractere: etat.c, etape: e, type_carte: etat.type, nb_traits: nbT, erreurs: etat.erreurs,
      erreurs_par_trait: Array.from({ length: nbT || etat.parTrait.length }, (_, i) => etat.parTrait[i] || 0).join('-'),
      indices: etat.indices, ordre_montre: etat.ordreMontre, duree_ms: Date.now() - etat.debut, resultat: etat.erreurs === 0 ? 'parfait' : 'erreurs',
      detail: 'repetition ' + etat.reps, pinyin_visible: R.pinyin, tolerance: R.tolerance, saisie, ecran: innerWidth + 'x' + innerHeight, diagnostics: codesDiag(etat.diags),
    });
    bilan($('bilan'), etat.c, etat.diags);
    $('sens').textContent = d.sens || '—';
    afficherMots(d, true); afficherContexte(true); majPinyin();
    $('aides').hidden = true;
    const m = $('retour'), b = $('btnSuite'), s = etat.suite;
    m.className = 'retour ' + (etat.erreurs === 0 ? 'ok' : 'moyen');
    m.textContent = 'Entraînement n° ' + etat.reps + ' : ' + (etat.erreurs === 0 ? 'sans erreur. ' : etat.erreurs + (etat.erreurs > 1 ? ' erreurs. ' : ' erreur. ')) + 'Réessaie autant que tu veux, puis continue avec « ' + (s ? s.texte : 'Suite →') + ' ».';
    b.hidden = false;
    if (s) { b.textContent = s.texte; b.onclick = s.action; } else { b.textContent = 'Suite →'; b.onclick = () => suivante(); }
    $('btnReessayer').hidden = false; $('btnReessayer').textContent = '↻ Réessayer (' + etat.reps + ')';
    b.focus({ preventScroll: true });
  }
  $('btnReessayer').onclick = () => { if (etat) lancerEtape(etat.etape, true); };
  const aHistoire = d => !!(d.histoire || d.mnemo || d.noteProf || (d.analyses && d.analyses.length));
  const ETIQUETTES = { brouillon: 'brouillon à vérifier par Nuwa', 'validé': 'vérifiée par Nuwa', 'corrigé': 'corrigée par Nuwa', import: 'importée' };
  /* masque = pendant l'étape « de mémoire » : on n'affiche pas le caractère lui-même (sinon la réponse est donnée) */
  function htmlHistoire(d, masque) {
    if (!aHistoire(d)) return `${masque ? '' : '<div class="grand">' + d.c + '</div>'}<span class="aide">Pas encore d'histoire ni de moyen mnémotechnique pour ce caractère. On peut en ajouter par un fichier Excel (Carnet → Importer).</span>`;
    const m = t => masque ? t.split(d.c).join('＿') : t;
    const cours = (d.analyses || []).slice(0, 3).map(a => `<div class="cours"><b>Analyse du cours</b>${a.mot !== d.c ? ' (dans ' + m(a.mot) + ')' : ''} : ${m(a.texte)}<span class="source">${a.paquet}</span></div>`).join('');
    const etiq = d.statut && (d.histoire || d.mnemo) ? `<span class="statut statut-${d.statut === 'brouillon' ? 'b' : 'v'}">${ETIQUETTES[d.statut] || d.statut}</span>` : '';
    return `${masque ? '' : '<div class="grand">' + d.c + '</div>'}${cours}${d.histoire ? '<b>Histoire :</b> ' + m(d.histoire) + '<br>' : ''}${d.mnemo ? '<b>Pour s\'en souvenir :</b> ' + m(d.mnemo) + '<br>' : ''}${d.noteProf ? '<b>Note du cours :</b> ' + m(d.noteProf) + '<br>' : ''}${etiq}`;
  }
  function afficherHistoire(d, masque) { $('histoire').innerHTML = htmlHistoire(d, masque); $('histoire').hidden = false; }
  $('btnHistoire').onclick = () => {
    if (!etat) return;
    const d = PAR[etat.c];
    if (!$('histoire').hidden) { $('histoire').hidden = true; $('btnHistoire').setAttribute('aria-pressed', 'false'); return; }
    afficherHistoire(d, !etat.fini && etat.etape === 3);
    $('btnHistoire').setAttribute('aria-pressed', 'true');
    journal.ajouter({ evenement: 'histoire', mode: 'revision', caractere: etat.c, etape: etat.etape, detail: etat.fini ? 'apres' : 'pendant' });
  };
  function suivante() {
    const r = moteur.prochaine(liste(), R, etat && etat.c);
    if (r) return ouvrir(r.c, r.type);
    repos();
  }
  function repos() {
    $('carte').hidden = true; $('repos').hidden = false; majCompteurs();
    const p = moteur.prochaineEcheance(liste());
    const quand = p ? delai(p - Date.now()) : null;
    $('repos').innerHTML = `<h2>Pause</h2><p>Rien à réviser pour l'instant${quand ? ' : prochaine révision ' + quand : ''}.</p>
      <div class="boutons" style="justify-content:flex-start">
        <button class="btn principal" id="rNouveaux" type="button">5 caractères de plus</button>
        <button class="btn" id="rAvance" type="button">Réviser en avance</button>
        <button class="btn" id="rDictee" type="button">Faire une dictée</button></div>`;
    $('rNouveaux').onclick = () => { R.parJour += 5; sauverR(); majReglages(); suivante(); };
    $('rAvance').onclick = () => { const r = moteur.enAvance(liste(), null); if (r) ouvrir(r.c, r.type, moteur.estNouveau(r.c) ? 1 : 3); };
    $('rDictee').onclick = () => montrerVue('dictee');
  }
  function delai(ms) {
    const mn = Math.round(ms / 6e4);
    if (mn < 60) return 'dans ' + Math.max(1, mn) + ' min';
    const h = Math.round(mn / 60); if (h < 24) return 'dans ' + h + ' h';
    const j = Math.round(h / 24); return 'dans ' + j + (j > 1 ? ' jours' : ' jour');
  }
  $('btnOrdre').onclick = () => {
    if (!traceur || etat.fini) return;
    etat.ordreMontre = true;
    journal.ajouter({ evenement: 'ordre', mode: 'revision', caractere: etat.c, etape: etat.etape });
    const w = traceur.w; w.cancelQuiz(); w.showOutline();
    $('zone').scrollIntoView({ block: 'center', behavior: 'smooth' });   // sur téléphone, la grille peut être hors de l'écran
    w.animateCharacter({ onComplete: () => { if (etat.etape !== 1) w.hideOutline(); w.hideCharacter(); etat.traitCourant = 0; traceur.quiz(); } });
  };
  $('btnIndice').onclick = () => {
    if (!traceur || etat.fini) return;
    etat.indices++;
    journal.ajouter({ evenement: 'indice', mode: 'revision', caractere: etat.c, etape: etat.etape, detail: 'trait ' + (etat.traitCourant + 1) });
    $('zone').scrollIntoView({ block: 'center', behavior: 'smooth' });
    traceur.w.highlightStroke(etat.traitCourant);
  };
  $('btnEffacer').onclick = () => {
    if (!traceur || etat.fini) return;
    journal.ajouter({ evenement: 'recommencer', mode: 'revision', caractere: etat.c, etape: etat.etape });
    etat.traitCourant = 0; traceur.w.cancelQuiz(); traceur.quiz();
  };
  $('btnPasser').onclick = () => {
    if (etat && etat.entrainement && etat.suite) { traceur.w.cancelQuiz(); return etat.suite.action(); }
    journal.ajouter({ evenement: 'passer', mode: 'revision', caractere: etat ? etat.c : '', etape: etat ? etat.etape : '' });
    suivante();
  };

  // ---------- DICTÉE ----------
  let dic = null, dTraceur = null;
  function appris(c) { const k = moteur.etat()[c]; return !!(k && k.vu && k.etape === 3); }
  function itemsDictee() {
    const l = new Set(liste());
    const dispo = c => !!PAR[c];
    if (R.dictee === 'mot') {
      const vus = new Set(), items = [];
      liste().forEach(c => PAR[c].mots.forEach(m => {
        if (vus.has(m.id) || (!m.vo && !m.synth)) return; vus.add(m.id);
        const cs = [...m.zh].filter(x => HAN.test(x));
        if (!cs.length || !cs.every(x => l.has(x))) return;  // seulement des mots entièrement dans le paquet choisi
        items.push({ zh: m.zh, fr: m.fr, py: m.py, vo: m.vo, cibles: cs.map((_, i) => i).filter(i => HAN.test([...m.zh][i])), score: cs.filter(appris).length / cs.length });
      }));
      return items;
    }
    const vus = new Set(), items = [];
    liste().forEach(c => PAR[c].contextes.forEach(x => {
      if (vus.has(x.zh) || (!x.vo && !x.synth)) return; vus.add(x.zh);
      const cars = [...x.zh];
      let cibles = cars.map((ch, i) => i).filter(i => appris(cars[i]) && l.has(cars[i]));
      if (!cibles.length) cibles = cars.map((ch, i) => i).filter(i => l.has(cars[i]) && dispo(cars[i])).slice(0, 1);
      if (!cibles.length) return;
      items.push({ zh: x.zh, fr: x.fr, vo: x.vo, cibles: cibles.slice(0, 3), score: cibles.filter(i => appris(cars[i])).length / cibles.length });
    }));
    return items;
  }
  function nouvelleDictee(jouerAuto) {
    const items = itemsDictee();
    if (!items.length) { $('dRetour').className = 'retour ko'; $('dRetour').textContent = 'Pas de dictée possible avec ce paquet.'; return; }
    const meilleurs = items.filter(x => x.score === 1), moyens = items.filter(x => x.score > 0);
    const pool = meilleurs.length >= 3 ? meilleurs : moyens.length ? moyens : items;
    const it = pool[Math.floor(Math.random() * pool.length)];
    dic = { it, i: 0, erreurs: {}, aides: {}, diags: {}, traceurs: {}, debut: Date.now(), cars: [...it.zh] };
    $('dBilan').hidden = true; $('dBilan').innerHTML = '';
    $('dTexte').innerHTML = ''; $('dIndice').innerHTML = ''; $('dRetour').className = 'retour';
    $('dRetour').textContent = meilleurs.length || moyens.length ? 'Écoute, puis écris.' : 'Ces caractères ne sont pas encore appris : commence par Réviser si c\'est trop dur.';
    $('dSuite').hidden = true; $('dAide').hidden = false;
    dessinerCases();
    if (R.dictee === 'phrase') montrerTexte(false);   // la phrase d'abord : la grille se dimensionne en dessous
    ecrireCible();
    if (jouerAuto) jouer(it.vo, it.zh, 1, 'dictee');
  }
  function dessinerCases() {
    const it = dic.it;
    $('dCases').hidden = R.dictee === 'phrase';  // en phrase, les trous de la phrase font office de cases
    $('dCases').innerHTML = it.cibles.map((ci, n) => {
      const fait = n < dic.i, actif = n === dic.i;
      return `<div class="case ${fait ? 'faite' : ''} ${actif ? 'active' : ''}">${fait ? dic.cars[ci] : ''}</div>`;
    }).join('');
  }
  function ecrireCible() {
    const ci = dic.it.cibles[dic.i], c = dic.cars[ci];
    dic.erreurs[ci] = dic.erreurs[ci] || 0; dic.diags[ci] = dic.diags[ci] || [];
    dTraceur = creerTraceur($('dZone'), c, 3, {
      erreurTrait: s => { dic.erreurs[ci]++; const dg = diagnostic(c, s); if (dg) dic.diags[ci].push(dg); direErreur($('dRetour'), dg, s); },
      traitJuste: s => { if (dic.diags[ci].some(x => x.trait === s.strokeNum + 1) && s.strokesRemaining > 0) { $('dRetour').className = 'retour ok'; $('dRetour').textContent = 'Oui, trait ' + (s.strokeNum + 1) + ' réussi.'; } },
      fini: () => {
        journal.ajouter({ evenement: 'trace', mode: 'dictee_' + R.dictee, caractere: c, etape: 3, type_carte: appris(c) ? 'revision' : 'non_appris',
          erreurs: dic.erreurs[ci], indices: dic.aides[ci] ? 1 : 0, ordre_montre: !!dic.aides[ci], contexte: dic.it.zh, tolerance: R.tolerance,
          pinyin_visible: R.pinyin, saisie, ecran: innerWidth + 'x' + innerHeight, diagnostics: codesDiag(dic.diags[ci]),
          resultat: dic.aides[ci] || dic.erreurs[ci] > 2 ? 'a_revoir' : dic.erreurs[ci] ? 'bien' : 'parfait' });
        if (appris(c)) moteur.noter(c, 3, dic.erreurs[ci], !!dic.aides[ci], { nbTraits: (DONNEES[c] || { strokes: [] }).strokes.length, traitsKO: new Set(dic.diags[ci].map(x => x.trait)).size, grave: !!dic.aides[ci] });
        dic.i++; dessinerCases(); $('dIndice').innerHTML = '';
        if (dic.i < dic.it.cibles.length) { if (R.dictee === 'phrase') montrerTexte(false); ecrireCible(); } else finDictee();
      },
      erreur: () => { $('dRetour').className = 'retour ko'; $('dRetour').textContent = 'Données de traits introuvables (connexion ?).'; },
    });
  }
  function finDictee() {
    const tot = Object.values(dic.erreurs).reduce((a, b) => a + b, 0), aides = Object.keys(dic.aides).length;
    $('dRetour').className = 'retour ' + (tot === 0 && !aides ? 'ok' : tot <= 2 && !aides ? 'moyen' : 'ko');
    $('dRetour').textContent = tot === 0 && !aides ? 'Parfait !' : 'Fini — ' + tot + ' erreur' + (tot > 1 ? 's' : '') + (aides ? ', ' + aides + ' aide' + (aides > 1 ? 's' : '') : '') + '.';
    montrerTexte(true);
    // bilan : un bloc par caractère qui a coincé (planche + conseils)
    const zone = $('dBilan'); zone.innerHTML = '';
    dic.it.cibles.forEach(ci => {
      if (!dic.diags[ci] || !dic.diags[ci].length) return;
      const bloc = document.createElement('div'); bloc.className = 'bilan'; zone.appendChild(bloc);
      bilan(bloc, dic.cars[ci], dic.diags[ci]);
      const h = bloc.querySelector('h3'); if (h) h.textContent = 'Ce qui a coincé dans ' + dic.cars[ci];
    });
    zone.hidden = !zone.children.length;
    $('dSuite').hidden = false; $('dAide').hidden = true; $('dSuite').focus({ preventScroll: true });
    journal.ajouter({ evenement: 'dictee', mode: 'dictee_' + R.dictee, contexte: dic.it.zh, erreurs: tot, indices: aides, duree_ms: Date.now() - dic.debut });
  }
  function montrerTexte(complet) {
    const it = dic.it;
    const actif = it.cibles[dic.i];
    const zh = dic.cars.map((ch, i) => it.cibles.includes(i) && !complet && it.cibles.indexOf(i) >= dic.i ? `<span class="trou${i === actif ? ' actif' : ''}"></span>` : it.cibles.includes(i) ? `<span class="vise">${ch}</span>` : ch).join('');
    $('dTexte').innerHTML = `<div class="zh">${zh}</div>` + (complet ? `<div class="fr">${it.fr}${it.py ? ' · ' + it.py : ''}</div>` : (it.cibles.length > 1 ? `<div class="aide">Case rouge : le caractère à écrire maintenant (${dic.i + 1} sur ${it.cibles.length}).</div>` : ''));
  }
  /* Le mot qui contient le caractère à écrire (pour donner son pinyin et son sens) */
  function motEnPosition(cars, i) {
    const zh = cars.join(''); let best = null;
    new Set(cars).forEach(c2 => (PAR[c2] ? PAR[c2].mots : []).forEach(m => {
      let p = zh.indexOf(m.zh);
      while (p >= 0) { if (p <= i && i < p + m.zh.length && (!best || m.zh.length > best.zh.length)) best = { ...m, pos: p }; p = zh.indexOf(m.zh, p + 1); }
    }));
    const c = cars[i];
    return best || { zh: c, py: (PAR[c] && PAR[c].pinyin) || '', fr: (PAR[c] && PAR[c].sens) || '', pos: i };
  }
  function pinyinSouligne(m, i) {
    const n = [...m.zh].length, k = i - m.pos;
    let syl = (m.py || '').trim().split(/\s+/);
    if (syl.length !== n && window.ImportAnki) { const s2 = ImportAnki.syllabes((m.py || '').replace(/\s+/g, '')); if (s2) syl = s2; }
    if (syl.length !== n) return m.py || '';
    return syl.map((s, j) => j === k && n > 1 ? `<b class="vise">${s}</b>` : s).join(' ');
  }
  $('dEcouter').onclick = () => dic ? jouer(dic.it.vo, dic.it.zh, 1, 'dictee') : nouvelleDictee(true);
  $('dLent').onclick = () => dic && jouer(dic.it.vo, dic.it.zh, 0.72, 'dictee');
  function indice(quoi) {
    if (!dic || dic.i >= dic.it.cibles.length) return;
    const ci = dic.it.cibles[dic.i], m = motEnPosition(dic.cars, ci), c = dic.cars[ci];
    const lignes = [];
    if (quoi === 'pinyin') lignes.push(`<span class="pinyin-indice">${pinyinSouligne(m, ci)}</span>`);
    else {
      if (R.dictee === 'phrase' || [...m.zh].length > 1) lignes.push(`Le mot : <b>${m.fr || '—'}</b>`);
      if (R.dictee === 'mot' && [...m.zh].length === 1) lignes.push(`<b>${dic.it.fr}</b>`);
      // la traduction peut citer du chinois (noms propres) : on cache les caractères qui restent à écrire
      const reste = dic.it.cibles.slice(dic.i).map(j => dic.cars[j]);
      if (R.dictee === 'phrase') lignes.push(`La phrase : ${[...dic.it.fr].map(ch => reste.includes(ch) ? '＿' : ch).join('')}`);
    }
    if (!$('dIndice').querySelector('.ind-py')) $('dIndice').innerHTML = '<div class="ind-py"></div><div class="ind-sens"></div>';
    $('dIndice').querySelector(quoi === 'pinyin' ? '.ind-py' : '.ind-sens').innerHTML = lignes.join('<br>');
    journal.ajouter({ evenement: 'aide_' + quoi, mode: 'dictee_' + R.dictee, caractere: c, contexte: dic.it.zh });
  }
  $('dPinyin').onclick = () => indice('pinyin');
  $('dSens').onclick = () => indice('sens');
  $('dAide').onclick = () => {
    if (!dic || !dTraceur) return;
    const ci = dic.it.cibles[dic.i]; dic.aides[ci] = true;
    const w = dTraceur.w; w.cancelQuiz(); w.showOutline();
    w.animateCharacter({ onComplete: () => { w.hideOutline(); w.hideCharacter(); dTraceur.quiz(); } });
  };
  $('dSuite').onclick = () => nouvelleDictee(true);
  document.querySelectorAll('#dicteeType button').forEach(b => b.onclick = () => {
    R.dictee = b.dataset.t; sauverR();
    document.querySelectorAll('#dicteeType button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $('dicteeAide').textContent = R.dictee === 'mot' ? 'On entend un mot, on l\'écrit.' : 'On entend une phrase du jeu, on écrit les caractères qui manquent.';
    nouvelleDictee(true);
  });

  // ---------- CARNET, paquet, réglages ----------
  function majCarnet() {
    const groupes = [['1', 'HSK 1'], ['2', 'HSK 2'], ['3', 'HSK 3'], ['autres', 'Autres']];
    const comptes = {}; ORDRE.forEach(c => etiquettes(PAR[c]).forEach(t => { comptes[t] = (comptes[t] || 0) + 1; }));
    const pq = paquetsImportes();
    Object.keys(pq).forEach(n => groupes.push(['p:' + n, '★ ' + n]));
    $('niveaux').innerHTML = groupes.map(([g, nom]) => comptes[g] ? `<button type="button" data-g="${g.replace(/"/g, '&quot;')}" aria-pressed="${R.niveaux.includes(g)}">${nom} · ${comptes[g]}</button>` : '').join('');
    document.querySelectorAll('#niveaux button').forEach(b => b.onclick = () => {
      const g = b.dataset.g, on = R.niveaux.includes(g);
      if (on && R.niveaux.length === 1) return;
      R.niveaux = on ? R.niveaux.filter(x => x !== g) : R.niveaux.concat(g); sauverR(); majCarnet(); majCompteurs();
    });
    $('listePaquets').innerHTML = Object.entries(pq).map(([n, k]) => `<div class="ligne-paquet"><span>★ ${n} · ${k} caractères</span>
      <button class="btn petit" type="button" data-seul="${n.replace(/"/g, '&quot;')}">Ne travailler que celui-ci</button>
      <button class="btn petit discret" type="button" data-renommer="${n.replace(/"/g, '&quot;')}">Renommer</button>
      <button class="btn petit discret" type="button" data-retirer="${n.replace(/"/g, '&quot;')}">Retirer</button></div>`).join('');
    document.querySelectorAll('[data-renommer]').forEach(b => b.onclick = () => renommerPaquet(b.dataset.renommer));
    document.querySelectorAll('[data-seul]').forEach(b => b.onclick = () => { R.niveaux = ['p:' + b.dataset.seul]; sauverR(); majCarnet(); majCompteurs(); });
    document.querySelectorAll('[data-retirer]').forEach(b => b.onclick = () => retirerPaquet(b.dataset.retirer));
    const l = liste();
    $('infoPaquet').textContent = l.length + ' caractères, dans l\'ordre où ils seront proposés' + (R.niveaux.some(g => g.startsWith('p:')) ? ' (ordre du cours importé d\'abord).' : ' (ordre du jeu).');
    $('carnetGrille').innerHTML = l.map(c => `<button type="button" class="n${moteur.niveau(c)}" data-c="${c}" title="${PAR[c].pinyin} ${PAR[c].sens}">${c}</button>`).join('');
    document.querySelectorAll('#carnetGrille button').forEach(b => b.onclick = () => {
      const c = b.dataset.c, k = moteur.etat()[c];
      montrerVue('reviser', true); ouvrir(c, 'choisi', k && k.vu ? (k.etape || 3) : 1);
    });
  }
  function segments(id, cle, conv) {
    document.querySelectorAll('#' + id + ' button').forEach(b => {
      b.setAttribute('aria-pressed', String(conv(b.dataset.v) === R[cle]));
      b.onclick = () => { R[cle] = conv(b.dataset.v); sauverR(); majReglages(); majCompteurs(); };
    });
  }
  function majReglages() { segments('tolerance', 'tolerance', Number); segments('parJour', 'parJour', Number); segments('epaisseur', 'epaisseur', Number); }

  $('fichier').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    e.target.value = '';
    if (/\.apkg$/i.test(f.name)) return importerAnki(f);
    if (/\.docx$/i.test(f.name)) return importerWord(f);
    const rd = new FileReader();
    rd.onload = ev => {
      const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
      const ajouts = lireAjouts(), paquet = f.name.replace(/\.(xlsx|xls|csv)$/i, '');
      const entete = (rows[0] || []).map(x => String(x).toLowerCase());
      const iStatut = entete.findIndex(x => x.startsWith('statut'));
      if (iStatut >= 0) {   // fichier de relecture des histoires (corrections de Nuwa)
        const corr = stock.lire('ecriture_corrections_v1') || {}; let n = 0;
        rows.slice(1).forEach(r => {
          const c = String(r[0] || '').trim(); if (!c || !PAR[c]) return;
          const st = String(r[iStatut] || '').toLowerCase();
          const h = String(r[3] || '').trim(), mn = String(r[4] || '').trim(), d = PAR[c];
          const norm = t => String(t || '').normalize('NFC').replace(/\s+/g, ' ').trim();
          const change = (h && norm(h) !== norm(d.histoire)) || (mn && norm(mn) !== norm(d.mnemo));
          if (!st.startsWith('valid') && !change) return;
          corr[c] = { histoire: h || d.histoire, mnemo: mn || d.mnemo, statut: change ? 'corrigé' : 'validé' }; n++;
        });
        stock.ecrire('ecriture_corrections_v1', corr); construirePaquet(); majCarnet();
        $('infoImport').textContent = `Relecture importée : ${n} caractère(s) validé(s) ou corrigé(s) sur cet appareil. Envoie aussi le fichier à Claude pour l'intégrer au jeu.`;
        journal.ajouter({ evenement: 'import', detail: 'relecture:' + f.name + ':' + n });
        return;
      }
      let ajout = 0, maj = 0, horsLigne = 0;
      rows.forEach(r => {
        const c = String(r[0] || '').trim();
        if (!c || !HAN.test(c) || c.length !== 1) return;
        const ctx = String(r[5] || '').split(/\s*;\s*/).filter(Boolean).map(s => { const [zh, fr] = s.split('|'); return { zh: zh.trim(), fr: (fr || '').trim(), vo: '', synth: true, paquet }; });
        const niv = parseInt(String(r[6] || '').replace(/\D/g, ''), 10) || 0;
        if (PAR[c] || ajouts[c]) maj++; else ajout++;
        if (!(window.TRAITS_EMBARQUES || '').includes(c)) horsLigne++;
        const a = ajouts[c] || { c, contextes: [], mots: [], paquets: [] };
        a.rangs = a.rangs || {}; if (a.rangs[paquet] === undefined) a.rangs[paquet] = rows.indexOf(r);
        a.pinyin = String(r[1] || '') || a.pinyin; a.sens = String(r[2] || '') || a.sens; a.histoire = String(r[3] || '') || a.histoire;
        a.mnemo = String(r[4] || '') || a.mnemo; a.niveau = niv || a.niveau; a.force = true;
        if (!a.paquets.includes(paquet)) a.paquets.push(paquet);
        const deja = new Set(a.contextes.map(x => x.zh)); a.contextes = a.contextes.concat(ctx.filter(x => !deja.has(x.zh)));
        ajouts[c] = a;
      });
      stock.ecrire('ecriture_ajouts_v1', ajouts);
      construirePaquet();
      if (!R.niveaux.includes('p:' + paquet)) R.niveaux.push('p:' + paquet); sauverR();
      majCarnet(); majCompteurs();
      $('infoImport').textContent = `${ajout} caractère(s) ajouté(s), ${maj} mis à jour. Progression conservée.` + (horsLigne ? ` ${horsLigne} caractère(s) chargeront leurs traits par internet.` : '');
      journal.ajouter({ evenement: 'import', detail: f.name + ':' + ajout + '+' + maj });
    };
    rd.readAsArrayBuffer(f);
  };

  /* Paquet Anki (.apkg) : chaque fiche devient une phrase de contexte (avec le son de la prof s'il y en a un),
     chaque caractère chinois des fiches devient un caractère à écrire. */
  async function importerAnki(f) {
    const info = $('infoImport');
    info.textContent = 'Lecture du paquet Anki…';
    let p;
    try { p = await ImportAnki.lire(await f.arrayBuffer(), f.name); }
    catch (err) { info.textContent = 'Lecture impossible : ' + err.message; return; }
    const nom = p.nom, fiches = p.notes.map(ImportAnki.analyserNote).filter(a => a.nbHan);
    const ajouts = lireAjouts(), pyCars = window.PINYIN_CARS || {};
    let sonsGardes = 0; const sonsUtiles = new Set(fiches.flatMap(a => a.sons));
    await sonsDB.retirerPrefixe(nom + '/');
    for (const [n, octets] of p.sons) {
      if (!sonsUtiles.has(n)) continue;
      const type = /\.ogg$/i.test(n) ? 'audio/ogg' : /\.wav$/i.test(n) ? 'audio/wav' : /\.m4a$/i.test(n) ? 'audio/mp4' : 'audio/mpeg';
      try { await sonsDB.mettre(nom + '/' + n, new Blob([octets], { type })); sonsGardes++; } catch (e) { /* stockage refusé */ }
    }
    const entree = c => {
      const a = ajouts[c] || (ajouts[c] = { c, contextes: [], mots: [], paquets: [] });
      if (!a.paquets.includes(nom)) a.paquets.push(nom);
      return a;
    };
    // on repart de zéro pour ce paquet (réimporter une version corrigée remplace l'ancienne)
    Object.values(ajouts).forEach(a => { a.contextes = a.contextes.filter(x => x.paquet !== nom); a.mots = a.mots.filter(x => x.paquet !== nom); });
    const cars = new Set(), nouveaux = new Set();
    let phrases = 0, rang = 0;
    Object.values(ajouts).forEach(a => { if (a.rangs) delete a.rangs[nom]; });
    fiches.forEach(a => {
      const son = a.sons.find(n => p.sons.has(n));
      const vo = son ? 'idb:' + nom + '/' + son : '';
      const vus = new Set();
      a.cars.forEach(({ c, py }) => {
        if (vus.has(c)) return; vus.add(c); cars.add(c);
        if (!PAR[c] || PAR[c].source === 'import') nouveaux.add(c);
        const e = entree(c);
        e.rangs = e.rangs || {}; if (e.rangs[nom] === undefined) e.rangs[nom] = rang++;
        if (!e.pinyin && !(PAR[c] && PAR[c].source !== 'import' && PAR[c].pinyin)) e.pinyin = (/[^a-z]/i.test(py) ? py : '') || pyCars[c] || py;  // pinyin de la prof s'il porte un ton (机场 : chǎng), sinon forme de citation
        if (a.zh === c && a.fr) { e.sens = a.fr; if (a.note) e.noteProf = a.note; }
        if (a.nbHan >= 2) {
          if (!e.contextes.some(x => x.zh === a.zh)) e.contextes.push({ zh: a.zh, fr: a.fr, py: a.py, vo, synth: !vo, paquet: nom });
        }
        if (a.nbHan <= 4 && !/[，。？！?!…、]/.test(a.zh)) {
          if (!e.mots.some(x => x.zh === a.zh)) e.mots.push({ id: 'anki-' + a.id, zh: a.zh, py: a.py, fr: a.fr, vo, synth: !vo, paquet: nom });
        }
      });
      if (a.nbHan >= 2) phrases++;
    });
    // sens d'un caractère sans fiche à lui : « dans 机场 (aéroport) »
    cars.forEach(c => {
      const e = ajouts[c];
      if (e.sens || (PAR[c] && PAR[c].source !== 'import' && PAR[c].sens)) return;
      const m = e.mots.filter(x => x.paquet === nom && x.fr).sort((x, y) => x.zh.length - y.zh.length).slice(0, 2);
      if (m.length) e.sens = m.map(x => `dans ${x.zh} (${x.fr})`).join(' · ');
    });
    stock.ecrire('ecriture_ajouts_v1', ajouts);
    const meta = stock.lire('ecriture_paquets_v1') || {}; meta[nom] = { prefixe: nom + '/', importe: new Date().toISOString(), fichier: f.name }; stock.ecrire('ecriture_paquets_v1', meta);
    construirePaquet();
    if (!R.niveaux.includes('p:' + nom)) R.niveaux.push('p:' + nom); sauverR();
    majCarnet(); majCompteurs();
    const horsLigne = [...cars].filter(c => !(window.TRAITS_EMBARQUES || '').includes(c)).length;
    info.innerHTML = `<b>★ ${nom}</b> : ${p.notes.length} fiches lues, ${cars.size} caractères à écrire (${nouveaux.size} absents du jeu), ${phrases} phrases de contexte, ${sonsGardes} enregistrement(s) de la prof.` +
      (horsLigne ? ` ${horsLigne} caractère(s) chargeront leurs traits par internet.` : '') + ' Le paquet est ajouté à la sélection ci-dessus.';
    journal.ajouter({ evenement: 'import', detail: 'anki:' + nom + ':' + p.notes.length + ' fiches:' + cars.size + ' caracteres' });
  }

  function renommerPaquet(ancien) {
    const nom = (prompt('Nouveau nom du paquet :', ancien) || '').trim().replace(/"/g, '');
    if (!nom || nom === ancien) return;
    const ajouts = lireAjouts();
    Object.values(ajouts).forEach(a => {
      a.paquets = [...new Set(a.paquets.map(x => x === ancien ? nom : x))];
      if (a.rangs && a.rangs[ancien] !== undefined) { a.rangs[nom] = a.rangs[ancien]; delete a.rangs[ancien]; }
      a.contextes.forEach(x => { if (x.paquet === ancien) x.paquet = nom; });
      a.mots.forEach(x => { if (x.paquet === ancien) x.paquet = nom; });   // les sons gardent leur clé d'origine
    });
    stock.ecrire('ecriture_ajouts_v1', ajouts);
    const meta = stock.lire('ecriture_paquets_v1') || {}; if (meta[ancien]) { meta[nom] = meta[ancien]; delete meta[ancien]; stock.ecrire('ecriture_paquets_v1', meta); }
    R.niveaux = R.niveaux.map(x => x === 'p:' + ancien ? 'p:' + nom : x); sauverR();
    construirePaquet(); majCarnet(); majCompteurs();
  }

  /* Cours de la prof au format Word : l'analyse de chaque mot va à ses caractères ; les phrases chinoises
     deviennent des contextes (sans traduction : c'est le cours qui l'apporte) ; le tout reste sur l'appareil. */
  async function importerWord(f) {
    const info = $('infoImport');
    info.textContent = 'Lecture du document Word…';
    let p;
    try { p = await ImportWord.lire(await f.arrayBuffer(), f.name); }
    catch (err) { info.textContent = 'Lecture impossible : ' + err.message; return; }
    if (!p.mots.length) { info.textContent = 'Aucun tableau de vocabulaire trouvé (colonnes attendues : 词 ou Mot, Pinyin, Sens, Analyse).'; return; }
    const nom = p.nom, ajouts = lireAjouts(), pyCars = window.PINYIN_CARS || {};
    Object.values(ajouts).forEach(a => {
      a.contextes = a.contextes.filter(x => x.paquet !== nom); a.mots = a.mots.filter(x => x.paquet !== nom);
      a.analyses = (a.analyses || []).filter(x => x.paquet !== nom);
    });
    const entree = c => {
      const a = ajouts[c] || (ajouts[c] = { c, contextes: [], mots: [], paquets: [], analyses: [] });
      a.analyses = a.analyses || [];
      if (!a.paquets.includes(nom)) a.paquets.push(nom);
      return a;
    };
    const duJeu = c => PAR[c] && PAR[c].source !== 'import';
    const cars = new Set(), nouveaux = new Set();
    let rang = 0;
    Object.values(ajouts).forEach(a => { if (a.rangs) delete a.rangs[nom]; });
    p.mots.forEach((m, i) => {
      const cs = [...m.zh].filter(c => HAN.test(c));
      new Set(cs).forEach(c => {
        cars.add(c); if (!duJeu(c)) nouveaux.add(c);
        const e = entree(c);
        e.rangs = e.rangs || {}; if (e.rangs[nom] === undefined) e.rangs[nom] = rang++;
        const texte = m.parCar[c] || (cs.length > 1 ? m.analyse : m.analyse);
        if (texte && !e.analyses.some(x => x.mot === m.zh)) e.analyses.push({ mot: m.zh, texte, paquet: nom });
        if (m.zh === c && m.fr && !duJeu(c)) e.sens = m.fr;
        if (!e.pinyin && !duJeu(c)) e.pinyin = (cs.length === 1 && m.py) || pyCars[c] || '';
        if (!e.mots.some(x => x.zh === m.zh)) e.mots.push({ id: 'word-' + i, zh: m.zh, py: m.py, fr: m.fr, vo: '', synth: true, paquet: nom });
      });
    });
    let phrases = 0;
    p.phrases.forEach(zh => {
      let utile = false;
      new Set([...zh].filter(c => cars.has(c))).forEach(c => {
        const e = entree(c);
        if (!e.contextes.some(x => x.zh === zh)) { e.contextes.push({ zh, fr: '', py: '', vo: '', synth: true, paquet: nom }); utile = true; }
      });
      if (utile) phrases++;
    });
    cars.forEach(c => {   // sens d'un caractère sans entrée à lui : « dans 机场 (aéroport) »
      const e = ajouts[c];
      if (e.sens || duJeu(c)) return;
      const m = e.mots.filter(x => x.paquet === nom && x.fr).sort((x, y) => x.zh.length - y.zh.length).slice(0, 2);
      if (m.length) e.sens = m.map(x => `dans ${x.zh} (${x.fr})`).join(' · ');
    });
    stock.ecrire('ecriture_ajouts_v1', ajouts);
    construirePaquet();
    if (!R.niveaux.includes('p:' + nom)) R.niveaux.push('p:' + nom); sauverR();
    majCarnet(); majCompteurs();
    info.innerHTML = `<b>★ ${nom}</b> : ${p.mots.length} mots analysés, ${cars.size} caractères (${nouveaux.size} absents du jeu), ${phrases} phrases du cours ajoutées comme contextes. Les analyses s'affichent avec « Histoire et mnémo ».`;
    journal.ajouter({ evenement: 'import', detail: 'word:' + nom + ':' + p.mots.length + ' mots:' + cars.size + ' caracteres' });
  }

  async function retirerPaquet(nom) {
    if (!confirm('Retirer le paquet « ' + nom + ' » ? La progression déjà faite est gardée.')) return;
    const ajouts = lireAjouts(), sons = new Set();
    Object.values(ajouts).forEach(a => a.contextes.concat(a.mots).forEach(x => { if (x.paquet === nom && x.vo && x.vo.startsWith('idb:')) sons.add(x.vo.slice(4)); }));
    Object.keys(ajouts).forEach(c => {
      const a = ajouts[c];
      a.paquets = a.paquets.filter(x => x !== nom);
      a.contextes = a.contextes.filter(x => x.paquet !== nom); a.mots = a.mots.filter(x => x.paquet !== nom);
      a.analyses = (a.analyses || []).filter(x => x.paquet !== nom);
      if (a.rangs) delete a.rangs[nom];
      if (!a.paquets.length) delete ajouts[c];
    });
    stock.ecrire('ecriture_ajouts_v1', ajouts);
    const meta = stock.lire('ecriture_paquets_v1') || {};
    await sonsDB.retirerPrefixe((meta[nom] && meta[nom].prefixe) || nom + '/');
    delete meta[nom]; stock.ecrire('ecriture_paquets_v1', meta);
    for (const k of sons) { try { await sonsDB.op('readwrite', st => st.delete(k)); } catch (e) { /* déjà absent */ } }
    R.niveaux = R.niveaux.filter(x => x !== 'p:' + nom); if (!R.niveaux.length) R.niveaux = ['1']; sauverR();
    construirePaquet(); majCarnet(); majCompteurs();
    journal.ajouter({ evenement: 'retrait_paquet', detail: nom });
  }

  $('btnModele').onclick = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      ['caractère', 'pinyin', 'sens', 'histoire', 'mnémotechnique', 'contextes (phrase|traduction ; phrase|traduction)', 'niveau'],
      ['火', 'huǒ', 'feu', 'Pictogramme de flammes qui montent.', 'Un feu de camp qui crépite.', '火车站在哪儿？|Où est la gare ? ; 小心火！|Attention au feu ! ; 我们点火吧。|Allumons le feu.', 'HSK2'],
    ]);
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'caracteres'); XLSX.writeFile(wb, 'modele_caracteres.xlsx');
  };

  // ---------- JOURNAL ----------
  function majJournal() {
    const L = journal.lignes(), traces = L.filter(l => l.evenement === 'trace');
    const sessions = new Set(L.map(l => l.session)).size, cars = new Set(traces.map(l => l.caractere)).size;
    $('resumeJournal').textContent = `${L.length} événements · ${traces.length} tracés · ${cars} caractères · ${sessions} séance(s).`;
    const der = L.slice(-40).reverse();
    $('tableJournal').innerHTML = '<tr><th>Heure</th><th>Quoi</th><th>Car.</th><th>Étape</th><th>Err.</th><th>Résultat</th><th>Saisie</th></tr>' +
      der.map(l => `<tr><td>${new Date(l.horodatage).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td><td>${l.evenement}${l.mode ? ' · ' + l.mode : ''}</td><td class="hz">${l.caractere || ''}</td><td>${l.etape || ''}</td><td>${l.erreurs ?? ''}</td><td>${l.resultat || ''}</td><td>${l.saisie || ''}</td></tr>`).join('');
  }
  function telecharger(nom, contenu, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([contenu], { type })); a.download = nom;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const nomFichier = ext => 'journal-ecriture-' + (R.eleve || 'eleve').replace(/[^\w-]+/g, '_') + '-' + new Date().toISOString().slice(0, 10) + '.' + ext;
  $('btnCsv').onclick = () => telecharger(nomFichier('csv'), journal.csv(), 'text/csv;charset=utf-8');
  $('btnJson').onclick = () => telecharger(nomFichier('json'), JSON.stringify({ colonnes: journal.COLONNES, lignes: journal.lignes(), progression: moteur.etat() }, null, 1), 'application/json');
  $('btnVider').onclick = () => { if (confirm('Vider le journal ? Pense à l\'exporter avant.')) { journal.vider(); majJournal(); } };
  $('btnRaz').onclick = () => { if (confirm('Remettre toute la progression d\'écriture à zéro ?')) { moteur.reinitialiser(); majCarnet(); suivante(); } };
  $('eleve').value = R.eleve;
  $('eleve').oninput = e => { R.eleve = e.target.value.trim(); sauverR(); };

  // ---------- navigation ----------
  let vueActive = 'accueil', flash = null, phrases = null, familles = null;
  function montrerVue(v, sansRelance) {
    if (!$('vue-' + v)) v = 'accueil';
    prechargerSons();   // après un import, les nouvelles voix de la prof
    vueActive = v;
    document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.vue === v)));
    ['accueil', 'cartes', 'phrases', 'familles', 'reviser', 'dictee', 'carnet', 'journal'].forEach(x => { $('vue-' + x).hidden = x !== v; });
    $('btnPinyin').hidden = v === 'accueil';
    if (v === 'accueil') majAccueil();
    if (v === 'cartes' && flash) flash.ouvrir();
    if (v === 'phrases' && phrases) phrases.ouvrir();
    if (v === 'familles' && familles) familles.ouvrir();
    try { history.replaceState(null, '', v === 'accueil' ? location.pathname : '?mode=' + ({ reviser: 'ecriture', cartes: 'flashcards' }[v] || v)); } catch (e) { /* page locale */ }
    if (v === 'carnet') majCarnet();
    if (v === 'journal') majJournal();
    if (v === 'dictee' && !dic) nouvelleDictee(false);
    if (v === 'reviser' && !sansRelance && (!etat || etat.fini && $('btnSuite').hidden)) suivante();
  }
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => montrerVue(b.dataset.vue));
  document.querySelectorAll('#dicteeType button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.t === R.dictee)));

  // ré-adapte la grille quand on tourne la tablette (l'étape en cours reprend, les erreurs restent comptées)
  let dernierLarg = innerWidth, minuteur = null;
  addEventListener('resize', () => {
    clearTimeout(minuteur);
    minuteur = setTimeout(() => {
      if (Math.abs(innerWidth - dernierLarg) < 60) return; dernierLarg = innerWidth;
      if (vueActive === 'reviser' && etat && !etat.fini) { const e = etat.erreurs, p = etat.parTrait, i = etat.indices, o = etat.ordreMontre, d = etat.debut; lancerEtape(etat.etape, etat.entrainement); Object.assign(etat, { erreurs: e, parTrait: p, indices: i, ordreMontre: o, debut: d }); }
      if (vueActive === 'dictee' && dic && dic.i < dic.it.cibles.length) ecrireCible();
    }, 250);
  });

  // ---------- accueil et flashcards ----------
  function majAccueil() {
    const l = liste(), S = moteur.etat(), t = Date.now();
    const dues = l.filter(c => S[c] && S[c].vu && S[c].etape === 3 && S[c].due <= t).length;
    const nv = Math.max(0, R.parJour - moteur.nouveauxDuJour());
    $('etatEcrire').textContent = (dues ? dues + ' à réviser · ' : '') + nv + ' nouveaux';
    if (familles) { const n = familles.resume(); $('etatFamilles').textContent = (n.dues ? n.dues + ' à réviser · ' : '') + n.vues + ' / ' + n.total + ' familles vues'; }
    if (phrases) { const n = phrases.resume(); $('etatPhrases').textContent = (n.dus ? n.dus + ' à réviser · ' : '') + n.vus + ' / ' + n.total + ' moules vus'; }
    if (flash) { const n = flash.resume(), tot = n.revisions + n.apprentissage; $('etatCartes').textContent = (tot ? tot + ' à revoir · ' : '') + n.nouvelles + ' nouvelles'; }
  }
  $('choixEcrire').onclick = () => montrerVue('reviser');
  $('choixCartes').onclick = () => montrerVue('cartes');
  $('choixPhrases').onclick = () => montrerVue('phrases');
  $('choixFamilles').onclick = () => montrerVue('familles');
  document.querySelector('header h1').onclick = () => montrerVue('accueil');
  flash = Flashcards.installer({
    R, stock, sauverR, journal, jouer, htmlHistoire, liste, montrerVue,
    get PAR() { return PAR; }, vueActive: () => vueActive,
    ecrire(c) {
      montrerVue('reviser', true);
      const neuf = moteur.estNouveau(c);
      ouvrir(c, neuf ? 'nouveau' : 'revision', neuf ? 1 : 3);
    },
  });

  phrases = Phrases.installer({ R, stock, sauverR, journal, jouer, montrerVue, vueActive: () => vueActive });
  $('pTous').onclick = () => phrases.liste();
  familles = Familles.installer({ R, stock, sauverR, journal, jouer, liste, get PAR() { return PAR; } });
  $('fmTous').onclick = () => familles.liste();

  majReglages();
  prechargerSons();
  const mode = new URLSearchParams(location.search).get('mode');
  montrerVue({ ecriture: 'reviser', flashcards: 'cartes', cartes: 'cartes', phrases: 'phrases', familles: 'familles', dictee: 'dictee', carnet: 'carnet', journal: 'journal' }[mode] || 'accueil');
  window.__atelier = { moteur, journal, get PAR() { return PAR; }, liste, construirePaquet: () => construirePaquet(), etat: () => etat, dic: () => dic, R, flash: () => flash, phrases: () => phrases, familles: () => familles }; // pour les tests
})();
