---
layout: default
title: "만든 것들"
description: "1인 개발자 상상둥(IHM Studio)이 직접 만들어 지금 굴러가는 것들 — 〈여행자 키우기〉, 〈오늘의숲〉, 〈촉감런〉, 〈오늘의 운세코드〉를 한눈에 보고 바로 눌러볼 수 있습니다."
permalink: /made/
---
<section class="wrap page-head">
  <p class="eyebrow">MADE BY 상상둥 · IHM STUDIO</p>
  <h1>🎮 만든 것들</h1>
  <p class="lead">1인 개발자 상상둥이 직접 만들어 지금 굴러가는 것들입니다. 설치 없이 브라우저에서 바로 열리는 것들이니, 궁금한 거 한번 눌러보고 가세요.</p>
</section>

<section class="wrap section-tight" aria-label="만든 서비스 목록">
  <div class="made-grid">
    {% for item in site.data.made %}
    <article class="made-card" id="{{ item.id }}">
      <div class="made-card-top">
        <span class="made-card-emoji" aria-hidden="true">{{ item.emoji }}</span>
        <span class="made-status">{{ item.status }}</span>
      </div>
      <h2 class="made-card-title">{{ item.name }}</h2>
      <p class="made-card-desc">{{ item.desc }}</p>
      <ul class="made-features">
        {% for f in item.features %}
        <li>{{ f }}</li>
        {% endfor %}
      </ul>
      <div class="made-actions">
        <a class="btn btn-primary" href="{{ item.url }}" target="_blank" rel="noopener">{{ item.cta }} ↗</a>
        {% if item.link_url and item.link_url != "" %}
        <a class="btn btn-ghost" href="{{ item.link_url | relative_url }}">{{ item.link_label }}</a>
        {% endif %}
      </div>
    </article>
    {% endfor %}
  </div>

  <div class="made-foot">
    <p>새로 만드는 것이 생기면 이 페이지에 하나씩 추가합니다.</p>
    <p><a class="btn btn-ghost" href="{{ '/posts/' | relative_url }}">작업실 글 보러 가기 →</a></p>
  </div>
</section>
