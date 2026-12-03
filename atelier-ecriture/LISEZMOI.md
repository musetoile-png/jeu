# Atelier d'écriture — module de 千里 Mille li (v0.9, 28 novembre 2026)

En ligne : https://musetoile-png.github.io/jeu/atelier-ecriture/ (téléphone, tablette, ordinateur ; doigt, stylet ou souris).

## Ce que fait l'élève
1. **Réviser** : chaque caractère passe par trois étapes — 1 calque (modèle visible), 2 guidé (le bon trait s'allume dès l'erreur), 3 de mémoire (grille vide, indice après trois erreurs). Un caractère nouveau enchaîne les trois ; ensuite il ne revient qu'en étape 3, à 1 jour, 3 jours, puis des intervalles croissants. Raté de mémoire : retour au guidé, nouvel essai de mémoire 10 minutes plus tard.
2. Chaque carte montre le sens, le pinyin (masquable), la voix du mot et **une phrase du jeu** où le caractère est remplacé par un trou ; la phrase change d'une fois à l'autre (« chaque caractère doit voyager »).
3. **Dictée** : on entend un mot (ou une phrase du jeu) avec la voix ElevenLabs, on écrit les caractères. Les caractères déjà appris viennent en premier.
4. **Carnet** : les caractères du paquet, de l'encre pâle (jamais écrit) à l'encre noire (maîtrisé : 3 réussites et 3 contextes). Choix du paquet (HSK 1, 2, 3, autres, ajoutés), réglages (tolérance, nouveaux par jour, épaisseur du trait), import Excel.
5. **Journal** : un événement par geste (tracé, écoute, indice, ordre montré, pinyin…), avec erreurs par trait, durée, contexte déjà vu ou nouveau, doigt/stylet/souris. Export CSV (séparateur `;`, s'ouvre dans Excel) ou JSON, avec un pseudonyme d'élève.

## Pinyin au choix partout (v1.5, retour de Manu du 3 décembre)

- « Faire des phrases » : à la fin d'un exercice, même juste, le pinyin suit le réglage de l'élève. Quand il est masqué, un petit bouton « Voir le pinyin » le montre pour cette phrase seulement.
- Le bouton du haut « Afficher / Masquer le pinyin » agit aussitôt, y compris sur un exercice fini.
- Même règle dans « Familles », étape ② (deviner le sens).

## Voix enregistrées des phrases (v1.4, 3 décembre)

- 76 phrases ont maintenant une vraie voix (ElevenLabs, voix « Bobo » du jeu, modèle eleven_v4), au lieu de la voix du téléphone :
  - les 44 phrases des moules (`ph_<moule>_<n>`, `ph_<moule>_d<n>`) ;
  - les 32 phrases du prototype utilisées comme contextes (`at_xxxxxx`, table dans `sources/voix-phrases.json`).
- Fichiers dans `assets/audio/vo/zh/`, ramenés à −17 LUFS, mono 44,1 kHz, 64 kb/s (même réglage que les voix du jeu).
- `sources/construire.py` donne la voix `at_*` aussi aux phrases du jeu qui n'en avaient pas, si le mp3 existe.
- Résultat : 76 phrases enregistrées. Ces phrases se lisent donc même en mode silencieux sur iPhone. La ponctuation demi-chasse (?, !, ,) est mise en pleine chasse ; les doublons qui ne différaient que par elle sont fusionnés, avec leur voix. Résultat : toutes les phrases d'exemple (1044) ont une voix enregistrée.

## Familles de caractères (v1.3, demande de Manu du 3 décembre)
- Constat de Manu : « quand un caractère apparaît dans une autre combinaison, je ne le reconnais pas » (护照 → 保护, 护士 ; 飞机 → 手机, 机场 ; 电话). → `familles.js` + `donnees/familles.js`.
- **31 familles** (护 照 机 电 场 口 手 车 票 国 人 学 生 名 字 飞 门 外 中 语 说 话 出 间 问 请 客 后 前 行 打), 163 mots tirés de la liste HSK 2021 niveaux 1-4 (pinyin vérifiés contre la liste), sens noyau, petite étymologie, explication morceau par morceau ; **pièges** signalés ⚠ quand le sens ne se devine pas (机会, 人口, 手续, 生气, 专门, 小说, 照顾, 银行 háng). Brouillon à faire relire par Nuwa.
- Ordre : les familles des caractères du paquet choisi d'abord (ordre du cours de Nua : 护 照 请 名 字 国…), puis les autres.
- Séance : ① **la famille** (le caractère au centre ; mots où il est devant / derrière ; encre noire = mot déjà rencontré dans le jeu ou le cours, pâle = nouveau ; toucher = voix + explication) · ② **devine le sens** de 3 mots (nouveaux d'abord, 3 choix, explication) · ③ **le point commun** (3 mots : quel caractère partagent-ils ? puis que veut-il dire ? + rappel des pièges).
- Répétition espacée par famille (`familles_srs_v1`), mêmes règles que les moules ; 2 nouvelles par jour ; « Toutes les familles » pour ouvrir celle qu'on veut. Journal : `famille_carte`, `famille_devine`, `famille_commun`, `famille_fin`.
- Voix des mots : clip du jeu s'il existe, sinon voix du téléphone.

## Faire des phrases (v1.2, demande de Manu du 3 décembre)
- Constat de Manu : « quand Nua me demande comment on dit “je cherche les toilettes, je pense qu'elles sont derrière la porte”, je ne sais plus comment on fait ». → module `phrases.js` + `donnees/moules.js`.
- **10 moules** tirés des structures de la leçon 1 (À l'aéroport) : 我找… · …在哪儿？/这儿/那儿 · …在[repère]后面/前面/里/外面 · 我觉得… · 请给我… · 我想+verbe · 我叫…/你叫什么名字？ · …吗？/不是 · 会说… · 坐…去…. Phrases d'exemple écrites pour l'atelier (le cours de la prof reste sur l'appareil), brouillon à faire relire par Nuwa. 44 phrases, pinyin par étiquette (tel qu'on le prononce : 不是 bú shì, 一瓶 yì píng).
- **4 étapes**, comme l'écriture : ① comprendre (schéma du moule, règle, « attention », exemples écoutables) · ② ranger les étiquettes d'un exemple entendu · ③ changer (autre phrase, sans l'entendre avant) · ④ de tête (défi en français, plus de pièges ; certains défis mêlent deux moules déjà vus, ex. 我找洗手间。我觉得洗手间在门后面。).
- On **touche** les étiquettes dans l'ordre (rien à glisser). Erreur : l'étiquette tremble ; 2 erreurs sur la même place : la bonne s'allume ; « Je ne sais pas » la pose (compte 2 erreurs). Ponctuation posée toute seule. Les pièges ont aussi leur pinyin.
- Répétition espacée par moule (`phrases_srs_v1`) : nouveau → 4 étapes ; révision → étapes 3 et 4. Notes sur les erreurs des étapes 3-4 : 0 → ×2,5 (3 j min.), 1-2 → ×1,2, plus → revient dans 10 min. 2 nouveaux moules par jour (« Un moule de plus »). « ↻ Encore » = entraînement libre non compté. « Tous les moules » : ouvrir n'importe lequel.
- Voix : clés `ph_<moule>_<n>` (ElevenLabs, voix Bobo) ; tant que le mp3 manque, voix du téléphone.
- Journal : `phrase_moule`, `phrase` (mode `phrase_2..4`, erreurs, durée, résultat), `phrase_aide`, `phrase_fin` (prochain intervalle).

## Voix du téléphone et pinyin des cartes (v1.1, retour de Manu du 2 décembre, iPhone + Chrome)
- **Phrases sans enregistrement** (32 phrases du premier prototype, ex. 欢迎下次再来！, et les phrases des cours sans voix) : lues par la voix de synthèse du téléphone. Sur iPhone, cette voix est **coupée en mode silencieux** (les enregistrements, eux, passent). Le bouton l'annonce (« Phrase (voix du téléphone) ») et un message le dit sur iPhone ; message aussi quand l'appareil n'a pas de voix chinoise ou quand la lecture échoue. Voix chinoise choisie explicitement ; plus d'« annuler puis parler » (qui faisait taire la voix sur iOS).
- **Voix de la prof** (paquets Anki, IndexedDB) : préchargées, pour partir dans le toucher (exigence de Safari).
- **Flashcards** : bouton « Pinyin : affiché / masqué » (même réglage que « Masquer le pinyin », gardé d'une fois sur l'autre). Masqué : la carte montre « Voir le pinyin » au verso.
- À faire (accord de Manu) : enregistrer les 32 phrases du prototype avec ElevenLabs.

## Accueil et flashcards (v1.0, demande de Manu du 1er décembre)
- **Accueil** : à l'ouverture, deux grands choix, « 写 Écrire les caractères » et « 卡 Flashcards », avec ce qui attend aujourd'hui. Le titre ramène à l'accueil. Liens directs : `?mode=ecriture`, `?mode=flashcards` (aussi `dictee`, `carnet`, `journal`).
- **Flashcards** (`flashcards.js`, onglet « Cartes ») : même paquet que l'écriture (Carnet, ordre du cours), mais **répétition espacée à part** (`flash_srs_v1`) : reconnaître et écrire sont deux voies distinctes. Chaque sens de carte a la sienne.
  - Sens : **字 → sens**, **sens → 字**, **Écouter → 字** ; cartes de **caractères** ou de **mots** (护照, 欢迎…).
  - On touche la carte ou « Voir la réponse » ; verso : pinyin, sens, voix (normale, plus lente), mots, une phrase du jeu ou du cours, « Histoire et mnémo », « Écrire ce caractère » (ouvre la grille d'écriture sur lui).
  - Réponses **À revoir / Difficile / Bien / Facile**, le délai affiché sur chaque bouton (1 min, 6 min, 10 min, 4 j pour une nouvelle carte ; ensuite × facilité, à la manière d'Anki). Nouvelles et révisions mélangées, « nouvelles par jour » réglable (5 à 40, par sens et par sorte de carte).
  - Clavier : espace pour retourner, 1 à 4 pour répondre.
  - Journal : `evenement = flashcard`, `mode = flash_lire | flash_retrouver | flash_ecouter`, résultat, durée, prochain intervalle.

## Réessayer : le cahier d'écriture (v0.9, retour de Manu du 28 novembre)
- Ce qui fait mémoriser, c'est de répéter le geste, comme dans un cahier d'écriture. À chaque étape (calque, guidé, de mémoire), un bouton **↻ Réessayer** permet de repasser le caractère autant de fois qu'on veut.
- Pendant le tracé, « ↻ Réessayer » remet le tracé à zéro (la note de cet essai compte toujours les erreurs déjà faites, pour ne pas fausser la répétition espacée).
- Une fois l'étape finie, « ↻ Réessayer (n) » lance un **entraînement libre, non noté** : la répétition espacée n'en tient pas compte, le journal l'enregistre avec `mode = entrainement` et `detail = repetition n`. Le bouton principal garde la suite prévue par la pédagogie (« Étape 2 : guidé → », « Suite → »…) : on reprend là où on en était. « Passer » pendant un entraînement fait aussi reprendre la suite prévue.

## Ordre de présentation des caractères (v0.8)
- Paquets du jeu (HSK 1, 2, 3, autres) : l'ordre où le jeu enseigne les caractères.
- Dès qu'un paquet importé (Anki, Word, Excel) est choisi, ses caractères passent **d'abord, dans l'ordre du cours** — y compris ceux que le jeu connaît déjà (给你 « tenez », 护照 « passeport »…). Les caractères déjà appris sont sautés comme nouveaux ; les révisions dues restent mélangées aux nouveaux.
- Chaque caractère importé garde son rang par paquet (`rangs` dans `ecriture_ajouts_v1`). Pour un import fait avant la v0.8, le rang est retrouvé à partir des fiches (approché pour les caractères qui n'apparaissent que dans des phrases) ; réimporter le paquet donne l'ordre exact, sans perdre la progression.

## Moins de « on recommence », bilan court, geste animé (v0.7, retours du 21 novembre)
- **Notation plus douce, révisions plus nombreuses** (`moteur-ecriture.js`, `noter`) : étapes 1 et 2 avancent toujours ; à l'étape de mémoire, « parfait » (0 erreur), « réussi » (1 trait raté, 2 erreurs au plus), « presque » (quelques traits ratés : revient de mémoire dans 5 min, sans repasser par le guidé), « pas encore » (la moitié des traits ratés, ou ordre montré : guidé puis mémoire 10 min plus tard). Un caractère récent réussi revient en petit rappel 10 minutes après.
- **Bilan court** : une ligne par trait raté (numéro, nom du trait, l'erreur en quelques mots) ; les conseils de geste sont repliés dans « Comment les écrire » ; l'histoire ne s'ouvre plus d'elle-même quand il y a un bilan (le bouton reste disponible).
- **« Voir le geste »** (ex-« Revoir ce trait », qui animait la grande grille hors de l'écran) : anime les traits ratés en rouge, lentement, dans le bilan lui-même. « Montrer l'ordre » et « Indice » ramènent la grille à l'écran.

## Histoires, cours Word et relecture de Nuwa (v0.6)
- **Les 235 caractères ont une histoire et un moyen mnémotechnique**, rédigés par Claude : `sources/brouillons/*.json` (`{"car": {"h": histoire, "m": mnémo}}`), statut « brouillon à vérifier par Nuwa » affiché dans l'atelier. Conventions : « explication traditionnelle », « origine discutée », « pour le son ».
- **Relecture** : `sources/histoires-a-verifier.xlsx` (onglets Histoires + Mode d'emploi). Nuwa met « validé » ou corrige le texte ; importé dans l'atelier (Carnet → Importer), il s'applique sur l'appareil (stockage `ecriture_corrections_v1`, pas de paquet créé). Pour l'intégrer au jeu : reporter les lignes validées ou corrigées dans `sources/histoires-validees.json` (même format que les brouillons) et relancer `construire.py`.
- **Cours Word (.docx)** : `import-word.js` lit les tableaux de vocabulaire (en-têtes 词 ou Mot, Pinyin, Sens, Analyse), découpe l'analyse d'un mot caractère par caractère (« 机 : … 场 : … »), et reprend les phrases chinoises du cours comme contextes (sans traduction, voix du navigateur). Affiché dans « Histoire et mnémo » sous « Analyse du cours ». Le contenu reste sur l'appareil : il n'est pas dans le dépôt.
- Corrigé : le sens du type « dans 手机 (…) » ne donne plus la réponse aux étapes 2 et 3 ; pinyin des particules (个 gè, 吗 ma, 吧 ba…).

## Retours de Manu du 16 novembre (v0.5)
- **Nouveaux et révisions mélangés** : la séance répartit les nouveaux caractères entre les révisions (ex. 2 révisions, 1 nouveau…). Correction d'un bug : le moteur ignorait le réglage « nouveaux par jour » et restait à 5.
- **Histoire et mnémo pendant la révision** : bouton à côté des aides ; à l'étape de mémoire, le caractère lui-même est masqué dans le texte. Ouvert sans pénalité, noté dans le journal (`histoire`).
- **Dictée dans une phrase** : la phrase à trous s'affiche au-dessus de la grille, la case à écrire clignote en rouge ; indices **Pinyin** (syllabe du caractère en rouge dans le pinyin du mot) et **Sens** (le mot, puis la phrase, sans révéler les caractères à écrire) ; « Je ne sais pas » anime le caractère. Indices notés dans le journal (`aide_pinyin`, `aide_sens`).

## Aide pédagogique : dire ce qui ne va pas (v0.4)
`diagnostic-traits.js` compare le trait dessiné (Hanzi Writer le transmet à chaque erreur) aux lignes médianes des traits attendus :
- **ordre** : le trait dessiné ressemble à un autre trait du caractère (plus tard ou déjà fait) ;
- **sens** : départ et arrivée inversés ;
- **forme** : point trop long, crochet oublié ou en trop, coude oublié ou en trop, mauvaise direction ;
- **place et longueur** : plus haut, plus à gauche…, trop court, trop long.
Chaque trait attendu est classé (point, horizontal, vertical, 撇, 捺, 提, coude, crochet) avec un conseil (« pose, appuie, relâche », « finis par un petit coup sec vers la gauche »…). Le nom chinois n'est affiché que pour les traits courants reconnus avec sûreté.
Pendant le tracé : un message sous la grille à chaque erreur. Après le tracé : « Ce qui a coincé », une planche avec les traits à revoir en rouge (numéro, départ, sens) et un bouton pour les revoir animés. Même chose en dictée. Le journal reçoit une colonne `diagnostics` (ex. `t1:ordre|t4:crochet_oublie`).

## Importer un paquet Anki (.apkg)
Carnet → « Choisir un fichier » → le `.apkg` exporté d'Anki. Tout se passe dans le navigateur, rien n'est envoyé.
- Chaque fiche est lue (recto, verso) : le chinois (premier segment), le pinyin (balises `<ruby>` ou texte accentué), le français, les sons `[sound:…]`, les textes à trous `{{c1::…}}`. Ce qui suit un saut de ligne double et les champs supplémentaires deviennent la « note du cours ».
- Chaque caractère chinois devient un caractère à écrire ; chaque fiche de 2 caractères ou plus devient une phrase de contexte, avec l'enregistrement de la prof (gardé dans IndexedDB sur l'appareil) ou, à défaut, la voix du navigateur.
- Le paquet apparaît comme un groupe « ★ nom » dans le carnet : le sélectionner seul, le renommer, le retirer (la progression est gardée). Réimporter une version corrigée remplace l'ancienne.
- Formats lus : Anki récent (`collection.anki21b`, zstd + liste des sons en protobuf), et anciens (`collection.anki21`, `collection.anki2`, liste JSON).
- Le format n'est pas propriétaire : Anki est un logiciel libre (AGPL) et un `.apkg` est un zip contenant une base SQLite. Le contenu d'un paquet (fiches, voix) appartient à qui l'a fait : il reste sur l'appareil de l'élève ; ne pas le publier dans le dépôt sans l'accord de l'autrice.

## Fichiers
- `index.html` + `ecriture.js` : la page.
- `familles.js` + `donnees/familles.js` : « Familles » (le caractère voyage), répétition espacée `familles_srs_v1`.
- `phrases.js` + `donnees/moules.js` : « Faire des phrases » (moules, étiquettes, répétition espacée `phrases_srs_v1`).
- `flashcards.js` : flashcards (moteur de révision sans DOM + interface), répétition espacée à part (`flash_srs_v1`).
- `moteur-ecriture.js` : répétition espacée de l'écriture + journal, sans DOM — à réutiliser tel quel dans le jeu (le « pinceau »).
- `donnees/caracteres.js` : **généré** par `sources/construire.py` à partir de `src/content/languages/zh/lexicon.json` et des scènes des paquets (phrases justes seulement, avec traduction et voix). Relancer le script après chaque ajout au lexique.
- `traits/` : données de traits Make Me a Hanzi (caractères du jeu + HSK 1 à 3 de 2021 : 940 fichiers, 3,8 Mo), **non modifiées**, avec `ARPHICPL.TXT`. Les autres caractères se chargent depuis jsDelivr (connexion nécessaire).
- `import-word.js` : lecture des cours Word (.docx).
- `diagnostic-traits.js` : diagnostic des traits faux et planche de correction (sans DOM, réutilisable dans le jeu).
- `import-anki.js` : lecture des `.apkg` (chargé, avec ses bibliothèques, seulement au moment d'importer).
- `lib/` : Hanzi Writer 3.7.3 (MIT), SheetJS 0.18.5 (Apache 2.0), sql.js 1.16.0, fflate 0.8.3, fzstd 0.1.1 (MIT), copiés pour ne dépendre d'aucun service.
- `sources/histoires.json` : histoires et moyens mnémotechniques du prototype du 11 novembre ; `sources/prototype-11-novembre.html` : le prototype d'origine.

## Licences (à relire par un juriste avant une vente)
- Hanzi Writer, sql.js, fflate, fzstd : MIT. SheetJS : Apache 2.0.
- Données de traits (Make Me a Hanzi, `graphics.txt` → paquet `hanzi-writer-data`) : **Arphic Public License**. Usage commercial permis ; obligations : garder `ARPHICPL.TXT` inchangé avec les données, signaler toute modification des fichiers de traits et la redistribuer sous la même licence, n'ajouter aucune restriction. La licence porte sur les données, pas sur le code du jeu.
- Le dictionnaire de Make Me a Hanzi (`dictionary.txt`, LGPL) n'est **pas** utilisé.

## Construire
```
npm pack hanzi-writer-data@2.0.1   # puis décompresser
git clone https://github.com/drkameleon/complete-hsk-vocabulary   # liste HSK 2021 (MIT)
pip install pypinyin                # aide au découpage du pinyin (les tons viennent du lexique)
python3 atelier-ecriture/sources/construire.py <dossier hanzi-writer-data/package> <dossier complete-hsk-vocabulary>
```
