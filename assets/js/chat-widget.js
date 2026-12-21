/* 상상둥의 작업실 · 전 페이지 우측 하단 플로팅 실시간 채팅 위젯
 * - /lounge/ 에서는 레이아웃(default.html)에서 아예 렌더링하지 않는다.
 * - 데스크톱(>760px): 기본 열림(컴팩트). 헤더의 − 버튼으로 접으면 작은 플로팅 버튼이 된다.
 * - 모바일(<=760px): 기본은 알약 버튼, 탭하면 채팅창이 열리고 닫기 쉽다.
 * - 접기/펼침 상태는 sessionStorage로 페이지 이동 간에 유지된다.
 * - 헤더와 접힌 알약 버튼에 현재 내 아바타·포인트 배지를 항상 표시하고,
 *   헤더의 아바타 버튼을 누르면 AuthAvatar 모달(로그인/꾸미기/상점/포인트)이 열린다.
 */
(function () {
  'use strict';

  var L = window.LoungeCore;
  if (!L) return;

  var root = document.getElementById('chat-widget');
  if (!root) return;

  var STATE_KEY = 'lounge_chat_widget_state';
  var MOBILE_QUERY = '(max-width: 760px)';

  var launcher = document.getElementById('chat-widget-launcher');
  var log = document.getElementById('chat-widget-log');
  var form = document.getElementById('chat-widget-form');
  var input = document.getElementById('chat-widget-input');
  var send = document.getElementById('chat-widget-send');
  var count = document.getElementById('chat-widget-count');
  var msg = document.getElementById('chat-widget-msg');
  var minBtn = document.getElementById('chat-widget-min');
  var onlineEl = document.getElementById('chat-widget-online');
  var nickEl = document.getElementById('chat-widget-nick');
  var metaEl = document.getElementById('chat-widget-launcher-meta');
  var unreadEl = document.getElementById('chat-widget-unread');
  var profileBtn = document.getElementById('chat-widget-profile');
  var avatarEl = document.getElementById('chat-widget-avatar');
  var launcherAvatarEl = document.getElementById('chat-widget-launcher-avatar');
  var pointsEl = document.getElementById('chat-widget-points');
  var launcherPointsEl = document.getElementById('chat-widget-launcher-points');

  var mobileMq = window.matchMedia ? window.matchMedia(MOBILE_QUERY) : null;
  var isOpen = false;
  var unread = 0;
  var room = null;

  function isMobile() { return !!(mobileMq && mobileMq.matches); }

  function readState() {
    try {
      var v = window.sessionStorage.getItem(STATE_KEY);
      return v === 'open' || v === 'closed' ? v : null;
    } catch (e) { return null; }
  }

  function writeState(open) {
    try { window.sessionStorage.setItem(STATE_KEY, open ? 'open' : 'closed'); } catch (e) {}
  }

  function renderUnread() {
    if (!unreadEl) return;
    if (unread > 0) {
      unreadEl.hidden = false;
      unreadEl.textContent = unread > 9 ? '9+' : String(unread);
      if (launcher) launcher.setAttribute('aria-label', '쉼터 실시간 채팅 열기 (새 메시지 ' + unread + '개)');
    } else {
      unreadEl.hidden = true;
      unreadEl.textContent = '';
      if (launcher) launcher.setAttribute('aria-label', '쉼터 실시간 채팅 열기');
    }
  }

  function setOpen(open, persist) {
    isOpen = !!open;
    root.setAttribute('data-state', isOpen ? 'open' : 'closed');
    if (launcher) launcher.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (isOpen) {
      if (unread !== 0) { unread = 0; renderUnread(); }
      if (room) room.scrollToBottom();
    }
    if (persist) writeState(isOpen);
  }

  function currentNick() {
    var u = window.AuthAvatar && window.AuthAvatar.getUser();
    if (u && u.nickname) return u.nickname;
    return L.ensureNickname();
  }

  function syncNickname() {
    var nick = currentNick();
    if (nickEl) nickEl.textContent = nick;
  }

  function renderMe() {
    var AA = window.AuthAvatar;
    var AS = window.AvatarSystem;
    var u = AA ? AA.getUser() : null;
    var cfg = AS ? (u && u.avatar_config ? u.avatar_config : AS.guestAvatar()) : null;
    if (AS) {
      if (avatarEl) AS.mount(avatarEl, cfg, { label: u ? u.nickname : '손님' });
      if (launcherAvatarEl) AS.mount(launcherAvatarEl, cfg, { label: u ? u.nickname : '손님' });
    }
    var pointText = u ? (u.points + 'P') : '로그인';
    if (pointsEl) {
      pointsEl.textContent = pointText;
      pointsEl.classList.toggle('is-guest', !u);
    }
    if (launcherPointsEl) {
      launcherPointsEl.textContent = pointText;
      launcherPointsEl.classList.toggle('is-guest', !u);
    }
    if (profileBtn) {
      profileBtn.setAttribute('aria-label', u ? (u.nickname + '님 아바타와 포인트 열기') : '로그인하고 아바타 만들기');
    }
    syncNickname();
  }

  function openProfileModal() {
    var AA = window.AuthAvatar;
    if (!AA) return;
    AA.openModal(AA.isLoggedIn() ? 'profile' : 'login');
  }

  if (launcher) {
    launcher.addEventListener('click', function () {
      setOpen(true, true);
      if (room) room.scrollToBottom();
      if (input && !isMobile()) input.focus();
    });
  }

  if (profileBtn) {
    profileBtn.addEventListener('click', openProfileModal);
  }

  if (minBtn) {
    minBtn.addEventListener('click', function () {
      setOpen(false, true);
      if (launcher) launcher.focus();
    });
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && isOpen) {
      setOpen(false, true);
      if (launcher) launcher.focus();
    }
  });

  // 저장된 상태가 있으면 그대로, 없으면 데스크톱은 열림 / 모바일은 접힘으로 시작한다.
  var stored = readState();
  setOpen(stored === 'open' ? true : stored === 'closed' ? false : !isMobile(), false);

  renderMe();
  renderUnread();

  if (window.AuthAvatar) {
    window.AuthAvatar.onChange(function () {
      renderMe();
      if (room) {
        room.refreshOwnMessages();
        room.syncPresenceNick();
      }
    });
  }

  // 다른 탭(/lounge/ 등)에서 닉네임을 바꾸면 이 위젯에도 바로 반영한다.
  window.addEventListener('storage', function (ev) {
    if (ev.key === L.NICK_KEY) {
      syncNickname();
      if (room) {
        room.refreshOwnMessages();
        room.syncPresenceNick();
      }
    }
  });

  if (log) log.innerHTML = '<p class="chat-empty">대화를 불러오는 중…</p>';

  // Supabase SDK를 비동기로 불러온 뒤 공용 채팅방을 연결한다.
  L.loadSupabase(function () {
    var db = L.createDb();
    if (!db) {
      if (log) log.innerHTML = '<p class="chat-empty">지금은 연결이 잘 안 돼요. 잠시 뒤 새로고침해 주세요.</p>';
      if (onlineEl) onlineEl.textContent = '연결 안 됨';
      if (metaEl) metaEl.textContent = '연결 안 됨';
      return;
    }

    room = L.createChatRoom({
      db: db,
      elements: {
        log: log,
        form: form,
        input: input,
        send: send,
        count: count,
        msg: msg,
        online: onlineEl
      },
      getNickname: function () { return L.displayNickname(L.readNickname()); },
      ensureNickname: function () {
        var n = L.displayNickname(L.ensureNickname());
        if (nickEl) nickEl.textContent = n;
        return n;
      },
      formatOnline: L.formatWidgetOnline,
      onOnline: function (onlineCount, status, text) {
        if (metaEl) metaEl.textContent = text;
      },
      onNewMessage: function (row, isMine) {
        if (!isMine && !isOpen) {
          unread += 1;
          renderUnread();
        }
      }
    });

    room.start();
    if (isOpen) room.scrollToBottom();
  });
})();
