---
layout: default
title: "만든 것들"
description: "직접 만들어 지금 굴러가는 것들 — 〈여행자 키우기〉, 〈오늘의숲〉, 〈촉감런〉, 〈오늘의 운세코드〉를 한눈에 보고 바로 눌러볼 수 있습니다."
permalink: /made/
---
<section class="wrap page-head">
  <h1>만든 것들</h1>
  <p class="lead">직접 만들어 지금 굴러가는 것들입니다. 설치 없이 브라우저에서 바로 열리는 것들이니, 궁금한 거 한번 눌러보고 가세요.</p>
</section>

<section class="wrap made-list" aria-label="만든 것들 목록">
  {% for item in site.data.made %}
  <article class="made-item" id="{{ item.id }}">
    <p class="made-status">{{ item.status }}</p>
    <h2 class="made-title">{{ item.name }}</h2>
    <p class="made-desc">{{ item.desc }}</p>
    <p class="made-actions">
      <a href="{{ item.url }}" target="_blank" rel="noopener">{{ item.cta }}</a>
      {% if item.link_url and item.link_url != "" %}
      <span class="sep" aria-hidden="true">·</span>
      <a href="{{ item.link_url | relative_url }}">{{ item.link_label }}</a>
      {% endif %}
    </p>
  </article>
  {% endfor %}
</section>

<section class="wrap made-foot">
  <p>새로 만드는 것이 생기면 이 페이지에 하나씩 추가합니다.</p>
  <p><a href="{{ '/posts/' | relative_url }}">작업실 글 보러 가기 →</a></p>
</section>
