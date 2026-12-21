/* 상상둥의 작업실 · 로그인 / 아바타 꾸미기 / 포인트 상점 공용 모달
 * - 어느 페이지에서든 window.AuthAvatar 로 접근한다.
 * - 토큰은 localStorage(lounge_auth_token)에 보관하고, Supabase RPC와만 통신한다.
 * - 로그인·프로필·포인트가 바뀌면 onChange 콜백과 'authavatar:change' 이벤트로 알린다.
 */
(function (global) {
  'use strict';

  var SUPABASE_URL = (global.LoungeCore && global.LoungeCore.SUPABASE_URL) || 'https://xdcsppaptcmgpvnzgoab.supabase.co';
  var SUPABASE_KEY = (global.LoungeCore && global.LoungeCore.SUPABASE_KEY) || 'sb_publishable_oMrSqUFX9UM1n4Ks-AhYKw_OvcZOfPs';
  var TOKEN_KEY = 'lounge_auth_token';

  var state = {
    token: readToken(),
    user: null,
    pointLogs: [],
    loading: true
  };

  var listeners = [];
  var initialized = false;
  var modalOpen = false;
  var activeTab = 'login';
  var authMode = 'login';
  var profileCategory = 'bg';
  var shopCategory = 'head';
  var draft = null;
  var selectedLocked = null;
  var saveStatus = { text: '', error: false };
  var saveTimer = null;
  var saving = false;
  var pendingSave = false;
  var lastFocused = null;
  var toastTimer = null;
  var modalEl = null;
  var toastEl = null;

  function getAvatar() { return global.AvatarSystem; }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function readToken() {
    try { return (localStorage.getItem(TOKEN_KEY) || '').trim(); } catch (e) { return ''; }
  }

  function writeToken(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }

  function parseError(data, fallback) {
    if (data && typeof data === 'object') {
      if (data.message) return String(data.message);
      if (data.error_description) return String(data.error_description);
      if (data.error) return String(data.error);
    }
    return fallback || '요청을 처리하지 못했어요.';
  }

  function rpc(name, args) {
    return fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(args || {})
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        if (text) {
          try { data = JSON.parse(text); } catch (e) { data = null; }
        }
        if (!res.ok) {
          throw new Error(parseError(data, '요청을 처리하지 못했어요.'));
        }
        return data;
      });
    }, function () {
      throw new Error('연결이 잠시 끊겼어요. 인터넷을 확인하고 다시 해 보세요.');
    });
  }

  function emit() {
    var snapshot = {
      token: state.token,
      user: state.user,
      pointLogs: state.pointLogs,
      loading: state.loading
    };
    listeners.forEach(function (cb) {
      try { cb(snapshot); } catch (e) {}
    });
    try {
      global.dispatchEvent(new CustomEvent('authavatar:change', { detail: snapshot }));
    } catch (e) {}
    if (initialized) renderAll();
  }

  function onChange(cb) {
    if (typeof cb === 'function' && listeners.indexOf(cb) === -1) listeners.push(cb);
  }

  function offChange(cb) {
    var i = listeners.indexOf(cb);
    if (i !== -1) listeners.splice(i, 1);
  }

  function applyUserPayload(data) {
    if (!data || typeof data !== 'object') return;
    if (data.user) state.user = data.user;
    if (data.point_logs) state.pointLogs = data.point_logs;
    if (data.user) syncDraft();
  }

  function handleServerPayload(data) {
    if (!data || typeof data !== 'object' || !data.user) return;
    state.user = data.user;
    if (data.point_logs) state.pointLogs = data.point_logs;
    syncDraft();
    emit();
  }

  function refresh() {
    var token = state.token;
    if (!token) {
      state.loading = false;
      emit();
      return Promise.resolve(null);
    }
    return rpc('blog_me', { p_token: token }).then(function (data) {
      if (!data || !data.user) {
        state.token = '';
        writeToken('');
        state.user = null;
        state.pointLogs = [];
      } else {
        state.user = data.user;
        state.pointLogs = data.point_logs || [];
        syncDraft();
      }
      state.loading = false;
      emit();
      return data;
    }).catch(function () {
      state.loading = false;
      emit();
      return null;
    });
  }

  function login(username, password) {
    return rpc('blog_login', { p_username: username, p_password: password }).then(function (data) {
      state.token = data.token;
      writeToken(data.token);
      state.user = data.user;
      state.pointLogs = data.point_logs || [];
      syncDraft();
      emit();
      return data;
    });
  }

  function register(username, password, nickname) {
    return rpc('blog_register', { p_username: username, p_password: password, p_nickname: nickname }).then(function (data) {
      state.token = data.token;
      writeToken(data.token);
      state.user = data.user;
      state.pointLogs = data.point_logs || [];
      syncDraft();
      emit();
      return data;
    });
  }

  function logout() {
    var token = state.token;
    state.token = '';
    state.user = null;
    state.pointLogs = [];
    writeToken('');
    syncDraft();
    emit();
    if (!token) return Promise.resolve(true);
    return rpc('blog_logout', { p_token: token }).catch(function () { return false; });
  }

  function buyItem(category, itemId) {
    if (!state.user || !state.token) {
      setTab('login');
      return Promise.resolve(null);
    }
    var item = getAvatar() && getAvatar().findItem(category, itemId);
    return rpc('blog_buy_item', { p_token: state.token, p_item_id: itemId }).then(function (data) {
      applyUserPayload(data);
      selectedLocked = null;
      if (category === 'name_color') draft.name_color = itemId;
      else if (category === 'bubble') draft.bubble = itemId;
      else if (draft && draft.avatar) draft.avatar[category] = itemId;
      emit();
      toast((item ? item.name : '아이템') + ' 구매 완료! 포인트를 차감하고 장착했어요.');
      saveDraftNow();
      return data;
    });
  }

  function saveDraftNow() {
    if (!state.user || !state.token || !draft) return Promise.resolve(null);
    if (saving) { pendingSave = true; return Promise.resolve(null); }
    saving = true;
    pendingSave = false;
    saveStatus = { text: '저장 중…', error: false };
    renderSaveStatusOnly();
    var payload = {
      p_token: state.token,
      p_nickname: state.user.nickname,
      p_avatar_config: draft.avatar,
      p_name_color: draft.name_color || 'default',
      p_bubble: draft.bubble || 'default'
    };
    return rpc('blog_save_profile', payload).then(function (data) {
      saving = false;
      applyUserPayload(data);
      saveStatus = { text: '저장했어요', error: false };
      emit();
      renderSaveStatusOnly();
      if (pendingSave) { pendingSave = false; saveDraftNow(); }
      return data;
    }).catch(function (err) {
      saving = false;
      saveStatus = { text: err.message || '저장하지 못했어요.', error: true };
      renderSaveStatusOnly();
      if (pendingSave) { pendingSave = false; saveDraftNow(); }
      return null;
    });
  }

  function queueSave() {
    saveStatus = { text: '', error: false };
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      saveDraftNow();
    }, 120);
  }

  function syncDraft() {
    var A = getAvatar();
    if (!A) {
      draft = null;
      return;
    }
    if (state.user) {
      draft = {
        avatar: A.normalize(state.user.avatar_config),
        name_color: state.user.equipped_name_color || 'default',
        bubble: state.user.equipped_bubble || 'default'
      };
    } else {
      draft = {
        avatar: A.guestAvatar(),
        name_color: 'default',
        bubble: 'default'
      };
    }
    selectedLocked = null;
  }

  function isUnlocked(category, itemId) {
    var A = getAvatar();
    if (!A) return false;
    var it = A.findItem(category, itemId);
    if (!it) return false;
    if (it.price <= 0) return true;
    if (!state.user || !state.user.unlocked_items) return false;
    return state.user.unlocked_items.indexOf(itemId) !== -1;
  }

  function isEquipped(category, itemId) {
    if (!state.user || !draft) return false;
    if (category === 'name_color') return (state.user.equipped_name_color || 'default') === itemId;
    if (category === 'bubble') return (state.user.equipped_bubble || 'default') === itemId;
    return (getAvatar().normalize(state.user.avatar_config)[category]) === itemId;
  }

  function currentDraftItem(category) {
    if (!draft) return null;
    if (category === 'name_color') return draft.name_color;
    if (category === 'bubble') return draft.bubble;
    return draft.avatar[category];
  }

  function setDraftItem(category, itemId) {
    if (!draft) return;
    if (category === 'name_color') draft.name_color = itemId;
    else if (category === 'bubble') draft.bubble = itemId;
    else draft.avatar[category] = itemId;
  }

  function selectItem(category, itemId) {
    if (!state.user) { setTab('login'); return; }
    var A = getAvatar();
    var it = A.findItem(category, itemId);
    if (!it) return;
    setDraftItem(category, itemId);
    if (isUnlocked(category, itemId)) {
      selectedLocked = null;
      renderAll();
      queueSave();
    } else {
      selectedLocked = { category: category, id: itemId };
      renderAll();
    }
  }

  function toast(text, isError) {
    ensureDom();
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.toggle('is-error', !!isError);
    toastEl.hidden = false;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
      toastTimer = setTimeout(function () { toastEl.hidden = true; }, 220);
    }, 2600);
  }

  /* ---------------- modal DOM ---------------- */
  function ensureDom() {
    if (typeof document === 'undefined') return;
    if (!modalEl) {
      modalEl = document.getElementById('auth-modal');
      if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'auth-modal';
        modalEl.className = 'auth-modal-backdrop';
        modalEl.hidden = true;
        modalEl.innerHTML =
          '<div class="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">' +
            '<header class="auth-modal-head">' +
              '<div class="auth-modal-who">' +
                '<span class="auth-modal-avatar" id="auth-modal-avatar"></span>' +
                '<div class="auth-modal-who-text">' +
                  '<strong id="auth-modal-title">내 프로필</strong>' +
                  '<span class="auth-modal-sub" id="auth-modal-sub">손님</span>' +
                '</div>' +
              '</div>' +
              '<div class="auth-modal-points" id="auth-modal-points">비회원</div>' +
              '<button type="button" class="auth-modal-close" id="auth-modal-close" data-action="close" aria-label="닫기">×</button>' +
            '</header>' +
            '<nav class="auth-tabs" role="tablist" aria-label="로그인과 꾸미기 메뉴">' +
              '<button type="button" class="auth-tab" data-auth-tab="profile" role="tab">꾸미기</button>' +
              '<button type="button" class="auth-tab" data-auth-tab="shop" role="tab">상점</button>' +
              '<button type="button" class="auth-tab" data-auth-tab="points" role="tab">포인트</button>' +
              '<button type="button" class="auth-tab" data-auth-tab="login" role="tab">로그인</button>' +
            '</nav>' +
            '<div class="auth-modal-body">' +
              '<section class="auth-panel" data-auth-panel="login" role="tabpanel"></section>' +
              '<section class="auth-panel" data-auth-panel="profile" role="tabpanel"></section>' +
              '<section class="auth-panel" data-auth-panel="shop" role="tabpanel"></section>' +
              '<section class="auth-panel" data-auth-panel="points" role="tabpanel"></section>' +
            '</div>' +
          '</div>';
        document.body.appendChild(modalEl);
      }
      modalEl.addEventListener('click', onModalClick);
    }
    if (!toastEl) {
      toastEl = document.getElementById('auth-toast');
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.id = 'auth-toast';
        toastEl.className = 'auth-toast';
        toastEl.setAttribute('role', 'status');
        toastEl.hidden = true;
        document.body.appendChild(toastEl);
      }
    }
  }

  function onModalClick(ev) {
    var t = ev.target;
    if (t === modalEl || (t.classList && t.classList.contains('auth-modal-backdrop'))) {
      closeModal();
      return;
    }
    var tabBtn = t.closest && t.closest('[data-auth-tab]');
    if (tabBtn) { setTab(tabBtn.getAttribute('data-auth-tab')); return; }
    var modeBtn = t.closest && t.closest('[data-auth-mode]');
    if (modeBtn) {
      authMode = modeBtn.getAttribute('data-auth-mode');
      clearFormMsg();
      renderAll();
      return;
    }
    var catBtn = t.closest && t.closest('[data-prof-cat]');
    if (catBtn) { profileCategory = catBtn.getAttribute('data-prof-cat'); renderAll(); return; }
    var shopCatBtn = t.closest && t.closest('[data-shop-cat]');
    if (shopCatBtn) { shopCategory = shopCatBtn.getAttribute('data-shop-cat'); renderAll(); return; }
    var actionBtn = t.closest && t.closest('[data-action]');
    if (!actionBtn) return;
    var action = actionBtn.getAttribute('data-action');
    if (action === 'select') {
      selectItem(actionBtn.getAttribute('data-cat'), actionBtn.getAttribute('data-item'));
    } else if (action === 'buy') {
      var cat = actionBtn.getAttribute('data-cat');
      var item = actionBtn.getAttribute('data-item');
      actionBtn.disabled = true;
      buyItem(cat, item).catch(function (err) {
        toast(err.message || '구매하지 못했어요.', true);
        renderAll();
      });
    } else if (action === 'equip') {
      selectItem(actionBtn.getAttribute('data-cat'), actionBtn.getAttribute('data-item'));
      if (state.user && isUnlocked(actionBtn.getAttribute('data-cat'), actionBtn.getAttribute('data-item'))) {
        toast('장착했어요.');
      }
    } else if (action === 'go-login') {
      setTab('login');
    } else if (action === 'go-profile') {
      setTab('profile');
    } else if (action === 'logout') {
      logout().then(function () {
        authMode = 'login';
        activeTab = 'login';
        renderAll();
        toast('로그아웃했어요. 언제든 다시 돌아와요.');
      });
    } else if (action === 'close') {
      closeModal();
    }
  }

  function clearFormMsg() {
    var m = document.getElementById('auth-login-msg');
    if (m) { m.textContent = ''; m.className = 'auth-form-msg'; }
    var m2 = document.getElementById('auth-register-msg');
    if (m2) { m2.textContent = ''; m2.className = 'auth-form-msg'; }
  }

  function openModal(tab) {
    ensureDom();
    syncDraft();
    activeTab = tab || (state.user ? 'profile' : 'login');
    if (!state.user && activeTab !== 'login') {
      // 비회원도 탭을 볼 수는 있지만, 기본은 로그인 안내가 보이도록 둔다.
    }
    modalOpen = true;
    lastFocused = document.activeElement;
    modalEl.hidden = false;
    document.body.classList.add('auth-modal-open');
    renderAll();
    if (activeTab === 'login') {
      var first = modalEl.querySelector('#auth-login-form input, #auth-register-form input');
      if (first && !state.user) setTimeout(function () { try { first.focus(); } catch (e) {} }, 30);
    }
  }

  function closeModal() {
    if (!modalEl) return;
    modalOpen = false;
    modalEl.hidden = true;
    document.body.classList.remove('auth-modal-open');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus(); } catch (e) {}
    }
  }

  function setTab(tab) {
    if (!tab) return;
    activeTab = tab;
    if (tab === 'login' && !state.user) {
      // mode 유지
    }
    renderAll();
    var body = modalEl && modalEl.querySelector('.auth-modal-body');
    if (body) body.scrollTop = 0;
  }

  /* ---------------- rendering ---------------- */
  function itemThumbHtml(category, item, baseAvatar) {
    var A = getAvatar();
    if (category === 'name_color') {
      var cls = item.id === 'default' ? '' : 'nc-' + item.id;
      return '<span class="av-color-swatch ' + cls + '">Aa</span>';
    }
    if (category === 'hair_color') {
      var tones = A.hairTones ? A.hairTones(item.id) : null;
      if (tones) {
        return '<span class="av-hair-swatch" aria-hidden="true" style="background:linear-gradient(135deg,' + tones.highlight + ' 0 33%,' + tones.base + ' 33% 66%,' + tones.shadow + ' 66%)"></span>';
      }
      return '<span class="av-color-swatch">Aa</span>';
    }
    if (category === 'bubble') {
      var bcls = item.id === 'default' ? '' : 'bubble-' + item.id;
      return '<span class="av-bubble-swatch chat-item ' + bcls + '">안녕</span>';
    }
    var cfg = A.itemPreviewConfig(baseAvatar, category, item.id);
    return A.svg(cfg, { className: 'av-thumb-svg' });
  }

  function itemMetaHtml(category, item) {
    if (item.price <= 0) return '무료';
    if (isUnlocked(category, item.id)) return '보유';
    return item.price + 'P';
  }

  function renderHeader() {
    var A = getAvatar();
    var av = document.getElementById('auth-modal-avatar');
    var title = document.getElementById('auth-modal-title');
    var sub = document.getElementById('auth-modal-sub');
    var pts = document.getElementById('auth-modal-points');
    if (av && A) {
      A.mount(av, state.user ? state.user.avatar_config : A.guestAvatar(), { label: state.user ? state.user.nickname : '손님' });
    }
    if (title) title.textContent = state.user ? state.user.nickname + '님' : '내 프로필';
    if (sub) sub.textContent = state.user ? '@' + state.user.username : '로그인하고 아바타를 꾸며 보세요';
    if (pts) pts.textContent = state.user ? state.user.points + ' P' : '비회원';
  }

  function renderTabs() {
    if (!modalEl) return;
    var tabs = modalEl.querySelectorAll('.auth-tab');
    tabs.forEach(function (btn) {
      var key = btn.getAttribute('data-auth-tab');
      btn.classList.toggle('is-active', key === activeTab);
      btn.setAttribute('aria-selected', key === activeTab ? 'true' : 'false');
      if (key === 'login') btn.textContent = state.user ? '내 정보' : '로그인';
    });
    modalEl.querySelectorAll('.auth-panel').forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-auth-panel') !== activeTab;
      panel.classList.toggle('is-active', panel.getAttribute('data-auth-panel') === activeTab);
    });
  }

  function renderLoginPanel() {
    var panel = modalEl.querySelector('[data-auth-panel="login"]');
    if (!panel) return;
    var A = getAvatar();
    if (state.user) {
      var created = '';
      try {
        var d = new Date(state.user.created_at);
        if (!isNaN(d)) created = d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate();
      } catch (e) {}
      panel.innerHTML =
        '<div class="auth-account-card">' +
          '<div class="auth-account-avatar">' + A.svg(state.user.avatar_config, { label: state.user.nickname }) + '</div>' +
          '<div class="auth-account-info">' +
            '<strong>' + esc(state.user.nickname) + '</strong>' +
            '<span>아이디 ' + esc(state.user.username) + (created ? ' · 가입 ' + created : '') + '</span>' +
            '<span>보유 포인트 <b>' + state.user.points + ' P</b></span>' +
          '</div>' +
        '</div>' +
        '<div class="auth-account-actions">' +
          '<button type="button" class="btn btn-primary" data-action="go-profile">아바타 꾸미기</button>' +
          '<button type="button" class="btn btn-ghost" data-auth-tab="shop">포인트 상점</button>' +
          '<button type="button" class="btn btn-text" data-action="logout">로그아웃</button>' +
        '</div>' +
        '<p class="auth-form-msg" id="auth-login-msg" role="status"></p>';
      return;
    }

    var isLogin = authMode !== 'register';
    var html = '';
    if (isLogin) {
      html =
        '<div class="auth-welcome">' +
          '<strong>쉼터 회원으로 로그인</strong>' +
          '<p>로그인하면 매일 출석 20P를 받고, 아바타를 꾸미고, 채팅·글·댓글·오늘의숲 활동(+10~15P)으로 포인트를 모을 수 있어요.</p>' +
        '</div>' +
        '<form class="auth-form" id="auth-login-form" novalidate>' +
          '<label class="auth-field"><span>아이디</span><input id="login-username" type="text" maxlength="16" autocomplete="username" placeholder="아이디" spellcheck="false"></label>' +
          '<label class="auth-field"><span>비밀번호</span><input id="login-password" type="password" maxlength="100" autocomplete="current-password" placeholder="비밀번호"></label>' +
          '<button type="submit" class="btn btn-primary auth-submit" id="login-submit">로그인</button>' +
          '<p class="auth-form-msg" id="auth-login-msg" role="status"></p>' +
          '<p class="auth-switch">처음이신가요? <button type="button" class="auth-link" data-auth-mode="register">회원가입하고 50P 받기</button></p>' +
        '</form>';
    } else {
      html =
        '<div class="auth-welcome">' +
          '<strong>회원가입하고 50P 받기</strong>' +
          '<p>가입 축하 30P와 첫 출석 20P를 바로 드려요.</p>' +
        '</div>' +
        '<form class="auth-form" id="auth-register-form" novalidate>' +
          '<label class="auth-field"><span>아이디</span><input id="register-username" type="text" maxlength="16" autocomplete="username" placeholder="공백 없이 2~16자" spellcheck="false"></label>' +
          '<label class="auth-field"><span>닉네임</span><input id="register-nickname" type="text" maxlength="20" autocomplete="nickname" placeholder="채팅에 보여질 이름 (1~20자)"></label>' +
          '<label class="auth-field"><span>비밀번호</span><input id="register-password" type="password" maxlength="100" autocomplete="new-password" placeholder="4자 이상"></label>' +
          '<button type="submit" class="btn btn-primary auth-submit" id="register-submit">가입하고 시작하기</button>' +
          '<p class="auth-form-msg" id="auth-register-msg" role="status"></p>' +
          '<p class="auth-switch">이미 계정이 있나요? <button type="button" class="auth-link" data-auth-mode="login">로그인</button></p>' +
        '</form>';
    }
    panel.innerHTML = html;

    var loginForm = document.getElementById('auth-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var u = document.getElementById('login-username').value.trim();
        var p = document.getElementById('login-password').value;
        var msg = document.getElementById('auth-login-msg');
        var btn = document.getElementById('login-submit');
        if (msg) { msg.textContent = ''; msg.className = 'auth-form-msg'; }
        if (!u) { setFormMsg(msg, '아이디를 적어 주세요.', true); return; }
        if (!p) { setFormMsg(msg, '비밀번호를 적어 주세요.', true); return; }
        if (btn) btn.disabled = true;
        login(u, p).then(function () {
          if (btn) btn.disabled = false;
          profileCategory = 'bg';
          activeTab = 'profile';
          toast('로그인했어요. 오늘 출석 20P도 자동 적립!');
          renderAll();
        }).catch(function (err) {
          if (btn) btn.disabled = false;
          setFormMsg(msg, err.message || '로그인하지 못했어요.', true);
        });
      });
    }

    var regForm = document.getElementById('auth-register-form');
    if (regForm) {
      regForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var u = document.getElementById('register-username').value.trim();
        var n = document.getElementById('register-nickname').value.trim();
        var p = document.getElementById('register-password').value;
        var msg = document.getElementById('auth-register-msg');
        var btn = document.getElementById('register-submit');
        if (msg) { msg.textContent = ''; msg.className = 'auth-form-msg'; }
        if (u.length < 2 || u.length > 16 || /\s/.test(u)) { setFormMsg(msg, '아이디는 공백 없이 2~16자로 정해 주세요.', true); return; }
        if (n.length < 1 || n.length > 20) { setFormMsg(msg, '닉네임은 1~20자로 적어 주세요.', true); return; }
        if (p.length < 4) { setFormMsg(msg, '비밀번호는 4자 이상으로 정해 주세요.', true); return; }
        if (btn) btn.disabled = true;
        register(u, p, n).then(function () {
          if (btn) btn.disabled = false;
          profileCategory = 'bg';
          activeTab = 'profile';
          toast('가입 축하! 30P + 출석 20P = 50P가 지급됐어요.');
          renderAll();
        }).catch(function (err) {
          if (btn) btn.disabled = false;
          setFormMsg(msg, err.message || '가입하지 못했어요.', true);
        });
      });
    }
  }

  function setFormMsg(node, text, isError) {
    if (!node) return;
    node.textContent = text || '';
    node.className = 'auth-form-msg' + (text ? (isError ? ' is-error' : ' is-ok') : '');
  }

  function guestNoticeHtml(title, desc) {
    var A = getAvatar();
    return '<div class="auth-guest-cta">' +
      '<span class="auth-guest-avatar">' + A.svg(A.guestAvatar(), { label: '손님' }) + '</span>' +
      '<strong>' + esc(title) + '</strong>' +
      '<p>' + esc(desc) + '</p>' +
      '<button type="button" class="btn btn-primary" data-action="go-login">로그인 / 회원가입</button>' +
    '</div>';
  }

  function renderSaveStatusOnly() {
    var el = document.getElementById('av-save-status');
    if (!el) return;
    el.textContent = saveStatus.text || '';
    el.className = 'av-save-status' + (saveStatus.error ? ' is-error' : (saveStatus.text ? ' is-ok' : ''));
  }

  function renderProfilePanel() {
    var panel = modalEl.querySelector('[data-auth-panel="profile"]');
    if (!panel) return;
    var A = getAvatar();
    if (!state.user || !draft) {
      panel.innerHTML = guestNoticeHtml('로그인하고 아바타를 꾸며 보세요', '무료 파츠는 누구나, 포인트 상점 파츠는 포인트로 열 수 있어요.');
      return;
    }
    var cats = A.CATEGORIES;
    var current = profileCategory;
    if (!A.ITEMS[current]) current = profileCategory = 'bg';
    var items = A.ITEMS[current] || [];
    // 새 파츠(NEW)를 카테고리 맨 앞에 배치해 쉽게 찾을 수 있게 한다.
    items = items.slice().sort(function (a, b) { return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0); });
    var activeItemId = currentDraftItem(current);
    var previewCfg = draft.avatar;

    var chips = cats.map(function (c) {
      return '<button type="button" class="av-cat-chip' + (c.key === current ? ' is-active' : '') + '" data-prof-cat="' + c.key + '">' + esc(c.label) + '</button>';
    }).join('');

    var cards = items.map(function (it) {
      var unlocked = isUnlocked(current, it.id);
      var selected = activeItemId === it.id;
      var equipped = isEquipped(current, it.id);
      var cls = 'av-item' + (selected ? ' is-selected' : '') + (!unlocked ? ' is-locked' : '') + (equipped ? ' is-equipped' : '');
      return '<button type="button" class="' + cls + '" data-action="select" data-cat="' + current + '" data-item="' + esc(it.id) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        (it.isNew ? '<span class="av-new-badge">NEW</span>' : '') +
        '<span class="av-item-thumb">' + itemThumbHtml(current, it, previewCfg) + '</span>' +
        '<span class="av-item-name">' + esc(it.name) + '</span>' +
        '<span class="av-item-meta">' + (equipped ? '장착 중' : (unlocked ? (it.price > 0 ? '보유' : '무료') : it.price + 'P')) + '</span>' +
      '</button>';
    }).join('');

    var lockedHtml = '';
    if (selectedLocked) {
      var lc = selectedLocked.category;
      var li = A.findItem(lc, selectedLocked.id);
      if (li) {
        var affordable = state.user.points >= li.price;
        lockedHtml = '<div class="av-locked-bar">' +
          '<div class="av-locked-info"><strong>' + esc(li.name) + '</strong><span>잠긴 아이템 · ' + li.price + 'P' +
            (affordable ? ' · 보유 ' + state.user.points + 'P' : ' · 보유 ' + state.user.points + 'P (' + (li.price - state.user.points) + 'P 부족)') + '</span></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="buy" data-cat="' + lc + '" data-item="' + esc(li.id) + '"' + (affordable ? '' : ' disabled') + '>' +
            (affordable ? li.price + 'P로 구매하고 장착' : '포인트 부족') + '</button>' +
        '</div>';
      }
    }

    var nameCls = A.nameColorClass(draft.name_color || 'default');
    var bubbleCls = A.bubbleClass(draft.bubble || 'default');

    panel.innerHTML =
      '<div class="av-editor">' +
        '<div class="av-preview-card">' +
          '<div class="av-preview-frame" id="av-preview-frame">' + A.svg(previewCfg, { label: state.user.nickname }) + '</div>' +
          '<strong class="av-preview-name ' + nameCls + '">' + esc(state.user.nickname) + '</strong>' +
          '<span class="av-preview-caption">채팅 미리보기</span>' +
          '<div class="av-preview-chatline">' +
            '<span class="av-preview-mini">' + A.svg(previewCfg, { label: '나' }) + '</span>' +
            '<div class="chat-item is-mine ' + bubbleCls + '">' +
              '<div class="chat-item-head"><strong class="' + nameCls + '">' + esc(state.user.nickname) + '</strong><time>지금</time></div>' +
              '<p>안녕하세요! 이렇게 보여요.</p>' +
            '</div>' +
          '</div>' +
          '<p class="av-save-status' + (saveStatus.error ? ' is-error' : (saveStatus.text ? ' is-ok' : '')) + '" id="av-save-status" role="status">' + esc(saveStatus.text) + '</p>' +
        '</div>' +
        '<div class="av-editor-main">' +
          '<div class="av-cat-chips" role="tablist" aria-label="꾸미기 부위">' + chips + '</div>' +
          '<div class="av-items-grid">' + cards + '</div>' +
          lockedHtml +
        '</div>' +
      '</div>';
  }

  function renderShopPanel() {
    var panel = modalEl.querySelector('[data-auth-panel="shop"]');
    if (!panel) return;
    var A = getAvatar();
    if (!state.user || !draft) {
      panel.innerHTML = guestNoticeHtml('로그인하고 포인트 상점을 이용해 보세요', '출석·채팅·글·댓글과 오늘의숲 활동(+10~15P)으로 포인트를 모아 아바타 파츠와 말풍선을 열 수 있어요.');
      return;
    }
    var cats = A.CATEGORIES.filter(function (c) {
      return A.ITEMS[c.key].some(function (it) { return it.price > 0; });
    });
    var current = shopCategory;
    if (!A.ITEMS[current]) current = shopCategory = 'head';
    var items = A.ITEMS[current].filter(function (it) { return it.price > 0; });
    // 신규 파츠(도트 엔진 업데이트)를 카테고리 맨 앞에 배치
    items = items.slice().sort(function (a, b) { return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0); });
    var chips = cats.map(function (c) {
      return '<button type="button" class="av-cat-chip' + (c.key === current ? ' is-active' : '') + '" data-shop-cat="' + c.key + '">' + esc(c.label) + '</button>';
    }).join('');

    var cards = items.map(function (it) {
      var owned = isUnlocked(current, it.id);
      var equipped = isEquipped(current, it.id);
      var affordable = state.user.points >= it.price;
      var actionHtml;
      if (equipped) {
        actionHtml = '<button type="button" class="btn btn-ghost btn-sm shop-btn" disabled>사용 중</button>';
      } else if (owned) {
        actionHtml = '<button type="button" class="btn btn-ghost btn-sm shop-btn" data-action="equip" data-cat="' + current + '" data-item="' + esc(it.id) + '">장착하기</button>';
      } else {
        actionHtml = '<button type="button" class="btn btn-primary btn-sm shop-btn" data-action="buy" data-cat="' + current + '" data-item="' + esc(it.id) + '"' + (affordable ? '' : ' disabled') + '>' +
          (affordable ? it.price + 'P 구매' : it.price + 'P · 부족') + '</button>';
      }
      return '<div class="shop-item' + (owned ? ' is-owned' : '') + (equipped ? ' is-equipped' : '') + '">' +
        (it.isNew ? '<span class="av-new-badge">NEW</span>' : '') +
        '<span class="shop-item-thumb">' + itemThumbHtml(current, it, draft.avatar) + '</span>' +
        '<div class="shop-item-info">' +
          '<strong class="shop-item-name">' + esc(it.name) + '</strong>' +
          '<span class="shop-item-price">' + (equipped ? '장착 중' : (owned ? '보유 중' : it.price + ' P')) + '</span>' +
        '</div>' +
        actionHtml +
      '</div>';
    }).join('');

    panel.innerHTML =
      '<div class="shop-summary">' +
        '<span>내 포인트</span><strong>' + state.user.points + ' P</strong>' +
        '<span class="shop-summary-tip">구매하면 바로 장착되고, 채팅·게시판에 내 스타일이 보여요.</span>' +
      '</div>' +
      '<div class="av-cat-chips" role="tablist" aria-label="상점 카테고리">' + chips + '</div>' +
      '<div class="shop-grid">' + cards + '</div>';
  }

  function formatLogTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d)) return '';
      var h = d.getHours();
      var ap = h < 12 ? '오전' : '오후';
      var hh = h % 12; if (hh === 0) hh = 12;
      var mm = d.getMinutes() < 10 ? '0' + d.getMinutes() : d.getMinutes();
      return (d.getMonth() + 1) + '.' + d.getDate() + '. ' + ap + ' ' + hh + ':' + mm;
    } catch (e) { return ''; }
  }

  function renderPointsPanel() {
    var panel = modalEl.querySelector('[data-auth-panel="points"]');
    if (!panel) return;
    if (!state.user) {
      panel.innerHTML = guestNoticeHtml('포인트 내역을 확인하려면 로그인해 주세요', '회원은 출석·채팅·글·댓글과 오늘의숲 활동(+10~15P)으로 포인트를 모을 수 있어요.') +
        '<p class="points-forest-link"><a href="https://todayforest.pages.dev/app.html" target="_blank" rel="noopener">오늘의숲 가기 🌿</a></p>';
      return;
    }
    var logs = state.pointLogs || [];
    var logHtml = logs.length ? logs.map(function (l) {
      var plus = l.amount > 0;
      return '<li class="points-log-item">' +
        '<span class="points-log-reason">' + esc(l.reason) + '<time>' + esc(formatLogTime(l.created_at)) + '</time></span>' +
        '<strong class="points-log-amount ' + (plus ? 'is-plus' : 'is-minus') + '">' + (plus ? '+' : '') + l.amount + 'P</strong>' +
      '</li>';
    }).join('') : '<li class="points-log-empty">아직 포인트 내역이 없어요.</li>';

    panel.innerHTML =
      '<div class="points-summary">' +
        '<span>보유 포인트</span>' +
        '<strong class="points-big">' + state.user.points + ' P</strong>' +
      '</div>' +
      '<section class="points-guide" aria-label="포인트 모으는 방법">' +
        '<h3>포인트 모으는 방법</h3>' +
        '<ul>' +
          '<li><span>매일 출석</span><b>+20P</b></li>' +
          '<li><span>채팅 참여 <small>60초 간격 · 하루 5회</small></span><b>+5P</b></li>' +
          '<li><span>게시글 작성 <small>하루 3회</small></span><b>+15P</b></li>' +
          '<li><span>댓글 작성 <small>하루 5회</small></span><b>+5P</b></li>' +
          '<li><span>오늘의숲 활동 <small>출석 +10P · 마음 기록 +15P · 편지 +5P</small></span><b>+10~15P</b></li>' +
        '</ul>' +
      '</section>' +
      '<p class="points-forest-link"><a href="https://todayforest.pages.dev/app.html" target="_blank" rel="noopener">오늘의숲 가기 🌿</a></p>' +
      '<section class="points-history" aria-label="최근 포인트 내역">' +
        '<h3>최근 포인트 내역</h3>' +
        '<ul class="points-log-list">' + logHtml + '</ul>' +
      '</section>';
  }

  function renderAll() {
    if (!initialized || typeof document === 'undefined') return;
    ensureDom();
    if (!modalEl) return;
    if (!state.user || !draft) syncDraft();
    renderHeader();
    renderTabs();
    if (activeTab === 'login') renderLoginPanel();
    else if (activeTab === 'profile') renderProfilePanel();
    else if (activeTab === 'shop') renderShopPanel();
    else if (activeTab === 'points') renderPointsPanel();
  }

  function init() {
    if (initialized) return;
    initialized = true;
    ensureDom();
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && modalOpen) closeModal();
    });
    global.addEventListener('storage', function (ev) {
      if (ev.key === TOKEN_KEY) {
        state.token = readToken();
        if (!state.token) {
          state.user = null;
          state.pointLogs = [];
          state.loading = false;
          syncDraft();
          emit();
        } else {
          refresh();
        }
      }
    });
    syncDraft();
    refresh();
  }

  global.AuthAvatar = {
    KEY_TOKEN: TOKEN_KEY,
    init: init,
    rpc: rpc,
    refresh: refresh,
    login: login,
    register: register,
    logout: logout,
    buyItem: buyItem,
    selectItem: selectItem,
    handleServerPayload: handleServerPayload,
    getToken: function () { return state.token; },
    getUser: function () { return state.user; },
    getPointLogs: function () { return state.pointLogs; },
    isLoggedIn: function () { return !!(state.user && state.token); },
    isLoading: function () { return state.loading; },
    onChange: onChange,
    offChange: offChange,
    openModal: openModal,
    closeModal: closeModal,
    setTab: setTab,
    toast: toast,
    render: renderAll
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
