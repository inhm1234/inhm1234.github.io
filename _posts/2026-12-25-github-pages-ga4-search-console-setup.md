---
layout: post
title: "깃허브 블로그 방문자 집계, 화면 카운터 없이 GA4·서치콘솔·네이버 서치어드바이저 붙인 정리"
date: 2026-12-25 09:05:00 +0900
last_modified_at: 2027-01-02 16:25:00 +0900
categories: [나눌 것들]
tags: [GitHub Pages, GA4, 서치콘솔, 블로그 운영]
description: "GitHub Pages 블로그에 화면 카운터 없이 GA4·서치콘솔·네이버 서치어드바이저를 무료로 붙인 기록. /?me=1로 내 방문 빼기, future: false 날짜 실수, sitemap.xml 확인까지 적었다."
image: /assets/img/ga4-search-setup-checklist.png
---
<div class="post-tldr" role="note" aria-label="3줄 핵심 요약">
  <p class="post-tldr-label">3줄 핵심 요약</p>
  <ul class="post-tldr-list">
    <li><span class="post-tldr-key">무료 집계</span><span>화면 카운터 없이 <strong>GA4·구글 서치콘솔·네이버 서치어드바이저</strong> 3종 연동</span></li>
    <li><span class="post-tldr-key">내 방문 제외</span><span><code>/?me=1</code> 접속으로 localStorage 저장 + <code>navigator.webdriver</code> 자동 차단</span></li>
    <li><span class="post-tldr-key">핵심 팁</span><span><code>history.replaceState</code>로 URL 정리 · 배포 확인용 헤드리스 브라우저 오염 방지</span></li>
  </ul>
</div>
블로그를 열고 나서 제일 궁금한 건 "오늘 몇 명이나 들어왔나"였다. 그런데 막상 그 숫자를 홈 화면에 크게 걸어 두고 싶지는 않았다. 하루에 두 명, 세 명 들어오는 숫자를 대문에 붙여 놓는 것도 그렇고, 화면에 카운터를 띄우려면 서버나 데이터베이스도 하나 더 붙여야 해서 번거로웠다.

그래서 화면에는 아무것도 안 보이게 두고, 뒤에서 조용히 세는 쪽으로 정리했다. 깃허브 페이지스(GitHub Pages) 블로그에 GA4랑 구글 서치콘솔, 네이버 서치어드바이저를 무료로 붙인 순서를 적어 둔다. 직접 하면서 걸린 것들 위주다.

<figure class="shot wide"><img src="/assets/img/blog-home-2026-12-25.jpg" alt="상상둥의 작업실 홈 화면 — 상단 메뉴와 대문 문구, 〈여행자 키우기〉 카드가 있고 방문자 숫자 카운터는 보이지 않는다" width="1200" height="630"><figcaption>지금 작업실 홈. 방문자 숫자 카운터는 없다. 집계는 GA4에서만 본다.</figcaption></figure>

## GA4는 화면에 안 보이게, 뒤에서만

GA4는 구글 애널리틱스의 새 버전이다. `analytics.google.com`에서 속성 하나를 만들고, 웹 데이터 스트림을 추가해서 주소에 블로그 주소를 넣으면 `G-`로 시작하는 측정 ID가 나온다. 그걸 `_includes/head.html`의 `<head>` 안에 넣으면 끝이다.

보통은 구글 애널리틱스가 주는 gtag 스니펫을 그대로 붙이지만, 내 방문을 빼려고 조금 다르게 썼다.

```html
<script>
  // /?me=1 → 이 브라우저는 집계 제외, /?me=0 → 다시 포함
  var q = new URLSearchParams(location.search);
  if (q.get('me') === '1') localStorage.setItem('ga_exclude_owner', '1');
  if (q.get('me') === '0') localStorage.removeItem('ga_exclude_owner');

  var excluded = localStorage.getItem('ga_exclude_owner') === '1'
    || navigator.webdriver === true;   // 자동화 브라우저도 제외
  if (excluded) window['ga-disable-G-XXXXXXXXXX'] = true;
  // else: gtag('config', 'G-XXXXXXXXXX') 실행
</script>
```

`?me=1`을 주소 끝에 붙여 한 번 열면 그 브라우저의 `localStorage`에 표시가 남고, 그때부터 GA4 스크립트 자체를 안 불러온다. `?me=0`으로 다시 열면 원래대로 돌아온다. 주소창에 남은 `?me=1`은 `history.replaceState`로 지워 둬서, 그 상태로 링크를 복사해도 티가 안 난다.

