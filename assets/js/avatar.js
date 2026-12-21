/* 상상둥의 작업실 · 조합형 SVG 아바타 엔진
 * - window.AvatarSystem 으로 노출되어 채팅 위젯, /lounge/ 채팅·게시판, 프로필 모달이
 *   모두 같은 아바타 SVG/카탈로그를 사용한다.
 * - 아이템 ID·가격은 Supabase 서버 카탈로그(_blog_item_catalog)와 1:1로 맞춘다.
 */
(function (global) {
  'use strict';

  var DEFAULT_AVATAR = {
    bg: 'bg-cream',
    body: 'body-peach',
    outfit: 'outfit-tee',
    eyes: 'eyes-smile',
    head: 'head-short'
  };

  var CATEGORIES = [
    { key: 'bg', label: '배경' },
    { key: 'body', label: '피부' },
    { key: 'outfit', label: '의상' },
    { key: 'eyes', label: '표정' },
    { key: 'head', label: '머리' },
    { key: 'name_color', label: '닉네임 색' },
    { key: 'bubble', label: '말풍선' }
  ];

  var ITEMS = {
    bg: [
      { id: 'bg-cream', name: '크림', price: 0 },
      { id: 'bg-sky', name: '하늘', price: 0 },
      { id: 'bg-mint', name: '민트', price: 0 },
      { id: 'bg-sunset', name: '노을', price: 60 },
      { id: 'bg-forest', name: '숲', price: 60 },
      { id: 'bg-ocean', name: '바다', price: 70 },
      { id: 'bg-starlight', name: '별빛', price: 80 },
      { id: 'bg-candy', name: '사탕', price: 90 }
    ],
    body: [
      { id: 'body-peach', name: '복숭아', price: 0 },
      { id: 'body-light', name: '밝은 살구', price: 0 },
      { id: 'body-tan', name: '햇살 탠', price: 0 },
      { id: 'body-rose', name: '장밋빛', price: 40 },
      { id: 'body-caramel', name: '카라멜', price: 50 }
    ],
    outfit: [
      { id: 'outfit-tee', name: '기본 티', price: 0 },
      { id: 'outfit-sweater', name: '니트', price: 0 },
      { id: 'outfit-stripe', name: '줄무늬', price: 0 },
      { id: 'outfit-suit', name: '정장', price: 70 },
      { id: 'outfit-hoodie', name: '후드', price: 80 },
      { id: 'outfit-sailor', name: '세일러', price: 80 },
      { id: 'outfit-hanbok', name: '한복', price: 100 },
      { id: 'outfit-space', name: '우주복', price: 120 }
    ],
    eyes: [
      { id: 'eyes-smile', name: '웃는 눈', price: 0 },
      { id: 'eyes-round', name: '동그란 눈', price: 0 },
      { id: 'eyes-calm', name: '차분한 눈', price: 0 },
      { id: 'eyes-wink', name: '윙크', price: 40 },
      { id: 'eyes-star', name: '별 눈', price: 60 },
      { id: 'eyes-sunglasses', name: '선글라스', price: 70 }
    ],
    head: [
      { id: 'head-none', name: '민머리', price: 0 },
      { id: 'head-short', name: '짧은 머리', price: 0 },
      { id: 'head-bob', name: '단발', price: 0 },
      { id: 'head-flower', name: '꽃 머리', price: 30 },
      { id: 'head-beanie', name: '비니', price: 50 },
      { id: 'head-bunny', name: '토끼 귀', price: 70 },
      { id: 'head-headset', name: '헤드셋', price: 80 },
      { id: 'head-cat', name: '고양이 귀', price: 90 },
      { id: 'head-crown', name: '왕관', price: 150 }
    ],
    name_color: [
      { id: 'default', name: '기본', price: 0 },
      { id: 'coral', name: '코랄', price: 30 },
      { id: 'forest', name: '숲초록', price: 30 },
      { id: 'ocean', name: '바다파랑', price: 40 },
      { id: 'violet', name: '보라', price: 40 }
    ],
    bubble: [
      { id: 'default', name: '기본', price: 0 },
      { id: 'sunny', name: '햇살', price: 40 },
      { id: 'cloud', name: '구름', price: 50 },
      { id: 'star', name: '별빛', price: 60 }
    ]
  };

  var SKIN = {
    'body-peach': { base: '#ffd9bd', shade: '#f0b792' },
    'body-light': { base: '#ffe9da', shade: '#f3c9b4' },
    'body-tan': { base: '#e6b98f', shade: '#cf9a6e' },
    'body-rose': { base: '#ffd0d5', shade: '#edaab3' },
    'body-caramel': { base: '#cf9667', shade: '#b57c4f' }
  };

  var seq = 0;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function findItem(category, id) {
    var list = ITEMS[category] || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function normalize(config) {
    config = config && typeof config === 'object' ? config : {};
    var out = {};
    ['bg', 'body', 'outfit', 'eyes', 'head'].forEach(function (key) {
      var id = config[key];
      out[key] = findItem(key, id) ? id : DEFAULT_AVATAR[key];
    });
    return out;
  }

  function star(cx, cy, r, fill, opacity) {
    var pts = [];
    for (var i = 0; i < 8; i++) {
      var ang = Math.PI / 4 * i - Math.PI / 2;
      var rr = i % 2 === 0 ? r : r * 0.42;
      pts.push((cx + Math.cos(ang) * rr).toFixed(1) + ',' + (cy + Math.sin(ang) * rr).toFixed(1));
    }
    return '<polygon points="' + pts.join(' ') + '" fill="' + fill + '"' + (opacity != null ? ' opacity="' + opacity + '"' : '') + '/>';
  }

  function renderBg(id, u) {
    var defs = '';
    var body = '';
    if (id === 'bg-cream') {
      defs = '<linearGradient id="' + u + '-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff8ec"/><stop offset="1" stop-color="#ffe8cd"/></linearGradient>';
      body = '<rect width="120" height="120" fill="url(#' + u + '-bg)"/>' +
        '<circle cx="22" cy="24" r="4" fill="#fff" opacity=".55"/><circle cx="97" cy="86" r="6" fill="#ffd7b0" opacity=".55"/>';
    } else if (id === 'bg-sky') {
      defs = '<linearGradient id="' + u + '-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3f3ff"/><stop offset="1" stop-color="#b9dfff"/></linearGradient>';
      body = '<rect width="120" height="120" fill="url(#' + u + '-bg)"/>' +
        '<g fill="#fff" opacity=".85"><ellipse cx="22" cy="28" rx="12" ry="6"/><ellipse cx="32" cy="24" rx="8" ry="5"/><ellipse cx="95" cy="86" rx="13" ry="6"/><ellipse cx="84" cy="82" rx="8" ry="4.5"/></g>';
    } else if (id === 'bg-mint') {
      defs = '<linearGradient id="' + u + '-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6f8ee"/><stop offset="1" stop-color="#c1ebd6"/></linearGradient>';
      body = '<rect width="120" height="120" fill="url(#' + u + '-bg)"/>' +
        '<g fill="#8fd3b0" opacity=".55"><ellipse cx="22" cy="30" rx="7" ry="3.5" transform="rotate(-30 22 30)"/><ellipse cx="98" cy="34" rx="7" ry="3.5" transform="rotate(25 98 34)"/><ellipse cx="96" cy="90" rx="8" ry="4" transform="rotate(-20 96 90)"/></g>';
    } else if (id === 'bg-sunset') {
      defs = '<linearGradient id="' + u + '-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdda8"/><stop offset="0.55" stop-color="#ffae8c"/><stop offset="1" stop-color="#e17b89"/></linearGradient>';
      body = '<rect width="120" height="120" fill="url(#' + u + '-bg)"/>' +
        '<circle cx="86" cy="32" r="14" fill="#fff2b8" opacity=".8"/>' +
        '<path d="M0 100 Q30 88 60 98 T120 94 L120 120 L0 120 Z" fill="#c65f78" opacity=".38"/>';
    } else if (id === 'bg-forest') {
      defs = '<linearGradient id="' + u + '-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9f2d4"/><stop offset="1" stop-color="#b3dfbd"/></linearGradient>';
      body = '<rect width="120" height="120" fill="url(#' + u + '-bg)"/>' +
        '<path d="M0 108 Q28 90 58 102 T120 96 L120 120 L0 120 Z" fill="#89bf95" opacity=".55"/>' +
        '<g fill="#4f8f67" opacity=".65"><path d="M18 84 L26 62 L34 84 Z"/><rect x="24" y="84" width="4" height="8"/><path d="M88 86 L96 64 L104 86 Z"/><rect x="94" y="86" width="4" height="8"/></g>';
    } else if (id === 'bg-ocean') {
      defs = '<linearGradient id="' + u + '-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8f2ff"/><stop offset="1" stop-color="#9fd9f3"/></linearGradient>';
      body = '<rect width="120" height="120" fill="url(#' + u + '-bg)"/>' +
        '<g fill="none" stroke="#fff" stroke-width="2" opacity=".65"><path d="M-5 92 Q10 84 25 92 T55 92 T85 92 T115 92"/><path d="M-5 104 Q10 96 25 104 T55 104 T85 104 T115 104"/></g>' +
        '<g fill="#fff" opacity=".55"><circle cx="24" cy="32" r="4"/><circle cx="33" cy="22" r="2.5"/><circle cx="98" cy="40" r="3"/></g>';
    } else if (id === 'bg-starlight') {
      defs = '<linearGradient id="' + u + '-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#313c6b"/><stop offset="1" stop-color="#1a2244"/></linearGradient>';
      body = '<rect width="120" height="120" fill="url(#' + u + '-bg)"/>' +
        star(20, 26, 4.5, '#ffe9a3', 0.95) + star(96, 22, 5, '#fff3c4', 0.95) +
        star(104, 66, 3.2, '#ffe9a3', 0.8) + star(18, 82, 3.4, '#fff', 0.75) +
        '<circle cx="34" cy="16" r="1.5" fill="#fff"/><circle cx="76" cy="16" r="1.2" fill="#fff"/><circle cx="94" cy="96" r="1.5" fill="#fff"/><circle cx="28" cy="56" r="1.2" fill="#fff"/>' +
        '<path d="M88 26 A12 12 0 1 0 100 42 A9.5 9.5 0 0 1 88 26 Z" fill="#ffeeb0" opacity=".9"/>';
    } else if (id === 'bg-candy') {
      defs = '<linearGradient id="' + u + '-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe5f2"/><stop offset="1" stop-color="#ffc4df"/></linearGradient>';
      body = '<rect width="120" height="120" fill="url(#' + u + '-bg)"/>' +
        '<g fill="#fff" opacity=".7"><circle cx="18" cy="24" r="5"/><circle cx="100" cy="28" r="6"/><circle cx="98" cy="90" r="4.5"/><circle cx="22" cy="92" r="4"/></g>' +
        '<g stroke="#ff9ac4" stroke-width="2" opacity=".55"><path d="M90 70 L110 82"/><path d="M6 62 L24 72"/></g>';
    } else {
      body = '<rect width="120" height="120" fill="#fff1df"/>';
    }
    return { defs: defs, body: body };
  }

  function skin(bodyId) {
    return SKIN[bodyId] || SKIN['body-peach'];
  }

  function renderOutfitBack(id, u) {
    if (id === 'outfit-hoodie') {
      return '<path d="M27 64 C25 35 41 17 60 17 C79 17 95 35 93 64 L88 82 L32 82 Z" fill="#587899"/>';
    }
    if (id === 'outfit-space') {
      return '<circle cx="60" cy="52" r="31" fill="rgba(214,240,255,.28)"/>';
    }
    return '';
  }

  function renderHeadBack(id, u) {
    if (id === 'head-bob') {
      return '<path d="M28 54 C25 28 41 15 60 15 C79 15 95 28 92 54 C92 70 89 80 84 84 L36 84 C31 80 28 70 28 54 Z" fill="#5b3b2d"/>';
    }
    if (id === 'head-bunny') {
      return '<g><ellipse cx="46" cy="18" rx="7" ry="13" transform="rotate(-12 46 18)" fill="#fff" stroke="#e6d6cc" stroke-width="1.5"/>' +
        '<ellipse cx="46" cy="19" rx="3.2" ry="8" transform="rotate(-12 46 19)" fill="#ffb6c6"/>' +
        '<ellipse cx="74" cy="18" rx="7" ry="13" transform="rotate(12 74 18)" fill="#fff" stroke="#e6d6cc" stroke-width="1.5"/>' +
        '<ellipse cx="74" cy="19" rx="3.2" ry="8" transform="rotate(12 74 19)" fill="#ffb6c6"/></g>';
    }
    if (id === 'head-cat') {
      return '<g><polygon points="36,28 40,8 54,21" fill="#3d312c"/><polygon points="41,22 43,13 49,20" fill="#ffb3c1"/>' +
        '<polygon points="84,28 80,8 66,21" fill="#3d312c"/><polygon points="79,22 77,13 71,20" fill="#ffb3c1"/></g>';
    }
    return '';
  }

  function renderBody(bodyId, u) {
    var c = skin(bodyId);
    return '<g>' +
      '<circle cx="34" cy="53" r="5" fill="' + c.base + '"/><circle cx="86" cy="53" r="5" fill="' + c.base + '"/>' +
      '<rect x="53" y="69" width="14" height="15" rx="5" fill="' + c.shade + '"/>' +
      '<ellipse cx="60" cy="50" rx="26" ry="24" fill="' + c.base + '"/>' +
      '<ellipse cx="60" cy="38" rx="18" ry="9" fill="#fff" opacity=".14"/>' +
      '</g>';
  }

  function renderOutfitFront(id, u, bodyId) {
    var torso = 'M23 120 C24 101 37 87 60 87 C83 87 96 101 97 120 Z';
    var s = '';
    if (id === 'outfit-tee') {
      s = '<path d="' + torso + '" fill="#f29b6b"/>' +
        '<path d="M49 88 Q60 97 71 88" fill="none" stroke="#fff3e8" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M33 108 L37 120 M87 108 L83 120" stroke="#d97f50" stroke-width="2" opacity=".55"/>';
    } else if (id === 'outfit-sweater') {
      s = '<path d="' + torso + '" fill="#7d9b76"/>' +
        '<path d="M48 89 Q60 96 72 89" fill="none" stroke="#64825e" stroke-width="3" stroke-linecap="round"/>' +
        '<g stroke="#6b8a65" stroke-width="1.4" opacity=".75"><path d="M34 100 L86 100"/><path d="M30 108 L90 108"/><path d="M28 115 L92 115"/></g>';
    } else if (id === 'outfit-stripe') {
      s = '<path d="' + torso + '" fill="#fff6e6"/>' +
        '<g clip-path="url(#' + u + '-torso)"><rect x="20" y="94" width="80" height="5" fill="#e07a5f"/><rect x="20" y="104" width="80" height="5" fill="#e07a5f"/><rect x="20" y="114" width="80" height="5" fill="#e07a5f"/></g>' +
        '<path d="M50 88 Q60 95 70 88" fill="none" stroke="#d8c3a5" stroke-width="2.5" stroke-linecap="round"/>';
    } else if (id === 'outfit-hoodie') {
      s = '<path d="' + torso + '" fill="#6f8fb5"/>' +
        '<path d="M47 89 Q60 98 73 89" fill="none" stroke="#587899" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M45 104 Q60 111 75 104" fill="none" stroke="#587899" stroke-width="2" stroke-linecap="round"/>' +
        '<g stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M55 91 L54 102"/><path d="M65 91 L66 102"/></g>';
    } else if (id === 'outfit-space') {
      s = '<path d="' + torso + '" fill="#e9eef5"/>' +
        '<path d="M39 94 L44 120 M81 94 L76 120" stroke="#b9c6d8" stroke-width="2" opacity=".7"/>' +
        '<rect x="45" y="101" width="30" height="15" rx="5" fill="#69b4e8"/>' +
        '<circle cx="52" cy="108.5" r="2.4" fill="#fff"/><circle cx="60" cy="108.5" r="2.4" fill="#ffd45c"/><circle cx="68" cy="108.5" r="2.4" fill="#fff"/>' +
        '<path d="M38 36 A31 31 0 0 0 43 76" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".65"/>';
    } else if (id === 'outfit-sailor') {
      s = '<path d="' + torso + '" fill="#f8f4ea"/>' +
        '<path d="M36 87 L60 104 L84 87 L77 86 L60 96 L43 86 Z" fill="#2f4b7c"/>' +
        '<path d="M60 95 L53 101 L56 107 L60 100 L64 107 L67 101 Z" fill="#d9534f"/>' +
        '<circle cx="60" cy="98" r="2.6" fill="#d9534f"/>';
    } else if (id === 'outfit-hanbok') {
      s = '<path d="' + torso + '" fill="#f2c6d3"/>' +
        '<path d="M48 87 L60 102 L72 87 L67 86 L60 96 L53 86 Z" fill="#fffaf2"/>' +
        '<path d="M60 96 C54 92 50 94 50 98 C54 98 57 100 60 102 C63 100 66 98 70 98 C70 94 66 92 60 96 Z" fill="#c94c5c"/>' +
        '<path d="M54 102 L50 114 M66 102 L70 114" stroke="#c94c5c" stroke-width="2" stroke-linecap="round"/>';
    } else if (id === 'outfit-suit') {
      s = '<path d="' + torso + '" fill="#3b3f4a"/>' +
        '<path d="M51 87 L60 104 L69 87 Z" fill="#fff"/>' +
        '<path d="M57 90 L63 90 L62 104 L60 108 L58 104 Z" fill="#c24325"/>' +
        '<path d="M51 87 L46 112 L53 100 Z M69 87 L74 112 L67 100 Z" fill="#2d313b"/>';
    } else {
      s = '<path d="' + torso + '" fill="#f29b6b"/>';
    }
    return s;
  }

  function renderEyes(id, u) {
    var mouth = '<path d="M55 63 Q60 67 65 63" fill="none" stroke="#8a4b3c" stroke-width="2" stroke-linecap="round"/>';
    var cheeks = '<ellipse cx="42" cy="59" rx="4.5" ry="2.5" fill="#ff9a8f" opacity=".42"/><ellipse cx="78" cy="59" rx="4.5" ry="2.5" fill="#ff9a8f" opacity=".42"/>';
    var eyes = '';
    if (id === 'eyes-round') {
      eyes = '<circle cx="50" cy="52" r="4" fill="#3b2b25"/><circle cx="51.2" cy="50.8" r="1.3" fill="#fff"/>' +
        '<circle cx="70" cy="52" r="4" fill="#3b2b25"/><circle cx="71.2" cy="50.8" r="1.3" fill="#fff"/>';
    } else if (id === 'eyes-calm') {
      eyes = '<circle cx="50" cy="53" r="2.8" fill="#3b2b25"/><circle cx="70" cy="53" r="2.8" fill="#3b2b25"/>' +
        '<path d="M45 50 Q50 48 55 50 M65 50 Q70 48 75 50" fill="none" stroke="#3b2b25" stroke-width="1.8" stroke-linecap="round"/>';
      mouth = '<path d="M56 64 Q60 66 64 64" fill="none" stroke="#8a4b3c" stroke-width="2" stroke-linecap="round"/>';
    } else if (id === 'eyes-wink') {
      eyes = '<path d="M45 53 Q50 48 55 53" fill="none" stroke="#3b2b25" stroke-width="2.6" stroke-linecap="round"/>' +
        '<circle cx="70" cy="52" r="4" fill="#3b2b25"/><circle cx="71.2" cy="50.8" r="1.3" fill="#fff"/>';
      mouth = '<path d="M54 62 Q60 69 66 62" fill="none" stroke="#8a4b3c" stroke-width="2" stroke-linecap="round"/>';
    } else if (id === 'eyes-star') {
      eyes = star(50, 52, 5.5, '#d99a1a') + star(70, 52, 5.5, '#d99a1a') +
        '<circle cx="50" cy="52" r="1.5" fill="#fff8d6"/><circle cx="70" cy="52" r="1.5" fill="#fff8d6"/>';
      mouth = '<path d="M54 62 Q60 69 66 62" fill="none" stroke="#8a4b3c" stroke-width="2" stroke-linecap="round"/>';
    } else if (id === 'eyes-sunglasses') {
      eyes = '<g><path d="M41 51 L33 53 M79 51 L87 53" stroke="#2b2420" stroke-width="2.4" stroke-linecap="round"/>' +
        '<rect x="40" y="45" width="18" height="12" rx="5.5" fill="#2b2420"/>' +
        '<rect x="62" y="45" width="18" height="12" rx="5.5" fill="#2b2420"/>' +
        '<path d="M58 50 L62 50" stroke="#2b2420" stroke-width="2.6"/>' +
        '<path d="M44 47 L48 47 M66 47 L70 47" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".35"/></g>';
    } else {
      eyes = '<path d="M45 53 Q50 48 55 53 M65 53 Q70 48 75 53" fill="none" stroke="#3b2b25" stroke-width="2.6" stroke-linecap="round"/>';
    }
    return cheeks + eyes + mouth;
  }

  function hairCap(color) {
    return '<path d="M34 47 C33 28 45 19 60 19 C75 19 87 28 86 47 C83 38 78 34 71 33 C64 37 55 38 46 34 C40 38 36 42 34 47 Z" fill="' + color + '"/>' +
      '<path d="M48 24 C54 21 66 21 72 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".22"/>';
  }

  function renderHeadFront(id, u) {
    if (id === 'head-short') {
      return hairCap('#4a3428');
    }
    if (id === 'head-bob') {
      return '<path d="M31 44 C34 24 46 17 60 17 C74 17 86 24 89 44 C83 33 73 29 60 29 C47 29 37 33 31 44 Z" fill="#5b3b2d"/>' +
        '<path d="M31 44 C28 58 29 70 32 78 C35 69 35 55 36 46 Z M89 44 C92 58 91 70 88 78 C85 69 85 55 84 46 Z" fill="#5b3b2d"/>';
    }
    if (id === 'head-flower') {
      return hairCap('#6a4632') +
        '<g transform="translate(37 31)"><circle cx="0" cy="-5" r="4.2" fill="#ff9fb2"/><circle cx="5" cy="-1.5" r="4.2" fill="#ff9fb2"/><circle cx="3" cy="4.5" r="4.2" fill="#ff9fb2"/><circle cx="-3" cy="4.5" r="4.2" fill="#ff9fb2"/><circle cx="-5" cy="-1.5" r="4.2" fill="#ff9fb2"/><circle cx="0" cy="0" r="3.2" fill="#ffd45c"/></g>';
    }
    if (id === 'head-beanie') {
      return '<path d="M32 42 C32 20 46 12 60 12 C74 12 88 20 88 42 L88 46 L32 46 Z" fill="#4c7a6b"/>' +
        '<rect x="30" y="40" width="60" height="10" rx="5" fill="#3c6357"/>' +
        '<circle cx="60" cy="10" r="5.5" fill="#f3c86b"/>' +
        '<g stroke="#3c6357" stroke-width="1.3" opacity=".65"><path d="M44 20 L42 40"/><path d="M52 16 L51 40"/><path d="M60 14 L60 40"/><path d="M68 16 L69 40"/><path d="M76 20 L78 40"/></g>';
    }
    if (id === 'head-bunny') {
      return hairCap('#6d4c3d');
    }
    if (id === 'head-headset') {
      return hairCap('#4a3428') +
        '<path d="M32 44 C32 17 88 17 88 44" fill="none" stroke="#3a3f4a" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="24" y="41" width="11" height="19" rx="5.5" fill="#4f6d8f" stroke="#3a3f4a" stroke-width="1.5"/>' +
        '<rect x="85" y="41" width="11" height="19" rx="5.5" fill="#4f6d8f" stroke="#3a3f4a" stroke-width="1.5"/>' +
        '<path d="M88 59 C88 69 81 73 73 71" fill="none" stroke="#3a3f4a" stroke-width="2.8" stroke-linecap="round"/>' +
        '<circle cx="72" cy="71" r="3" fill="#3a3f4a"/>';
    }
    if (id === 'head-cat') {
      return hairCap('#3d312c');
    }
    if (id === 'head-crown') {
      return hairCap('#4a3428') +
        '<path d="M39 31 L36 10 L48 20 L60 5 L72 20 L84 10 L81 31 Z" fill="#ffd45c" stroke="#d49a1a" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<rect x="39" y="29" width="42" height="5" rx="2.5" fill="#e8ae2c"/>' +
        '<circle cx="60" cy="17" r="3" fill="#e65353"/><circle cx="46" cy="24" r="2.2" fill="#6bb5e8"/><circle cx="74" cy="24" r="2.2" fill="#6bb8a0"/>';
    }
    return '';
  }

  function svg(config, opts) {
    opts = opts || {};
    var c = normalize(config);
    var u = 'av' + (++seq);
    var bg = renderBg(c.bg, u);
    var label = opts.label ? esc(opts.label) + '의 아바타' : '프로필 아바타';
    var cls = 'avatar-svg' + (opts.className ? ' ' + esc(opts.className) : '');
    return '<svg class="' + cls + '" viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="' + label + '" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' + bg.defs +
      '<clipPath id="' + u + '-clip"><circle cx="60" cy="60" r="58"/></clipPath>' +
      '<clipPath id="' + u + '-torso"><path d="M23 120 C24 101 37 87 60 87 C83 87 96 101 97 120 Z"/></clipPath>' +
      '</defs>' +
      '<g clip-path="url(#' + u + '-clip)">' +
      bg.body +
      renderOutfitBack(c.outfit, u) +
      renderHeadBack(c.head, u) +
      renderBody(c.body, u) +
      renderEyes(c.eyes, u) +
      renderOutfitFront(c.outfit, u, c.body) +
      renderHeadFront(c.head, u) +
      '<circle cx="60" cy="60" r="57.2" fill="none" stroke="rgba(96,70,45,.16)" stroke-width="1.6"/>' +
      '</g>' +
      '</svg>';
  }

  function mount(el, config, opts) {
    if (!el) return;
    el.innerHTML = svg(config, opts);
  }

  function guestAvatar() {
    return {
      bg: DEFAULT_AVATAR.bg,
      body: DEFAULT_AVATAR.body,
      outfit: DEFAULT_AVATAR.outfit,
      eyes: DEFAULT_AVATAR.eyes,
      head: DEFAULT_AVATAR.head
    };
  }

  function itemPreviewConfig(baseConfig, category, itemId) {
    var cfg = normalize(baseConfig);
    if (category === 'bg' || category === 'body' || category === 'outfit' || category === 'eyes' || category === 'head') {
      cfg[category] = itemId;
    }
    return cfg;
  }

  function nameColorClass(id) {
    if (!id || id === 'default') return '';
    return 'nc-' + id;
  }

  function bubbleClass(id) {
    if (!id || id === 'default') return '';
    return 'bubble-' + id;
  }

  global.AvatarSystem = {
    DEFAULT_AVATAR: DEFAULT_AVATAR,
    CATEGORIES: CATEGORIES,
    ITEMS: ITEMS,
    normalize: normalize,
    guestAvatar: guestAvatar,
    svg: svg,
    mount: mount,
    findItem: findItem,
    price: function (category, id) {
      var it = findItem(category, id);
      return it ? it.price : null;
    },
    categoryLabel: function (key) {
      for (var i = 0; i < CATEGORIES.length; i++) {
        if (CATEGORIES[i].key === key) return CATEGORIES[i].label;
      }
      return key;
    },
    itemPreviewConfig: itemPreviewConfig,
    nameColorClass: nameColorClass,
    bubbleClass: bubbleClass
  };
})(window);
