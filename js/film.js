/* IN-MORTALITY 영화 소개 사이트 (독립 사이트, 다른 사이트 파일을 쓰지 않음)
 * - 상단 메뉴: 첫 화면을 지나면 바탕색이 생기고, 지금 보는 섹션을 표시
 * - 스크롤 효과 (AOS)
 * - 캐릭터 카드 점 표시 (휴대폰에서 옆으로 밀 때)
 * - 스틸컷 + 크게 보기
 * - 예고편 재생 (주소가 정해지면 TRAILER_EMBED 에 넣는다)
 * - 버블 버튼 (첫 화면 [예고편 보기])
 */
document.addEventListener('DOMContentLoaded', function () {
  if (window.AOS) {
    AOS.init({ anchorPlacement: 'top-bottom', offset: 120, duration: 800, easing: 'ease-out', once: true });
  } else {
    // AOS를 불러오지 못하면 숨겨진 채로 남지 않게 효과를 뺀다
    document.querySelectorAll('[data-aos]').forEach(function (el) { el.removeAttribute('data-aos'); });
  }
});

(function () {
  var lang = document.documentElement.lang === 'en' ? 'en' : 'ko';
  var T = {
    ko: { stills: '스틸컷' },
    en: { stills: 'Still' }
  }[lang];

  /* ---------- 임시 내용 ---------- */
  var TRAILER_EMBED = '';   // 예고편 삽입 주소 (예: https://www.youtube.com/embed/영상ID). 비어 있으면 재생하지 않음
  var GALLERY = {
    // 스틸컷: stills/still01.png ~ still09.png (영문 페이지는 한 단계 위 폴더). 불러오기 전 바탕은 파랑~보라 계열
    stills: { count: 9, color: function (i) { return 'hsl(' + (195 + i * 9) + ', 28%, ' + (22 + (i % 4) * 5) + '%)'; } }
  };
  var STILL_BASE = (lang === 'en' ? '../' : '') + 'stills/still';
  function stillSrc(i) { return STILL_BASE + (i < 9 ? '0' : '') + (i + 1) + '.png'; }

  /* ---------- 상단 메뉴 ---------- */
  var header = document.getElementById('site-header');
  var hero = document.getElementById('top');
  var nav = document.getElementById('sec-nav');
  var links = nav.querySelectorAll('a');
  var sections = Array.prototype.map.call(links, function (a) {
    return document.querySelector(a.getAttribute('href'));
  });

  function onScroll() {
    // 첫 화면이 상단 메뉴 아래로 다 지나가면 바탕색 + (휴대폰) 섹션 메뉴 줄
    var pastHero = hero.getBoundingClientRect().bottom <= 110;   // 상단 메뉴(휴대폰은 섹션 메뉴 줄 포함) 높이 정도
    header.classList.toggle('is-solid', pastHero);

    var line = window.innerHeight * 0.4;   // 섹션 윗부분이 화면 위쪽 40% 안에 들어오면 '지금 섹션'
    var current = -1;
    sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) current = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = sections.length - 1;
    links.forEach(function (a, i) {
      var on = i === current && pastHero;
      a.classList.toggle('is-current', on);
      if (on && window.innerWidth <= 767) {
        // 휴대폰: 지금 섹션 이름이 줄 안에 보이도록
        var left = a.offsetLeft - nav.clientWidth / 2 + a.clientWidth / 2;
        nav.scrollTo({ left: left, behavior: 'smooth' });
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- 첫 화면 '보러가기'(→ 04 Animation) · 'Scroll ↓'(→ 01 Synopsis) ----------
   * 스크롤 스냅(mandatory)과 부드러운 이동이 겹치면 브라우저에 따라 중간에 멈추거나 되돌아가서, 직접 이동시킨다. */
  var heroLinks = document.querySelectorAll('.film-hero a[href^="#"]');
  heroLinks.forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (history.replaceState) history.replaceState(null, '', id);
    });
  });

  /* ---------- 캐릭터 카드 점 (휴대폰) ---------- */
  var chars = document.getElementById('chars');
  var charDots = document.getElementById('char-dots');
  if (chars && charDots) {
    var cards = chars.children;
    for (var c = 0; c < cards.length; c++) charDots.appendChild(document.createElement('span'));
    var updateDots = function () {
      var w = cards[0].getBoundingClientRect().width + 16;
      var idx = Math.round(chars.scrollLeft / w);
      Array.prototype.forEach.call(charDots.children, function (d, k) { d.classList.toggle('is-active', k === idx); });
    };
    chars.addEventListener('scroll', updateDots, { passive: true });
    updateDots();
  }

  /* ---------- 스틸컷 ---------- */
  var grid = document.getElementById('still-grid');
  var currentSet = 'stills';

  function renderGrid(set) {
    currentSet = set;
    grid.innerHTML = '';
    var g = GALLERY[set];
    for (var i = 0; i < g.count; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'still-item solid';
      b.style.background = g.color(i);
      b.setAttribute('aria-label', T.stills + ' ' + (i + 1));
      var img = document.createElement('img');
      img.src = stillSrc(i);
      img.alt = '';
      img.loading = 'lazy';
      b.appendChild(img);
      b.addEventListener('click', openAt(i));
      grid.appendChild(b);
    }
  }
  function openAt(i) { return function () { lbOpen(i); }; }
  if (grid) renderGrid('stills');

  /* ---------- 크게 보기 ---------- */
  var lb = document.getElementById('lightbox');
  var lbMedia = document.getElementById('lb-media');
  var lbCount = document.getElementById('lb-count');
  var lbIndex = 0;
  var lastFocus = null;

  function lbShow(i) {
    var g = GALLERY[currentSet];
    lbIndex = (i % g.count + g.count) % g.count;   // 끝에서는 처음으로
    lbMedia.style.background = g.color(lbIndex);
    lbMedia.innerHTML = '<img src="' + stillSrc(lbIndex) + '" alt="' + T.stills + ' ' + (lbIndex + 1) + '">';
    lbCount.textContent = (lbIndex + 1) + ' / ' + g.count;
  }
  function lbOpen(i) {
    lastFocus = document.activeElement;
    lbShow(i);
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lb-open');
    lb.querySelector('.lb-close').focus();
  }
  function lbClose() {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lb-open');
    if (lastFocus) lastFocus.focus();
  }
  if (lb) {
    lb.querySelector('.lb-close').addEventListener('click', lbClose);
    lb.querySelector('.lb-arrow.prev').addEventListener('click', function () { lbShow(lbIndex - 1); });
    lb.querySelector('.lb-arrow.next').addEventListener('click', function () { lbShow(lbIndex + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lbClose(); });   // 바깥 누르면 닫힘
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') lbClose();
      if (e.key === 'ArrowLeft') lbShow(lbIndex - 1);
      if (e.key === 'ArrowRight') lbShow(lbIndex + 1);
    });
    // 휴대폰: 손가락으로 밀어 이전·다음
    var sx = 0, sy = 0;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) lbShow(dx < 0 ? lbIndex + 1 : lbIndex - 1);
    });
  }

  /* ---------- 섹션 1 애니메이션 ----------
   * ▶ 누르면 video/in_mortality.mp4 를 그 자리에서 재생 (영문 페이지는 한 단계 위 폴더).
   * TRAILER_EMBED 에 주소를 넣으면 그 영상(예: 유튜브)을 대신 재생한다. */
  var FILM_SRC = (lang === 'en' ? '../' : '') + 'video/in_mortality.mp4';
  var trailer = document.getElementById('trailer-box');
  var playBtn = document.getElementById('play-btn');
  if (playBtn) playBtn.addEventListener('click', function () {
    var fill = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#000';
    if (TRAILER_EMBED) {
      trailer.innerHTML = '<iframe src="' + TRAILER_EMBED + '?autoplay=1" title="IN-MORTALITY" ' +
        'style="' + fill + '" allow="autoplay; fullscreen" allowfullscreen></iframe>';
      return;
    }
    var v = document.createElement('video');
    v.src = FILM_SRC;
    v.poster = FILM_SRC.replace('in_mortality.mp4', 'poster.jpg');
    v.controls = true;
    v.autoplay = true;
    v.playsInline = true;
    v.setAttribute('style', fill);
    trailer.innerHTML = '';
    trailer.appendChild(v);
    var p = v.play();
    if (p && p.catch) p.catch(function () {});   // 자동 재생이 막히면 컨트롤의 ▶로 재생
  });
  /* ---------- 버블 버튼 ----------
   * 참고한 GSAP 타임라인을 jQuery·GSAP 없이 브라우저 기본 기능(Web Animations)으로 옮겼다.
   * 시간은 원본 값(초) 그대로 적고, 원본처럼 2.6배 빠르게 재생한다.
   * 마우스를 올릴 때(휴대폰은 누를 때, 키보드는 포커스 때)마다 처음부터 다시 재생. */
  setupBubbleButtons();

  function setupBubbleButtons() {
    var SPEED = 2.6;
    var TOTAL = 3.0;                                            // 원본 타임라인 전체 길이 (초)
    var SLOWMO = 'cubic-bezier(.1, .7, .9, .3)';                // SlowMo(0.1, 0.7) 비슷하게: 빠르게-느리게-빠르게
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 방울 하나의 움직임: [시각(초), x, y, scaleX, scaleY, 투명도]
    var TL = [   // 왼쪽 위 방울 3개 (회전 -45°, 0초 시작)
      [[0, 0, 0, 1, 1, 1], [1.2, -25, -25, 1, 2, 1], [1.3, -19, -27, .2, .2, 1], [2.3, -24, -42, 0, 0, 0]],
      [[0, 0, 0, 1, 1, 1], [1.2, -25, -25, 1, 2, 1], [1.3, -35, -32, 1, .8, 1], [2.3, -45, -42, .4, .4, 0]],
      [[0, 0, 0, 1, 1, 1], [1.2, -25, -25, 1, 2, 1], [1.3, -40, -19, .2, .2, 1], [2.3, -55, -14, 0, 0, 0]]
    ];
    var BR = [   // 오른쪽 아래 방울 3개 (회전 45°, 0.2초 시작)
      [[0.2, 0, 0, 1, 1, 1], [1.3, 30, 30, 1, 1, 1], [1.4, 24, 33, .2, .2, 1], [2.4, 29, 48, 0, 0, 0]],
      [[0.2, 0, 0, 1, 1, 1], [1.3, 30, 30, 1, 1, 1], [1.4, 37, 33, .8, .8, 1], [2.4, 44, 40, .4, .4, 0]],
      [[0.2, 0, 0, 1, 1, 1], [1.2, 30, 30, 1, 1, 1], [1.3, 45, 24, .2, .2, 1], [2.3, 60, 19, 0, 0, 0]]
    ];

    function frames(points, rot) {
      var list = [];
      if (points[0][0] > 0) list.push(frame(0, points[0], rot));   // 시작 전에는 제자리
      points.forEach(function (p, i) {
        var f = frame(p[0], p, rot);
        if (i === 0) f.easing = SLOWMO;                             // 첫 구간(튀어 나가기)만 SlowMo
        list.push(f);
      });
      list.push(frame(TOTAL, points[points.length - 1], rot));      // 끝난 뒤에는 사라진 채로
      return list;
    }
    function frame(t, p, rot) {
      return {
        offset: t / TOTAL,
        transform: 'translate(' + p[1] + 'px,' + p[2] + 'px) rotate(' + rot + 'deg) scale(' + p[3] + ',' + p[4] + ')',
        opacity: p[5]
      };
    }
    // 바탕 사각형: 0.1~0.9초 세로로 1.1배 → 1.2~3.0초 탄성 있게 1배로
    var RECT = [
      { offset: 0, transform: 'scaleY(1)' },
      { offset: 0.1 / TOTAL, transform: 'scaleY(1)' },
      { offset: 0.9 / TOTAL, transform: 'scaleY(1.1)' },
      { offset: 1.2 / TOTAL, transform: 'scaleY(1.1)' },
      { offset: 1.45 / TOTAL, transform: 'scaleY(.96)' },
      { offset: 1.75 / TOTAL, transform: 'scaleY(1.025)' },
      { offset: 2.1 / TOTAL, transform: 'scaleY(.99)' },
      { offset: 2.5 / TOTAL, transform: 'scaleY(1.005)' },
      { offset: 1, transform: 'scaleY(1)' }
    ];

    document.querySelectorAll('.bubble-btn').forEach(function (btn) {
      var label = btn.querySelector('.bubble-btn__label');
      var rect = btn.querySelector('.rect');
      var tl = btn.querySelectorAll('.circle.top-left');
      var br = btn.querySelectorAll('.circle.bottom-right');
      var running = [];
      var opts = { duration: TOTAL / SPEED * 1000, fill: 'none' };

      function play() {
        if (reduce || !rect.animate) return;
        running.forEach(function (a) { a.cancel(); });               // 재생 중이면 처음부터 다시
        running = [rect.animate(RECT, opts)];
        tl.forEach(function (c, i) { running.push(c.animate(frames(TL[i], -45), opts)); });
        br.forEach(function (c, i) { running.push(c.animate(frames(BR[i], 45), opts)); });
      }
      label.addEventListener('mouseenter', play);
      label.addEventListener('focus', play);
      label.addEventListener('touchstart', play, { passive: true });
    });
  }
})();
