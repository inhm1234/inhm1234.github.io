(function () {
  var root = document.documentElement;
  var themeBtn = document.querySelector('.theme-toggle');

  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', t === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
      themeBtn.setAttribute('title', t === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
    }
  }

  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', next); } catch (e) {}
      applyTheme(next);
    });
  }

  // Decorative loop videos: pause (poster stays visible) when the user prefers reduced motion.
  var autoVideos = document.querySelectorAll('video[autoplay]');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (autoVideos.length && reduceMotion) {
    var applyVideoMotion = function () {
      var reduce = reduceMotion.matches;
      for (var i = 0; i < autoVideos.length; i++) {
        var v = autoVideos[i];
        if (reduce) {
          v.removeAttribute('autoplay');
          try { v.pause(); } catch (e) {}
        } else if (v.paused) {
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        }
      }
    };
    applyVideoMotion();
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', applyVideoMotion);
    else if (reduceMotion.addListener) reduceMotion.addListener(applyVideoMotion);
  }

  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    function closeNav() {
      nav.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', '메뉴 열기');
    }
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    });
    nav.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('a')) closeNav();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) closeNav();
    });
  }
})();