폰이랑 PC, 다른 브라우저는 각각 따로 한 번씩 눌러 줘야 한다. 시크릿 창을 쓰거나 브라우저 데이터를 지우면 표시도 같이 사라진다.

`navigator.webdriver`는 브라우저를 코드로 자동 조작할 때 참이 되는 값이다. 배포가 잘 됐는지 확인하느라 헤드리스 브라우저로 페이지를 여는 일이 많은데, 그 방문까지 통계에 섞이면 숫자가 이상해진다. 그래서 이 값이 참이면 아예 GA4를 안 싣는다.

이렇게 해 두니 밤에 레이아웃 확인하느라 열 번을 새로고침해도 조회 수가 안 올라간다. 블로그를 연 지 이틀째쯤 GA4 실시간 화면에 2명, 누적 활성 4명이 찍혀 있었는데, 그 숫자 중에 내가 몇 번이었는지 알 수 없던 게 은근 신경 쓰였다. 지금은 테스트로 들어간 방문은 깔끔하게 빠진다.

하나 더, GA4 실시간 화면은 지금 들어온 사람을 바로 보여 주지만 일반 보고서 숫자는 몇 시간에서 하루 이틀 늦게 차오른다. 실시간만 보다가 보고서가 비어 보여도 당황하지 않으면 된다.

개인정보처리방침(`/privacy/`)에는 GA4와 서치콘솔을 쓴다는 내용을 적어 뒀다. 보는 사람이 나뿐이어도, 어떤 도구를 쓰는지는 밝혀 두는 게 맞다고 봤다.

<figure class="shot wide"><img src="/assets/img/ga4-search-setup-checklist.png" alt="블로그 운영 체크리스트 도표 — GA4·구글 서치콘솔·네이버 서치어드바이저 연결, /?me=1로 내 방문 빼기, 글 쓰기부터 sitemap·색인까지 발행 흐름" width="1200" height="630" loading="lazy"><figcaption>지금 블로그에 붙어 있는 것들과 발행 흐름을 한 장으로 정리해 봤다.</figcaption></figure>

## 구글 서치콘솔과 sitemap.xml

서치콘솔은 구글 검색에 내 글이 등록됐는지 보는 곳이다. `search.google.com/search-console`에서 URL 접두어 방식을 골라 `https://inhm1234.github.io/`를 넣었다. 도메인 방식은 DNS 레코드를 건드려야 해서, 깃허브 페이지스에는 접두어 방식이 편하다.

소유확인은 메타태그로 했다. 서치콘솔이 주는 `<meta name="google-site-verification" content="...">` 한 줄을 `_includes/head.html`의 `<head>` 안에 넣고 다시 빌드하면 확인이 끝난다. 파일로 확인하고 싶으면 받은 HTML 파일을 저장소 루트에 넣어도 된다.

그다음 `sitemap.xml`을 제출한다. 이 블로그의 `sitemap.xml`은 Jekyll이 빌드할 때 사이트의 페이지와 글 목록을 훑어서 만들어 주는 방식이다. 여기서 한 번 실수한 게, 모든 페이지를 그대로 넣었더니 `assets/` 아래 파일 주소까지 들어간 적이 있다. {% raw %}`{% unless p.url contains '/assets/' %}`{% endraw %}로 건너뛰게 고치고, `robots.txt`나 `feed.xml`처럼 사이트맵에 넣으면 안 되는 파일은 front matter에 `sitemap: false`를 붙였다.

새 글을 푸시한 뒤 `https://inhm1234.github.io/sitemap.xml`을 열어서 새 주소가 생겼는지 보면 빌드가 제대로 됐는지도 같이 확인된다. `feed.xml`에도 새 글이 들어갔는지 한 번 보면 좋다.

서치콘솔은 제출한다고 바로 검색에 뜨는 게 아니다. 색인에 들어가는 데 며칠이 걸리고, 그동안 "발견됨 - 현재 색인이 생성되지 않음" 같은 상태가 뜨기도 한다. 조급하게 지우고 다시 제출하기보다는 기다리는 편이 낫다.

## 네이버 서치어드바이저는 파일 하나

