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
      { id: 'bg-snow', name: '눈 내리는 겨울', price: 70, isNew: true }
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
      { id: 'outfit-scarf', name: '주황 목도리', price: 60, isNew: true }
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
      { id: 'head-crown', name: '왕관', price: 150 },
      { id: 'head-explorer', name: '탐험가 모자', price: 60, isNew: true },
      { id: 'head-santa', name: '산타 모자', price: 50, isNew: true }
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
      { id: 'pet-coffee', name: '따뜻한 커피', price: 50, isNew: true },
      { id: 'pet-chick', name: '노란 병아리', price: 70, isNew: true },
      { id: 'pet-slime', name: '픽셀 슬라임', price: 80, isNew: true },
      { id: 'pet-cat', name: '치즈 고양이', price: 90, isNew: true }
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
      // 모자 아래 머리카락
      var fm2 = newMask();
      maskH(fm2, 12, 9, 10); maskH(fm2, 12, 13, 14); maskH(fm2, 12, 17, 18); maskH(fm2, 12, 21, 22); maskH(fm2, 12, 25, 26);
      maskH(fm2, 13, 9, 10); maskH(fm2, 13, 13, 14); maskH(fm2, 13, 21, 22); maskH(fm2, 13, 25, 26);
      maskH(fm2, 14, 9, 10); maskH(fm2, 14, 25, 26);
      var fg2 = new Grid();
      paintMask(fg2, fm2, hc, { shadowDepth: 1, highlightDepth: 1 });
      fg2.outline(hc.outline);
      ge.over(fg2);
      // 모자 챙 + 크라운
      var hm = newMask();
      maskH(hm, 2, 12, 23); maskH(hm, 3, 10, 25); maskH(hm, 4, 9, 26);
      for (var hy = 5; hy <= 8; hy++) maskH(hm, hy, 8, 27);
      maskH(hm, 9, 7, 28);
      maskH(hm, 10, 4, 31); maskH(hm, 11, 3, 32); maskH(hm, 12, 4, 31);
      var ht = { base: '#c9a56d', shadow: '#a17c49', highlight: '#e6c78e' };
      var hg2 = new Grid();
      paintMask(hg2, hm, ht, { shadowDepth: 2, highlightDepth: 2, leftDepth: 1 });
      // 챙 아랫면
      family(hg2, function (x, y) { return y === 12; }, ht, { base: '#a8834f', shadow: '#8c6a3d', highlight: '#b8935d' });
      // 모자 밴드
      family(hg2, function (x, y) { return y === 8 && x >= 8 && x <= 27; }, ht, { base: '#8a5f3c', shadow: '#6b4528', highlight: '#a97c52' });
      family(hg2, function (x, y) { return y === 9 && x >= 8 && x <= 24; }, ht, { base: '#7a5334', shadow: '#5e3c22', highlight: '#96704a' });
      // 버클
      hg2.set(20, 8, '#ffd45c'); hg2.set(21, 8, '#ffd45c'); hg2.set(20, 9, '#d49a1a'); hg2.set(21, 9, '#d49a1a');
      hg2.set(20, 8, '#fff0a8');
      hg2.outline(OUTLINE);
      ge.over(hg2);
      // 깃털 (모자 밴드에 꽂혀 오른쪽 위로 뻗음)
      var fe = new Grid();
      var feather = [[24, 9], [24, 8], [25, 8], [25, 7], [25, 6], [26, 7], [26, 6], [26, 5], [27, 6], [27, 5], [27, 4], [28, 5], [28, 4], [28, 3], [29, 4], [29, 3], [29, 2], [30, 3], [30, 2], [31, 2], [31, 1]];
      for (var fi = 0; fi < feather.length; fi++) fe.set(feather[fi][0], feather[fi][1], '#f3e3c2');
      var fhi = [[25, 6], [26, 5], [27, 4], [28, 3]];
      for (fi = 0; fi < fhi.length; fi++) fe.set(fhi[fi][0], fhi[fi][1], '#fff8e8');
      var ftip = [[29, 2], [30, 2], [31, 2], [31, 1], [30, 3], [29, 3]];
      for (fi = 0; fi < ftip.length; fi++) fe.set(ftip[fi][0], ftip[fi][1], '#8a5f3c');
      var fquill = [[24, 9], [25, 8], [26, 6], [27, 5], [28, 4]];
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
