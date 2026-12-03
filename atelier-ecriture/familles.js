/* Familles — 千里 Mille li. Un caractère « voyage » : le retrouver dans des mots jamais vus et deviner leur sens.
 * Une séance par famille : ① la famille (carte : le caractère au centre, ses mots où il est devant / derrière ;
 * encre noire = mot déjà rencontré dans le jeu ou le cours, encre pâle = nouveau) · ② devine le sens (3 mots, 3 choix,
 * explication morceau par morceau) · ③ le point commun (trouver le caractère partagé, puis son sens).
 * Répétition espacée par famille (clé familles_srs_v1), même règle que les moules. */
(function (racine) {
  'use strict';
  const MIN = 60e3, JOUR = 864e5;

  function creerMoteurFamilles(opts) {
    const stock = opts.stockage, CLE = 'familles_srs_v1', maintenant = opts.maintenant || (() => Date.now());
    let S = stock.lire(CLE) || {};
    const sauver = () => stock.ecrire(CLE, S);
    const nouveauxDuJour = () => { const d = new Date(maintenant()); d.setHours(0, 0, 0, 0); return Object.values(S).filter(k => k.vu >= d.getTime()).length; };
    function noter(c, erreurs, nouveau) {
      const t = maintenant(), k = S[c] || { vu: t, ivl: 0, reps: 0, lapses: 0 };
      if (nouveau) k.ivl = erreurs <= 1 ? 1 : 0;
      else if (erreurs === 0) k.ivl = Math.max(3, Math.round((k.ivl || 1) * 2.5));
      else if (erreurs <= 2) k.ivl = Math.max(1, Math.round((k.ivl || 1) * 1.2));
      else { k.ivl = 0; k.lapses++; }
      k.due = t + (k.ivl ? k.ivl * JOUR : 10 * MIN); k.reps++; S[c] = k; sauver();
      return k;
    }
    function prochaine(familles, parJour, exclure) {
      const t = maintenant();
      const dues = familles.filter(f => S[f.c] && S[f.c].due <= t && f.c !== exclure).sort((a, b) => S[a.c].due - S[b.c].due);
      if (dues.length) return { f: dues[0], type: 'revision' };
      if (nouveauxDuJour() < parJour) { const n = familles.find(f => !S[f.c]); if (n) return { f: n, type: 'nouveau' }; }
      return null;
    }
    const compteurs = familles => { const t = maintenant(); return { vues: familles.filter(f => S[f.c]).length, dues: familles.filter(f => S[f.c] && S[f.c].due <= t).length, total: familles.length }; };
    const prochaineEcheance = () => { const d = Object.values(S).map(k => k.due).filter(x => x > maintenant()); return d.length ? Math.min(...d) : null; };
    return { noter, prochaine, compteurs, prochaineEcheance, carte: c => S[c] };
  }
  racine.MoteurFamilles = { creerMoteurFamilles };

  function installer(api) {
    const $ = id => document.getElementById(id);
    const R = api.R, TOUTES = racine.FAMILLES || [];
    if (R.famillesParJour === undefined) R.famillesParJour = 2;
    const moteur = creerMoteurFamilles({ stockage: api.stock });
    const PAR_C = {}; TOUTES.forEach(f => { PAR_C[f.c] = f; });
    const esc = s => String(s || '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
    const melanger = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const hasard = a => a[Math.floor(Math.random() * a.length)];
    let seq = null;

    /* ordre : d'abord les familles des caractères du paquet choisi (dans l'ordre du cours ou du jeu), puis les autres */
    function familles() {
      const l = api.liste(), dedans = l.filter(c => PAR_C[c]).map(c => PAR_C[c]);
      return dedans.concat(TOUTES.filter(f => !dedans.includes(f)));
    }
    /* un mot est « déjà vu » s'il figure dans les mots du jeu ou d'un cours importé */
    function motsConnus() {
      const s = new Set(), PAR = api.PAR;
      Object.values(PAR).forEach(d => d.mots.forEach(m => s.add(m.zh)));
      return s;
    }
    function voixDuMot(zh) {
      const PAR = api.PAR;
      for (const c of zh) { const d = PAR[c]; if (!d) continue; const m = d.mots.find(x => x.zh === zh && x.vo); if (m) return m.vo; }
      return '';
    }
    const ecouter = (zh, v) => api.jouer(voixDuMot(zh), zh, v || 1, 'famille');
    const surligne = (zh, c) => [...zh].map(x => x === c ? `<span class="vise">${esc(x)}</span>` : esc(x)).join('');
    function duree(ms) { const mn = Math.round(ms / MIN); if (mn < 60) return Math.max(1, mn) + ' min'; const h = Math.round(mn / 60); if (h < 24) return h + ' h'; return Math.round(ms / JOUR) + ' j'; }

    function majCompteurs() {
      const n = moteur.compteurs(TOUTES);
      $('fmCompteurs').innerHTML = `<span>Familles vues <b>${n.vues}</b> / ${n.total}</span><span class="fc-r">À réviser <b>${n.dues}</b></span>`;
    }
    function ariane() {
      const noms = ['① La famille', '② Devine le sens', '③ Le point commun'];
      return `<ol class="p-etapes">${seq.etapes.map((e, j) => `<li class="${j < seq.i ? 'fait' : j === seq.i ? 'actif' : ''}">${noms[e - 1]}</li>`).join('')}</ol>`;
    }

    function demarrer(f, type, libre) {
      if (!f) {
        const r = moteur.prochaine(familles(), R.famillesParJour, seq && seq.f.c);
        majCompteurs();
        if (!r) return repos();
        f = r.f; type = r.type;
      }
      // mots à deviner : de préférence ceux jamais vus, pas les pièges (ils ont leur place sur la carte et au point commun)
      const connus = motsConnus();
      const candidats = melanger(f.mots.filter(m => !m.piege)).sort((a, b) => connus.has(a.zh) - connus.has(b.zh));
      seq = { f, type, libre, etapes: type === 'nouveau' || libre ? [1, 2, 3] : [2, 3], i: 0, erreurs: 0, adeviner: candidats.slice(0, 3), q: 0, debut: Date.now() };
      etape();
    }
    function repos() {
      seq = null;
      const p = moteur.prochaineEcheance(), reste = TOUTES.some(f => !moteur.carte(f.c));
      $('fmZone').innerHTML = `<div class="feuille"><h2>Bravo, c'est fini pour aujourd'hui</h2>
        <p>${p ? 'La prochaine famille revient dans ' + duree(p - Date.now()) + '.' : ''}</p>
        <div class="boutons" style="justify-content:flex-start">${reste ? '<button class="btn principal" id="fmPlus" type="button">Une famille de plus</button>' : ''}
        <button class="btn" id="fmListe" type="button">Toutes les familles</button></div></div>`;
      if ($('fmPlus')) $('fmPlus').onclick = () => { R.famillesParJour++; api.sauverR(); demarrer(); };
      $('fmListe').onclick = liste;
    }
    function liste() {
      const fs = familles();
      $('fmZone').innerHTML = `<div class="feuille"><h2>Les familles</h2><p class="aide">Celles des caractères de ton paquet viennent d'abord.</p>
        <div class="fm-grille">${fs.map(f => { const k = moteur.carte(f.c); return `<button type="button" class="fm-case${k ? ' vue' : ''}" data-c="${esc(f.c)}"><span class="hz">${esc(f.c)}</span><small>${esc(f.noyau.split(/[,;(]/)[0])}</small></button>`; }).join('')}</div></div>`;
      document.querySelectorAll('.fm-case').forEach(b => b.onclick = () => demarrer(PAR_C[b.dataset.c], moteur.carte(b.dataset.c) ? 'revision' : 'nouveau', !!moteur.carte(b.dataset.c)));
    }

    function etape() {
      window.scrollTo(0, 0);
      const e = seq.etapes[seq.i];
      if (e === 1) return carteFamille();
      if (e === 2) return devine();
      return pointCommun();
    }

    // ① la carte de la famille
    function carteFamille() {
      const f = seq.f, connus = motsConnus();
      const devant = f.mots.filter(m => m.zh[0] === f.c), ailleurs = f.mots.filter(m => m.zh[0] !== f.c);
      const ligne = m => `<button type="button" class="fm-mot${connus.has(m.zh) ? ' connu' : ''}${m.piege ? ' piege' : ''}" data-zh="${esc(m.zh)}">
          <span class="hz">${surligne(m.zh, f.c)}</span>${R.pinyin ? `<span class="py">${esc(m.py)}</span>` : ''}<span class="fr">${esc(m.fr)}${m.piege ? ' ⚠' : ''}</span></button>`;
      $('fmZone').innerHTML = `${ariane()}<div class="feuille fm-carte">
        <div class="fm-centre"><span class="hz">${esc(f.c)}</span>${R.pinyin ? `<span class="py">${esc(f.py)}</span>` : ''}<span class="noyau">${esc(f.noyau)}</span></div>
        <p class="aide">${esc(f.note)}</p>
        <div class="fm-colonnes">
          <div><div class="fm-titre">${esc(f.c)} devant</div>${devant.map(ligne).join('') || '<p class="aide">—</p>'}</div>
          <div><div class="fm-titre">${esc(f.c)} derrière ou au milieu</div>${ailleurs.map(ligne).join('') || '<p class="aide">—</p>'}</div>
        </div>
        <p class="aide">Encre noire : mot déjà rencontré dans le jeu ou ton cours. Encre pâle : nouveau. ⚠ : ici, le sens de ${esc(f.c)} ne se devine pas. Touche un mot pour l'entendre et voir l'explication.</p>
        <div class="fm-ex" id="fmEx" hidden></div>
        <div class="boutons"><button class="btn principal" id="fmSuite" type="button">Je devine → </button></div></div>`;
      document.querySelectorAll('.fm-mot').forEach(b => b.onclick = () => {
        const m = f.mots.find(x => x.zh === b.dataset.zh); ecouter(m.zh);
        $('fmEx').innerHTML = `<span class="hz">${surligne(m.zh, f.c)}</span> ${esc(m.ex || '')}`; $('fmEx').hidden = false;
      });
      $('fmSuite').onclick = suivant;
      api.journal.ajouter({ evenement: 'famille_carte', mode: 'famille_1', caractere: f.c });
    }

    // explication d'un mot : la sienne, sinon morceau par morceau avec les sens connus
    function explication(m, c) {
      if (m.ex) return m.ex;
      return [...m.zh].map(x => x + ' ' + (PAR_C[x] ? PAR_C[x].noyau : (api.PAR[x] ? api.PAR[x].sens : ''))).join(' + ');
    }

    // ② devine le sens d'un mot (3 mots à la suite)
    function devine() {
      const f = seq.f, m = seq.adeviner[seq.q];
      if (!m) { seq.q = 0; return suivant(); }
      const autres = melanger([...new Set(TOUTES.flatMap(g => g.mots).filter(x => !x.zh.includes(f.c)).map(x => x.fr))].filter(fr => fr !== m.fr && fr.split(',')[0] !== m.fr.split(',')[0]));
      const choix = melanger([m.fr, autres[0], autres[1]]);
      const debut = Date.now();
      $('fmZone').innerHTML = `${ariane()}<div class="feuille fm-devine">
        <div class="p-consigne">Tu connais ${esc(f.c)} (${esc(f.noyau.split(/[,;(]/)[0])}). Mot ${seq.q + 1} sur ${seq.adeviner.length} :</div>
        <div class="fm-mot-grand hz">${surligne(m.zh, f.c)}</div>
        <div id="fmPy" style="text-align:center"></div>
        <div class="boutons"><button class="btn son discret petit" id="fmEcouter" type="button">Écouter</button></div>
        <div class="fm-choix">${choix.map(x => `<button type="button" class="btn fm-rep" data-fr="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <div class="fm-ex" id="fmEx" hidden></div>
        <div class="boutons"><button class="btn principal" id="fmSuite" type="button" hidden>Suite</button></div></div>`;
      seq.mot = m; seq.voirPy = false; majPyMot();
      $('fmEcouter').onclick = () => ecouter(m.zh);
      let rate = 0;
      document.querySelectorAll('.fm-rep').forEach(b => b.onclick = () => {
        if (b.dataset.fr === m.fr) {
          b.classList.add('juste'); document.querySelectorAll('.fm-rep').forEach(x => { x.disabled = true; });
          $('fmEx').innerHTML = `<b>${rate ? 'Voilà.' : 'Oui !'}</b> ${esc(explication(m, f.c))}`; $('fmEx').hidden = false;
          $('fmSuite').hidden = false; ecouter(m.zh);
          seq.erreurs += rate;
          api.journal.ajouter({ evenement: 'famille_devine', mode: 'famille_2', caractere: f.c, detail: m.zh, erreurs: rate, duree_ms: Date.now() - debut, resultat: rate ? 'a_revoir' : 'bien' });
        } else { rate++; b.classList.add('faux'); b.disabled = true; }
      });
      $('fmSuite').onclick = () => { seq.q++; if (seq.q < seq.adeviner.length) devine(); else { seq.q = 0; suivant(); } };
    }

    // pinyin du mot à deviner : suit le réglage de l'élève ; masqué → « Voir le pinyin » pour ce mot seulement
    function majPyMot() {
      const z = $('fmPy'); if (!z || !seq || !seq.mot) return;
      z.innerHTML = (R.pinyin || seq.voirPy) ? `<div class="py">${esc(seq.mot.py)}</div>` : '<button class="btn discret petit" id="fmVoirPy" type="button">Voir le pinyin</button>';
      if ($('fmVoirPy')) $('fmVoirPy').onclick = () => { seq.voirPy = true; majPyMot(); };
    }

    // ③ le point commun : quel caractère, puis quel sens
    function pointCommun() {
      const f = seq.f;
      const trois = melanger(f.mots).slice(0, 3);
      const autresCars = melanger([...new Set(trois.flatMap(m => [...m.zh]).filter(x => x !== f.c))]).slice(0, 2);
      const choixC = melanger([f.c, ...autresCars]);
      const autresNoyaux = melanger(TOUTES.filter(g => g.c !== f.c).map(g => g.noyau.split(/[;(]/)[0].trim())).slice(0, 2);
      const noyau = f.noyau.split(/[;(]/)[0].trim();
      const choixN = melanger([noyau, ...autresNoyaux]);
      let phase = 1, rate = 0; const debut = Date.now();
      $('fmZone').innerHTML = `${ariane()}<div class="feuille fm-devine">
        <div class="p-consigne" id="fmQ">Quel caractère ces trois mots ont-ils en commun ?</div>
        <div class="fm-trois">${trois.map(m => `<button type="button" class="fm-mini" data-zh="${esc(m.zh)}"><span class="hz">${esc(m.zh)}</span><small>${esc(m.fr)}</small></button>`).join('')}</div>
        <div class="fm-choix" id="fmChoix"></div>
        <div class="fm-ex" id="fmEx" hidden></div>
        <div class="boutons"><button class="btn principal" id="fmSuite" type="button" hidden>Suite</button></div></div>`;
      document.querySelectorAll('.fm-mini').forEach(b => b.onclick = () => ecouter(b.dataset.zh));
      function poser(options, attendu, grand) {
        $('fmChoix').innerHTML = options.map(x => `<button type="button" class="btn fm-rep${grand ? ' hz' : ''}" data-v="${esc(x)}">${esc(x)}</button>`).join('');
        document.querySelectorAll('#fmChoix .fm-rep').forEach(b => b.onclick = () => {
          if (b.dataset.v !== attendu) { rate++; b.classList.add('faux'); b.disabled = true; return; }
          b.classList.add('juste');
          if (phase === 1) {
            phase = 2;
            document.querySelectorAll('.fm-mini .hz').forEach(s => { s.innerHTML = surligne(s.textContent, f.c); });
            $('fmQ').textContent = 'Dans ces mots, ' + f.c + ' veut dire :';
            setTimeout(() => poser(choixN, noyau, false), 350);
          } else {
            const pieges = f.mots.filter(m => m.piege);
            $('fmEx').innerHTML = `<b>${esc(f.c)} = ${esc(f.noyau)}.</b> ${esc(f.note)}${pieges.length ? `<br>⚠ Mais attention : ${pieges.map(m => `<span class="hz">${esc(m.zh)}</span> (${esc(m.fr)}) : ${esc(m.ex || '')}`).join(' ')}` : ''}`;
            $('fmEx').hidden = false; $('fmSuite').hidden = false;
            document.querySelectorAll('#fmChoix .fm-rep').forEach(x => { x.disabled = true; });
            seq.erreurs += rate;
            api.journal.ajouter({ evenement: 'famille_commun', mode: 'famille_3', caractere: f.c, erreurs: rate, duree_ms: Date.now() - debut, resultat: rate ? 'a_revoir' : 'bien' });
          }
        });
      }
      poser(choixC, f.c, true);
      $('fmSuite').onclick = suivant;
    }

    function suivant() {
      seq.i++;
      if (seq.i < seq.etapes.length) return etape();
      if (!seq.libre) {
        const k = moteur.noter(seq.f.c, seq.erreurs, seq.type === 'nouveau');
        api.journal.ajouter({ evenement: 'famille_fin', mode: 'famille', caractere: seq.f.c, erreurs: seq.erreurs, duree_ms: Date.now() - seq.debut, prochain_intervalle_j: k.ivl, type_carte: seq.type });
      }
      demarrer();
    }

    return {
      ouvrir() { if (!seq) demarrer(); else majCompteurs(); },
      rafraichir() { if (seq && seq.etapes[seq.i] === 1) carteFamille(); else if (seq && $('fmPy')) { seq.voirPy = false; majPyMot(); } },
      resume() { return moteur.compteurs(TOUTES); },
      liste, moteur, seq: () => seq, familles,
    };
  }
  racine.Familles = { installer };
})(typeof window !== 'undefined' ? window : globalThis);
