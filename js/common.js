/* ===== CLUI 共享模块 ===== */
window.CLUI = (function () {

  /* ---- 暂停控制器 ---- */
  function createPauseController() {
    var ctrl = {
      rafId: 0,
      isVisible: true,
      isPageVisible: !document.hidden,
      _fn: null,
      tryStart: function (fn) {
        ctrl._fn = fn;
        if (!ctrl.rafId && ctrl.isVisible && ctrl.isPageVisible) {
          ctrl.rafId = requestAnimationFrame(function (t) { ctrl._loop(t); });
        }
      },
      tryStop: function () {
        if (ctrl.rafId) {
          cancelAnimationFrame(ctrl.rafId);
          ctrl.rafId = 0;
        }
      },
      setVisible: function (v) {
        ctrl.isVisible = v;
        if (v && !ctrl.rafId && ctrl._fn && ctrl.isPageVisible) {
          ctrl.rafId = requestAnimationFrame(function (t) { ctrl._loop(t); });
        } else if (!v) {
          ctrl.tryStop();
        }
      },
      setPageVisible: function (v) {
        ctrl.isPageVisible = v;
        if (v && !ctrl.rafId && ctrl._fn && ctrl.isVisible) {
          ctrl.rafId = requestAnimationFrame(function (t) { ctrl._loop(t); });
        } else if (!v) {
          ctrl.tryStop();
        }
      },
      _loop: function (now) {
        ctrl.rafId = requestAnimationFrame(function (t) { ctrl._loop(t); });
        if (ctrl._fn) ctrl._fn(now);
      }
    };

    document.addEventListener('visibilitychange', function () {
      ctrl.setPageVisible(!document.hidden);
    });

    return ctrl;
  }

  /* ---- 导航系统 ---- */
  function initNav(options) {
    var opts = options || {};
    var headerSelector = opts.headerSelector || '#header';
    var navMenuSelector = opts.navMenuSelector || '#navMenu';
    var menuToggleSelector = opts.menuToggleSelector || '#menuToggle';
    var backTopSelector = opts.backTopSelector || '#backTop';
    var scrollProgressSelector = opts.scrollProgressSelector || null;
    var sectionsSelector = opts.sectionsSelector || null;
    var scrollThreshold = opts.scrollThreshold != null ? opts.scrollThreshold : 50;
    var backTopThreshold = opts.backTopThreshold != null ? opts.backTopThreshold : 600;

    var header = document.querySelector(headerSelector);
    var navMenu = document.querySelector(navMenuSelector);
    var menuToggle = document.querySelector(menuToggleSelector);
    var backTop = document.querySelector(backTopSelector);
    var scrollProgress = scrollProgressSelector ? document.querySelector(scrollProgressSelector) : null;
    var navLinks = document.querySelectorAll('.nav-link');
    var sections = sectionsSelector ? document.querySelectorAll(sectionsSelector) : null;

    /* 滚动事件 */
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (header) header.classList.toggle('scrolled', y > scrollThreshold);
      if (backTop) backTop.classList.toggle('visible', y > backTopThreshold);

      if (scrollProgress) {
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        var progress = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
        scrollProgress.style.transform = 'scaleX(' + progress + ')';
      }

      if (sections) {
        var current = '';
        sections.forEach(function (s) {
          if (y + 120 >= s.offsetTop && y + 120 < s.offsetTop + s.offsetHeight) {
            current = s.getAttribute('id');
          }
        });
        navLinks.forEach(function (l) {
          l.classList.toggle('active', l.getAttribute('href') === '#' + current);
        });
      }
    }, { passive: true });

    /* 移动端菜单 */
    if (menuToggle && navMenu) {
      menuToggle.addEventListener('click', function () {
        menuToggle.classList.toggle('active');
        navMenu.classList.toggle('open');
        document.body.style.overflow = navMenu.classList.contains('open') ? 'hidden' : '';
      });
    }

    navLinks.forEach(function (l) {
      l.addEventListener('click', function () {
        if (menuToggle) menuToggle.classList.remove('active');
        if (navMenu) navMenu.classList.remove('open');
        document.body.style.overflow = '';
      });
    });

    /* 导航下拉菜单 */
    var subParents = document.querySelectorAll('.nav-has-sub');
    var allSubs = document.querySelectorAll('.nav-sub');
    var subTimer = null;

    subParents.forEach(function (parent) {
      parent.addEventListener('mouseenter', function () {
        clearTimeout(subTimer);
        allSubs.forEach(function (s) { s.classList.remove('open'); });
        var sub = parent.querySelector('.nav-sub');
        if (sub) sub.classList.add('open');
      });
      parent.addEventListener('mouseleave', function () {
        var sub = parent.querySelector('.nav-sub');
        subTimer = setTimeout(function () {
          if (sub) sub.classList.remove('open');
        }, 150);
      });
    });

    /* 回到顶部 */
    if (backTop) {
      backTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  /* ---- 点阵画布 ---- */
  function initDotCanvas(options) {
    var opts = options || {};
    var canvas = document.querySelector(opts.canvasSelector || '#dotCanvas');
    if (!canvas) return;

    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    var DOT_GAP = opts.dotGap != null ? opts.dotGap : 34;
    var DOT_RADIUS = opts.dotRadius != null ? opts.dotRadius : 1.6;
    var MOUSE_RADIUS = opts.mouseRadius != null ? opts.mouseRadius : 130;
    var PUSH_STRENGTH = opts.pushStrength != null ? opts.pushStrength : 0.07;
    var STIFFNESS = opts.stiffness != null ? opts.stiffness : 0.028;
    var DAMPING = opts.damping != null ? opts.damping : 0.65;
    var SHOCKWAVE_RADIUS = opts.shockwaveRadius != null ? opts.shockwaveRadius : 180;
    var SHOCKWAVE_PUSH = opts.shockwavePush != null ? opts.shockwavePush : 16;
    var VELOCITY_THRESHOLD = opts.velocityThreshold != null ? opts.velocityThreshold : 100;
    var INERTIA_FACTOR = opts.inertiaFactor != null ? opts.inertiaFactor : 0.04;

    var baseColor = opts.baseColor || [150, 180, 210, 0.18];
    var activeColor = opts.activeColor || [60, 120, 180, 0.55];
    var BASE_R = baseColor[0], BASE_G = baseColor[1], BASE_B = baseColor[2], BASE_A = baseColor[3];
    var ACTIVE_R = activeColor[0], ACTIVE_G = activeColor[1], ACTIVE_B = activeColor[2], ACTIVE_A = activeColor[3];

    var excludeSelector = opts.excludeSelector || null;

    var dots = [];
    var width, height;
    var mx = -9999, my = -9999;
    var pmx = -9999, pmy = -9999;
    var mouseOn = false;
    var lastTime = 0;
    var mouseVx = 0, mouseVy = 0;
    var shockwaves = [];
    var pauseCtrl = createPauseController();
    pauseCtrl.isVisible = true;

    function isOverExcluded(e) {
      if (!excludeSelector || !e || !e.target) return false;
      var el = e.target;
      while (el && el !== document.body) {
        if (el.matches && el.matches(excludeSelector)) return true;
        el = el.parentElement;
      }
      return false;
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
      buildGrid();
    }

    function buildGrid() {
      dots = [];
      var cols = Math.floor(width / DOT_GAP);
      var rows = Math.floor(height / DOT_GAP);
      var offX = (width - cols * DOT_GAP) / 2;
      var offY = (height - rows * DOT_GAP) / 2;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var x = offX + c * DOT_GAP + DOT_GAP / 2;
          var y = offY + r * DOT_GAP + DOT_GAP / 2;
          dots.push({ ox: x, oy: y, x: x, y: y, vx: 0, vy: 0 });
        }
      }
    }

    function update(now) {
      if (mouseOn && lastTime > 0) {
        var dt = (now - lastTime) / 1000;
        if (dt > 0.005 && dt < 0.2) {
          mouseVx = (mx - pmx) / dt;
          mouseVy = (my - pmy) / dt;
        }
        pmx = mx;
        pmy = my;
      } else {
        mouseVx *= 0.9;
        mouseVy *= 0.9;
      }
      lastTime = now;

      var speed = Math.sqrt(mouseVx * mouseVx + mouseVy * mouseVy);
      var useInertia = mouseOn && speed > VELOCITY_THRESHOLD;
      var nx = useInertia ? mouseVx / speed : 0;
      var ny = useInertia ? mouseVy / speed : 0;

      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];

        if (mouseOn) {
          var dx = d.x - mx;
          var dy = d.y - my;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < MOUSE_RADIUS && dist > 0.5) {
            var t = 1 - dist / MOUSE_RADIUS;
            var ease = t * t;
            var angle = Math.atan2(dy, dx);
            d.vx += Math.cos(angle) * ease * PUSH_STRENGTH * (MOUSE_RADIUS - dist);
            d.vy += Math.sin(angle) * ease * PUSH_STRENGTH * (MOUSE_RADIUS - dist);

            if (useInertia) {
              var excess = (speed - VELOCITY_THRESHOLD) / 1000;
              d.vx += nx * ease * INERTIA_FACTOR * excess * (MOUSE_RADIUS - dist);
              d.vy += ny * ease * INERTIA_FACTOR * excess * (MOUSE_RADIUS - dist);
            }
          }
        }

        for (var s = 0; s < shockwaves.length; s++) {
          var sw = shockwaves[s];
          var sdx = d.x - sw.x;
          var sdy = d.y - sw.y;
          var sdist = Math.sqrt(sdx * sdx + sdy * sdy);
          if (sdist < SHOCKWAVE_RADIUS && sdist > 0.5) {
            var falloff = 1 - sdist / SHOCKWAVE_RADIUS;
            var angle2 = Math.atan2(sdy, sdx);
            d.vx += Math.cos(angle2) * falloff * sw.strength;
            d.vy += Math.sin(angle2) * falloff * sw.strength;
          }
        }

        d.vx += (d.ox - d.x) * STIFFNESS;
        d.vy += (d.oy - d.y) * STIFFNESS;
        d.vx *= DAMPING;
        d.vy *= DAMPING;
        d.x += d.vx;
        d.y += d.vy;
      }

      for (var j = shockwaves.length - 1; j >= 0; j--) {
        shockwaves[j].strength *= 0.9;
        if (shockwaves[j].strength < 0.06) shockwaves.splice(j, 1);
      }
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        var dx = d.x - mx;
        var dy = d.y - my;
        var dist = mouseOn ? Math.sqrt(dx * dx + dy * dy) : 9999;
        var t = Math.max(0, Math.min(1, 1 - dist / MOUSE_RADIUS));

        var r = Math.round(BASE_R + (ACTIVE_R - BASE_R) * t);
        var g = Math.round(BASE_G + (ACTIVE_G - BASE_G) * t);
        var b = Math.round(BASE_B + (ACTIVE_B - BASE_B) * t);
        var a = (BASE_A + (ACTIVE_A - BASE_A) * t).toFixed(2);
        var radius = DOT_RADIUS + t * 1.6;

        ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
        ctx.beginPath();
        ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function loop(now) {
      update(now);
      draw();
      pauseCtrl.rafId = requestAnimationFrame(loop);
    }

    function onMouseMove(e) {
      if (isOverExcluded(e)) { mouseOn = false; return; }
      mx = e.clientX;
      my = e.clientY;
      mouseOn = true;
    }

    function onMouseLeave() {
      mouseOn = false;
    }

    function onClick(e) {
      if (isOverExcluded(e)) return;
      shockwaves.push({ x: e.clientX, y: e.clientY, strength: SHOCKWAVE_PUSH });
    }

    function onTouchMove(e) {
      if (e.touches.length > 0) {
        if (isOverExcluded(e)) { mouseOn = false; return; }
        mx = e.touches[0].clientX;
        my = e.touches[0].clientY;
        mouseOn = true;
      }
    }

    function onTouchEnd(e) {
      mouseOn = false;
      if (e.changedTouches.length > 0 && !isOverExcluded(e)) {
        shockwaves.push({
          x: e.changedTouches[0].clientX,
          y: e.changedTouches[0].clientY,
          strength: SHOCKWAVE_PUSH
        });
      }
    }

    document.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('click', onClick);
    document.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('touchend', onTouchEnd);
    document.addEventListener('touchcancel', onMouseLeave);

    window.addEventListener('resize', function () { resize(); });

    resize();
    pauseCtrl.rafId = requestAnimationFrame(loop);

    return pauseCtrl;
  }

  /* ---- 公开 API ---- */
  return {
    initNav: initNav,
    initDotCanvas: initDotCanvas,
    createPauseController: createPauseController
  };

})();