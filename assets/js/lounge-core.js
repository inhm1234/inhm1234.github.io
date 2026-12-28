/* 상상둥의 작업실 · 쉼터 공용 모듈
 * - Supabase 설정, 랜덤 닉네임(localStorage), 실시간 채팅방(읽기·구독·접속자·보내기) 로직을
 *   /lounge/ 페이지(lounge.js)와 전 페이지 플로팅 위젯(chat-widget.js)이 함께 쓴다.
 * - 로그인 회원(AuthAvatar)이면 닉네임·아바타 스냅샷·닉네임 색·말풍선 스타일이 함께 저장된다.
 */
(function (global) {
  'use strict';

  var SUPABASE_URL = 'https://xdcsppaptcmgpvnzgoab.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_oMrSqUFX9UM1n4Ks-AhYKw_OvcZOfPs';
  var SUPABASE_SDK_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js';
  var NICK_KEY = 'lounge_nickname';
  var CHAT_TABLE = 'blog_chat_messages';
  var CHAT_CHANNEL = 'lounge-chat';
  var CHAT_LIMIT = 80;
  var CHAT_MAX = 500;
  var CHAT_COOLDOWN_MS = 2000;
  var CHAT_SELECT = 'id,nickname,message,created_at,user_id,avatar_snapshot,name_color,bubble_style';

  var NICK_WORDS = [
    '여행자', '산책냥', '구름빵', '느린달', '창가자리', '따뜻한차', '낮잠고양이', '산들바람',
    '하늘조각', '달빛산책', '소풍가방', '도토리', '해바라기', '반딧불', '민들레', '토닥토닥',
    '별헤는밤', '느긋한오후', '꽃잎편지', '고양이발'
  ];

  /* ---------- formatting / helpers ---------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function fmtTime(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var h = d.getHours();
    var ap = h < 12 ? '오전' : '오후';
    var hh = h % 12; if (hh === 0) hh = 12;
    return ap + ' ' + hh + ':' + pad(d.getMinutes());
  }

  function fmtDateTime(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + ' ' + fmtTime(iso);
  }

  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }

  /* 날짜 구분선용 — 기기 시간대 기준 하루 키(YYYY-MM-DD)와 표시 문구 */
  function dayKeyOfDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function dayKey(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return dayKeyOfDate(d);
  }

  function fmtDateLabel(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var base = d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
    var now = new Date();
    if (dayKeyOfDate(d) === dayKeyOfDate(now)) return base + ' · 오늘';
    var yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    if (dayKeyOfDate(d) === dayKeyOfDate(yest)) return base + ' · 어제';
    return base;
  }

  function errText(error) {
    var msg = error && error.message ? String(error.message) : '';
    if (!msg || /Failed to fetch|NetworkError|Load failed|fetch failed/i.test(msg)) {
      return '연결이 잠시 끊겼어요. 인터넷을 확인하고 다시 해 보세요.';
    }
    if (/blog_create_post|blog_delete_post|blog_create_comment|blog_delete_comment|blog_send_chat/.test(msg) && /function/i.test(msg)) {
      return '지금은 저장할 수 없어요. 잠시 뒤 다시 해 보세요.';
    }
    return msg;
  }

  function setMsg(node, text, isError) {
    if (!node) return;
    node.textContent = text || '';
    node.classList.toggle('is-error', !!isError);
    node.classList.toggle('is-ok', !!text && !isError);
  }

  /* Enter로 바로 보내되, 한글 조합 중 누른 Enter(isComposing / keyCode 229)는 무시 */
  function bindEnterSubmit(input, form) {
    if (!input || !form) return;
    input.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter') return;
      if (ev.isComposing || ev.keyCode === 229) return;
      ev.preventDefault();
      if (typeof form.requestSubmit === 'function') {
        form.requestSubmit();
      } else {
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      }
    });
  }

  function updateCounter(input, counter, max, showFrom) {
    if (!input || !counter) return;
    var len = input.value.length;
    if (len >= showFrom) {
      counter.textContent = len + '/' + max;
      counter.classList.add('is-visible');
      counter.classList.toggle('is-near', len >= max - 20);
    } else {
      counter.textContent = '';
      counter.classList.remove('is-visible', 'is-near');
    }
  }

  /* ---------- nickname (localStorage 공유) ---------- */
  function randomNickname() {
    var word = NICK_WORDS[Math.floor(Math.random() * NICK_WORDS.length)];
    var num = Math.floor(Math.random() * 90) + 10;
    return word + num;
  }

  function readNickname() {
    try { return (localStorage.getItem(NICK_KEY) || '').trim(); } catch (e) { return ''; }
  }

  function writeNickname(value) {
    var v = (value || '').trim();
    if (!v) return;
    try { localStorage.setItem(NICK_KEY, v); } catch (e) {}
  }

  function ensureNickname() {
    var nick = readNickname();
    if (!nick) {
      nick = randomNickname();
      writeNickname(nick);
    }
    return nick;
  }

  function authUser() {
    var A = global.AuthAvatar;
    return A && typeof A.getUser === 'function' ? A.getUser() : null;
  }

  function authToken() {
    var A = global.AuthAvatar;
    return A && typeof A.getToken === 'function' ? A.getToken() : '';
  }

  function displayNickname(guestNick) {
    var u = authUser();
    if (u && u.nickname) return u.nickname;
    return guestNick || readNickname();
  }

  function avatarHtml(row, label) {
    var AS = global.AvatarSystem;
    if (!AS) return '';
    var cfg = row && row.avatar_snapshot ? row.avatar_snapshot : AS.guestAvatar();
    return AS.svg(cfg, { label: label || (row && row.nickname) || '손님' });
  }

  /* ---------- online count text ---------- */
  function formatLoungeOnline(count, status) {
    if (status === 'error') return '다시 연결하는 중';
    if (count > 0) return '지금 ' + count + '명 접속 중';
    if (status === 'subscribed') return '연결됨';
    return '연결 중';
  }

  function formatWidgetOnline(count, status) {
    if (status === 'error') return '다시 연결 중';
    if (count > 0) return count + '명 접속';
    if (status === 'subscribed') return '연결됨';
    return '연결 중';
  }

  /* ---------- Supabase ---------- */
  function createDb() {
    if (global.supabase && typeof global.supabase.createClient === 'function') {
      return global.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return null;
  }

  /* SDK를 아직 안 불러온 페이지(위젯)에서 비동기로 불러온다. 성공·실패 모두 done()을 부른다. */
  function loadSupabase(done) {
    if (global.supabase && typeof global.supabase.createClient === 'function') {
      done();
      return;
    }
    var script = document.getElementById('lounge-supabase-sdk');
    if (!script) {
      script = document.createElement('script');
      script.id = 'lounge-supabase-sdk';
      script.src = SUPABASE_SDK_URL;
      script.async = true;
      document.head.appendChild(script);
    }
    var called = false;
    function finish() {
      if (called) return;
      called = true;
      done();
    }
    script.addEventListener('load', finish);
    script.addEventListener('error', finish);
  }

  /* ---------- shared realtime chat room ---------- */
  function createChatRoom(options) {
    options = options || {};
    var db = options.db;
    var elements = options.elements || {};
    var log = elements.log || null;
    var form = elements.form || null;
    var input = elements.input || null;
    var send = elements.send || null;
    var count = elements.count || null;
    var msg = elements.msg || null;
    var online = elements.online || null;

    var getNick = typeof options.getNickname === 'function' ? options.getNickname : readNickname;
    var needNick = typeof options.ensureNickname === 'function'
      ? options.ensureNickname
      : function () { return ensureNickname().slice(0, 20); };
    var formatOnline = typeof options.formatOnline === 'function' ? options.formatOnline : formatLoungeOnline;
    var onNewMessage = typeof options.onNewMessage === 'function' ? options.onNewMessage : function () {};
    var onOnline = typeof options.onOnline === 'function' ? options.onOnline : function () {};
    var emptyText = options.emptyText || '아직 대화가 없어요. 먼저 한마디 건네 보세요.';

    var seen = {};
    var lastDateKey = null;
    var cooldownUntil = 0;
    var presenceChannel = null;
    var onlineCount = 0;
    var msgTimer = null;

    function myNick() {
      var u = authUser();
      if (u && u.nickname) return u.nickname;
      return getNick();
    }

    function isMineRow(row) {
      var u = authUser();
      if (u) return !!row && row.user_id === u.id;
      var me = getNick();
      return !!me && !!row && !row.user_id && row.nickname === me;
    }

    function scrollToBottom() {
      if (log) log.scrollTop = log.scrollHeight;
    }

    function refreshOwnMessages() {
      if (!log) return;
      var items = log.querySelectorAll('.chat-line');
      items.forEach(function (line) {
        var row = {
          user_id: line.dataset.userId || null,
          nickname: line.dataset.nickname || ''
        };
        var mine = isMineRow(row);
        line.classList.toggle('is-mine', mine);
        var item = line.querySelector('.chat-item');
        if (item) item.classList.toggle('is-mine', mine);
      });
    }

    function ensureEmpty() {
      if (log && !log.querySelector('.chat-line')) {
        var p = document.createElement('p');
        p.className = 'chat-empty';
        p.textContent = emptyText;
        log.appendChild(p);
      }
    }

    function addChatMessage(row, isNew) {
      if (!log || !row || !row.id || seen[row.id]) return false;
      seen[row.id] = true;
      var empty = log.querySelector('.chat-empty');
      if (empty) empty.remove();

      var nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 90;

      // 날짜가 바뀌는 자리에 구분선을 넣어 시각만 보여 순서가 뒤섞여 보이던 문제를 막는다.
      var dateKey = dayKey(row.created_at);
      if (dateKey && dateKey !== lastDateKey) {
        var sep = document.createElement('div');
        sep.className = 'chat-date-sep';
        sep.setAttribute('role', 'separator');
        sep.setAttribute('aria-label', fmtDateLabel(row.created_at));
        var sepText = document.createElement('span');
        sepText.textContent = fmtDateLabel(row.created_at);
        sep.appendChild(sepText);
        log.appendChild(sep);
        lastDateKey = dateKey;
      }

      var AS = global.AvatarSystem;
      var nick = row.nickname || '손님';
      var mine = isMineRow(row);
      var line = document.createElement('div');
      line.className = 'chat-line' + (mine ? ' is-mine' : '');
      line.dataset.id = row.id;
      line.dataset.nickname = nick;
      line.dataset.userId = row.user_id || '';

      var av = document.createElement('span');
      av.className = 'chat-avatar';
      if (AS) av.innerHTML = avatarHtml(row, nick);

      var item = document.createElement('div');
      var nameColor = row.name_color && row.name_color !== 'default' ? AS.nameColorClass(row.name_color) : '';
      var bubble = row.bubble_style && row.bubble_style !== 'default' ? AS.bubbleClass(row.bubble_style) : '';
      item.className = 'chat-item' + (mine ? ' is-mine' : '') + (nameColor ? ' ' + nameColor : '') + (bubble ? ' ' + bubble : '');
      item.dataset.id = row.id;
      item.dataset.nickname = nick;
      item.dataset.userId = row.user_id || '';

      var head = document.createElement('div');
      head.className = 'chat-item-head';
      var who = document.createElement('strong');
      who.textContent = nick;
      if (nameColor) who.className = nameColor;
      var time = document.createElement('time');
      time.dateTime = row.created_at || '';
      time.title = fmtDateTime(row.created_at);
      time.textContent = fmtTime(row.created_at);
      head.appendChild(who);
      head.appendChild(time);

      var body = document.createElement('p');
      body.textContent = row.message || '';

      item.appendChild(head);
      item.appendChild(body);
      line.appendChild(av);
      line.appendChild(item);
      log.appendChild(line);

      if (isNew) {
        // 새 메시지 말풍선·아바타가 가볍게 통통 튀는 CSS 바운스 (잠시 뒤 클래스 제거)
        line.classList.add('is-new');
        window.setTimeout(function () { line.classList.remove('is-new'); }, 950);
      }

      if (isNew || nearBottom) scrollToBottom();
      if (isNew) {
        try { onNewMessage(row, mine); } catch (e) {}
      }
      return true;
    }

    async function load() {
      var res = await db
        .from(CHAT_TABLE)
        .select(CHAT_SELECT)
        .order('created_at', { ascending: false })
        .limit(CHAT_LIMIT);
      if (res.error) {
        if (log) {
          log.innerHTML = '';
          var p = document.createElement('p');
          p.className = 'chat-empty';
          p.textContent = errText(res.error);
          log.appendChild(p);
        }
        return;
      }
      var rows = (res.data || []).slice().reverse();
      if (log) log.innerHTML = '';
      seen = {};
      lastDateKey = null;
      rows.forEach(function (r) { addChatMessage(r, false); });
      ensureEmpty();
      scrollToBottom();
    }

    function syncPresenceNick() {
      if (!presenceChannel) return;
      try {
        var p = presenceChannel.track({ nickname: (myNick() || '손님').slice(0, 20) });
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) {}
    }

    function renderOnline(status) {
      var text = formatOnline(onlineCount, status);
      if (online) online.textContent = text;
      try { onOnline(onlineCount, status, text); } catch (e) {}
    }

    function subscribe() {
      if (presenceChannel) return;
      var presenceKey = 'tab-' + Math.random().toString(36).slice(2, 10);
      presenceChannel = db.channel(CHAT_CHANNEL, {
        config: { presence: { key: presenceKey } }
      });

      presenceChannel
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: CHAT_TABLE }, function (payload) {
          if (payload && payload.new) addChatMessage(payload.new, true);
        })
        .on('presence', { event: 'sync' }, function () {
          var state = presenceChannel.presenceState();
          onlineCount = Object.keys(state).length;
          renderOnline('sync');
        })
        .subscribe(function (status) {
          if (status === 'SUBSCRIBED') {
            syncPresenceNick();
            renderOnline('subscribed');
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            renderOnline('error');
          }
        });
    }

    if (input && count) {
      input.addEventListener('input', function () {
        updateCounter(input, count, CHAT_MAX, 400);
      });
    }

    bindEnterSubmit(input, form);

    if (form) {
      form.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        setMsg(msg, '');
        if (msgTimer) { clearTimeout(msgTimer); msgTimer = null; }
        var nick = needNick();
        if (!nick) return;
        var text = input.value.trim();
        if (!text) { setMsg(msg, '보낼 메시지를 적어 주세요.', true); input.focus(); return; }
        if (text.length > CHAT_MAX) { setMsg(msg, '메시지는 500자까지 쓸 수 있어요.', true); return; }
        var now = Date.now();
        if (now < cooldownUntil) {
          var wait = Math.ceil((cooldownUntil - now) / 1000);
          setMsg(msg, '너무 빨라요. ' + wait + '초 뒤에 다시 보내 주세요.', true);
          return;
        }
        if (send) send.disabled = true;
        var token = authToken();
        var res = await db.rpc('blog_send_chat', {
          p_token: token || null,
          p_nickname: nick,
          p_content: text
        });
        if (send) send.disabled = false;
        if (res.error) {
          setMsg(msg, errText(res.error), true);
          return;
        }
        var payload = res.data || {};
        var row = payload.message;
        if (!row) {
          setMsg(msg, '메시지를 보내지 못했어요.', true);
          return;
        }
        var AA = global.AuthAvatar;
        if (AA && payload.user) {
          try { AA.handleServerPayload(payload); } catch (e) {}
        }
        cooldownUntil = Date.now() + CHAT_COOLDOWN_MS;
        input.value = '';
        if (count) updateCounter(input, count, CHAT_MAX, 400);
        addChatMessage(row, true);
        if (payload.earned > 0) {
          setMsg(msg, '+' + payload.earned + 'P 적립됐어요.', false);
          msgTimer = setTimeout(function () {
            if (msg && msg.textContent.indexOf('P 적립') !== -1) setMsg(msg, '');
          }, 2600);
        }
        input.focus();
      });
    }

    function start() {
      load();
      subscribe();
    }

    return {
      start: start,
      load: load,
      refreshOwnMessages: refreshOwnMessages,
      syncPresenceNick: syncPresenceNick,
      scrollToBottom: scrollToBottom,
      getOnlineCount: function () { return onlineCount; }
    };
  }

  global.LoungeCore = {
    SUPABASE_URL: SUPABASE_URL,
    SUPABASE_KEY: SUPABASE_KEY,
    NICK_KEY: NICK_KEY,
    fmtTime: fmtTime,
    fmtDateTime: fmtDateTime,
    fmtDate: fmtDate,
    errText: errText,
    setMsg: setMsg,
    bindEnterSubmit: bindEnterSubmit,
    updateCounter: updateCounter,
    randomNickname: randomNickname,
    readNickname: readNickname,
    writeNickname: writeNickname,
    ensureNickname: ensureNickname,
    displayNickname: displayNickname,
    avatarHtml: avatarHtml,
    formatLoungeOnline: formatLoungeOnline,
    formatWidgetOnline: formatWidgetOnline,
    createDb: createDb,
    loadSupabase: loadSupabase,
    createChatRoom: createChatRoom
  };
})(window);
