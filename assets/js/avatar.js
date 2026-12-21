/* 상상둥의 작업실 · 16비트 도트/픽셀 조합형 아바타 엔진
 * - 36×36 픽셀 그리드 + shape-rendering="crispEdges" 기반 SVG 렌더러.
 * - 4톤 셰이딩(어두운 윤곽선 #4a3228 · 그림자 · 기본색 · 하이라이트)으로 입체감을 살린다.
 * - window.AvatarSystem 으로 노출되어 채팅 위젯, /lounge/ 채팅·게시판, 프로필 모달이
 *   모두 같은 아바타 SVG/카탈로그를 사용한다.
 * - 아이템 ID·가격은 Supabase 서버 카탈로그(_blog_item_catalog)와 1:1로 맞춘다.
 */
(function (global) {
  'use strict';

  var W = 36;
  var H = 36;
  var OUTLINE = '#4a3228';

  var DEFAULT_AVATAR = {
    bg: 'bg-cream',
    body: 'body-peach',
    outfit: 'outfit-sweater',
    eyes: 'eyes-round',
    head: 'head-short',
    hair_color: 'brown',
    pet: 'pet-none'
  };

  var CATEGORIES = [
    { key: 'bg', label: '배경' },
    { key: 'body', label: '피부' },
    { key: 'outfit', label: '의상' },
    { key: 'eyes', label: '표정' },
    { key: 'head', label: '머리' },
    { key: 'hair_color', label: '머리색' },
    { key: 'pet', label: '펫/소품' },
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
      { id: 'bg-candy', name: '사탕', price: 90 },
      { id: 'bg-snow', name: '눈 내리는 겨울', price: 70 }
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
      { id: 'outfit-space', name: '우주복', price: 120 },
      { id: 'outfit-scarf', name: '주황 목도리', price: 60 },
      { id: 'outfit-cardigan', name: '가디건', price: 0, isNew: true },
      { id: 'outfit-ribbon', name: '리본 원피스', price: 0, isNew: true }
    ],
    eyes: [
      { id: 'eyes-smile', name: '웃는 눈', price: 0 },
      { id: 'eyes-round', name: '동그란 눈', price: 0 },
      { id: 'eyes-calm', name: '차분한 눈', price: 0 },
      { id: 'eyes-wink', name: '윙크', price: 40 },
      { id: 'eyes-star', name: '별 눈', price: 60 },
      { id: 'eyes-sunglasses', name: '선글라스', price: 70 },
      { id: 'eyes-lash', name: '속눈썹 눈', price: 0, isNew: true },
      { id: 'eyes-heart', name: '하트 눈', price: 50, isNew: true }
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
      { id: 'head-crown', name: '왕관', price: 150 },
      { id: 'head-explorer', name: '탐험가 모자', price: 60 },
      { id: 'head-santa', name: '산타 모자', price: 50 },
      { id: 'head-long', name: '긴 웨이브', price: 0, isNew: true },
      { id: 'head-ponytail', name: '포니테일', price: 0, isNew: true },
      { id: 'head-beret', name: '베레모', price: 60, isNew: true },
      { id: 'head-ribbon', name: '왕리본', price: 60, isNew: true }
    ],
    hair_color: [
      { id: 'brown', name: '밤색', price: 0 },
      { id: 'black', name: '검정', price: 0 },
      { id: 'blonde', name: '금발', price: 0 },
      { id: 'coral', name: '코랄', price: 0 },
      { id: 'ash', name: '애쉬', price: 0 },
      { id: 'mint', name: '민트', price: 0 }
    ],
    pet: [
      { id: 'pet-none', name: '없음', price: 0 },
      { id: 'pet-coffee', name: '따뜻한 커피', price: 50 },
      { id: 'pet-chick', name: '노란 병아리', price: 70 },
      { id: 'pet-slime', name: '픽셀 슬라임', price: 80 },
      { id: 'pet-cat', name: '치즈 고양이', price: 90 }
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

  /* ---------------- 팔레트 ---------------- */

  var SKIN = {
    'body-peach': { outline: OUTLINE, shadow: '#eeae86', base: '#ffd5b3', highlight: '#fff1e2' },
    'body-light': { outline: OUTLINE, shadow: '#edc6b0', base: '#ffe8d8', highlight: '#fffaf4' },
    'body-tan': { outline: OUTLINE, shadow: '#bf8c5f', base: '#e8bc92', highlight: '#f9dcbd' },
    'body-rose': { outline: OUTLINE, shadow: '#e69ea8', base: '#ffd0d5', highlight: '#ffeff1' },
    'body-caramel': { outline: OUTLINE, shadow: '#a87048', base: '#cf9667', highlight: '#e8ba8e' }
  };

  var HAIR = {
    brown: { outline: '#35200f', shadow: '#5b3a21', base: '#8b5a33', highlight: '#c08a56' },
    black: { outline: '#17141a', shadow: '#28252f', base: '#3f3c4a', highlight: '#74718a' },
    blonde: { outline: '#7a4f18', shadow: '#c08a2c', base: '#f0c552', highlight: '#fff0a0' },
    coral: { outline: '#7e2f1f', shadow: '#c75234', base: '#ff7f5e', highlight: '#ffc2aa' },
    ash: { outline: '#40404a', shadow: '#6c6d77', base: '#9a9ba5', highlight: '#cfd0da' },
    mint: { outline: '#256052', shadow: '#439b83', base: '#78d6ba', highlight: '#c9f7e8' }
  };

  var BG_FRAME = {
    'bg-cream': { main: '#e2c49c', dark: '#c79f69', light: '#efd7b3' },
    'bg-sky': { main: '#86b5db', dark: '#6a9ac4', light: '#eaf6ff' },
    'bg-mint': { main: '#86c6a5', dark: '#68a888', light: '#e3f8ee' },
    'bg-sunset': { main: '#fff1d6', dark: '#e29a86', light: '#fff8ea' },
    'bg-forest': { main: '#7cae88', dark: '#5e8f6b', light: '#e4f6de' },
    'bg-ocean': { main: '#64a3cc', dark: '#4884ae', light: '#e6f7ff' },
    'bg-starlight': { main: '#ffe9a3', dark: '#b89f5d', light: '#fff6cc' },
    'bg-candy': { main: '#f08fba', dark: '#cb6c96', light: '#ffe9f3' },
    'bg-snow': { main: '#7aa3ca', dark: '#5b86ae', light: '#f6fcff' }
  };

  /* ---------------- 픽셀 그리드 ---------------- */

  function Grid() { this.d = new Array(W * H); }
  Grid.prototype.set = function (x, y, c) {
    if (x >= 0 && x < W && y >= 0 && y < H && c) this.d[y * W + x] = c;
  };
  Grid.prototype.get = function (x, y) {
    if (x < 0 || x >= W || y < 0 || y >= H) return '';
    return this.d[y * W + x] || '';
  };
  Grid.prototype.rect = function (x, y, w, h, c) {
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c);
  };
  Grid.prototype.hline = function (y, x1, x2, c) {
    for (var x = x1; x <= x2; x++) this.set(x, y, c);
  };
  Grid.prototype.vline = function (x, y1, y2, c) {
    for (var y = y1; y <= y2; y++) this.set(x, y, c);
  };
  Grid.prototype.stamp = function (rows, ox, oy, pal) {
    for (var j = 0; j < rows.length; j++) {
      var row = rows[j];
      for (var i = 0; i < row.length; i++) {
        var ch = row.charAt(i);
        if (ch === '.' || ch === ' ') continue;
        var c = pal[ch];
        if (c) this.set(ox + i, oy + j, c);
      }
    }
  };
  Grid.prototype.over = function (other) {
    if (!other) return this;
    for (var i = 0; i < W * H; i++) if (other.d[i]) this.d[i] = other.d[i];
    return this;
  };
  Grid.prototype.outline = function (color) {
    color = color || OUTLINE;
    var src = this.d.slice();
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        if (src[y * W + x]) continue;
        var near = (x > 0 && src[y * W + x - 1]) ||
          (x < W - 1 && src[y * W + x + 1]) ||
          (y > 0 && src[(y - 1) * W + x]) ||
          (y < H - 1 && src[(y + 1) * W + x]);
        if (near) this.d[y * W + x] = color;
      }
    }
    return this;
  };
  Grid.prototype.toPaths = function () {
    var byColor = {};
    var order = [];
    for (var y = 0; y < H; y++) {
      var x = 0;
      while (x < W) {
        var c = this.d[y * W + x];
        if (!c) { x++; continue; }
        var x2 = x + 1;
        while (x2 < W && this.d[y * W + x2] === c) x2++;
        var seg = 'M' + x + ' ' + y + 'h' + (x2 - x) + 'v1h-' + (x2 - x) + 'z';
        if (!byColor[c]) { byColor[c] = []; order.push(c); }
        byColor[c].push(seg);
        x = x2;
      }
    }
    var out = '';
    for (var i = 0; i < order.length; i++) {
      var col = order[i];
      out += '<path fill="' + col + '" d="' + byColor[col].join('') + '"/>';
    }
    return out;
  };

  function newMask() {
    var m = new Array(W * H);
    for (var i = 0; i < m.length; i++) m[i] = false;
    return m;
  }
  function maskSet(m, x, y) {
    if (x >= 0 && x < W && y >= 0 && y < H) m[y * W + x] = true;
  }
  function maskRect(m, x, y, w, h) {
    for (var j = y; j < y + h; j++) for (var i = x; i < x + w; i++) maskSet(m, i, j);
  }
  function maskH(m, y, x1, x2) {
    for (var x = x1; x <= x2; x++) maskSet(m, x, y);
  }
  function solid(m, x, y) {
    return !!(x >= 0 && x < W && y >= 0 && y < H && m[y * W + x]);
  }

  /* 마스크 내부를 위쪽·왼쪽 빛 기준 4톤(그림자·기본·하이라이트)으로 칠한다. */
  function paintMask(g, m, tones, opts) {
    opts = opts || {};
    var sd = opts.shadowDepth == null ? 2 : opts.shadowDepth;
    var hd = opts.highlightDepth == null ? 2 : opts.highlightDepth;
    var ld = opts.leftDepth == null ? 1 : opts.leftDepth;
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        if (!solid(m, x, y)) continue;
        var shadow = false, i;
        for (i = 1; i <= sd; i++) if (!solid(m, x + i, y)) { shadow = true; break; }
        if (!shadow) for (i = 1; i <= sd; i++) if (!solid(m, x, y + i)) { shadow = true; break; }
        var light = false;
        if (!shadow) {
          for (i = 1; i <= hd; i++) if (!solid(m, x, y - i)) { light = true; break; }
          if (!light) for (i = 1; i <= ld; i++) if (!solid(m, x - i, y)) { light = true; break; }
        }
        g.set(x, y, shadow ? tones.shadow : (light ? tones.highlight : tones.base));
      }
    }
  }

  /* 기존 4톤 패밀리 픽셀을 다른 4톤 패밀리로 바꾼다(패턴·패널·무늬용). */
  function family(g, pred, src, dst) {
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        if (!pred(x, y)) continue;
        var c = g.get(x, y);
        if (c === src.shadow) g.set(x, y, dst.shadow);
        else if (c === src.highlight) g.set(x, y, dst.highlight);
        else if (c === src.base) g.set(x, y, dst.base);
      }
    }
  }

  function plus(g, cx, cy, c) {
    g.set(cx, cy, c);
    g.set(cx - 1, cy, c);
    g.set(cx + 1, cy, c);
    g.set(cx, cy - 1, c);
    g.set(cx, cy + 1, c);
  }

  function bands(g, list) {
    for (var i = 0; i < list.length; i++) {
      g.rect(0, list[i][0], W, list[i][1] - list[i][0] + 1, list[i][2]);
    }
  }

  /* ---------------- 배경 ---------------- */

  function drawFrame(g, fr) {
    g.hline(1, 1, 34, fr.main);
    g.hline(34, 1, 34, fr.main);
    g.vline(1, 1, 34, fr.main);
    g.vline(34, 1, 34, fr.main);
    var corners = [[1, 1], [33, 1], [1, 33], [33, 33]];
    for (var i = 0; i < corners.length; i++) {
      g.rect(corners[i][0], corners[i][1], 2, 2, fr.dark);
    }
    plus(g, 5, 5, fr.light);
    plus(g, 30, 5, fr.light);
    plus(g, 5, 30, fr.light);
    plus(g, 30, 30, fr.light);
  }

  function cloud(g, x, y, c, sh) {
    g.hline(y, x + 3, x + 5, c);
    g.hline(y + 1, x + 1, x + 7, c);
    g.hline(y + 2, x, x + 8, c);
    g.hline(y + 3, x + 1, x + 6, sh);
  }

  function pine(g, x, y) {
    var m = newMask();
    maskSet(m, x + 3, y);
    maskH(m, y + 1, x + 2, x + 4); maskH(m, y + 2, x + 2, x + 4);
    maskH(m, y + 3, x + 1, x + 5); maskH(m, y + 4, x + 1, x + 5);
    maskH(m, y + 5, x, x + 6); maskH(m, y + 6, x, x + 6);
    maskH(m, y + 7, x + 1, x + 5); maskH(m, y + 8, x, x + 6); maskH(m, y + 9, x, x + 6);
    var tg = new Grid();
    paintMask(tg, m, { base: '#4f9168', shadow: '#3b7453', highlight: '#7ab68e' }, { shadowDepth: 1, highlightDepth: 1 });
    g.over(tg);
    g.rect(x + 3, y + 10, 2, 3, '#7a5a3e');
  }

  function buildBg(id) {
    var g = new Grid();
    var x, y;
    if (id === 'bg-sky') {
      bands(g, [[0, 11, '#e3f4ff'], [12, 23, '#cfeaff'], [24, 35, '#b9dfff']]);
      cloud(g, 5, 6, '#ffffff', '#a9d3f2');
      cloud(g, 24, 21, '#ffffff', '#a9d3f2');
      cloud(g, 14, 29, '#f4fbff', '#a9d3f2');
    } else if (id === 'bg-mint') {
      bands(g, [[0, 11, '#e8f9ef'], [12, 23, '#d4f3e2'], [24, 35, '#bfe9d3']]);
      var flecks = [[6, 6], [29, 9], [8, 25], [27, 24], [17, 29], [32, 28]];
      for (var i = 0; i < flecks.length; i++) {
        g.set(flecks[i][0], flecks[i][1], '#9bd8b8');
        g.set(flecks[i][0] + 1, flecks[i][1], '#b3e5cc');
        g.set(flecks[i][0], flecks[i][1] + 1, '#8fd0af');
      }
    } else if (id === 'bg-sunset') {
      bands(g, [[0, 7, '#ffdda8'], [8, 15, '#ffbe8f'], [16, 23, '#f79986'], [24, 35, '#dd7a88']]);
      for (y = 2; y <= 12; y++) {
        for (x = 21; x <= 32; x++) {
          var ds = (x - 26.5) * (x - 26.5) + (y - 7) * (y - 7);
          if (ds <= 11) g.set(x, y, ds <= 5 ? '#fff6cc' : '#ffe28f');
        }
      }
      var glints = [[4, 27], [5, 27], [9, 29], [10, 29], [15, 27], [16, 27], [21, 30], [22, 30], [27, 28], [28, 28]];
      for (i = 0; i < glints.length; i++) g.set(glints[i][0], glints[i][1], '#ffd0a0');
    } else if (id === 'bg-forest') {
      bands(g, [[0, 11, '#dcf3d5'], [12, 23, '#c6e8c8'], [24, 35, '#aedcb8']]);
      pine(g, 3, 17);
      pine(g, 27, 16);
      var bush = [[11, 30], [13, 31], [15, 30], [17, 31], [19, 30], [21, 31], [23, 30], [25, 31]];
      for (i = 0; i < bush.length; i++) g.set(bush[i][0], bush[i][1], '#7fb58f');
    } else if (id === 'bg-ocean') {
      bands(g, [[0, 9, '#d9f3ff'], [10, 21, '#b6e3f8'], [22, 35, '#94d3f0']]);
      for (y = 25; y <= 32; y += 3) {
        for (x = 0; x < W; x++) if ((x + y) % 6 < 3) g.set(x, y, '#e9f8ff');
      }
      var bub = [[6, 7], [29, 12], [8, 18], [27, 20]];
      for (i = 0; i < bub.length; i++) {
        g.rect(bub[i][0], bub[i][1], 2, 2, '#eaf8ff');
        g.set(bub[i][0], bub[i][1], '#ffffff');
      }
    } else if (id === 'bg-starlight') {
      bands(g, [[0, 17, '#2e3a6a'], [18, 35, '#1c2548']]);
      var stars = [[6, 6], [28, 10], [8, 25], [27, 28]];
      for (i = 0; i < stars.length; i++) plus(g, stars[i][0], stars[i][1], '#ffe9a3');
      var dots = [[13, 4], [20, 6], [33, 16], [4, 15], [15, 28], [24, 22], [10, 31], [31, 30], [17, 15]];
      for (i = 0; i < dots.length; i++) g.set(dots[i][0], dots[i][1], '#fff3c4');
      for (y = 2; y <= 13; y++) {
        for (x = 22; x <= 33; x++) {
          var d1 = (x - 26.5) * (x - 26.5) + (y - 7) * (y - 7);
          var d2 = (x - 29) * (x - 29) + (y - 6) * (y - 6);
          if (d1 <= 15 && d2 > 10) g.set(x, y, '#ffeeb0');
        }
      }
    } else if (id === 'bg-candy') {
      bands(g, [[0, 11, '#ffe9f4'], [12, 23, '#ffd6ea'], [24, 35, '#ffc2df']]);
      for (y = 0; y < H; y++) {
        for (x = 0; x < W; x++) {
          var ca = (x + y) % 12;
          if (ca === 0) g.set(x, y, '#ffabcf');
          else if (ca === 6) g.set(x, y, '#ffd0e6');
        }
      }
      var candy = [[5, 5], [12, 8], [27, 6], [31, 13], [7, 17], [24, 19], [10, 25], [29, 25], [17, 29]];
      for (i = 0; i < candy.length; i++) g.rect(candy[i][0], candy[i][1], 2, 2, '#ffffff');
    } else if (id === 'bg-snow') {
      bands(g, [[0, 9, '#e2f1fd'], [10, 21, '#cbe4f8'], [22, 35, '#b3d5ef']]);
      for (x = 0; x < W; x++) {
        var top = 29 + ((x % 12) < 6 ? 0 : 1);
        for (y = top; y < H; y++) {
          g.set(x, y, y === top ? '#dbeaf7' : (y === top + 1 ? '#ffffff' : '#f6fbff'));
        }
      }
      var flakes = [[5, 5], [10, 10], [16, 4], [22, 8], [29, 5], [7, 15], [13, 18], [25, 15], [31, 12], [17, 21], [6, 22], [30, 23]];
      for (i = 0; i < flakes.length; i++) {
        var fx = flakes[i][0], fy = flakes[i][1];
        if (i % 3 === 0) plus(g, fx, fy, '#ffffff');
        else if (i % 3 === 1) { g.set(fx, fy, '#ffffff'); g.set(fx + 1, fy, '#ffffff'); g.set(fx, fy + 1, '#ffffff'); }
        else g.set(fx, fy, '#ffffff');
      }
    } else {
      g.rect(0, 0, W, H, '#fff6e4');
      for (y = 0; y < H; y++) {
        for (x = 0; x < W; x++) if ((x + y) % 6 === 0) g.set(x, y, '#fcecd3');
      }
    }
    drawFrame(g, BG_FRAME[id] || BG_FRAME['bg-cream']);
    return g;
  }

  /* ---------------- 피부/얼굴 ---------------- */

  function buildBody(id) {
    var t = SKIN[id] || SKIN['body-peach'];
    var m = newMask();
    maskH(m, 8, 13, 22);
    maskH(m, 9, 11, 24);
    maskH(m, 10, 10, 25);
    for (var y = 11; y <= 21; y++) maskH(m, y, 9, 26);
    maskH(m, 22, 10, 25);
    maskH(m, 23, 11, 24);
    maskH(m, 24, 13, 22);
    maskRect(m, 7, 16, 2, 4);
    maskRect(m, 27, 16, 2, 4);
    maskRect(m, 15, 24, 6, 4);
    var g = new Grid();
    paintMask(g, m, t, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
    // 귀 안쪽 음영
    g.set(8, 17, t.shadow); g.set(8, 18, t.shadow);
    g.set(27, 17, t.shadow); g.set(27, 18, t.shadow);
    // 턱 아래 목 그림자
    g.hline(25, 15, 20, t.shadow);
    g.outline(t.outline);
    return g;
  }

  function buildEyes(id) {
    var g = new Grid();
    var dark = '#3b2b25';
    var white = '#ffffff';
    var mouth = '#a2563f';
    var blush = '#ff9a8f';
    var blush2 = '#ffb7ab';

    // 볼터치
    g.set(10, 19, blush); g.set(11, 19, blush); g.set(10, 18, blush2);
    g.set(25, 19, blush); g.set(24, 19, blush); g.set(25, 18, blush2);

    if (id === 'eyes-smile') {
      var smile = [[12, 16], [13, 15], [14, 16], [21, 16], [22, 15], [23, 16]];
      for (var i = 0; i < smile.length; i++) g.set(smile[i][0], smile[i][1], dark);
      g.set(16, 20, mouth); g.set(19, 20, mouth); g.set(17, 21, mouth); g.set(18, 21, mouth);
    } else if (id === 'eyes-calm') {
      g.hline(15, 12, 14, dark);
      g.hline(15, 21, 23, dark);
      g.set(13, 16, dark); g.set(22, 16, dark);
      g.set(13, 17, '#7a5a4c'); g.set(22, 17, '#7a5a4c');
      g.set(17, 21, mouth); g.set(18, 21, mouth);
    } else if (id === 'eyes-wink') {
      g.set(12, 16, dark); g.set(13, 15, dark); g.set(14, 16, dark);
      g.set(22, 15, white); g.set(23, 15, dark); g.set(22, 16, dark); g.set(23, 16, dark);
      g.set(16, 20, mouth); g.set(19, 20, mouth);
      g.set(17, 21, mouth); g.set(18, 21, mouth); g.set(17, 22, mouth); g.set(18, 22, mouth);
    } else if (id === 'eyes-star') {
      var gold = '#e0a020';
      var pale = '#ffe9a0';
      var sL = [[13, 15], [12, 16], [14, 16], [13, 17]];
      var sR = [[22, 15], [21, 16], [23, 16], [22, 17]];
      for (i = 0; i < sL.length; i++) { g.set(sL[i][0], sL[i][1], gold); g.set(sR[i][0], sR[i][1], gold); }
      g.set(13, 16, pale); g.set(22, 16, pale);
      g.set(16, 20, mouth); g.set(19, 20, mouth);
      g.set(17, 21, mouth); g.set(18, 21, mouth); g.set(17, 22, mouth); g.set(18, 22, mouth);
    } else if (id === 'eyes-sunglasses') {
      var frame = '#2b2420';
      g.hline(15, 10, 25, frame);
      g.rect(11, 16, 5, 2, frame);
      g.rect(20, 16, 5, 2, frame);
      g.hline(16, 16, 19, frame);
      g.set(9, 16, frame); g.set(26, 16, frame);
      g.set(12, 16, '#6a605a'); g.set(21, 16, '#6a605a');
      g.set(17, 21, mouth); g.set(18, 21, mouth);
    } else if (id === 'eyes-lash') {
      // 크고 또렷한 눈 + 위쪽 속눈썹 라인 + 날렵한 날개 속눈썹
      var lashDark = '#33231f';
      var lashPink = '#ff9ec2';
      var lashPink2 = '#ffc7de';
      var lashPinkD = '#f27ba8';
      // 핑크 볼터치 (양쪽 볼)
      g.rect(9, 18, 3, 1, lashPink2);
      g.rect(9, 19, 3, 1, lashPink);
      g.set(9, 17, lashPink2); g.set(10, 17, lashPink2);
      g.set(11, 18, lashPink); g.set(9, 20, lashPink2);
      g.rect(24, 18, 3, 1, lashPink2);
      g.rect(24, 19, 3, 1, lashPink);
      g.set(25, 17, lashPink2); g.set(26, 17, lashPink2);
      g.set(24, 18, lashPink); g.set(26, 20, lashPink2);
      g.set(10, 19, lashPinkD); g.set(25, 19, lashPinkD);
      // 왼쪽 눈 (y15-17)
      g.set(10, 14, lashDark); g.set(10, 15, lashDark); g.set(11, 14, lashDark);
      g.hline(15, 11, 14, lashDark);
      g.set(11, 16, '#ffffff'); g.set(12, 16, lashDark); g.set(13, 16, lashDark);
      g.set(11, 17, lashDark); g.set(12, 17, '#6b4a42'); g.set(13, 17, lashDark);
      // 오른쪽 눈 (좌우 대칭)
      g.set(25, 14, lashDark); g.set(25, 15, lashDark); g.set(24, 14, lashDark);
      g.hline(15, 21, 24, lashDark);
      g.set(24, 16, '#ffffff'); g.set(23, 16, lashDark); g.set(22, 16, lashDark);
      g.set(24, 17, lashDark); g.set(23, 17, '#6b4a42'); g.set(22, 17, lashDark);
      // 작고 귀여운 입
      g.set(16, 20, '#d98a8a'); g.set(19, 20, '#d98a8a');
      g.set(17, 21, '#d9646f'); g.set(18, 21, '#d9646f');
      g.set(17, 22, '#f2a0a0'); g.set(18, 22, '#f2a0a0');
    } else if (id === 'eyes-heart') {
      // 반짝이는 하트 포인트 눈빛 (y15-19)
      var hp = '#ff5f7e';
      var hpD = '#d13f5e';
      var hpH = '#ffd1dc';
      var hpBlush = '#ffa9c6';
      var hpBlush2 = '#ffd0e0';
      // 핑크 볼터치
      g.rect(9, 18, 2, 1, hpBlush2); g.rect(9, 19, 2, 1, hpBlush);
      g.rect(25, 18, 2, 1, hpBlush2); g.rect(25, 19, 2, 1, hpBlush);
      g.set(9, 20, hpBlush2); g.set(26, 20, hpBlush2);
      // 왼쪽 하트 (x11-15, y15-19)
      g.set(11, 15, hp); g.set(12, 15, hp); g.set(14, 15, hp); g.set(15, 15, hp);
      g.hline(16, 11, 15, hp);
      g.hline(17, 11, 15, hp);
      g.hline(18, 12, 14, hp);
      g.set(13, 19, hp);
      g.set(12, 16, '#ffffff'); g.set(13, 16, hpH);
      g.set(14, 17, hpD); g.set(15, 17, hpD); g.set(14, 18, hpD); g.set(13, 19, hpD);
      // 오른쪽 하트 (x20-24, y15-19, 좌우 대칭)
      g.set(20, 15, hp); g.set(21, 15, hp); g.set(23, 15, hp); g.set(24, 15, hp);
      g.hline(16, 20, 24, hp);
      g.hline(17, 20, 24, hp);
      g.hline(18, 21, 23, hp);
      g.set(22, 19, hp);
      g.set(23, 16, '#ffffff'); g.set(22, 16, hpH);
      g.set(21, 17, hpD); g.set(20, 17, hpD); g.set(21, 18, hpD); g.set(22, 19, hpD);
      // 귀여운 입
      g.set(16, 20, '#d98a8a'); g.set(19, 20, '#d98a8a');
      g.set(17, 21, '#d9646f'); g.set(18, 21, '#d9646f');
    } else {
      // eyes-round (기본)
      g.set(12, 15, white); g.set(13, 15, dark); g.set(12, 16, dark); g.set(13, 16, dark);
      g.set(22, 15, white); g.set(23, 15, dark); g.set(22, 16, dark); g.set(23, 16, dark);
      g.set(16, 20, mouth); g.set(19, 20, mouth); g.set(17, 21, mouth); g.set(18, 21, mouth);
    }
    return g;
  }

  /* ---------------- 의상 ---------------- */

  function torsoMask() {
    var m = newMask();
    maskH(m, 26, 12, 23);
    maskH(m, 27, 9, 26);
    maskH(m, 28, 7, 28);
    maskH(m, 29, 6, 29);
    maskH(m, 30, 5, 30);
    maskRect(m, 4, 31, 28, 5);
    return m;
  }

  function buildOutfitBack(id) {
    if (id === 'outfit-hoodie') {
      var m = newMask();
      maskH(m, 18, 8, 9); maskH(m, 18, 26, 27);
      for (var y = 19; y <= 24; y++) { maskH(m, y, 6, 8); maskH(m, y, 27, 29); }
      for (y = 25; y <= 27; y++) maskH(m, y, 5, 30);
      var g = new Grid();
      paintMask(g, m, { base: '#587899', shadow: '#415d7c', highlight: '#7597ba' }, { shadowDepth: 2, highlightDepth: 2 });
      g.outline(OUTLINE);
      return g;
    }
    if (id === 'outfit-space') {
      var g2 = new Grid();
      for (var py = 0; py < H; py++) {
        for (var px = 0; px < W; px++) {
          var d = Math.sqrt((px - 17.5) * (px - 17.5) + (py - 15.5) * (py - 15.5));
          if (d >= 11.4 && d < 12.8) g2.set(px, py, '#cfeaf8');
          else if (d >= 12.8 && d < 13.8) g2.set(px, py, '#8fbdd8');
        }
      }
      // 유리 돔 하이라이트
      g2.set(7, 8, '#ffffff'); g2.set(6, 9, '#ffffff'); g2.set(6, 10, '#ffffff'); g2.set(8, 7, '#ffffff');
      return g2;
    }
    return null;
  }

  function buildOutfitFront(id) {
    var g = new Grid();
    var m = torsoMask();
    var i, y, x;

    if (id === 'outfit-tee') {
      var t = { base: '#ef9b6d', shadow: '#cf7a4f', highlight: '#ffbd94' };
      paintMask(g, m, t, { shadowDepth: 2, highlightDepth: 2 });
      family(g, function (x, y) { return y === 26 && x >= 15 && x <= 20; }, t, { base: '#fff3e8', shadow: '#e3cdb8', highlight: '#ffffff' });
      family(g, function (x, y) { return y === 29 && (x === 9 || x === 10 || x === 25 || x === 26); }, t, { base: '#e08a5c', shadow: '#bf6a42', highlight: '#e99a70' });
      g.outline(OUTLINE);
      return g;
    }

    if (id === 'outfit-sweater') {
      var t2 = { base: '#7f9d78', shadow: '#5f7d5a', highlight: '#a6c19d' };
      paintMask(g, m, t2, { shadowDepth: 2, highlightDepth: 2 });
      // 세로 골(니트 결)
      for (x = 7; x <= 28; x += 3) {
        family(g, function (px, py) { return px === x && py >= 30 && py <= 35; }, t2, { base: '#70906a', shadow: '#56744f', highlight: '#93b08b' });
      }
      // 목도리처럼 접힌 카라
      family(g, function (x, y) { return y === 26 && x >= 14 && x <= 21; }, t2, { base: '#6b8a65', shadow: '#4f6d4b', highlight: '#90ad88' });
      family(g, function (x, y) { return y === 27 && (x === 14 || x === 15 || x === 20 || x === 21); }, t2, { base: '#6b8a65', shadow: '#4f6d4b', highlight: '#90ad88' });
      g.outline(OUTLINE);
      return g;
    }

    if (id === 'outfit-stripe') {
      var t3 = { base: '#fff6e6', shadow: '#e3d1b8', highlight: '#ffffff' };
      var st = { base: '#e07a5f', shadow: '#bf5a42', highlight: '#f29a80' };
      paintMask(g, m, t3, { shadowDepth: 2, highlightDepth: 2 });
      family(g, function (x, y) { return y === 29 || y === 30 || y === 33 || y === 34; }, t3, st);
      family(g, function (x, y) { return y === 26 && x >= 15 && x <= 20; }, t3, { base: '#efe2cc', shadow: '#d5c2a6', highlight: '#fffdf8' });
      g.outline(OUTLINE);
      return g;
    }

    if (id === 'outfit-suit') {
      var t4 = { base: '#3b3f4a', shadow: '#2a2e38', highlight: '#565c6c' };
      var sh = { base: '#f7f5f0', shadow: '#d2cfc8', highlight: '#ffffff' };
      var tie = { base: '#c24325', shadow: '#99311e', highlight: '#e06a4d' };
      paintMask(g, m, t4, { shadowDepth: 2, highlightDepth: 2 });
      // 흰 셔츠 V
      family(g, function (x, y) {
        if (y < 26 || y > 32) return false;
        var half = y <= 27 ? 3 : (y <= 29 ? 2 : 1);
        return Math.abs(x - 17.5) <= half;
      }, t4, sh);
      // 옷깃(라펠)
      family(g, function (x, y) {
        if (y < 27 || y > 31) return false;
        var k = y - 27;
        return x === 13 - k || x === 22 + k;
      }, t4, { base: '#2d313b', shadow: '#1f222a', highlight: '#444a58' });
      // 넥타이
      family(g, function (x, y) { return (y === 27 || y === 28) && (x === 17 || x === 18); }, sh, tie);
      family(g, function (x, y) { return y >= 29 && y <= 32 && (x === 17 || x === 18); }, sh, tie);
      g.outline(OUTLINE);
      return g;
    }

    if (id === 'outfit-hoodie') {
      var t5 = { base: '#6f8fb5', shadow: '#53749a', highlight: '#93b1d4' };
      paintMask(g, m, t5, { shadowDepth: 2, highlightDepth: 2 });
      // 목 안쪽 후드 그림자
      family(g, function (x, y) { return y === 26 && x >= 14 && x <= 21; }, t5, { base: '#48678a', shadow: '#3a5677', highlight: '#587a9e' });
      // 앞 포켓 라인
      family(g, function (x, y) { return (y === 31 && x >= 12 && x <= 23) || (y === 32 && (x === 12 || x === 23)) || (y === 33 && x >= 12 && x <= 23); }, t5, { base: '#5f80a6', shadow: '#46658a', highlight: '#7e9dc2' });
      // 끈
      family(g, function (x, y) { return y >= 28 && y <= 30 && (x === 14 || x === 21); }, t5, { base: '#f6f9fc', shadow: '#d5e0ec', highlight: '#ffffff' });
      g.outline(OUTLINE);
      return g;
    }

    if (id === 'outfit-sailor') {
      var t6 = { base: '#f8f4ea', shadow: '#dcd4c2', highlight: '#ffffff' };
      var navy = { base: '#2f4b7c', shadow: '#21365c', highlight: '#4a6ba3' };
      var red = { base: '#d9534f', shadow: '#b03c3a', highlight: '#f07a76' };
      paintMask(g, m, t6, { shadowDepth: 2, highlightDepth: 2 });
      // 세일러 카라
      family(g, function (x, y) {
        if (y === 26) return x >= 12 && x <= 23;
        if (y === 27) return (x >= 11 && x <= 16) || (x >= 19 && x <= 24);
        if (y === 28) return (x >= 11 && x <= 15) || (x >= 20 && x <= 24);
        if (y === 29) return (x >= 12 && x <= 15) || (x >= 20 && x <= 23);
        if (y === 30) return (x >= 13 && x <= 15) || (x >= 20 && x <= 22);
        return false;
      }, t6, navy);
      // 카라 흰 줄
      family(g, function (x, y) { return y === 29 && (x === 13 || x === 14 || x === 21 || x === 22); }, navy, t6);
      // 빨간 리본
      family(g, function (x, y) {
        return (y === 30 && (x === 16 || x === 17 || x === 18 || x === 19)) || (y === 31 && (x === 16 || x === 19)) || (y === 32 && (x === 15 || x === 20));
      }, t6, red);
      g.outline(OUTLINE);
      return g;
    }

    if (id === 'outfit-hanbok') {
      var t7 = { base: '#f3c6d3', shadow: '#d9a1b3', highlight: '#ffe4ec' };
      var whiteT = { base: '#fffaf2', shadow: '#e6dccb', highlight: '#ffffff' };
      var redT = { base: '#c94c5c', shadow: '#a13343', highlight: '#e37382' };
      paintMask(g, m, t7, { shadowDepth: 2, highlightDepth: 2 });
      // 저고리 고름(흰 깃)
      family(g, function (x, y) {
        if (y < 26 || y > 30) return false;
        return x === y - 11 || x === 46 - y;
      }, t7, whiteT);
      family(g, function (x, y) { return (y === 26 && (x === 15 || x === 16 || x === 19 || x === 20)); }, t7, whiteT);
      // 고름 리본
      family(g, function (x, y) {
        return (y === 30 && (x === 16 || x === 17 || x === 18 || x === 19)) || (y === 31 && (x === 16 || x === 19)) || (y === 32 && (x === 15 || x === 20)) || (y === 33 && (x === 15 || x === 20));
      }, t7, redT);
      g.outline(OUTLINE);
      return g;
    }

    if (id === 'outfit-space') {
      var t8 = { base: '#e9eef5', shadow: '#c0c9d8', highlight: '#ffffff' };
      var panel = { base: '#69b4e8', shadow: '#4a8fc4', highlight: '#9fd4f5' };
      paintMask(g, m, t8, { shadowDepth: 2, highlightDepth: 2 });
      // 어깨 포인트
      family(g, function (x, y) { return (y === 28 || y === 29) && ((x >= 7 && x <= 9) || (x >= 26 && x <= 28)); }, t8, { base: '#e07a5f', shadow: '#bf5a42', highlight: '#f29a80' });
      // 가슴 패널
      family(g, function (x, y) { return y >= 30 && y <= 33 && x >= 13 && x <= 22; }, t8, panel);
      // 버튼
      g.set(15, 31, '#ffffff'); g.set(17, 31, '#ffd45c'); g.set(19, 31, '#ffffff'); g.set(21, 31, '#ffd45c');
      g.set(15, 32, '#4a8fc4'); g.set(17, 32, '#4a8fc4'); g.set(19, 32, '#4a8fc4'); g.set(21, 32, '#4a8fc4');
      g.outline(OUTLINE);
      return g;
    }

    if (id === 'outfit-scarf') {
      var jt = { base: '#8b8f5c', shadow: '#6a6e42', highlight: '#a9ae78' };
      var inner = { base: '#efe3c8', shadow: '#cdbd9c', highlight: '#fff8e8' };
      paintMask(g, m, jt, { shadowDepth: 2, highlightDepth: 2 });
      // 재킷 앞 라펠 + 크림 셔츠
      family(g, function (x, y) {
        if (y < 27 || y > 34) return false;
        var half = 1 + (y - 27) * 0.45;
        return Math.abs(x - 17.5) <= half;
      }, jt, inner);
      family(g, function (x, y) {
        if (y < 27 || y > 33) return false;
        var k = y - 27;
        return x === 15 - k || x === 20 + k;
      }, jt, { base: '#757a4c', shadow: '#585c36', highlight: '#949968' });
      g.outline(OUTLINE);

      // 주황 목도리 (두툼한 랩 + 앞쪽 늘어진 꼬리)
      var sm = newMask();
      maskH(sm, 25, 11, 23);
      maskH(sm, 26, 9, 25);
      maskH(sm, 27, 9, 25);
      maskH(sm, 28, 10, 24);
      maskH(sm, 29, 12, 22);
      maskH(sm, 30, 13, 21);
      maskRect(sm, 14, 30, 5, 6);
      var sc = { base: '#e87e2c', shadow: '#b95a1a', highlight: '#f7a24f' };
      var sg = new Grid();
      paintMask(sg, sm, sc, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      // 접힌 주름
      family(sg, function (x, y) { return (y === 27 && x >= 12 && x <= 23) || (y === 29 && x >= 13 && x <= 21); }, sc, { base: '#cf6a20', shadow: '#a44e14', highlight: '#e08a3c' });
      // 꼬리 세로 주름
      family(sg, function (x, y) { return y >= 30 && y <= 34 && x === 17; }, sc, { base: '#d9732a', shadow: '#ac5317', highlight: '#e8913f' });
      // 술(프린지)
      for (x = 14; x <= 18; x++) sg.set(x, 35, (x % 2 === 0) ? '#b95a1a' : '#f7a24f');
      sg.outline(OUTLINE);
      g.over(sg);
      return g;
    }

    if (id === 'outfit-cardigan') {
      var cg = { base: '#ead8bf', shadow: '#c9b08e', highlight: '#fff4e2' };
      var blouse = { base: '#fffaf5', shadow: '#e5d9c9', highlight: '#ffffff' };
      var cbtn = { base: '#e07a5f', shadow: '#b85a42', highlight: '#f7a58f' };
      paintMask(g, m, cg, { shadowDepth: 2, highlightDepth: 2 });
      // V넥 안쪽의 칼라 블라우스
      family(g, function (x, y) {
        if (y === 26) return x >= 15 && x <= 20;
        if (y === 27) return x >= 15 && x <= 20;
        if (y === 28) return x >= 16 && x <= 19;
        if (y === 29) return x >= 17 && x <= 18;
        if (y === 30) return x >= 17 && x <= 18;
        return false;
      }, cg, blouse);
      // 칼라 블라우스의 뾰족한 깃 (V 바깥쪽)
      family(g, function (x, y) {
        if (y === 26) return (x === 13 || x === 14 || x === 21 || x === 22);
        if (y === 27) return (x === 13 || x === 14 || x === 21 || x === 22);
        if (y === 28) return (x === 14 || x === 15 || x === 20 || x === 21);
        return false;
      }, cg, blouse);
      // 깃 그림자 포인트
      g.set(14, 27, '#e5d9c9'); g.set(21, 27, '#e5d9c9');
      g.set(17, 27, '#e5d9c9'); g.set(18, 27, '#e5d9c9');
      // V넥 라인의 카디건 꽈배기 뜨기 결
      family(g, function (x, y) {
        if (y < 28 || y > 35) return false;
        return x === 18 || x === 19;
      }, cg, { base: '#e0c9ab', shadow: '#c0a683', highlight: '#f7e9d2' });
      // 니트 세로 골
      for (x = 8; x <= 27; x += 4) {
        family(g, function (px, py) { return px === x && py >= 31 && py <= 35; }, cg, { base: '#ddc8a8', shadow: '#bfa481', highlight: '#f5e6cf' });
      }
      // 단추 3개
      var cy2;
      for (cy2 = 30; cy2 <= 34; cy2 += 2) {
        family(g, function (x, y) { return y === cy2 && (x === 17 || x === 18); }, cg, cbtn);
        g.set(17, cy2, '#f7a58f'); g.set(18, cy2, '#c9664a');
      }
      // 포켓 라인
      family(g, function (x, y) {
        return (y === 32 && ((x >= 8 && x <= 11) || (x >= 24 && x <= 27))) ||
               (y === 33 && (x === 8 || x === 11 || x === 24 || x === 27));
      }, cg, { base: '#c2aa86', shadow: '#a98f6c', highlight: '#e0cbae' });
      g.outline(OUTLINE);
      return g;
    }

    if (id === 'outfit-ribbon') {
      var dres = { base: '#f4978e', shadow: '#d3706a', highlight: '#ffc4ba' };
      var collar = { base: '#fffaf4', shadow: '#e6d8c7', highlight: '#ffffff' };
      var bow = { base: '#e0504a', shadow: '#b03734', highlight: '#ff8b82' };
      var knot = { base: '#f06a62', shadow: '#c6453f', highlight: '#ffaea6' };
      var trim = { base: '#fff6ee', shadow: '#e0d2c0', highlight: '#ffffff' };
      paintMask(g, m, dres, { shadowDepth: 2, highlightDepth: 2 });
      // 귀여운 둥근 칼라 (피터팬 칼라)
      family(g, function (x, y) {
        if (y === 26) return x >= 13 && x <= 22;
        if (y === 27) return (x >= 11 && x <= 16) || (x >= 19 && x <= 24);
        if (y === 28) return (x >= 12 && x <= 16) || (x >= 19 && x <= 23);
        if (y === 29) return (x >= 14 && x <= 15) || (x >= 20 && x <= 21);
        return false;
      }, dres, collar);
      // 칼라 안쪽 그림자 라인
      g.set(15, 27, '#e6d8c7'); g.set(16, 27, '#e6d8c7'); g.set(19, 27, '#e6d8c7'); g.set(20, 27, '#e6d8c7');
      g.set(16, 28, '#e6d8c7'); g.set(19, 28, '#e6d8c7');
      // 가슴 리본 (나비 넥타이)
      family(g, function (x, y) {
        // 왼쪽 고리
        if (y === 29 && x >= 15 && x <= 16) return true;
        if ((y === 30 || y === 31) && x >= 13 && x <= 16) return true;
        if (y === 32 && x >= 15 && x <= 16) return true;
        // 오른쪽 고리
        if (y === 29 && x >= 19 && x <= 20) return true;
        if ((y === 30 || y === 31) && x >= 19 && x <= 22) return true;
        if (y === 32 && x >= 19 && x <= 20) return true;
        return false;
      }, dres, bow);
      family(g, function (x, y) {
        return (y === 29 || y === 30 || y === 31 || y === 32) && x >= 17 && x <= 18;
      }, dres, knot);
      // 리본 하이라이트 · 접힘선
      g.set(14, 30, '#ff8b82'); g.set(14, 31, '#ff8b82'); g.set(21, 30, '#ff8b82'); g.set(21, 31, '#ff8b82');
      g.set(16, 30, '#b03734'); g.set(16, 31, '#b03734'); g.set(19, 30, '#b03734'); g.set(19, 31, '#b03734');
      g.set(17, 30, '#ffaea6'); g.set(17, 31, '#f06a62');
      // 아래로 늘어진 리본 꼬리
      family(g, function (x, y) {
        if (y === 32 && (x === 16 || x === 19)) return true;
        return false;
      }, dres, bow);
      family(g, function (x, y) {
        return (y === 33 && (x === 16 || x === 19)) || (y === 34 && (x === 15 || x === 20));
      }, dres, bow);
      // 치마 밑단 흰 레이스
      family(g, function (x, y) { return y === 34 && x >= 4 && x <= 31; }, dres, trim);
      family(g, function (x, y) { return y === 35 && ((x + y) % 2 === 0); }, dres, trim);
      // 스커트 주름 포인트
      family(g, function (x, y) { return y >= 32 && y <= 33 && (x === 9 || x === 12 || x === 23 || x === 26); }, dres, { base: '#e8847c', shadow: '#c2605b', highlight: '#f8aca3' });
      g.outline(OUTLINE);
      return g;
    }

    // fallback
    var tf = { base: '#ef9b6d', shadow: '#cf7a4f', highlight: '#ffbd94' };
    paintMask(g, m, tf, { shadowDepth: 2, highlightDepth: 2 });
    g.outline(OUTLINE);
    return g;
  }

  /* ---------------- 머리/모자 ---------------- */

  function hairShortGrid(hc) {
    var m = newMask();
    maskH(m, 6, 14, 21);
    maskH(m, 7, 11, 24);
    maskH(m, 8, 9, 26);
    maskH(m, 9, 8, 27);
    maskH(m, 10, 8, 27);
    maskH(m, 11, 8, 27);
    maskH(m, 12, 8, 9); maskH(m, 12, 11, 12); maskH(m, 12, 15, 16); maskH(m, 12, 19, 20); maskH(m, 12, 23, 24); maskH(m, 12, 26, 27);
    maskH(m, 13, 8, 9); maskH(m, 13, 11, 12); maskH(m, 13, 23, 24); maskH(m, 13, 26, 27);
    maskH(m, 14, 8, 9); maskH(m, 14, 26, 27);
    var g = new Grid();
    paintMask(g, m, hc, { shadowDepth: 1, highlightDepth: 2, leftDepth: 1 });
    g.outline(hc.outline);
    return g;
  }

  function buildHeadBack(id, hc) {
    var g = new Grid();
    if (id === 'head-bob') {
      var m = newMask();
      maskH(m, 7, 12, 23);
      maskH(m, 8, 10, 25);
      maskH(m, 9, 8, 27);
      for (var y = 10; y <= 29; y++) maskH(m, y, 6, 29);
      maskH(m, 28, 7, 28);
      maskH(m, 29, 8, 27);
      maskH(m, 30, 10, 25);
      paintMask(g, m, hc, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      g.outline(hc.outline);
      return g;
    }
    if (id === 'head-bunny') {
      var mb = newMask();
      maskH(mb, 1, 13, 15); maskH(mb, 2, 12, 15);
      for (var y1 = 3; y1 <= 11; y1++) maskH(mb, y1, 11, 15);
      maskH(mb, 12, 11, 14);
      maskH(mb, 1, 20, 22); maskH(mb, 2, 20, 23);
      for (y1 = 3; y1 <= 11; y1++) maskH(mb, y1, 20, 24);
      maskH(mb, 12, 21, 24);
      var wt = { base: '#fffaf6', shadow: '#e3d3c8', highlight: '#ffffff' };
      paintMask(g, mb, wt, { shadowDepth: 2, highlightDepth: 1, leftDepth: 1 });
      family(g, function (x, y) { return y >= 3 && y <= 10 && ((x >= 13 && x <= 14) || (x >= 21 && x <= 22)); }, wt, { base: '#ffb6c6', shadow: '#f193a8', highlight: '#ffd3dc' });
      g.outline(OUTLINE);
      return g;
    }
    if (id === 'head-cat') {
      var mc = newMask();
      maskH(mc, 1, 11, 12); maskH(mc, 2, 10, 13); maskH(mc, 3, 10, 14); maskH(mc, 4, 9, 15);
      maskH(mc, 5, 9, 15); maskH(mc, 6, 8, 16); maskH(mc, 7, 8, 16); maskH(mc, 8, 8, 17); maskH(mc, 9, 8, 17);
      maskH(mc, 1, 23, 24); maskH(mc, 2, 22, 25); maskH(mc, 3, 21, 25); maskH(mc, 4, 20, 26);
      maskH(mc, 5, 20, 26); maskH(mc, 6, 19, 27); maskH(mc, 7, 19, 27); maskH(mc, 8, 18, 27); maskH(mc, 9, 18, 27);
      paintMask(g, mc, hc, { shadowDepth: 1, highlightDepth: 1, leftDepth: 1 });
      g.set(11, 3, '#ffb3c1'); g.set(11, 4, '#ffb3c1'); g.set(12, 4, '#ffb3c1'); g.set(12, 5, '#ffb3c1');
      g.set(24, 3, '#ffb3c1'); g.set(24, 4, '#ffb3c1'); g.set(23, 4, '#ffb3c1'); g.set(23, 5, '#ffb3c1');
      g.outline(hc.outline);
      return g;
    }
    if (id === 'head-long' || id === 'head-ribbon' || id === 'head-beret') {
      var ml = newMask();
      maskH(ml, 5, 14, 21);
      maskH(ml, 6, 11, 24);
      maskH(ml, 7, 9, 26);
      maskH(ml, 8, 7, 28);
      maskH(ml, 9, 6, 29);
      maskH(ml, 10, 5, 30);
      for (var yl = 11; yl <= 15; yl++) maskH(ml, yl, 5, 30);
      for (yl = 16; yl <= 25; yl++) maskH(ml, yl, 4, 31);
      maskH(ml, 26, 5, 30);
      maskH(ml, 27, 6, 29);
      paintMask(g, ml, hc, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      // 아래로 내려오는 웨이브 음영
      for (yl = 12; yl <= 24; yl += 4) {
        g.set(6, yl, hc.shadow); g.set(7, yl + 1, hc.shadow);
        g.set(29, yl, hc.shadow); g.set(28, yl + 1, hc.shadow);
      }
      g.outline(hc.outline);
      return g;
    }
    if (id === 'head-ponytail') {
      var mp = newMask();
      maskH(mp, 6, 14, 21);
      maskH(mp, 7, 11, 24);
      maskH(mp, 8, 9, 26);
      maskH(mp, 9, 8, 27);
      for (var yp = 10; yp <= 20; yp++) maskH(mp, yp, 8, 27);
      maskH(mp, 21, 8, 9); maskH(mp, 21, 26, 27);
      maskH(mp, 22, 8, 9); maskH(mp, 22, 26, 27);
      paintMask(g, mp, hc, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      g.outline(hc.outline);
      return g;
    }
    return null;
  }

  function buildHeadFront(id, hc) {
    if (id === 'head-none') return null;
    if (id === 'head-short') return hairShortGrid(hc);

    if (id === 'head-bob') {
      var m = newMask();
      maskH(m, 6, 14, 21);
      maskH(m, 7, 10, 25);
      maskH(m, 8, 8, 27);
      for (var y = 9; y <= 11; y++) maskH(m, y, 7, 28);
      maskH(m, 12, 7, 12); maskH(m, 12, 23, 28);
      maskH(m, 13, 7, 11); maskH(m, 13, 24, 28);
      maskH(m, 14, 8, 10); maskH(m, 14, 25, 27);
      maskH(m, 15, 8, 9); maskH(m, 15, 26, 27);
      // 어깨 위로 내려오는 앞머리 옆 가닥
      for (var y2 = 26; y2 <= 31; y2++) { maskH(m, y2, 6, 8); maskH(m, y2, 27, 29); }
      var g = new Grid();
      paintMask(g, m, hc, { shadowDepth: 1, highlightDepth: 2, leftDepth: 1 });
      g.outline(hc.outline);
      return g;
    }

    if (id === 'head-flower') {
      var gf = new Grid();
      gf.over(hairShortGrid(hc));
      var fg = new Grid();
      fg.stamp([
        '..p..',
        '.php.',
        'phcph',
        '.php.',
        '..p..'
      ], 9, 8, { p: '#ff8fa8', h: '#ffc2d0', c: '#ffd45c' });
      fg.outline(OUTLINE);
      gf.over(fg);
      return gf;
    }

    if (id === 'head-beanie') {
      var gb = new Grid();
      // 비니 아래 머리카락
      var fm = newMask();
      maskH(fm, 13, 10, 11); maskH(fm, 13, 14, 15); maskH(fm, 13, 17, 18); maskH(fm, 13, 20, 21); maskH(fm, 13, 24, 25);
      maskH(fm, 14, 10, 11); maskH(fm, 14, 24, 25);
      maskH(fm, 15, 10, 10); maskH(fm, 15, 25, 25);
      var hg = new Grid();
      paintMask(hg, fm, hc, { shadowDepth: 1, highlightDepth: 1 });
      hg.outline(hc.outline);
      gb.over(hg);
      // 돔
      var dm = newMask();
      maskH(dm, 4, 13, 22); maskH(dm, 5, 11, 24); maskH(dm, 6, 9, 26); maskH(dm, 7, 8, 27); maskH(dm, 8, 7, 28);
      maskH(dm, 9, 7, 28);
      var dt = { base: '#4f8273', shadow: '#376156', highlight: '#77a898' };
      var dg = new Grid();
      paintMask(dg, dm, dt, { shadowDepth: 2, highlightDepth: 2 });
      dg.outline(OUTLINE);
      gb.over(dg);
      // 접힌 밴드
      var bm = newMask();
      maskRect(bm, 6, 9, 24, 4);
      var bt = { base: '#3f7062', shadow: '#2d554b', highlight: '#5f9383' };
      var bg2 = new Grid();
      paintMask(bg2, bm, bt, { shadowDepth: 1, highlightDepth: 1 });
      for (var rx = 8; rx <= 28; rx += 3) bg2.vline(rx, 10, 12, '#24443c');
      bg2.outline(OUTLINE);
      gb.over(bg2);
      // 폼폼
      var pm = newMask();
      for (var py = 0; py <= 5; py++) {
        for (var px = 14; px <= 22; px++) {
          var dd = (px - 17.5) * (px - 17.5) + (py - 2.5) * (py - 2.5);
          if (dd <= 6.5) maskSet(pm, px, py);
        }
      }
      var pg = new Grid();
      paintMask(pg, pm, { base: '#f3c86b', shadow: '#cda044', highlight: '#ffe4a0' }, { shadowDepth: 1, highlightDepth: 1 });
      pg.outline(OUTLINE);
      gb.over(pg);
      return gb;
    }

    if (id === 'head-bunny') {
      return hairShortGrid(hc);
    }

    if (id === 'head-headset') {
      var gh = new Grid();
      gh.over(hairShortGrid(hc));
      // 밴드
      var bm2 = newMask();
      maskH(bm2, 4, 15, 20);
      maskH(bm2, 5, 13, 15); maskH(bm2, 5, 20, 22);
      maskH(bm2, 6, 11, 13); maskH(bm2, 6, 22, 24);
      maskH(bm2, 7, 9, 11); maskH(bm2, 7, 24, 26);
      maskH(bm2, 8, 8, 10); maskH(bm2, 8, 25, 27);
      for (var yb = 9; yb <= 12; yb++) { maskSet(bm2, 8, yb); maskSet(bm2, 9, yb); maskSet(bm2, 26, yb); maskSet(bm2, 27, yb); }
      var btg = { base: '#3a3f4a', shadow: '#262a33', highlight: '#5d6577' };
      var bgd = new Grid();
      paintMask(bgd, bm2, btg, { shadowDepth: 1, highlightDepth: 1 });
      bgd.outline(OUTLINE);
      gh.over(bgd);
      // 이어컵
      var ct = { base: '#4f6d8f', shadow: '#3a526f', highlight: '#7d9cc0' };
      var cm1 = newMask();
      maskRect(cm1, 4, 13, 6, 8);
      maskSet(cm1, 4, 13); maskSet(cm1, 9, 13); maskSet(cm1, 4, 20); maskSet(cm1, 9, 20);
      var cg1 = new Grid();
      paintMask(cg1, cm1, ct, { shadowDepth: 2, highlightDepth: 2 });
      cg1.outline(OUTLINE);
      gh.over(cg1);
      var cm2 = newMask();
      maskRect(cm2, 26, 13, 6, 8);
      maskSet(cm2, 26, 13); maskSet(cm2, 31, 13); maskSet(cm2, 26, 20); maskSet(cm2, 31, 20);
      var cg2 = new Grid();
      paintMask(cg2, cm2, ct, { shadowDepth: 2, highlightDepth: 2 });
      cg2.outline(OUTLINE);
      gh.over(cg2);
      // 마이크
      var mc = '#2b303b';
      var mic = [[30, 21], [29, 22], [28, 23], [27, 24], [26, 25], [25, 25], [24, 26], [23, 26], [22, 26], [22, 25], [23, 25], [24, 25]];
      for (var mi = 0; mi < mic.length; mi++) gh.set(mic[mi][0], mic[mi][1], mc);
      gh.set(29, 22, '#59616f'); gh.set(27, 24, '#59616f'); gh.set(23, 25, '#59616f');
      return gh;
    }

    if (id === 'head-cat') {
      return hairShortGrid(hc);
    }

    if (id === 'head-crown') {
      var gc = new Grid();
      gc.over(hairShortGrid(hc));
      var mcr = newMask();
      maskRect(mcr, 10, 8, 16, 3);
      maskH(mcr, 3, 10, 11); maskH(mcr, 4, 10, 12); maskH(mcr, 5, 10, 13); maskH(mcr, 6, 10, 13); maskH(mcr, 7, 10, 13);
      maskH(mcr, 1, 17, 18); maskH(mcr, 2, 16, 19); maskH(mcr, 3, 15, 20); maskH(mcr, 4, 15, 20); maskH(mcr, 5, 15, 20); maskH(mcr, 6, 15, 20); maskH(mcr, 7, 15, 20);
      maskH(mcr, 3, 24, 25); maskH(mcr, 4, 23, 25); maskH(mcr, 5, 22, 25); maskH(mcr, 6, 22, 25); maskH(mcr, 7, 22, 25);
      var cg = new Grid();
      paintMask(cg, mcr, { base: '#ffd45c', shadow: '#d49a1a', highlight: '#fff0a8' }, { shadowDepth: 1, highlightDepth: 1, leftDepth: 1 });
      cg.set(17, 8, '#e65353'); cg.set(18, 8, '#e65353');
      cg.set(12, 9, '#6bb5e8'); cg.set(23, 9, '#6bb8a0');
      cg.outline('#7a4a1c');
      gc.over(cg);
      return gc;
    }

    if (id === 'head-explorer') {
      var ge = new Grid();
      // 모자 아래 머리카락 (챙 아래로 삐져나오는 앞머리)
      var fm2 = newMask();
      maskH(fm2, 13, 9, 11); maskH(fm2, 13, 14, 16); maskH(fm2, 13, 19, 21); maskH(fm2, 13, 25, 27);
      maskH(fm2, 14, 9, 11); maskH(fm2, 14, 25, 27);
      var fg2 = new Grid();
      paintMask(fg2, fm2, hc, { shadowDepth: 1, highlightDepth: 0, leftDepth: 0 });
      fg2.set(10, 13, hc.highlight); fg2.set(20, 13, hc.highlight); fg2.set(26, 13, hc.highlight);
      fg2.outline(hc.outline);
      ge.over(fg2);
      // 모자 챙 + 크라운
      var hm = newMask();
      maskH(hm, 1, 12, 23); maskH(hm, 2, 10, 25); maskH(hm, 3, 9, 26);
      for (var hy = 4; hy <= 7; hy++) maskH(hm, hy, 8, 27);
      maskH(hm, 8, 7, 28);
      maskH(hm, 9, 4, 31); maskH(hm, 10, 3, 32); maskH(hm, 11, 4, 31);
      var ht = { base: '#c9a56d', shadow: '#a17c49', highlight: '#e6c78e' };
      var hg2 = new Grid();
      paintMask(hg2, hm, ht, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      // 챙 아랫면
      family(hg2, function (x, y) { return y === 11; }, ht, { base: '#a8834f', shadow: '#8c6a3d', highlight: '#b8935d' });
      // 모자 밴드
      family(hg2, function (x, y) { return y === 7 && x >= 8 && x <= 27; }, ht, { base: '#8a5f3c', shadow: '#6b4528', highlight: '#a97c52' });
      family(hg2, function (x, y) { return y === 8 && x >= 8 && x <= 24; }, ht, { base: '#7a5334', shadow: '#5e3c22', highlight: '#96704a' });
      // 버클
      hg2.set(20, 7, '#fff0a8'); hg2.set(21, 7, '#ffd45c'); hg2.set(20, 8, '#d49a1a'); hg2.set(21, 8, '#d49a1a');
      hg2.outline(OUTLINE);
      ge.over(hg2);
      // 깃털 (모자 밴드에 꽂혀 오른쪽 위로 뻗음)
      var fe = new Grid();
      var feather = [[24, 8], [24, 7], [25, 7], [25, 6], [25, 5], [26, 6], [26, 5], [26, 4], [27, 5], [27, 4], [27, 3], [28, 4], [28, 3], [28, 2], [29, 3], [29, 2], [29, 1], [30, 2], [30, 1], [31, 1], [31, 0]];
      for (var fi = 0; fi < feather.length; fi++) fe.set(feather[fi][0], feather[fi][1], '#f3e3c2');
      var fhi = [[25, 5], [26, 4], [27, 3], [28, 2]];
      for (fi = 0; fi < fhi.length; fi++) fe.set(fhi[fi][0], fhi[fi][1], '#fff8e8');
      var ftip = [[29, 1], [30, 1], [31, 1], [31, 0], [30, 2], [29, 2]];
      for (fi = 0; fi < ftip.length; fi++) fe.set(ftip[fi][0], ftip[fi][1], '#8a5f3c');
      var fquill = [[24, 8], [25, 7], [26, 5], [27, 4], [28, 3]];
      for (fi = 0; fi < fquill.length; fi++) fe.set(fquill[fi][0], fquill[fi][1], '#c9ad7c');
      fe.outline(OUTLINE);
      ge.over(fe);
      return ge;
    }

    if (id === 'head-santa') {
      var gs = new Grid();
      // 모자 아래 머리카락
      var fm3 = newMask();
      maskH(fm3, 12, 9, 10); maskH(fm3, 12, 13, 14); maskH(fm3, 12, 17, 18); maskH(fm3, 12, 21, 22); maskH(fm3, 12, 25, 26);
      maskH(fm3, 13, 9, 10); maskH(fm3, 13, 25, 26);
      var fg3 = new Grid();
      paintMask(fg3, fm3, hc, { shadowDepth: 1, highlightDepth: 1 });
      fg3.outline(hc.outline);
      gs.over(fg3);
      // 빨간 모자 콘
      var cm = newMask();
      maskH(cm, 1, 17, 20); maskH(cm, 2, 16, 23); maskH(cm, 3, 15, 25); maskH(cm, 4, 14, 26);
      maskH(cm, 5, 13, 26); maskH(cm, 6, 12, 27); maskH(cm, 7, 11, 27);
      maskH(cm, 8, 10, 28); maskH(cm, 9, 9, 28);
      var cg3 = new Grid();
      paintMask(cg3, cm, { base: '#d94a3d', shadow: '#a8332b', highlight: '#f27668' }, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      cg3.outline(OUTLINE);
      gs.over(cg3);
      var wt2 = { base: '#fffaf6', shadow: '#d9e1ea', highlight: '#ffffff' };
      // 폼폼
      var pm2 = newMask();
      for (var py2 = 1; py2 <= 6; py2++) {
        for (var px2 = 24; px2 <= 31; px2++) {
          var dd2 = (px2 - 27.5) * (px2 - 27.5) + (py2 - 3.5) * (py2 - 3.5);
          if (dd2 <= 7.5) maskSet(pm2, px2, py2);
        }
      }
      var pg2 = new Grid();
      paintMask(pg2, pm2, wt2, { shadowDepth: 1, highlightDepth: 1 });
      pg2.outline(OUTLINE);
      gs.over(pg2);
      // 흰 털 밴드
      var tb = newMask();
      maskH(tb, 10, 9, 26); maskH(tb, 11, 7, 28); maskH(tb, 12, 8, 27);
      maskSet(tb, 6, 11); maskSet(tb, 29, 11); maskSet(tb, 8, 13); maskSet(tb, 27, 13);
      var tbg = new Grid();
      paintMask(tbg, tb, wt2, { shadowDepth: 1, highlightDepth: 1 });
      tbg.outline(OUTLINE);
      gs.over(tbg);
      return gs;
    }

    if (id === 'head-long') {
      var glong = new Grid();
      var mlong = newMask();
      maskH(mlong, 5, 14, 21);
      maskH(mlong, 6, 11, 24);
      maskH(mlong, 7, 9, 26);
      maskH(mlong, 8, 8, 27);
      maskH(mlong, 9, 7, 28);
      maskH(mlong, 10, 6, 29);
      maskH(mlong, 11, 6, 29);
      // 가르마가 있는 커튼 앞머리
      maskH(mlong, 12, 6, 14); maskH(mlong, 12, 21, 29);
      maskH(mlong, 13, 6, 10); maskH(mlong, 13, 25, 29);
      // 어깨 아래까지 내려오는 풍성한 웨이브 옆머리
      var lockL = [[12, 6, 12], [13, 6, 10], [14, 6, 10], [15, 5, 9], [16, 5, 9], [17, 5, 10], [18, 5, 9], [19, 5, 9], [20, 6, 10], [21, 6, 10], [22, 5, 9], [23, 5, 9], [24, 5, 9], [25, 4, 9], [26, 4, 9], [27, 5, 10], [28, 5, 10], [29, 5, 10], [30, 5, 9], [31, 5, 9], [32, 6, 9], [33, 7, 8]];
      var li;
      for (li = 0; li < lockL.length; li++) {
        maskH(mlong, lockL[li][0], lockL[li][1], lockL[li][2]);
        maskH(mlong, lockL[li][0], 35 - lockL[li][2], 35 - lockL[li][1]);
      }
      paintMask(glong, mlong, hc, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      // 웨이브 결 (그림자 · 하이라이트)
      var lsh = [[7, 16], [8, 17], [8, 20], [7, 21], [7, 25], [8, 26], [8, 29], [7, 30]];
      for (li = 0; li < lsh.length; li++) {
        if (glong.get(lsh[li][0], lsh[li][1])) glong.set(lsh[li][0], lsh[li][1], hc.shadow);
        if (glong.get(35 - lsh[li][0], lsh[li][1])) glong.set(35 - lsh[li][0], lsh[li][1], hc.shadow);
      }
      var lhi = [[6, 15], [6, 22], [6, 28], [13, 9], [22, 9], [12, 7]];
      for (li = 0; li < lhi.length; li++) {
        var lc0 = glong.get(lhi[li][0], lhi[li][1]);
        if (lc0 && lc0 !== hc.shadow) glong.set(lhi[li][0], lhi[li][1], hc.highlight);
        var lc1 = glong.get(35 - lhi[li][0], lhi[li][1]);
        if (lc1 && lc1 !== hc.shadow) glong.set(35 - lhi[li][0], lhi[li][1], hc.highlight);
      }
      glong.outline(hc.outline);
      return glong;
    }

    if (id === 'head-ponytail') {
      var gpt = new Grid();
      var mpt = newMask();
      maskH(mpt, 6, 14, 21);
      maskH(mpt, 7, 11, 24);
      maskH(mpt, 8, 9, 26);
      maskH(mpt, 9, 8, 27);
      for (var yq = 10; yq <= 12; yq++) maskH(mpt, yq, 8, 27);
      // 깔끔한 일자 앞머리 (밑단 살짝 숨｜결)
      maskH(mpt, 13, 8, 10); maskH(mpt, 13, 16, 18); maskH(mpt, 13, 25, 27);
      maskH(mpt, 14, 8, 9); maskH(mpt, 14, 26, 27);
      maskH(mpt, 15, 8, 9); maskH(mpt, 15, 26, 27);
      paintMask(gpt, mpt, hc, { shadowDepth: 1, highlightDepth: 2, leftDepth: 1 });
      // 앞머리 결 하이라이트
      gpt.set(12, 10, hc.highlight); gpt.set(16, 10, hc.highlight); gpt.set(21, 10, hc.highlight); gpt.set(24, 10, hc.highlight);
      gpt.outline(hc.outline);
      // 오른쪽으로 묶어 내린 포니테일
      var gtail = new Grid();
      var mtail = newMask();
      var tailRows = [[10, 27, 29], [11, 28, 31], [12, 29, 32], [13, 29, 32], [14, 29, 32], [15, 29, 32], [16, 29, 32], [17, 29, 32], [18, 28, 32], [19, 28, 31], [20, 28, 31], [21, 28, 31], [22, 27, 31], [23, 27, 30], [24, 27, 30], [25, 27, 30], [26, 26, 29], [27, 26, 29], [28, 26, 28], [29, 26, 28], [30, 26, 27]];
      var ti;
      for (ti = 0; ti < tailRows.length; ti++) maskH(mtail, tailRows[ti][0], tailRows[ti][1], tailRows[ti][2]);
      paintMask(gtail, mtail, hc, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      var tw = [[30, 13], [30, 14], [29, 18], [29, 19], [29, 23], [28, 26], [28, 27]];
      for (ti = 0; ti < tw.length; ti++) { if (gtail.get(tw[ti][0], tw[ti][1])) gtail.set(tw[ti][0], tw[ti][1], hc.shadow); }
      var th = [[29, 12], [29, 13], [28, 16], [28, 17], [27, 21], [27, 22], [26, 27]];
      for (ti = 0; ti < th.length; ti++) { var tc0 = gtail.get(th[ti][0], th[ti][1]); if (tc0 && tc0 !== hc.shadow) gtail.set(th[ti][0], th[ti][1], hc.highlight); }
      gtail.outline(hc.outline);
      gpt.over(gtail);
      // 코랄 머리끈 (작은 나비 매듭)
      gpt.rect(26, 9, 4, 2, '#f26d5b');
      gpt.set(26, 8, '#ff9c8a'); gpt.set(27, 8, '#f26d5b'); gpt.set(28, 8, '#f26d5b'); gpt.set(29, 8, '#ff9c8a');
      gpt.set(26, 9, '#ff9c8a'); gpt.set(27, 9, '#ff9c8a');
      gpt.set(28, 10, '#c7493b'); gpt.set(29, 10, '#c7493b');
      gpt.set(25, 9, '#c7493b'); gpt.set(30, 9, '#c7493b');
      return gpt;
    }

    if (id === 'head-beret') {
      var gbr = new Grid();
      var mbr = newMask();
      maskH(mbr, 6, 12, 23);
      maskH(mbr, 7, 10, 25);
      maskH(mbr, 8, 8, 27);
      maskH(mbr, 9, 7, 28);
      maskH(mbr, 10, 6, 29);
      maskH(mbr, 11, 6, 29);
      maskH(mbr, 12, 7, 28);
      maskH(mbr, 13, 8, 10); maskH(mbr, 13, 25, 27);
      // 베레모 아래로 내려오는 긴 옆머리
      var lockB = [[11, 6, 9], [12, 6, 10], [13, 6, 10], [14, 6, 10], [15, 5, 9], [16, 5, 9], [17, 5, 9], [18, 5, 9], [19, 5, 9], [20, 6, 10], [21, 6, 10], [22, 5, 9], [23, 5, 9], [24, 5, 9], [25, 5, 9], [26, 5, 9], [27, 5, 9], [28, 5, 9], [29, 5, 9], [30, 6, 9], [31, 6, 8]];
      var bi;
      for (bi = 0; bi < lockB.length; bi++) {
        maskH(mbr, lockB[bi][0], lockB[bi][1], lockB[bi][2]);
        maskH(mbr, lockB[bi][0], 35 - lockB[bi][2], 35 - lockB[bi][1]);
      }
      paintMask(gbr, mbr, hc, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      gbr.outline(hc.outline);
      // 따뜻한 크림빛 베레모 크라운
      var berT = { base: '#f5e7cd', shadow: '#d9c19a', highlight: '#fffaf0' };
      var mber = newMask();
      maskH(mber, 3, 15, 22);
      maskH(mber, 4, 12, 24);
      maskH(mber, 5, 9, 26);
      maskH(mber, 6, 7, 28);
      maskH(mber, 7, 6, 30);
      maskH(mber, 8, 5, 31);
      maskH(mber, 9, 5, 31);
      maskH(mber, 10, 6, 30);
      var gber = new Grid();
      paintMask(gber, mber, berT, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      // 부드러운 주름 포인트
      gber.set(19, 8, '#e8d5b4'); gber.set(20, 8, '#e8d5b4'); gber.set(22, 9, '#d9c19a');
      gber.set(19, 4, '#fffaf0'); gber.set(13, 5, '#fffaf0'); gber.set(14, 5, '#fffaf0');
      gber.set(27, 7, '#d9c19a'); gber.set(28, 8, '#d9c19a');
      gber.outline(OUTLINE);
      gbr.over(gber);
      // 코랄 밴드
      var bandT = { base: '#f08a6c', shadow: '#c9664a', highlight: '#ffb7a0' };
      var mbnd = newMask();
      maskH(mbnd, 9, 6, 30);
      maskH(mbnd, 10, 7, 29);
      maskH(mbnd, 11, 8, 28);
      var gbnd = new Grid();
      paintMask(gbnd, mbnd, bandT, { shadowDepth: 1, highlightDepth: 1, leftDepth: 1 });
      gbnd.outline('#8a4030');
      gbr.over(gbnd);
      // 베레모 꼭지
      gbr.set(19, 2, '#c9a56d'); gbr.set(20, 2, '#e6c78e'); gbr.set(19, 3, '#a17c49'); gbr.set(20, 3, '#c9a56d');
      return gbr;
    }

    if (id === 'head-ribbon') {
      var grb = new Grid();
      var mrb = newMask();
      maskH(mrb, 5, 14, 21);
      maskH(mrb, 6, 11, 24);
      maskH(mrb, 7, 9, 26);
      maskH(mrb, 8, 8, 27);
      maskH(mrb, 9, 7, 28);
      maskH(mrb, 10, 6, 29);
      maskH(mrb, 11, 6, 29);
      maskH(mrb, 12, 6, 14); maskH(mrb, 12, 21, 29);
      maskH(mrb, 13, 6, 10); maskH(mrb, 13, 25, 29);
      // 긴 생머리 옆머리
      var lockR = [[12, 6, 12], [13, 6, 10], [14, 6, 10], [15, 6, 9], [16, 6, 9], [17, 6, 9], [18, 6, 9], [19, 6, 9], [20, 6, 9], [21, 6, 9], [22, 6, 9], [23, 6, 9], [24, 5, 9], [25, 5, 9], [26, 5, 9], [27, 5, 9], [28, 6, 9], [29, 6, 9], [30, 7, 9], [31, 7, 8]];
      var ri;
      for (ri = 0; ri < lockR.length; ri++) {
        maskH(mrb, lockR[ri][0], lockR[ri][1], lockR[ri][2]);
        maskH(mrb, lockR[ri][0], 35 - lockR[ri][2], 35 - lockR[ri][1]);
      }
      paintMask(grb, mrb, hc, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      var rh = [[7, 15], [7, 16], [7, 22], [7, 23], [7, 28], [8, 15], [8, 16]];
      for (ri = 0; ri < rh.length; ri++) {
        var rc0 = grb.get(rh[ri][0], rh[ri][1]);
        if (rc0 && rc0 !== hc.shadow) grb.set(rh[ri][0], rh[ri][1], hc.highlight);
        var rc1 = grb.get(35 - rh[ri][0], rh[ri][1]);
        if (rc1 && rc1 !== hc.shadow) grb.set(35 - rh[ri][0], rh[ri][1], hc.highlight);
      }
      grb.outline(hc.outline);
      // 코랄 머리띠 아치
      var mhb = newMask();
      maskH(mhb, 5, 14, 21);
      maskH(mhb, 6, 11, 13); maskH(mhb, 6, 22, 24);
      maskH(mhb, 7, 9, 10); maskH(mhb, 7, 25, 26);
      maskH(mhb, 8, 7, 8); maskH(mhb, 8, 27, 28);
      maskH(mhb, 9, 6, 7); maskH(mhb, 9, 28, 29);
      maskH(mhb, 10, 6, 7); maskH(mhb, 10, 28, 29);
      var ghb = new Grid();
      paintMask(ghb, mhb, { base: '#ff8a78', shadow: '#d15b47', highlight: '#ffc0b0' }, { shadowDepth: 1, highlightDepth: 1, leftDepth: 1 });
      ghb.outline('#8a3426');
      grb.over(ghb);
      // 왕리본 (코랄 나비 매듭)
      var rbT = { base: '#ff7f6e', shadow: '#d1543f', highlight: '#ffb9ab' };
      var mbowL = newMask();
      maskH(mbowL, 3, 12, 15); maskH(mbowL, 4, 10, 16); maskH(mbowL, 5, 10, 16); maskH(mbowL, 6, 10, 16); maskH(mbowL, 7, 11, 16); maskH(mbowL, 8, 13, 16);
      var mbowR = newMask();
      maskH(mbowR, 3, 20, 23); maskH(mbowR, 4, 19, 25); maskH(mbowR, 5, 19, 25); maskH(mbowR, 6, 19, 25); maskH(mbowR, 7, 19, 24); maskH(mbowR, 8, 19, 22);
      var gbowL = new Grid(); paintMask(gbowL, mbowL, rbT, { shadowDepth: 1, highlightDepth: 1, leftDepth: 1 }); gbowL.outline('#8a3426');
      var gbowR = new Grid(); paintMask(gbowR, mbowR, rbT, { shadowDepth: 1, highlightDepth: 1, leftDepth: 1 }); gbowR.outline('#8a3426');
      grb.over(gbowL); grb.over(gbowR);
      // 리본 접힘 주름
      grb.set(13, 5, '#d1543f'); grb.set(13, 6, '#d1543f'); grb.set(22, 5, '#d1543f'); grb.set(22, 6, '#d1543f');
      grb.set(12, 4, '#ffb9ab'); grb.set(21, 4, '#ffb9ab');
      // 가운데 매듭
      var mknot = newMask();
      maskH(mknot, 4, 16, 19); maskH(mknot, 5, 16, 19); maskH(mknot, 6, 16, 19); maskH(mknot, 7, 16, 19);
      var gknot = new Grid(); paintMask(gknot, mknot, { base: '#ff9a88', shadow: '#d1543f', highlight: '#ffd0c4' }, { shadowDepth: 1, highlightDepth: 1, leftDepth: 1 }); gknot.outline('#8a3426');
      grb.over(gknot);
      // 리본 꼬리
      grb.set(14, 9, '#ff7f6e'); grb.set(15, 9, '#e0604e'); grb.set(20, 9, '#e0604e'); grb.set(21, 9, '#ff7f6e');
      grb.set(14, 10, '#d1543f'); grb.set(21, 10, '#d1543f');
      return grb;
    }

    return hairShortGrid(hc);
  }

  /* ---------------- 펫 / 소품 ---------------- */

  function buildPet(id) {
    if (!id || id === 'pet-none') return null;
    var g = new Grid();
    var i;

    if (id === 'pet-coffee') {
      var steam = '#d8e7f2';
      var st = [[28, 18], [29, 17], [30, 18], [27, 19], [31, 19], [29, 20], [26, 20], [32, 20]];
      for (i = 0; i < st.length; i++) g.set(st[i][0], st[i][1], steam);
      // 뚜껑
      var lid = new Grid();
      var lm = newMask();
      maskH(lm, 21, 26, 32); maskH(lm, 22, 25, 33); maskSet(lm, 30, 20); maskSet(lm, 31, 20);
      paintMask(lid, lm, { base: '#8a5a3c', shadow: '#66402a', highlight: '#ab7a58' }, { shadowDepth: 1, highlightDepth: 1 });
      lid.outline(OUTLINE);
      g.over(lid);
      // 컵
      var cup = new Grid();
      var cm = newMask();
      maskH(cm, 23, 26, 32);
      for (var cy = 24; cy <= 29; cy++) maskH(cm, cy, 26, 32);
      maskH(cm, 30, 27, 31); maskH(cm, 31, 28, 30);
      var ct = { base: '#fff4e2', shadow: '#e2cdb0', highlight: '#ffffff' };
      paintMask(cup, cm, ct, { shadowDepth: 2, highlightDepth: 2 });
      // 주황 슬리브
      family(cup, function (x, y) { return y >= 26 && y <= 29 && x >= 26 && x <= 32; }, ct, { base: '#e07a2e', shadow: '#b85a1c', highlight: '#f5a14e' });
      // 작은 하트
      cup.set(29, 27, '#fff4e2'); cup.set(28, 28, '#fff4e2'); cup.set(30, 28, '#fff4e2'); cup.set(29, 29, '#fff4e2');
      cup.outline(OUTLINE);
      g.over(cup);
      return g;
    }

    if (id === 'pet-chick') {
      var m = newMask();
      maskSet(m, 30, 21); maskSet(m, 31, 21); maskSet(m, 32, 22);
      maskH(m, 22, 29, 31);
      maskH(m, 23, 28, 32);
      maskH(m, 24, 27, 33);
      for (var y = 25; y <= 29; y++) maskH(m, y, 27, 34);
      maskH(m, 30, 28, 33);
      maskH(m, 31, 29, 32);
      var t = { base: '#ffd94a', shadow: '#e3a92c', highlight: '#fff2a6' };
      var cg = new Grid();
      paintMask(cg, m, t, { shadowDepth: 2, highlightDepth: 2 });
      // 날개
      family(cg, function (x, y) { return y >= 26 && y <= 29 && x >= 32 && x <= 34; }, t, { base: '#f2bf3a', shadow: '#d99f26', highlight: '#ffe480' });
      // 눈 (2×2 + 반짝임)
      cg.set(30, 25, '#ffffff'); cg.set(31, 25, '#3b2b25'); cg.set(30, 26, '#3b2b25'); cg.set(31, 26, '#3b2b25');
      // 부리
      cg.set(25, 26, '#f08a2e'); cg.set(26, 26, '#f08a2e'); cg.set(25, 27, '#d9701e'); cg.set(26, 27, '#f08a2e');
      // 볼터치
      cg.set(30, 28, '#ff9a8f');
      cg.outline(OUTLINE);
      g.over(cg);
      // 발
      g.set(29, 32, '#f08a2e'); g.set(31, 32, '#f08a2e');
      return g;
    }

    if (id === 'pet-slime') {
      var sm = newMask();
      maskH(sm, 24, 29, 31);
      maskH(sm, 25, 27, 33);
      for (var y2 = 26; y2 <= 30; y2++) maskH(sm, y2, 26, 34);
      maskH(sm, 31, 27, 33);
      var st2 = { base: '#67d3a3', shadow: '#3d9e7a', highlight: '#c4f6e2' };
      var sg = new Grid();
      paintMask(sg, sm, st2, { shadowDepth: 2, highlightDepth: 2 });
      // 반짝이는 하이라이트
      sg.set(28, 26, '#e9fff4'); sg.set(29, 26, '#e9fff4'); sg.set(28, 27, '#e9fff4');
      // 눈
      sg.set(29, 28, '#26413a'); sg.set(29, 29, '#26413a');
      sg.set(32, 28, '#26413a'); sg.set(32, 29, '#26413a');
      sg.set(29, 28, '#3b2b25'); sg.set(32, 28, '#3b2b25');
      // 입
      sg.set(30, 30, '#26413a'); sg.set(31, 30, '#26413a');
      // 볼
      sg.set(27, 30, '#ff9fae'); sg.set(34, 30, '#ff9fae');
      sg.outline(OUTLINE);
      g.over(sg);
      return g;
    }

    if (id === 'pet-cat') {
      var cat = new Grid();
      // 몸통 (오른쪽 어깨에 앉음)
      var bm = newMask();
      maskH(bm, 27, 26, 32);
      for (var by = 28; by <= 31; by++) maskH(bm, by, 25, 33);
      maskH(bm, 32, 26, 32);
      // 머리
      maskH(bm, 19, 27, 31);
      maskH(bm, 20, 25, 33);
      for (var hy = 21; hy <= 24; hy++) maskH(bm, hy, 24, 34);
      maskH(bm, 25, 25, 33);
      maskH(bm, 26, 26, 32);
      // 귀
      maskSet(bm, 26, 17); maskSet(bm, 32, 17);
      maskH(bm, 18, 25, 27); maskH(bm, 18, 31, 33);
      maskH(bm, 19, 25, 28); maskH(bm, 19, 30, 33);
      // 꼬리
      maskSet(bm, 34, 27); maskSet(bm, 34, 28); maskSet(bm, 34, 29); maskSet(bm, 35, 26); maskSet(bm, 35, 27);
      var ct2 = { base: '#f2b35b', shadow: '#d18b3b', highlight: '#ffd58f' };
      paintMask(cat, bm, ct2, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      var wt3 = { base: '#fff8ea', shadow: '#e6d6c0', highlight: '#ffffff' };
      // 흰 주둥이
      family(cat, function (x, y) {
        if (y === 23) return x >= 27 && x <= 31;
        if (y === 24 || y === 25) return x >= 26 && x <= 32;
        if (y === 26) return x >= 27 && x <= 31;
        return false;
      }, ct2, wt3);
      // 흰 가슴 + 앞발
      family(cat, function (x, y) { return (y >= 27 && y <= 30 && x >= 28 && x <= 30); }, ct2, wt3);
      family(cat, function (x, y) { return y >= 31 && y <= 32 && ((x >= 26 && x <= 27) || (x >= 31 && x <= 32)); }, ct2, wt3);
      // 눈
      cat.set(26, 22, '#3b2b25'); cat.set(26, 23, '#3b2b25');
      cat.set(32, 22, '#3b2b25'); cat.set(32, 23, '#3b2b25');
      // 코 · 입
      cat.set(29, 24, '#e87b7b');
      cat.set(28, 25, '#7a5a4c'); cat.set(30, 25, '#7a5a4c');
      // 귀 안쪽
      cat.set(26, 18, '#ffa6b0'); cat.set(32, 18, '#ffa6b0');
      // 줄무늬
      var tabby = [[27, 20], [29, 20], [31, 20], [25, 21], [33, 21], [24, 23], [34, 23], [27, 27], [31, 27], [27, 29], [31, 29]];
      for (i = 0; i < tabby.length; i++) {
        if (cat.get(tabby[i][0], tabby[i][1]) === ct2.base || cat.get(tabby[i][0], tabby[i][1]) === ct2.highlight) cat.set(tabby[i][0], tabby[i][1], '#cf7f30');
      }
      cat.outline(OUTLINE);
      g.over(cat);
      return g;
    }

    return null;
  }

  /* ---------------- 조합 & 렌더 ---------------- */

  function buildAvatarGrid(c) {
    var g = new Grid();
    var hc = HAIR[c.hair_color] || HAIR.brown;
    g.over(buildBg(c.bg));
    g.over(buildOutfitBack(c.outfit));
    g.over(buildHeadBack(c.head, hc));
    g.over(buildBody(c.body));
    g.over(buildEyes(c.eyes));
    g.over(buildOutfitFront(c.outfit));
    g.over(buildHeadFront(c.head, hc));
    g.over(buildPet(c.pet));
    return g;
  }

  var svgCache = {};
  var svgCacheKeys = [];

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

  var ALIASES = {
    outfit: { 'outfit-knit': 'outfit-sweater' }
  };

  function normalize(config) {
    config = config && typeof config === 'object' ? config : {};
    var out = {};
    var keys = ['bg', 'body', 'outfit', 'eyes', 'head', 'hair_color', 'pet'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var id = config[k];
      if (typeof id === 'string' && ALIASES[k] && ALIASES[k][id]) id = ALIASES[k][id];
      out[k] = findItem(k, id) ? id : DEFAULT_AVATAR[k];
    }
    return out;
  }

  function svg(config, opts) {
    opts = opts || {};
    var c = normalize(config);
    var key = c.bg + '|' + c.body + '|' + c.outfit + '|' + c.eyes + '|' + c.head + '|' + c.hair_color + '|' + c.pet;
    var body = svgCache[key];
    if (!body) {
      var g = buildAvatarGrid(c);
      body = '<g shape-rendering="crispEdges">' + g.toPaths() + '</g>';
      if (svgCacheKeys.length > 500) {
        svgCache = {};
        svgCacheKeys = [];
      }
      svgCache[key] = body;
      svgCacheKeys.push(key);
    }
    var label = opts.label ? esc(opts.label) + '의 아바타' : '프로필 아바타';
    var cls = 'avatar-svg' + (opts.className ? ' ' + esc(opts.className) : '');
    return '<svg class="' + cls + '" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + label + '" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">' + body + '</svg>';
  }

  function mount(el, config, opts) {
    if (!el) return;
    el.innerHTML = svg(config, opts);
  }

  function guestAvatar() {
    return normalize(DEFAULT_AVATAR);
  }

  function itemPreviewConfig(baseConfig, category, itemId) {
    var cfg = normalize(baseConfig);
    if (category === 'bg' || category === 'body' || category === 'outfit' || category === 'eyes' || category === 'head' || category === 'hair_color' || category === 'pet') {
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

  /* 머리색 스와치용 4톤 정보 (모달 UI에서 색 견본을 그릴 때 사용) */
  function hairTones(id) {
    return HAIR[id] || HAIR.brown;
  }

  global.AvatarSystem = {
    DEFAULT_AVATAR: DEFAULT_AVATAR,
    CATEGORIES: CATEGORIES,
    ITEMS: ITEMS,
    HAIR: HAIR,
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
    bubbleClass: bubbleClass,
    hairTones: hairTones
  };
})(window);
