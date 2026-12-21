(function () {
  'use strict';

  var L = window.LoungeCore;
  if (!L) return;

  var $ = function (id) { return document.getElementById(id); };
  var AA = window.AuthAvatar;
  var AS = window.AvatarSystem;

  var db = L.createDb();

  /* ---------- nickname + 내 프로필 바 ---------- */
  var nickInput = $('lounge-nickname');
  var lastNick = '';
  var room = null;
  var loungeHead = document.querySelector('.lounge-head');
  var meAvatar = $('lounge-me-avatar');
  var meNick = $('lounge-me-nick');
  var meState = $('lounge-me-state');
  var mePoints = $('lounge-me-points');
  var meProfileBtn = $('lounge-me-profile');
  var openEditBtn = $('lounge-open-edit');
  var openShopBtn = $('lounge-open-shop');

  function currentUser() {
    return AA && typeof AA.getUser === 'function' ? AA.getUser() : null;
  }

  function getNickname() {
    var u = currentUser();
    if (u && u.nickname) return u.nickname;
    return nickInput ? nickInput.value.trim() : L.readNickname();
  }

  function renderLoungeMe() {
    var u = currentUser();
    if (loungeHead) loungeHead.classList.toggle('is-member', !!u);
    if (meAvatar && AS) {
      AS.mount(meAvatar, u && u.avatar_config ? u.avatar_config : AS.guestAvatar(), { label: u ? u.nickname : '손님' });
    }
    if (meNick) meNick.textContent = u ? u.nickname : '손님';
    if (meState) meState.textContent = u ? '@' + u.username + ' · 로그인됨' : '로그인 / 가입';
    if (mePoints) {
      mePoints.textContent = u ? (u.points + 'P') : '비회원';
      mePoints.classList.toggle('is-guest', !u);
    }
    if (meProfileBtn) {
      meProfileBtn.setAttribute('aria-label', u ? (u.nickname + '님 아바타와 포인트 열기') : '로그인하고 아바타 만들기');
    }
    if (openEditBtn) openEditBtn.textContent = u ? '꾸미기' : '로그인';
    if (openShopBtn) openShopBtn.textContent = '상점';
  }

  function openMe(tab) {
    if (!AA) return;
    AA.openModal(AA.isLoggedIn() ? tab : 'login');
  }

  if (meProfileBtn) meProfileBtn.addEventListener('click', function () { openMe('profile'); });
  if (openEditBtn) openEditBtn.addEventListener('click', function () { openMe('profile'); });
  if (openShopBtn) openShopBtn.addEventListener('click', function () { openMe('shop'); });

  if (AA) {
    AA.onChange(function () {
      renderLoungeMe();
      refreshOwnMessages();
      syncPresenceNick();
    });
  }
  renderLoungeMe();

  function saveNickname(value) {
    var v = (value || '').trim();
    if (!v) return;
    lastNick = v;
    L.writeNickname(v);
  }

  function syncPresenceNick() {
    if (room) room.syncPresenceNick();
  }

  function refreshOwnMessages() {
    if (room) room.refreshOwnMessages();
  }

  if (nickInput) {
    var savedNick = L.ensureNickname();
    nickInput.value = savedNick;
    lastNick = savedNick;

    var nickTrackTimer = null;
    nickInput.addEventListener('input', function () {
      var v = nickInput.value.trim();
      if (v) saveNickname(v);
      refreshOwnMessages();
      if (nickTrackTimer) clearTimeout(nickTrackTimer);
      nickTrackTimer = setTimeout(syncPresenceNick, 250);
    });
    nickInput.addEventListener('blur', function () {
      if (!nickInput.value.trim()) {
        nickInput.value = lastNick || L.randomNickname();
        saveNickname(nickInput.value);
        refreshOwnMessages();
        syncPresenceNick();
      }
    });
    nickInput.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter') return;
      if (ev.isComposing || ev.keyCode === 229) return;
      ev.preventDefault();
      nickInput.blur();
    });
  }

  /* 닉네임은 비어 있지 않다. 혹시 비웠다면 마지막 닉네임이나 새 랜덤 닉네임으로 채워 준다. */
  function requireNickname() {
    var u = currentUser();
    if (u && u.nickname) return u.nickname.slice(0, 20);
    if (!nickInput) return L.ensureNickname().slice(0, 20);
    var nick = getNickname();
    if (!nick) {
      nick = lastNick || L.randomNickname();
      nickInput.value = nick;
      saveNickname(nick);
      refreshOwnMessages();
      syncPresenceNick();
    }
    return nick.slice(0, 20);
  }

  /* ---------- mobile tabs ---------- */
  var tabs = document.querySelectorAll('.lounge-tab');
  var panels = { chat: $('panel-chat'), board: $('panel-board') };

  function showTab(name) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-tab') === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    Object.keys(panels).forEach(function (k) {
      if (panels[k]) panels[k].classList.toggle('is-active', k === name);
    });
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () { showTab(t.getAttribute('data-tab')); });
  });
  showTab('chat');

  if (!db) {
    var chatLogEarly = $('chat-log');
    if (chatLogEarly) chatLogEarly.innerHTML = '<p class="chat-empty">지금은 연결이 잘 안 돼요. 잠시 뒤 새로고침해 주세요.</p>';
    var boardListEarly = $('board-list');
    if (boardListEarly) boardListEarly.innerHTML = '<p class="board-empty">지금은 연결이 잘 안 돼요. 잠시 뒤 새로고침해 주세요.</p>';
    return;
  }

  /* ---------- chat (공용 모듈 LoungeCore.createChatRoom 사용) ---------- */
  room = L.createChatRoom({
    db: db,
    elements: {
      log: $('chat-log'),
      form: $('chat-form'),
      input: $('chat-input'),
      send: $('chat-send'),
      count: $('chat-count'),
      msg: $('chat-msg'),
      online: $('chat-online')
    },
    getNickname: function () {
      var u = currentUser();
      if (u && u.nickname) return u.nickname;
      return getNickname();
    },
    ensureNickname: requireNickname,
    formatOnline: L.formatLoungeOnline
  });

  /* ---------- board ---------- */
  var boardListView = $('board-list-view');
  var boardWriteView = $('board-write-view');
  var boardDetailView = $('board-detail-view');
  var boardList = $('board-list');
  var writeOpen = $('write-open');
  var writeClose = $('write-close');
  var postForm = $('post-form');
  var postTitle = $('post-title');
  var postContent = $('post-content');
  var postCount = $('post-count');
  var postPassword = $('post-password');
  var postMsg = $('post-msg');
  var postSubmit = $('post-submit');

  var detailTitle = $('detail-title');
  var detailMeta = $('detail-meta');
  var detailContent = $('detail-content');
  var detailBack = $('detail-back');
  var postDeleteOpen = $('post-delete-open');
  var postDeleteConfirm = $('post-delete-confirm');
  var postDeletePassword = $('post-delete-password');
  var postDeleteSubmit = $('post-delete-submit');
  var postDeleteCancel = $('post-delete-cancel');
  var postDeleteMsg = $('post-delete-msg');

  var commentList = $('comment-list');
  var commentCount = $('comment-count');
  var commentForm = $('comment-form');
  var commentContent = $('comment-content');
  var commentPassword = $('comment-password');
  var commentMsg = $('comment-msg');
  var commentSubmit = $('comment-submit');

  var currentPostId = null;
  var postCooldownUntil = 0;
  var commentCooldownUntil = 0;

  function view(name) {
    if (boardListView) boardListView.hidden = name !== 'list';
    if (boardWriteView) boardWriteView.hidden = name !== 'write';
    if (boardDetailView) boardDetailView.hidden = name !== 'detail';
  }

  function makeBoardItem(post, count) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'board-item';
    btn.setAttribute('data-id', post.id);

    var main = document.createElement('span');
    main.className = 'board-item-main';
    var title = document.createElement('strong');
    title.className = 'board-item-title';
    title.textContent = post.title;
    main.appendChild(title);
    if (count > 0) {
      var badge = document.createElement('span');
      badge.className = 'board-item-badge';
      badge.textContent = '댓글 ' + count;
      main.appendChild(badge);
    }

    var meta = document.createElement('span');
    meta.className = 'board-item-meta';
    var avatar = document.createElement('span');
    avatar.className = 'board-item-avatar';
    avatar.innerHTML = L.avatarHtml(post, post.nickname);
    var nick = document.createElement('span');
    nick.className = 'board-item-nick' + (AS && post.name_color ? ' ' + AS.nameColorClass(post.name_color) : '');
    nick.textContent = post.nickname;
    var date = document.createElement('time');
    date.dateTime = post.created_at || '';
    date.textContent = L.fmtDate(post.created_at);
    meta.appendChild(avatar);
    meta.appendChild(nick);
    meta.appendChild(date);

    btn.appendChild(main);
    btn.appendChild(meta);
    btn.addEventListener('click', function () { openPost(post.id); });
    return btn;
  }

  async function loadPosts() {
    if (!boardList) return;
    boardList.innerHTML = '<p class="board-empty">글을 불러오는 중…</p>';
    var postsRes = await db
      .from('blog_posts')
      .select('id,nickname,title,created_at,user_id,avatar_snapshot,name_color,bubble_style')
      .order('created_at', { ascending: false })
      .limit(100);
    if (postsRes.error) {
      boardList.innerHTML = '<p class="board-empty">' + L.errText(postsRes.error) + '</p>';
      return;
    }
    var posts = postsRes.data || [];
    if (!posts.length) {
      boardList.innerHTML = '<p class="board-empty">아직 글이 없어요. 첫 글을 남겨 보세요.</p>';
      return;
    }
    var counts = {};
    var commentsRes = await db.from('blog_comments').select('post_id').limit(1000);
    if (!commentsRes.error && commentsRes.data) {
      commentsRes.data.forEach(function (c) { counts[c.post_id] = (counts[c.post_id] || 0) + 1; });
    }
    boardList.innerHTML = '';
    posts.forEach(function (p) { boardList.appendChild(makeBoardItem(p, counts[p.id] || 0)); });
  }

  if (writeOpen) {
    writeOpen.addEventListener('click', function () {
      L.setMsg(postMsg, '');
      view('write');
      if (postTitle) postTitle.focus();
    });
  }
  if (writeClose) {
    writeClose.addEventListener('click', function () {
      L.setMsg(postMsg, '');
      view('list');
    });
  }
  if (postContent && postCount) {
    postContent.addEventListener('input', function () {
      L.updateCounter(postContent, postCount, 3000, 2500);
    });
  }

  if (postForm) {
    postForm.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      L.setMsg(postMsg, '');
      var nick = requireNickname();
      if (!nick) return;
      var title = postTitle.value.trim();
      var content = postContent.value.trim();
      var pw = postPassword.value;
      if (!title) { L.setMsg(postMsg, '제목을 적어 주세요.', true); postTitle.focus(); return; }
      if (title.length > 100) { L.setMsg(postMsg, '제목은 100자까지 쓸 수 있어요.', true); return; }
      if (!content) { L.setMsg(postMsg, '내용을 적어 주세요.', true); postContent.focus(); return; }
      if (content.length > 3000) { L.setMsg(postMsg, '내용은 3000자까지 쓸 수 있어요.', true); return; }
      if (pw.length < 4) { L.setMsg(postMsg, '삭제용 비밀번호는 4자 이상으로 정해 주세요.', true); postPassword.focus(); return; }
      var now = Date.now();
      if (now < postCooldownUntil) {
        L.setMsg(postMsg, '잠깐만요, 조금 뒤에 다시 올려 주세요.', true);
        return;
      }
      postSubmit.disabled = true;
      var res = await db.rpc('blog_create_post', {
        p_nickname: nick,
        p_title: title,
        p_content: content,
        p_password: pw,
        p_token: (AA && AA.getToken()) || null
      });
      postSubmit.disabled = false;
      if (res.error) {
        L.setMsg(postMsg, L.errText(res.error), true);
        return;
      }
      if (AA && AA.isLoggedIn()) { try { AA.refresh(); } catch (e) {} }
      postCooldownUntil = Date.now() + 5000;
      postTitle.value = '';
      postContent.value = '';
      postPassword.value = '';
      if (postCount) L.updateCounter(postContent, postCount, 3000, 2500);
      view('list');
      await loadPosts();
    });
  }

  function renderComments(rows) {
    if (!commentList) return;
    commentList.innerHTML = '';
    if (commentCount) commentCount.textContent = String(rows.length);
    if (!rows.length) {
      var p = document.createElement('p');
      p.className = 'comment-empty';
      p.textContent = '아직 댓글이 없어요.';
      commentList.appendChild(p);
      return;
    }
    rows.forEach(function (c) {
      var item = document.createElement('div');
      item.className = 'comment-item';

      var head = document.createElement('div');
      head.className = 'comment-head';
      var cAvatar = document.createElement('span');
      cAvatar.className = 'comment-avatar';
      cAvatar.innerHTML = L.avatarHtml(c, c.nickname);
      var who = document.createElement('strong');
      who.textContent = c.nickname;
      if (AS && c.name_color) who.className = AS.nameColorClass(c.name_color);
      var time = document.createElement('time');
      time.dateTime = c.created_at;
      time.textContent = L.fmtDateTime(c.created_at);
      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'comment-del';
      delBtn.textContent = '삭제';
      head.appendChild(cAvatar);
      head.appendChild(who);
      head.appendChild(time);
      head.appendChild(delBtn);

      var body = document.createElement('p');
      body.className = 'comment-body';
      body.textContent = c.content;

      var box = document.createElement('div');
      box.className = 'delete-confirm comment-delete-box';
      box.hidden = true;
      var pwInput = document.createElement('input');
      pwInput.type = 'password';
      pwInput.maxLength = 100;
      pwInput.placeholder = '댓글 비밀번호';
      pwInput.setAttribute('aria-label', '댓글 삭제 비밀번호');
      var okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'btn btn-ghost btn-sm';
      okBtn.textContent = '삭제하기';
      var cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-text btn-sm';
      cancelBtn.textContent = '닫기';
      var cMsg = document.createElement('p');
      cMsg.className = 'form-msg';
      cMsg.setAttribute('role', 'status');
      box.appendChild(pwInput);
      box.appendChild(okBtn);
      box.appendChild(cancelBtn);
      box.appendChild(cMsg);

      delBtn.addEventListener('click', function () {
        box.hidden = !box.hidden;
        if (!box.hidden) pwInput.focus();
      });
      cancelBtn.addEventListener('click', function () { box.hidden = true; L.setMsg(cMsg, ''); });
      okBtn.addEventListener('click', async function () {
        L.setMsg(cMsg, '');
        var pw = pwInput.value;
        if (!pw) { L.setMsg(cMsg, '비밀번호를 적어 주세요.', true); return; }
        okBtn.disabled = true;
        var res = await db.rpc('blog_delete_comment', { p_id: c.id, p_password: pw });
        okBtn.disabled = false;
        if (res.error) { L.setMsg(cMsg, L.errText(res.error), true); return; }
        if (!res.data) { L.setMsg(cMsg, '비밀번호가 맞지 않아요.', true); return; }
        await refreshComments();
      });

      item.appendChild(head);
      item.appendChild(body);
      item.appendChild(box);
      commentList.appendChild(item);
    });
  }

  async function refreshComments() {
    if (!currentPostId) return;
    var res = await db
      .from('blog_comments')
      .select('id,post_id,nickname,content,created_at,user_id,avatar_snapshot,name_color,bubble_style')
      .eq('post_id', currentPostId)
      .order('created_at', { ascending: true })
      .limit(500);
    if (res.error) {
      if (commentList) commentList.innerHTML = '<p class="comment-empty">' + L.errText(res.error) + '</p>';
      return;
    }
    renderComments(res.data || []);
  }

  async function openPost(id) {
    currentPostId = id;
    view('detail');
    L.setMsg(postDeleteMsg, '');
    if (postDeleteConfirm) postDeleteConfirm.hidden = true;
    if (postDeletePassword) postDeletePassword.value = '';
    if (detailTitle) detailTitle.textContent = '불러오는 중…';
    if (detailMeta) detailMeta.textContent = '';
    if (detailContent) detailContent.textContent = '';
    if (commentList) commentList.innerHTML = '';
    if (commentCount) commentCount.textContent = '0';
    L.setMsg(commentMsg, '');

    var res = await db
      .from('blog_posts')
      .select('id,nickname,title,content,created_at,user_id,avatar_snapshot,name_color,bubble_style')
      .eq('id', id)
      .maybeSingle();
    if (res.error) {
      if (detailTitle) detailTitle.textContent = '글을 불러오지 못했어요';
      if (detailContent) detailContent.textContent = L.errText(res.error);
      return;
    }
    if (!res.data) {
      if (detailTitle) detailTitle.textContent = '이미 지워진 글이에요';
      if (detailContent) detailContent.textContent = '목록으로 돌아가 다른 글을 봐 주세요.';
      return;
    }
    if (detailTitle) detailTitle.textContent = res.data.title;
    if (detailMeta) {
      detailMeta.innerHTML = '';
      var dAvatar = document.createElement('span');
      dAvatar.className = 'board-detail-avatar';
      dAvatar.innerHTML = L.avatarHtml(res.data, res.data.nickname);
      var dWho = document.createElement('strong');
      dWho.textContent = res.data.nickname;
      if (AS && res.data.name_color) dWho.className = AS.nameColorClass(res.data.name_color);
      var dTime = document.createElement('time');
      dTime.dateTime = res.data.created_at || '';
      dTime.textContent = L.fmtDateTime(res.data.created_at);
      detailMeta.appendChild(dAvatar);
      detailMeta.appendChild(dWho);
      detailMeta.appendChild(dTime);
    }
    if (detailContent) detailContent.textContent = res.data.content;
    await refreshComments();
    if (boardDetailView && boardDetailView.scrollIntoView) {
      boardDetailView.scrollIntoView({ block: 'nearest' });
    }
  }

  if (detailBack) {
    detailBack.addEventListener('click', function () {
      currentPostId = null;
      view('list');
      loadPosts();
    });
  }

  if (postDeleteOpen) {
    postDeleteOpen.addEventListener('click', function () {
      if (postDeleteConfirm) postDeleteConfirm.hidden = false;
      if (postDeletePassword) postDeletePassword.focus();
    });
  }
  if (postDeleteCancel) {
    postDeleteCancel.addEventListener('click', function () {
      if (postDeleteConfirm) postDeleteConfirm.hidden = true;
      L.setMsg(postDeleteMsg, '');
    });
  }
  if (postDeleteSubmit) {
    postDeleteSubmit.addEventListener('click', async function () {
      L.setMsg(postDeleteMsg, '');
      if (!currentPostId) return;
      var pw = postDeletePassword ? postDeletePassword.value : '';
      if (!pw) { L.setMsg(postDeleteMsg, '비밀번호를 적어 주세요.', true); return; }
      postDeleteSubmit.disabled = true;
      var res = await db.rpc('blog_delete_post', { p_id: currentPostId, p_password: pw });
      postDeleteSubmit.disabled = false;
      if (res.error) { L.setMsg(postDeleteMsg, L.errText(res.error), true); return; }
      if (!res.data) { L.setMsg(postDeleteMsg, '비밀번호가 맞지 않아요.', true); return; }
      currentPostId = null;
      view('list');
      await loadPosts();
    });
  }

  L.bindEnterSubmit(commentContent, commentForm);

  if (commentForm) {
    commentForm.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      L.setMsg(commentMsg, '');
      if (!currentPostId) return;
      var nick = requireNickname();
      if (!nick) return;
      var text = commentContent.value.trim();
      var pw = commentPassword.value;
      if (!text) { L.setMsg(commentMsg, '댓글 내용을 적어 주세요.', true); commentContent.focus(); return; }
      if (text.length > 1000) { L.setMsg(commentMsg, '댓글은 1000자까지 쓸 수 있어요.', true); return; }
      if (pw.length < 4) { L.setMsg(commentMsg, '삭제용 비밀번호는 4자 이상으로 정해 주세요.', true); commentPassword.focus(); return; }
      var now = Date.now();
      if (now < commentCooldownUntil) {
        L.setMsg(commentMsg, '잠깐만요, 조금 뒤에 다시 올려 주세요.', true);
        return;
      }
      commentSubmit.disabled = true;
      var res = await db.rpc('blog_create_comment', {
        p_post_id: currentPostId,
        p_nickname: nick,
        p_content: text,
        p_password: pw,
        p_token: (AA && AA.getToken()) || null
      });
      commentSubmit.disabled = false;
      if (res.error) {
        L.setMsg(commentMsg, L.errText(res.error), true);
        return;
      }
      if (AA && AA.isLoggedIn()) { try { AA.refresh(); } catch (e) {} }
      commentCooldownUntil = Date.now() + 3000;
      commentContent.value = '';
      commentPassword.value = '';
      await refreshComments();
    });
  }

  /* ---------- start ---------- */
  room.start();
  loadPosts();
})();
