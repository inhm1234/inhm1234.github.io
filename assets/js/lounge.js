(function () {
  'use strict';

  var SUPABASE_URL = 'https://xdcsppaptcmgpvnzgoab.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_oMrSqUFX9UM1n4Ks-AhYKw_OvcZOfPs';
  var NICK_KEY = 'lounge_nickname';

  var $ = function (id) { return document.getElementById(id); };

  var db = null;
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  }

  /* ---------- helpers ---------- */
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

  function errText(error) {
    var msg = error && error.message ? String(error.message) : '';
    if (!msg || /Failed to fetch|NetworkError|Load failed|fetch failed/i.test(msg)) {
      return '연결이 잠시 끊겼어요. 인터넷을 확인하고 다시 해 보세요.';
    }
    if (/blog_create_post|blog_delete_post|blog_create_comment|blog_delete_comment/.test(msg) && /function/i.test(msg)) {
      return '지금은 글을 저장할 수 없어요. 잠시 뒤 다시 해 보세요.';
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

  /* ---------- nickname ---------- */
  var nickInput = $('lounge-nickname');
  var lastNick = '';
  var presenceChannel = null;

  var NICK_WORDS = [
    '여행자', '산책냥', '구름빵', '느린달', '창가자리', '따뜻한차', '낮잠고양이', '산들바람',
    '하늘조각', '달빛산책', '소풍가방', '도토리', '해바라기', '반딧불', '민들레', '토닥토닥',
    '별헤는밤', '느긋한오후', '꽃잎편지', '고양이발'
  ];

  function randomNickname() {
    var word = NICK_WORDS[Math.floor(Math.random() * NICK_WORDS.length)];
    var num = Math.floor(Math.random() * 90) + 10;
    return word + num;
  }

  function getNickname() {
    return nickInput ? nickInput.value.trim() : '';
  }

  function saveNickname(value) {
    var v = (value || '').trim();
    if (!v) return;
    lastNick = v;
    try { localStorage.setItem(NICK_KEY, v); } catch (e) {}
  }

  function syncPresenceNick() {
    if (presenceChannel) {
      try { presenceChannel.track({ nickname: getNickname() || '손님' }); } catch (e) {}
    }
  }

  if (nickInput) {
    var savedNick = '';
    try { savedNick = (localStorage.getItem(NICK_KEY) || '').trim(); } catch (e) {}
    if (!savedNick) {
      savedNick = randomNickname();
      try { localStorage.setItem(NICK_KEY, savedNick); } catch (e) {}
    }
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
        nickInput.value = lastNick || randomNickname();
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
    if (!nickInput) return '';
    var nick = getNickname();
    if (!nick) {
      nick = lastNick || randomNickname();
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

  /* ---------- chat ---------- */
  var chatLog = $('chat-log');
  var chatForm = $('chat-form');
  var chatInput = $('chat-input');
  var chatCount = $('chat-count');
  var chatMsg = $('chat-msg');
  var chatSend = $('chat-send');
  var chatOnline = $('chat-online');
  var chatSeen = {};
  var chatCooldownUntil = 0;

  function refreshOwnMessages() {
    if (!chatLog) return;
    var me = getNickname();
    var items = chatLog.querySelectorAll('.chat-item');
    items.forEach(function (el) {
      el.classList.toggle('is-mine', !!me && el.dataset.nickname === me);
    });
  }

  function chatEmpty() {
    if (chatLog && !chatLog.querySelector('.chat-item')) {
      var p = document.createElement('p');
      p.className = 'chat-empty';
      p.textContent = '아직 대화가 없어요. 먼저 한마디 건네 보세요.';
      chatLog.appendChild(p);
    }
  }

  function addChatMessage(row, isNew) {
    if (!chatLog || !row || !row.id || chatSeen[row.id]) return;
    chatSeen[row.id] = true;
    var empty = chatLog.querySelector('.chat-empty');
    if (empty) empty.remove();

    var nearBottom = chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight < 90;

    var item = document.createElement('div');
    var nick = row.nickname || '손님';
    item.className = 'chat-item' + (nick === getNickname() ? ' is-mine' : '');
    item.dataset.id = row.id;
    item.dataset.nickname = nick;

    var head = document.createElement('div');
    head.className = 'chat-item-head';
    var who = document.createElement('strong');
    who.textContent = nick;
    var time = document.createElement('time');
    time.dateTime = row.created_at || '';
    time.textContent = fmtTime(row.created_at);
    head.appendChild(who);
    head.appendChild(time);

    var body = document.createElement('p');
    body.textContent = row.message || '';

    item.appendChild(head);
    item.appendChild(body);
    chatLog.appendChild(item);

    if (isNew || nearBottom) chatLog.scrollTop = chatLog.scrollHeight;
  }

  async function loadChat() {
    var res = await db
      .from('blog_chat_messages')
      .select('id,nickname,message,created_at')
      .order('created_at', { ascending: false })
      .limit(80);
    if (res.error) {
      if (chatLog) chatLog.innerHTML = '<p class="chat-empty">' + errText(res.error) + '</p>';
      return;
    }
    var rows = (res.data || []).slice().reverse();
    if (chatLog) chatLog.innerHTML = '';
    chatSeen = {};
    rows.forEach(function (r) { addChatMessage(r, false); });
    chatEmpty();
    if (chatLog) chatLog.scrollTop = chatLog.scrollHeight;
  }

  function subscribeChat() {
    var presenceKey = 'tab-' + Math.random().toString(36).slice(2, 10);
    presenceChannel = db.channel('lounge-chat', {
      config: { presence: { key: presenceKey } }
    });

    presenceChannel
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'blog_chat_messages' }, function (payload) {
        if (payload && payload.new) addChatMessage(payload.new, true);
      })
      .on('presence', { event: 'sync' }, function () {
        var state = presenceChannel.presenceState();
        var count = Object.keys(state).length;
        if (chatOnline) chatOnline.textContent = count > 0 ? '지금 ' + count + '명 접속 중' : '연결 중';
      })
      .subscribe(function (status) {
        if (status === 'SUBSCRIBED') {
          syncPresenceNick();
          if (chatOnline && chatOnline.textContent === '연결 중') {
            var state = presenceChannel.presenceState();
            var count = Object.keys(state).length;
            chatOnline.textContent = count > 0 ? '지금 ' + count + '명 접속 중' : '연결됨';
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (chatOnline) chatOnline.textContent = '다시 연결하는 중';
        }
      });
  }

  if (chatInput && chatCount) {
    chatInput.addEventListener('input', function () {
      updateCounter(chatInput, chatCount, 500, 400);
    });
  }

  bindEnterSubmit(chatInput, chatForm);

  if (chatForm) {
    chatForm.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      setMsg(chatMsg, '');
      var nick = requireNickname();
      if (!nick) return;
      var text = chatInput.value.trim();
      if (!text) { setMsg(chatMsg, '보낼 메시지를 적어 주세요.', true); chatInput.focus(); return; }
      if (text.length > 500) { setMsg(chatMsg, '메시지는 500자까지 쓸 수 있어요.', true); return; }
      var now = Date.now();
      if (now < chatCooldownUntil) {
        var wait = Math.ceil((chatCooldownUntil - now) / 1000);
        setMsg(chatMsg, '너무 빨라요. ' + wait + '초 뒤에 다시 보내 주세요.', true);
        return;
      }
      chatSend.disabled = true;
      var res = await db
        .from('blog_chat_messages')
        .insert({ nickname: nick, message: text })
        .select('id,nickname,message,created_at')
        .single();
      chatSend.disabled = false;
      if (res.error) {
        setMsg(chatMsg, errText(res.error), true);
        return;
      }
      chatCooldownUntil = Date.now() + 2000;
      chatInput.value = '';
      if (chatCount) updateCounter(chatInput, chatCount, 500, 400);
      if (res.data) addChatMessage(res.data, true);
      chatInput.focus();
    });
  }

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
    var nick = document.createElement('span');
    nick.className = 'board-item-nick';
    nick.textContent = post.nickname;
    var date = document.createElement('time');
    date.dateTime = post.created_at || '';
    date.textContent = fmtDate(post.created_at);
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
      .select('id,nickname,title,created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (postsRes.error) {
      boardList.innerHTML = '<p class="board-empty">' + errText(postsRes.error) + '</p>';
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
      setMsg(postMsg, '');
      view('write');
      if (postTitle) postTitle.focus();
    });
  }
  if (writeClose) {
    writeClose.addEventListener('click', function () {
      setMsg(postMsg, '');
      view('list');
    });
  }
  if (postContent && postCount) {
    postContent.addEventListener('input', function () {
      updateCounter(postContent, postCount, 3000, 2500);
    });
  }

  if (postForm) {
    postForm.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      setMsg(postMsg, '');
      var nick = requireNickname();
      if (!nick) return;
      var title = postTitle.value.trim();
      var content = postContent.value.trim();
      var pw = postPassword.value;
      if (!title) { setMsg(postMsg, '제목을 적어 주세요.', true); postTitle.focus(); return; }
      if (title.length > 100) { setMsg(postMsg, '제목은 100자까지 쓸 수 있어요.', true); return; }
      if (!content) { setMsg(postMsg, '내용을 적어 주세요.', true); postContent.focus(); return; }
      if (content.length > 3000) { setMsg(postMsg, '내용은 3000자까지 쓸 수 있어요.', true); return; }
      if (pw.length < 4) { setMsg(postMsg, '삭제용 비밀번호는 4자 이상으로 정해 주세요.', true); postPassword.focus(); return; }
      var now = Date.now();
      if (now < postCooldownUntil) {
        setMsg(postMsg, '잠깐만요, 조금 뒤에 다시 올려 주세요.', true);
        return;
      }
      postSubmit.disabled = true;
      var res = await db.rpc('blog_create_post', {
        p_nickname: nick,
        p_title: title,
        p_content: content,
        p_password: pw
      });
      postSubmit.disabled = false;
      if (res.error) {
        setMsg(postMsg, errText(res.error), true);
        return;
      }
      postCooldownUntil = Date.now() + 5000;
      postTitle.value = '';
      postContent.value = '';
      postPassword.value = '';
      if (postCount) updateCounter(postContent, postCount, 3000, 2500);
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
      var who = document.createElement('strong');
      who.textContent = c.nickname;
      var time = document.createElement('time');
      time.dateTime = c.created_at;
      time.textContent = fmtDateTime(c.created_at);
      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'comment-del';
      delBtn.textContent = '삭제';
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
      cancelBtn.addEventListener('click', function () { box.hidden = true; setMsg(cMsg, ''); });
      okBtn.addEventListener('click', async function () {
        setMsg(cMsg, '');
        var pw = pwInput.value;
        if (!pw) { setMsg(cMsg, '비밀번호를 적어 주세요.', true); return; }
        okBtn.disabled = true;
        var res = await db.rpc('blog_delete_comment', { p_id: c.id, p_password: pw });
        okBtn.disabled = false;
        if (res.error) { setMsg(cMsg, errText(res.error), true); return; }
        if (!res.data) { setMsg(cMsg, '비밀번호가 맞지 않아요.', true); return; }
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
      .select('id,post_id,nickname,content,created_at')
      .eq('post_id', currentPostId)
      .order('created_at', { ascending: true })
      .limit(500);
    if (res.error) {
      if (commentList) commentList.innerHTML = '<p class="comment-empty">' + errText(res.error) + '</p>';
      return;
    }
    renderComments(res.data || []);
  }

  async function openPost(id) {
    currentPostId = id;
    view('detail');
    setMsg(postDeleteMsg, '');
    if (postDeleteConfirm) postDeleteConfirm.hidden = true;
    if (postDeletePassword) postDeletePassword.value = '';
    if (detailTitle) detailTitle.textContent = '불러오는 중…';
    if (detailMeta) detailMeta.textContent = '';
    if (detailContent) detailContent.textContent = '';
    if (commentList) commentList.innerHTML = '';
    if (commentCount) commentCount.textContent = '0';
    setMsg(commentMsg, '');

    var res = await db
      .from('blog_posts')
      .select('id,nickname,title,content,created_at')
      .eq('id', id)
      .maybeSingle();
    if (res.error) {
      if (detailTitle) detailTitle.textContent = '글을 불러오지 못했어요';
      if (detailContent) detailContent.textContent = errText(res.error);
      return;
    }
    if (!res.data) {
      if (detailTitle) detailTitle.textContent = '이미 지워진 글이에요';
      if (detailContent) detailContent.textContent = '목록으로 돌아가 다른 글을 봐 주세요.';
      return;
    }
    if (detailTitle) detailTitle.textContent = res.data.title;
    if (detailMeta) detailMeta.textContent = res.data.nickname + ' · ' + fmtDateTime(res.data.created_at);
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
      setMsg(postDeleteMsg, '');
    });
  }
  if (postDeleteSubmit) {
    postDeleteSubmit.addEventListener('click', async function () {
      setMsg(postDeleteMsg, '');
      if (!currentPostId) return;
      var pw = postDeletePassword ? postDeletePassword.value : '';
      if (!pw) { setMsg(postDeleteMsg, '비밀번호를 적어 주세요.', true); return; }
      postDeleteSubmit.disabled = true;
      var res = await db.rpc('blog_delete_post', { p_id: currentPostId, p_password: pw });
      postDeleteSubmit.disabled = false;
      if (res.error) { setMsg(postDeleteMsg, errText(res.error), true); return; }
      if (!res.data) { setMsg(postDeleteMsg, '비밀번호가 맞지 않아요.', true); return; }
      currentPostId = null;
      view('list');
      await loadPosts();
    });
  }

  bindEnterSubmit(commentContent, commentForm);

  if (commentForm) {
    commentForm.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      setMsg(commentMsg, '');
      if (!currentPostId) return;
      var nick = requireNickname();
      if (!nick) return;
      var text = commentContent.value.trim();
      var pw = commentPassword.value;
      if (!text) { setMsg(commentMsg, '댓글 내용을 적어 주세요.', true); commentContent.focus(); return; }
      if (text.length > 1000) { setMsg(commentMsg, '댓글은 1000자까지 쓸 수 있어요.', true); return; }
      if (pw.length < 4) { setMsg(commentMsg, '삭제용 비밀번호는 4자 이상으로 정해 주세요.', true); commentPassword.focus(); return; }
      var now = Date.now();
      if (now < commentCooldownUntil) {
        setMsg(commentMsg, '잠깐만요, 조금 뒤에 다시 올려 주세요.', true);
        return;
      }
      commentSubmit.disabled = true;
      var res = await db.rpc('blog_create_comment', {
        p_post_id: currentPostId,
        p_nickname: nick,
        p_content: text,
        p_password: pw
      });
      commentSubmit.disabled = false;
      if (res.error) {
        setMsg(commentMsg, errText(res.error), true);
        return;
      }
      commentCooldownUntil = Date.now() + 3000;
      commentContent.value = '';
      commentPassword.value = '';
      await refreshComments();
    });
  }

  /* ---------- start ---------- */
  loadChat();
  subscribeChat();
  loadPosts();
})();
