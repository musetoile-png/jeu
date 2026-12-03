/* Moules de phrases — 千里 Mille li, atelier « Faire des phrases ».
 * Structures de la leçon 1 (« À l'aéroport ») ; phrases d'exemple écrites pour l'atelier (brouillon, à faire relire par Nuwa).
 * Une phrase = des étiquettes (zh) avec leur pinyin (py, prononciation réelle : 不是 → bú shì, 一瓶 → yì píng).
 * La ponctuation (。？！，) est posée toute seule. « faux » = étiquettes pièges ajoutées au tas.
 * vo = clé du clip de voix (assets/audio/vo/zh/<vo>.mp3) ; s'il manque, la voix du téléphone prend le relais.
 * Étapes : ① comprendre (règle + exemples) · ② ranger un exemple entendu · ③ changer (autre exemple, sans l'entendre avant)
 *          · ④ de tête (défi en français, plus de pièges ; peut mêler plusieurs moules déjà vus). */
window.MOULES = [
  {
    id: 'zhao', titre: 'Je cherche…', schema: [{ t: '我' }, { t: '找' }, { slot: 'quelque chose / quelqu\'un' }],
    regle: '找 zhǎo = chercher. On met simplement ce qu\'on cherche après : 我找 + chose.',
    attention: '我的 wǒ de = mon · 他的 tā de = son (à lui) · 她的 tā de = son (à elle). Sans 的, 找朋友 reste vague : « chercher un ami, des amis ».',
    exemples: [
      { zh: ['我', '找', '洗手间', '。'], py: ['wǒ', 'zhǎo', 'xǐshǒujiān', ''], fr: 'Je cherche les toilettes.', faux: ['在'], vo: 'ph_zhao_1' },
      { zh: ['我', '找', '行李', '。'], py: ['wǒ', 'zhǎo', 'xíngli', ''], fr: 'Je cherche mes bagages.', faux: ['是'], vo: 'ph_zhao_2' },
      { zh: ['我', '找', '我的', '手机', '。'], py: ['wǒ', 'zhǎo', 'wǒ de', 'shǒujī', ''], fr: 'Je cherche mon téléphone.', faux: ['你的', '在'], vo: 'ph_zhao_3' },
      { zh: ['马克', '找', '他的', '朋友', '。'], py: ['Mǎkè', 'zhǎo', 'tā de', 'péngyou', ''], fr: 'Marc cherche son ami.', faux: ['我的', '给'], vo: 'ph_zhao_4b' },
    ],
    defis: [
      { zh: ['我', '找', '出口', '。'], py: ['wǒ', 'zhǎo', 'chūkǒu', ''], fr: 'Je cherche la sortie.', faux: ['在', '哪儿'], vo: 'ph_zhao_d1' },
    ],
  },
  {
    id: 'nar', titre: 'Où est… ? · C\'est ici / là-bas', schema: [{ slot: 'chose' }, { t: '在' }, { t: '哪儿' }, { t: '？' }],
    regle: '在 zài = se trouver. La question garde l\'ordre de la réponse : 洗手间在哪儿？ → 洗手间在这儿。 On remplace juste 哪儿 (où) par la réponse.',
    attention: '这儿 zhèr = ici · 那儿 nàr = là-bas · 哪儿 nǎr = où ? (troisième ton).',
    exemples: [
      { zh: ['洗手间', '在', '哪儿', '？'], py: ['xǐshǒujiān', 'zài', 'nǎr', ''], fr: 'Où sont les toilettes ?', faux: ['那儿'], vo: 'ph_nar_1' },
      { zh: ['行李', '在', '那儿', '。'], py: ['xíngli', 'zài', 'nàr', ''], fr: 'Les bagages sont là-bas.', faux: ['哪儿'], vo: 'ph_nar_2' },
      { zh: ['请问', '，', '出口', '在', '哪儿', '？'], py: ['qǐngwèn', '', 'chūkǒu', 'zài', 'nǎr', ''], fr: 'Excusez-moi, où est la sortie ?', faux: ['这儿'], vo: 'ph_nar_3' },
      { zh: ['洗手间', '在', '这儿', '。'], py: ['xǐshǒujiān', 'zài', 'zhèr', ''], fr: 'Les toilettes sont ici.', faux: ['那儿', '是'], vo: 'ph_nar_4' },
    ],
    defis: [
      { zh: ['请问', '，', '出租车', '在', '哪儿', '？'], py: ['qǐngwèn', '', 'chūzūchē', 'zài', 'nǎr', ''], fr: 'Excusez-moi, où sont les taxis ?', faux: ['是', '那儿'], vo: 'ph_nar_d1' },
    ],
  },
  {
    id: 'houmian', titre: 'C\'est derrière / devant / dans…', schema: [{ slot: 'chose' }, { t: '在' }, { slot: 'repère' }, { slot: '后面 · 前面 · 里 · 外面' }],
    regle: 'En chinois, le repère vient d\'abord, la position ensuite : « porte-derrière » = 门后面 (derrière la porte). Tout en bloc après 在.',
    attention: '后面 hòumiàn derrière · 前面 qiánmiàn devant · 外面 wàimiàn dehors · 里 lǐ dedans.',
    exemples: [
      { zh: ['洗手间', '在', '门', '后面', '。'], py: ['xǐshǒujiān', 'zài', 'mén', 'hòumiàn', ''], fr: 'Les toilettes sont derrière la porte.', faux: ['前面'], vo: 'ph_houmian_1' },
      { zh: ['手机', '在', '行李', '里', '。'], py: ['shǒujī', 'zài', 'xíngli', 'lǐ', ''], fr: 'Le téléphone est dans les bagages.', faux: ['外面'], vo: 'ph_houmian_2' },
      { zh: ['我', '在', '洗手间', '前面', '。'], py: ['wǒ', 'zài', 'xǐshǒujiān', 'qiánmiàn', ''], fr: 'Je suis devant les toilettes.', faux: ['后面'], vo: 'ph_houmian_3' },
      { zh: ['他', '在', '机场', '外面', '。'], py: ['tā', 'zài', 'jīchǎng', 'wàimiàn', ''], fr: 'Il est à l\'extérieur de l\'aéroport.', faux: ['里'], vo: 'ph_houmian_4' },
    ],
    defis: [
      { zh: ['登机口', '在', '前面', '。'], py: ['dēngjīkǒu', 'zài', 'qiánmiàn', ''], fr: 'La porte d\'embarquement est devant.', faux: ['后面', '是'], vo: 'ph_houmian_d1' },
      { zh: ['出口', '在', '门', '后面', '。'], py: ['chūkǒu', 'zài', 'mén', 'hòumiàn', ''], fr: 'La sortie est derrière la porte.', faux: ['前面', '里'], vo: 'ph_houmian_d2' },
    ],
  },
  {
    id: 'juede', titre: 'Je pense que…', schema: [{ t: '我' }, { t: '觉得' }, { slot: 'une phrase entière' }],
    regle: '觉得 juéde = penser, trouver (un avis). On met une phrase complète derrière : 我觉得 + 洗手间在门后面。',
    attention: 'Ne pas confondre avec 想 xiǎng : 我想… = « je voudrais… ». Pour un avis, c\'est 觉得.',
    exemples: [
      { zh: ['我', '觉得', '洗手间', '在', '门', '后面', '。'], py: ['wǒ', 'juéde', 'xǐshǒujiān', 'zài', 'mén', 'hòumiàn', ''], fr: 'Je pense que les toilettes sont derrière la porte.', faux: ['想'], vo: 'ph_juede_1' },
      { zh: ['我', '觉得', '他', '是', '法国人', '。'], py: ['wǒ', 'juéde', 'tā', 'shì', 'Fǎguórén', ''], fr: 'Je pense qu\'il est français.', faux: ['想', '在'], vo: 'ph_juede_2' },
      { zh: ['我', '觉得', '行李', '在', '那儿', '。'], py: ['wǒ', 'juéde', 'xíngli', 'zài', 'nàr', ''], fr: 'Je pense que les bagages sont là-bas.', faux: ['哪儿'], vo: 'ph_juede_3' },
    ],
    defis: [
      { zh: ['我', '找', '洗手间', '。', '我', '觉得', '洗手间', '在', '门', '后面', '。'], py: ['wǒ', 'zhǎo', 'xǐshǒujiān', '', 'wǒ', 'juéde', 'xǐshǒujiān', 'zài', 'mén', 'hòumiàn', ''], fr: 'Je cherche les toilettes. Je pense qu\'elles sont derrière la porte.', faux: ['想', '前面'], requis: ['zhao', 'houmian'], vo: 'ph_juede_d1' },
      { zh: ['我', '找', '我的', '手机', '。', '我', '觉得', '手机', '在', '行李', '里', '。'], py: ['wǒ', 'zhǎo', 'wǒ de', 'shǒujī', '', 'wǒ', 'juéde', 'shǒujī', 'zài', 'xíngli', 'lǐ', ''], fr: 'Je cherche mon téléphone. Je pense qu\'il est dans les bagages.', faux: ['想', '外面'], requis: ['zhao', 'houmian'], vo: 'ph_juede_d2' },
    ],
  },
  {
    id: 'qinggei', titre: 'Donnez-moi…, s\'il vous plaît', schema: [{ t: '请' }, { t: '给' }, { t: '我' }, { slot: 'chose' }],
    regle: '请 qǐng = s\'il vous plaît, au début. 给 gěi = donner. 请给我 + chose.',
    attention: 'Avec un nombre, on ajoute un « classificateur » : 一瓶水 (une bouteille d\'eau), 一张机票 (un billet).',
    exemples: [
      { zh: ['请', '给', '我', '护照', '。'], py: ['qǐng', 'gěi', 'wǒ', 'hùzhào', ''], fr: 'Donnez-moi le passeport, s\'il vous plaît.', faux: ['你'], vo: 'ph_qinggei_1' },
      { zh: ['请', '给', '我', '一瓶', '水', '。'], py: ['qǐng', 'gěi', 'wǒ', 'yì píng', 'shuǐ', ''], fr: 'Une bouteille d\'eau, s\'il vous plaît.', faux: ['是'], vo: 'ph_qinggei_2' },
      { zh: ['请', '给', '我', '你的', '登机牌', '。'], py: ['qǐng', 'gěi', 'wǒ', 'nǐ de', 'dēngjīpái', ''], fr: 'Donnez-moi votre carte d\'embarquement, s\'il vous plaît.', faux: ['我的'], vo: 'ph_qinggei_3' },
    ],
    defis: [
      { zh: ['请', '给', '我', '你的', '护照', '和', '机票', '。'], py: ['qǐng', 'gěi', 'wǒ', 'nǐ de', 'hùzhào', 'hé', 'jīpiào', ''], fr: 'Donnez-moi votre passeport et votre billet, s\'il vous plaît.', faux: ['我的', '也'], vo: 'ph_qinggei_d1' },
    ],
  },
  {
    id: 'xiang', titre: 'Je voudrais + verbe', schema: [{ t: '我' }, { t: '想' }, { slot: 'verbe…' }],
    regle: '想 xiǎng + verbe = vouloir faire, avoir envie de faire. 我想 + 喝水 / 去上海 / 打电话.',
    attention: 'Téléphoner à quelqu\'un : 给 + personne + 打电话 (la personne vient avant le verbe).',
    exemples: [
      { zh: ['我', '想', '喝', '水', '。'], py: ['wǒ', 'xiǎng', 'hē', 'shuǐ', ''], fr: 'Je voudrais boire de l\'eau.', faux: ['觉得'], vo: 'ph_xiang_1' },
      { zh: ['我', '想', '去', '上海', '。'], py: ['wǒ', 'xiǎng', 'qù', 'Shànghǎi', ''], fr: 'Je voudrais aller à Shanghai.', faux: ['在'], vo: 'ph_xiang_2' },
      { zh: ['马克', '想', '给', '朋友', '打电话', '。'], py: ['Mǎkè', 'xiǎng', 'gěi', 'péngyou', 'dǎ diànhuà', ''], fr: 'Marc voudrait téléphoner à un ami.', faux: ['觉得'], vo: 'ph_xiang_3' },
    ],
    defis: [
      { zh: ['我', '想', '去', '洗手间', '。'], py: ['wǒ', 'xiǎng', 'qù', 'xǐshǒujiān', ''], fr: 'Je voudrais aller aux toilettes.', faux: ['觉得', '在'], vo: 'ph_xiang_d1' },
      { zh: ['我', '想', '给', '朋友', '打电话', '。'], py: ['wǒ', 'xiǎng', 'gěi', 'péngyou', 'dǎ diànhuà', ''], fr: 'Je voudrais téléphoner à un ami.', faux: ['觉得', '找'], vo: 'ph_xiang_d2' },
    ],
  },
  {
    id: 'jiao', titre: 'Je m\'appelle… · Comment t\'appelles-tu ?', schema: [{ t: '我' }, { t: '叫' }, { slot: 'nom' }],
    regle: '叫 jiào = s\'appeler. Pas de « me » : 我叫马克 = « je appelle Marc ». La question garde l\'ordre : 你叫什么名字？',
    exemples: [
      { zh: ['我', '叫', '马克', '。'], py: ['wǒ', 'jiào', 'Mǎkè', ''], fr: 'Je m\'appelle Marc.', faux: ['是'], vo: 'ph_jiao_1' },
      { zh: ['你', '叫', '什么', '名字', '？'], py: ['nǐ', 'jiào', 'shénme', 'míngzi', ''], fr: 'Comment t\'appelles-tu ?', faux: ['哪儿'], vo: 'ph_jiao_2' },
    ],
    defis: [
      { zh: ['你', '好', '！', '我', '叫', '马克', '。', '你', '叫', '什么', '名字', '？'], py: ['nǐ', 'hǎo', '', 'wǒ', 'jiào', 'Mǎkè', '', 'nǐ', 'jiào', 'shénme', 'míngzi', ''], fr: 'Bonjour ! Je m\'appelle Marc. Comment t\'appelles-tu ?', faux: ['是', '吗'], vo: 'ph_jiao_d1' },
    ],
  },
  {
    id: 'shima', titre: 'Tu es… ? · Je ne suis pas…, je suis…', schema: [{ slot: 'phrase' }, { t: '吗' }, { t: '？' }],
    regle: '吗 ma à la fin transforme une phrase en question, sans changer l\'ordre des mots. Réponse négative : 不 bù devant le verbe.',
    attention: '不 devient bú devant un 4e ton : 不是 bú shì.',
    exemples: [
      { zh: ['你', '是', '美国人', '吗', '？'], py: ['nǐ', 'shì', 'Měiguórén', 'ma', ''], fr: 'Es-tu américain ?', faux: ['不'], vo: 'ph_shima_1' },
      { zh: ['我', '不', '是', '美国人', '，', '我', '是', '法国人', '。'], py: ['wǒ', 'bú', 'shì', 'Měiguórén', '', 'wǒ', 'shì', 'Fǎguórén', ''], fr: 'Je ne suis pas américain, je suis français.', faux: ['吗'], vo: 'ph_shima_2' },
      { zh: ['这', '是', '你的', '行李', '吗', '？'], py: ['zhè', 'shì', 'nǐ de', 'xíngli', 'ma', ''], fr: 'Ce sont tes bagages ?', faux: ['在'], vo: 'ph_shima_3' },
    ],
    defis: [
      { zh: ['你', '是', '中国人', '吗', '？'], py: ['nǐ', 'shì', 'Zhōngguórén', 'ma', ''], fr: 'Es-tu chinois ?', faux: ['不', '哪儿'], vo: 'ph_shima_d1' },
      { zh: ['他', '不', '是', '中国人', '，', '他', '是', '法国人', '。'], py: ['tā', 'bú', 'shì', 'Zhōngguórén', '', 'tā', 'shì', 'Fǎguórén', ''], fr: 'Il n\'est pas chinois, il est français.', faux: ['吗', '在'], vo: 'ph_shima_d2' },
    ],
  },
  {
    id: 'hui', titre: 'Je sais parler…', schema: [{ slot: 'qui' }, { t: '会' }, { t: '说' }, { slot: 'langue' }],
    regle: '会 huì + verbe = savoir faire (appris). 我会说法语 = je sais parler français. 也 yě (aussi) se place devant le verbe.',
    exemples: [
      { zh: ['我', '会', '说', '法语', '。'], py: ['wǒ', 'huì', 'shuō', 'Fǎyǔ', ''], fr: 'Je sais parler français.', faux: ['是'], vo: 'ph_hui_1' },
      { zh: ['她', '会', '说', '汉语', '，', '也', '会', '说', '法语', '。'], py: ['tā', 'huì', 'shuō', 'Hànyǔ', '', 'yě', 'huì', 'shuō', 'Fǎyǔ', ''], fr: 'Elle sait parler chinois, et aussi français.', faux: ['想'], vo: 'ph_hui_2' },
    ],
    defis: [
      { zh: ['我', '不', '会', '说', '汉语', '。'], py: ['wǒ', 'bú', 'huì', 'shuō', 'Hànyǔ', ''], fr: 'Je ne sais pas parler chinois.', faux: ['是', '吗'], requis: ['shima'], vo: 'ph_hui_d1' },
    ],
  },
  {
    id: 'zuo', titre: 'Aller quelque part en… (avion, taxi)', schema: [{ slot: 'qui' }, { t: '坐' }, { slot: 'transport' }, { t: '去' }, { slot: 'lieu' }],
    regle: '坐 zuò = s\'asseoir, prendre (un transport). Le moyen vient AVANT le verbe d\'aller : 我坐飞机去上海 = « je prends l\'avion, vais à Shanghai ».',
    exemples: [
      { zh: ['我', '坐', '飞机', '去', '上海', '。'], py: ['wǒ', 'zuò', 'fēijī', 'qù', 'Shànghǎi', ''], fr: 'Je vais à Shanghai en avion.', faux: ['在'], vo: 'ph_zuo_1' },
      { zh: ['我', '坐', '出租车', '去', '机场', '。'], py: ['wǒ', 'zuò', 'chūzūchē', 'qù', 'jīchǎng', ''], fr: 'Je vais à l\'aéroport en taxi.', faux: ['来'], vo: 'ph_zuo_2' },
    ],
    defis: [
      { zh: ['我', '想', '坐', '飞机', '去', '北京', '。'], py: ['wǒ', 'xiǎng', 'zuò', 'fēijī', 'qù', 'Běijīng', ''], fr: 'Je voudrais aller à Pékin en avion.', faux: ['觉得', '在'], requis: ['xiang'], vo: 'ph_zuo_d1' },
    ],
  },
];
