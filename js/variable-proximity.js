/* ===== VariableProximity — 可变字体接近效果 =====
   鼠标接近标题文字时，逐字动态改变字重、颜色和发光强度
   ==================================================== */
(function () {
  var RADIUS = 150;
  var FROM_WEIGHT = 400;
  var TO_WEIGHT = 700;
  var FROM_COLOR = 'rgba(255,255,255,0.7)';
  var TO_COLOR = '#ffffff';
  var FROM_SCALE = 1;
  var TO_SCALE = 1.08;
  var FALLOFF = 'linear';
  var SMOOTHING = 0.1;

  var chars = [];
  var mx = -9999;
  var my = -9999;
  var mouseOn = false;
  var rafId = null;
  var rebuildTimer = null;
  var isBuilding = false;
  var pauseCtrl = window.CLUI ? window.CLUI.createPauseController() : null;
  var isPageVisible = !document.hidden;

  if (pauseCtrl) {
    document.addEventListener('visibilitychange', function () {
      isPageVisible = !document.hidden;
      if (isPageVisible && !rafId && mouseOn) {
        pauseCtrl.tryStart(animate);
      } else if (!isPageVisible) {
        pauseCtrl.tryStop();
      }
    });
  } else {
    document.addEventListener('visibilitychange', function () {
      isPageVisible = !document.hidden;
      if (isPageVisible && !rafId && mouseOn) {
        rafId = requestAnimationFrame(animate);
      } else if (!isPageVisible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    });
  }

  function falloff(dist, radius) {
    if (dist >= radius) return 0;
    var t = 1 - dist / radius;
    switch (FALLOFF) {
      case 'exponential':
        return t * t;
      case 'gaussian':
        return Math.exp(-((dist / radius) * (dist / radius) * 3)) * (1 - Math.exp(-3));
      default:
        return t;
    }
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  function getTitleEls() {
    return document.querySelectorAll('.section-title .tit > span');
  }

  function buildChars() {
    isBuilding = true;
    chars = [];
    var titles = getTitleEls();
    titles.forEach(function (titleEl) {
      var text = titleEl.textContent.trim();
      if (!text) return;
      titleEl.innerHTML = '';
      for (var i = 0; i < text.length; i++) {
        var span = document.createElement('span');
        span.className = 'vp-char';
        span.textContent = text.charAt(i) === ' ' ? ' ' : text.charAt(i);
        titleEl.appendChild(span);
        chars.push({ el: span, cx: 0, cy: 0, current: 0 });
      }
    });
    cachePositions();
    isBuilding = false;
  }

  function cachePositions() {
    chars.forEach(function (c) {
      var rect = c.el.getBoundingClientRect();
      c.cx = rect.left + rect.width / 2;
      c.cy = rect.top + rect.height / 2;
    });
  }

  function updateStyles() {
    for (var i = 0; i < chars.length; i++) {
      var c = chars[i];
      var dist = mouseOn ? Math.sqrt((c.cx - mx) * (c.cx - mx) + (c.cy - my) * (c.cy - my)) : 9999;
      var t = falloff(dist, RADIUS);
      c.current = lerp(c.current, t, SMOOTHING);
      if (c.current < 0.001) c.current = 0;

      var t2 = c.current;
      var weight = Math.round(lerp(FROM_WEIGHT, TO_WEIGHT, t2));
      c.el.style.fontWeight = weight;

      c.el.style.color = t2 > 0.01 ? TO_COLOR : FROM_COLOR;

      var scale = lerp(FROM_SCALE, TO_SCALE, t2);
      c.el.style.transform = 'scale(' + scale.toFixed(3) + ')';
    }
  }

  function animate() {
    updateStyles();

    /* 自停优化：所有字符已归位且鼠标不在区域内时停止 RAF */
    var allIdle = true;
    for (var i = 0; i < chars.length; i++) {
      if (chars[i].current > 0.001) { allIdle = false; break; }
    }
    if (!mouseOn && allIdle) {
      rafId = null;
      return;
    }

    rafId = requestAnimationFrame(animate);
  }

  function onMouseMove(e) {
    mx = e.clientX;
    my = e.clientY;
    if (!mouseOn) {
      mouseOn = true;
      if (!rafId && isPageVisible) rafId = requestAnimationFrame(animate);
    }
  }

  function onMouseLeave() {
    mouseOn = false;
  }

  /* 触屏设备使用简化方案 */
  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (isTouch) {
    getTitleEls().forEach(function (el) { el.classList.add('vp-static-glow'); });
    return;
  }

  /* 初始构建（此时 i18n 已执行） */
  buildChars();

  document.addEventListener('mousemove', onMouseMove, { passive: true });
  document.addEventListener('mouseleave', onMouseLeave);

  window.addEventListener('resize', function () {
    cachePositions();
  });

  /* 滚动时更新字符位置 */
  var scrollThrottle;
  window.addEventListener('scroll', function () {
    clearTimeout(scrollThrottle);
    scrollThrottle = setTimeout(cachePositions, 100);
  }, { passive: true });

  /* 监听 i18n 语言切换：setLanguage 替换 textContent 后自动重建 */
  var titles = getTitleEls();
  titles.forEach(function (titleEl) {
    new MutationObserver(function () {
      if (isBuilding) return;
      clearTimeout(rebuildTimer);
      rebuildTimer = setTimeout(function () {
        buildChars();
      }, 60);
    }).observe(titleEl, { childList: true, characterData: true, subtree: true });
  });
})();
