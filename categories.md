---
layout: page
title: "카테고리"
description: "작업실에 쌓인 글을 주제별로 모아 봅니다."
permalink: /categories/
eyebrow: "둘러보기"
---
{% for cat in site.data.categories %}
{% assign cat_posts = site.categories[cat.name] %}
{% assign cat_url = '/category/' | append: cat.slug | append: '/' %}
<section class="cat-section">
  <h2><span aria-hidden="true">{{ cat.emoji }}</span> {{ cat.name }} <small>{{ cat_posts | size }}편</small></h2>
  <p class="cat-section-desc">{{ cat.blurb }}</p>
  {% if cat_posts and cat_posts.size > 0 %}
  <ul class="link-list">
    {% for post in cat_posts limit: 8 %}
    <li>
      <a href="{{ post.url | relative_url }}">{{ post.title | escape }}</a>
      <time datetime="{{ post.date | date_to_xmlschema }}">{{ post.date | date: '%Y.%m.%d' }}</time>
    </li>
    {% endfor %}
  </ul>
  {% else %}
  <p class="empty">아직 글이 없어요. 곧 올라옵니다 🌱</p>
  {% endif %}
  <a class="more-link" href="{{ cat_url | relative_url }}">{{ cat.name }} 글 모두 보기 →</a>
</section>
{% endfor %}

{% assign known_names = "" | split: "" %}
{% for cat in site.data.categories %}{% assign known_names = known_names | push: cat.name %}{% endfor %}
{% for pair in site.categories %}
  {% unless known_names contains pair[0] %}
  <section class="cat-section">
    <h2>{{ pair[0] }} <small>{{ pair[1] | size }}편</small></h2>
    <ul class="link-list">
      {% for post in pair[1] limit: 8 %}
      <li>
        <a href="{{ post.url | relative_url }}">{{ post.title | escape }}</a>
        <time datetime="{{ post.date | date_to_xmlschema }}">{{ post.date | date: '%Y.%m.%d' }}</time>
      </li>
      {% endfor %}
    </ul>
  </section>
  {% endunless %}
{% endfor %}

<section class="cat-section">
  <h2><span aria-hidden="true">🎮</span> 만든 것들 <small>4개</small></h2>
  <p class="cat-section-desc">직접 만들어 지금 굴러가는 게임과 서비스를 한눈에 보고 바로 눌러볼 수 있습니다.</p>
  <ul class="link-list">
    {% for item in site.data.made %}
    <li><a href="{{ item.url }}" target="_blank" rel="noopener">{{ item.emoji }} {{ item.name }}</a></li>
    {% endfor %}
  </ul>
  <a class="more-link" href="{{ '/made/' | relative_url }}">만든 것들 한눈에 보기 →</a>
</section>
