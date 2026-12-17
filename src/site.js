// 넘김 · 오늘 띠 · 주소 복사. 스크립트가 없어도 페이지는 다 보인다.
(function () {
  'use strict';

  // 1. 히어로 넘김: 손가락으로는 scroll-snap 이 넘기고, 여기서는 점 · 이전/다음 · 6초 자동 넘김 · 멈춤만 더한다.
  var box = document.querySelector('[data-slides]');
  var ctl = document.querySelector('[data-ctl]');
  if (box && ctl) {
    var slides = box.children, dots = ctl.querySelectorAll('.dot'), pause = ctl.querySelector('[data-pause]');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var timer = null, now = 0;
    ctl.hidden = false;
    var go = function (i) {
      i = (i + slides.length) % slides.length;
      box.scrollTo({ left: i * box.clientWidth, behavior: still ? 'auto' : 'smooth' });
    };
    var mark = function () {
      now = Math.round(box.scrollLeft / Math.max(1, box.clientWidth));
      for (var i = 0; i < dots.length; i++) dots[i].setAttribute('aria-current', i === now ? 'true' : 'false');
    };
    var stop = function () {
      clearInterval(timer); timer = null;
      pause.setAttribute('aria-pressed', 'true'); pause.textContent = '넘기기';
    };
    var start = function () {
      clearInterval(timer);
      timer = setInterval(function () { go(now + 1); }, 6000);
      pause.setAttribute('aria-pressed', 'false'); pause.textContent = '멈춤';
    };
    box.addEventListener('scroll', function () { window.requestAnimationFrame(mark); }, { passive: true });
    // 손을 대면 자동 넘김은 그 뒤로 멈춘다.
    ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(function (e) { box.addEventListener(e, stop, { passive: true }); });
    for (var i = 0; i < dots.length; i++) (function (i) { dots[i].addEventListener('click', function () { stop(); go(i); }); })(i);
    ctl.querySelector('[data-prev]').addEventListener('click', function () { stop(); go(now - 1); });
    ctl.querySelector('[data-next]').addEventListener('click', function () { stop(); go(now + 1); });
    pause.addEventListener('click', function () { if (timer) stop(); else { start(); go(now + 1); } });
    if (still) stop(); else start();
  }

  // 2. 오늘 띠: 한국 시간으로 오늘 쉬는 날인지 본다. 규칙은 home.json 의 hours 에서 온다.
  var today = document.querySelector('[data-today]');
  if (today) {
    try {
      var h = JSON.parse(today.getAttribute('data-hours'));
      var k = new Date(Date.now() + 9 * 3600 * 1000), month = k.getUTCMonth() + 1, day = k.getUTCDay();
      var closed = (h.closed || []).some(function (r) { return r.months.indexOf(month) >= 0 && r.weekdays.indexOf(day) >= 0; });
      today.textContent = closed ? h.closedText : h.openText;
    } catch (e) { /* 스크립트 없을 때 글 그대로 */ }
  }

  // 3. 주소 복사
  var copy = document.querySelector('[data-copy]');
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText(copy.getAttribute('data-copy')).then(function () {
        copy.textContent = '복사했습니다';
        setTimeout(function () { copy.textContent = '주소 복사'; }, 2500);
      });
    });
  }
})();
