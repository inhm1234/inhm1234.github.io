---
layout: page
title: "전체 글"
description: "상상둥의 작업실에 올라온 전체 글 목록입니다. 힐링 웹게임 소개, 생활 정보, 개발 기록을 시간순으로 모았습니다."
permalink: /posts/
---
{%- assign current_year = "" -%}
{%- if site.posts.size == 0 -%}
<p class="empty">아직 글이 없어요. 곧 올라옵니다.</p>
{%- else -%}
{%- for post in site.posts -%}
{%- assign post_year = post.date | date: '%Y' -%}
{%- if post_year != current_year -%}
{%- unless forloop.first %}</ul>{% endunless %}
<h2 class="archive-year">{{ post_year }}</h2>
<ul class="link-list archive-list">
{%- assign current_year = post_year -%}
{%- endif -%}
<li>
<time datetime="{{ post.date | date_to_xmlschema }}">{{ post.date | date: '%m.%d' }}</time>
<a href="{{ post.url | relative_url }}">{{ post.title | escape }}</a>
{%- for cat in post.categories %}
<span class="pill pill-soft">{{ cat }}</span>
{%- endfor %}
</li>
{%- if forloop.last %}
</ul>
{%- endif -%}
{%- endfor -%}
{%- endif -%}
