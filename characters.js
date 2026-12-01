/* The four playable characters: 16x32 pixel sprites, front view (character select)
   and back view (in game, seen from behind). One letter = one pixel, '.' = transparent.
   Each character has its own palette; 'k' is always the dark outline.
   start = starting weapon (see WEAPONS in the game). */
(function (root) {
const LEGS = [
  '...koookkoook...', '...kmookkoomk...', '...koookkoook...', '...koomkkmook...',
  '...kOOokkoOOk...', '...koookkoook...', '...kmookkoomk...', '...koookkoook...'
];
const BOOTS = ['...kbbbkkbbbk...', '...kbbbkkbbbk...', '..kbbbbkkbbbbk..', '..kkkkkkkkkkkk..', '................', '................'];

const CHARS = [
  {
    id: 'pro', name: { it: 'IL PROFESSIONISTA', en: 'THE PRO' },
    desc: { it: 'MILITARE IN TENUTA COMPLETA', en: 'FULLY KITTED SOLDIER' },
    start: 'AR', arm: '#5a6a30', gun: '#2a2a2a', ball: '#4a5228',
    pal: { k: '#1a1418', o: '#5a6a30', O: '#3e4a20', m: '#7a8a48', g: '#2a2a2a', c: '#6ac0d0', s: '#e0b088',
      S: '#b88860', v: '#4a5228', w: '#8a7240', b: '#2a2018', p: '#55602e' },
    front: [
      '......kkkk......', '....kkOooOkk....', '...kOomoomoOk...', '..kOooooooooOk..', '..kkkkkkkkkkkk..',
      '....kgcggcgk....', '....kssssssk....', '....kssSSssk....', '.....kSssSk.....', '....kkOooOkk....',
      '..kkvvvvvvvvkk..', '.kovvwvvvvwvvok.', '.kovvwvvvvwvvok.', '.kmovvvvvvvvomk.', '.ksovvvvvvvvosk.',
      '.kskkwwwwwwkksk.', '..kkooommoookk..', '...kooommoook...', ...LEGS, ...BOOTS
    ],
    back: [
      '......kkkk......', '....kkOooOkk....', '...kOomoomoOk...', '..kOooooooooOk..', '..kkkkkkkkkkkk..',
      '....kSssssSk....', '....kssssssk....', '....kSssssSk....', '.....kSssSk.....', '....kkOooOkk....',
      '..kkppppppppkk..', '.kokwppppppwkok.', '.kokwpkkkkpwkok.', '.kmokwppppwkomk.', '.ksokkkkkkkkosk.',
      '.kskkwwwwwwkksk.', '..kkooommoookk..', '...kooommoook...', ...LEGS, ...BOOTS
    ]
  },
  {
    id: 'ninja', name: { it: 'IL NINJA', en: 'THE NINJA' },
    desc: { it: 'SILENZIOSO E VELOCE', en: 'SILENT AND FAST' },
    start: 'SH', arm: '#1e1e2a', gun: '#c8c8d0', ball: '#1e1e2a',
    pal: { k: '#0a0a10', n: '#1e1e2a', N: '#34364e', s: '#e0b088', r: '#c02828', R: '#801818', h: '#8a6a30',
      t: '#4a3020', o: '#1e1e2a', m: '#1e1e2a', O: '#34364e', b: '#111118' },
    front: [
      '................', '......kkkk......', '.....knnnnk.....', '....knnnnnnk....', '....krrrrrrk....',
      '....kssssssk....', '....kskssksk....', '....knnnnnnk....', '.....knnnnk.....', '....kknnnnkk....',
      '..kknnnnnnnnkk..', '.knNnnnnnnnnNnk.', '.knNnnnnnnnnNnk.', '.knnnrrrrrrnnnk.', '.ksnnRrrrrRnnsk.',
      '.kskknnnnnnkksk.', '..kknnnnnnnnkk..', '...knnnnnnnnk...', ...LEGS, ...BOOTS
    ],
    back: [
      '................', '......kkkk......', '.....knnnnk.....', '....knnnnnnk....', '....krrRRrrk....',
      '....knnRRnnk....', '....knnnnnnkrr..', '....knnnnnnk.rr.', '.....knnnnk...r.', '...hkknnnnkk....',
      '..kkhnnnnnnnkk..', '.knnNhnnnnnnNnk.', '.knNnntnnnnnNnk.', '.knnnrrtrrrnnnk.', '.ksnnRrrtrRnnsk.',
      '.kskknnnntnkksk.', '..kknnnnnnntkk..', '...knnnnnnnnk...', ...LEGS, ...BOOTS
    ]
  },
  {
    id: 'amateur', name: { it: "L'IMPROVVISATO", en: 'THE AMATEUR' },
    desc: { it: 'IN TUTA, MA CI PROVA', en: 'TRACKSUIT AND GUTS' },
    start: 'DB', arm: '#2a5ab0', gun: '#5a3a20', ball: '#2a5ab0',
    pal: { k: '#14141c', h: '#6a4424', H: '#3e2814', s: '#e0b088', S: '#b08060', t: '#2a5ab0', T: '#1c3e80',
      w: '#f0f0f0', o: '#2a5ab0', m: '#2a5ab0', O: '#1c3e80', b: '#e8e8e8', z: '#e8e8e8', r: '#c03030' },
    front: [
      '......k..k......', '.....khkkhk.....', '....khhhhhhk....', '...khhHhhHhhk...', '....kHhhhhHk....',
      '....kssssssk....', '....kskssksk....', '....kssssssk....', '....kkSSSSkk....', '.....kkwwkk.....',
      '..kkttttwtttkk..', '.ktwtttwttttwtk.', '.ktwtttwttttwtk.', '.ktwtttwttttwtk.', '.kswtttwttttwsk.',
      '.kskkTTTTTTkksk.', '..kkttttttttkk..', '...kttttttttk...',
      '...kwttkkttwk...', '...kwttkkttwk...', '...kwttkkttwk...', '...kwttkkttwk...',
      '...kwttkkttwk...', '...kwttkkttwk...', '...kwTTkkTTwk...', '...kwTTkkTTwk...',
      '...kzzzkkzzzk...', '...kzzzkkzzzk...', '..kzzzzkkzzzzk..', '..krrrrkkrrrrk..', '..kkkkkkkkkkkk..', '................'
    ],
    back: [
      '......k..k......', '.....khkkhk.....', '....khhhhhhk....', '...khhHhhHhhk...', '....khhhhhhk....',
      '....khhhhhhk....', '....khHhhHhk....', '....kHhhhhHk....', '.....kssssk.....', '.....kkTTkk.....',
      '..kkttttttttkk..', '.ktwttttttttwtk.', '.ktwttttttttwtk.', '.ktwttttttttwtk.', '.kswttttttttwsk.',
      '.kskkTTTTTTkksk.', '..kkttttttttkk..', '...kttttttttk...',
      '...kwttkkttwk...', '...kwttkkttwk...', '...kwttkkttwk...', '...kwttkkttwk...',
      '...kwttkkttwk...', '...kwttkkttwk...', '...kwTTkkTTwk...', '...kwTTkkTTwk...',
      '...kzzzkkzzzk...', '...kzzzkkzzzk...', '..kzzzzkkzzzzk..', '..krrrrkkrrrrk..', '..kkkkkkkkkkkk..', '................'
    ]
  },
  {
    id: 'warrior', name: { it: 'LA GUERRIERA', en: 'THE WARRIOR' },
    desc: { it: 'CAPPOTTO NERO E OCCHIALI SCURI', en: 'BLACK COAT, DARK GLASSES' },
    start: 'DP', arm: '#18181c', gun: '#2a2a2a', ball: '#18181c',
    pal: { k: '#08080a', y: '#f0d060', Y: '#c8a030', s: '#f0c8a0', S: '#c89878', g: '#3a6a4a', c: '#18181c',
      C: '#34343e', l: '#2a2a36', b: '#0c0c10' },
    front: [
      '................', '......kkkk......', '.....kyyyyk.....', '....kyyYyyyk....', '....kyYssyyk....',
      '...kyysssssyk...', '...kyggkkggyk...', '...kyssssssyk...', '...kyssSSssyk...', '...kyyksskyyk...',
      '..kkcccssccckk..', '.kcCcclkklccCck.', '.kcCcllllllcCck.', '.kcCcllllllcCck.', '.kcCckkkkkkcCck.',
      '.ksccllllllccsk.', '..kccllllllcck..', '..kccllkkllcck..',
      '..kccllkkllcck..', '..kccllkkllcck..', '..kccllkkllcck..', '..kccllkkllcck..',
      '..kccllkkllcck..', '..kccllkkllcck..', '..kccllkkllcck..', '..kCcllkkllcCk..',
      ...BOOTS
    ],
    back: [
      '................', '......kkkk......', '.....kyyyyk.....', '....kyyYyyyk....', '....kyyyyYyk....',
      '....kyYyyyyk....', '...kyyyyYyyyk...', '...kyyYyyyyyk...', '...kyyyyyyYyk...', '...kkyyyyyykk...',
      '..kkcyyYyycckk..', '.kcCcyyyyyccCck.', '.kcCccyYyyccCck.', '.kcCcccyycccCck.', '.kcCckkkkkkcCck.',
      '.ksccccccccccsk.', '..kccccccccccck.', '..kcccckkcccck..',
      '..kcccckkcccck..', '..kcccckkcccck..', '..kcccckkcccck..', '..kcccckkcccck..',
      '..kcccckkcccck..', '..kcccckkcccck..', '..kcccckkcccck..', '..kCCCCkkCCCCk..',
      ...BOOTS
    ]
  }
];

/* draws a sprite with its top-left corner at (x,y); g = {rect(color,x,y,w,h)} */
function drawSprite(g, ch, view, x, y, scale = 1) {
  const rows = ch[view];
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < 16; c++) {
      const col = ch.pal[row[c]];
      if (col) g.rect(col, x + c * scale, y + r * scale, scale, scale);
    }
  }
}

const api = { CHARS, drawSprite };
if (typeof module != 'undefined') module.exports = api; else root.Characters = api;
})(this);