`searchadvisor.naver.com`에서 사이트 등록을 누르고 소유확인을 고르면 HTML 파일을 하나 준다. 이름이 `naver`로 시작하는 파일인데, 받은 그대로 저장소 루트에 올리면 된다. `https://inhm1234.github.io/naverxxxx.html`로 열어서 내용이 보이면 소유확인이 된다.

이 파일은 한 번 올리면 지우지 말아야 한다. 지우면 확인이 풀리고, 나중에 사이트맵을 다시 제출하거나 통계를 볼 때 소유확인을 처음부터 다시 해야 한다. 나는 그게 싫어서 커밋하기 전에 `git status`로 매번 확인한다. 건드리면 안 되는 파일 목록에 적어 둬도 좋다.

네이버도 사이트맵을 넣는 칸이 있어서 구글에 제출한 것과 같은 `sitemap.xml` 주소를 넣었다.

`robots.txt`도 한 번 확인한다. 지금은 이렇게 되어 있다.

```
User-agent: *
Allow: /
Disallow: /404.html

Sitemap: https://inhm1234.github.io/sitemap.xml
```

`robots.txt`와 `sitemap.xml` 맨 위에는 `---`로 감싼 front matter를 붙여 뒀다. 그래야 Jekyll이 Liquid 문법({% raw %}`{{ '/sitemap.xml' | absolute_url }}`{% endraw %})을 읽어서 주소를 채워 준다. 안 붙이면 중괄호가 글자 그대로 나온다.

## future: false에 걸리면 글이 안 뜬다

발행할 때 제일 무서운 건 빌드는 성공했는데 새 글 주소가 404로 뜨는 경우다. 우리 `_config.yml`에는 `future: false`가 걸려 있다. 글의 date가 빌드 시각보다 미래면 Jekyll이 그 글을 아예 빌드에서 빼 버린다.

자동으로 아침 9시에 올리는 글이면 date를 `2026-12-25 09:05:00 +0900`처럼 지금 시각이나 그보다 조금 이전으로 적는다. 오늘 이 글도 9시 5분으로 적었고, 푸시하고 40~50초쯤 뒤에 깃허브 페이지스 빌드가 끝났다. 혹시 시간을 잘못 적어서 글이 안 보이면 커밋을 다시 하지 말고 date부터 열어 보면 된다.

시간대를 빼먹지 않는 것도 중요하다. `+0900`을 안 붙이면 빌드 환경 시간대에 따라 몇 시간이 어긋날 수 있다. `_config.yml`에 `timezone: Asia/Seoul`을 적어 두긴 했지만, front matter에도 `+0900`을 같이 적는 게 마음이 편하다.

그리고 `_posts`에 파일을 올렸는데 목록에 안 보이면 파일 이름부터 확인한다. Jekyll은 `2026-12-25-slug.md`처럼 날짜로 시작하는 이름만 글으로 읽는다. 띄어쓰기나 대문자가 섞여도 조용히 무시된다.

## 푸시하고 나서 확인하는 것

커밋하고 `main`에 푸시한다고 끝이 아니다. 깃허브 페이지스가 빌드를 마칠 때까지 보통 40~50초가 걸린다. `gh api repos/inhm1234/inhm1234.github.io/pages/builds/latest --jq '{status,error}'`로 `built`가 뜨는지 보고, 새 글 주소랑 이미지 주소를 하나씩 열어 200이 나오는지 확인한다. 이미지 경로 하나 잘못되면 글은 멀쩡한데 사진만 깨져 있으니까.

그다음 `sitemap.xml`과 `feed.xml`에 새 글이 들어갔는지 본다. 서치콘솔이나 네이버 쪽은 여기까지 확인하고 나중에 천천히 보면 된다.

정리하면 화면에 카운터 하나 없이 GA4, 서치콘솔, 네이버 서치어드바이저를 다 무료로 붙였다. 서버도 데이터베이스도 필요 없다. 깃허브 페이지스는 글을 보여 주는 일만 하고, 숫자를 세는 건 구글과 네이버가 대신 해 준다.

지금은 실시간 화면에 몇 명 들어왔는지 슬쩍 보고 끄는 정도면 충분하다. 그 숫자를 대문에 걸지 않아도 된다는 게 이렇게 편할 줄은 몰랐다.

블로그 이미지를 70MB에서 6.7MB로 줄인 기록은 [이 글](/blog/2026/12/22/webgame-asset-optimization-60fps/)에, 지금까지 만든 것들은 [만든 것들](/made/)에 모아 뒀다.
