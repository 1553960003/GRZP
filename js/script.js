/* ===== 启动画面 — Three.js 琉璃粒子系统（异步加载优化版） ===== */
(function () {
  var splash = document.getElementById('splash');
  var splashEnter = document.getElementById('splashEnter');
  var container = document.getElementById('splashScene');
  if (!splash || !splashEnter || !container) return;

  document.body.style.overflow = 'hidden';

  /* ---- 异步加载 Three.js ---- */
  var script = document.createElement('script');
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  script.onload = initEngine;
  document.head.appendChild(script);

  /* ---- 引擎初始化 ---- */
  var scene, camera, renderer, points, bgStars;
  var geom, material, bgGeom, bgMat, glowTex;
  var mouseX = 0, mouseY = 0, targetMouseX = 0, targetMouseY = 0;
  var zoom = 8, targetZoom = 8;
  var zoomMin = 3.5, zoomMax = 15;
  var PARTICLE_COUNT = 500;
  var BG_COUNT = 120;
  var time = 0, shapeTimer = 0;
  var currentShape = 0;
  var rafId, disposed = false;
  var plane, raycaster, mouseNDC;

  function initEngine() {
    /* 场景 */
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 50);
    camera.position.z = zoom;

    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    raycaster = new THREE.Raycaster();
    mouseNDC = new THREE.Vector2();

    /* 发光纹理（缩小尺寸） */
    glowTex = makeGlowTex(64);

    /* 粒子生成（精简版） */
    geom = new THREE.BufferGeometry();
    material = new THREE.PointsMaterial({
      size: 0.1, map: glowTex, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, vertexColors: true, opacity: 0.95
    });
    buildShape(0);
    points = new THREE.Points(geom, material);
    points.scale.set(1.5, 1.5, 1.5);
    scene.add(points);

    /* 背景星场（精简） */
    bgGeom = new THREE.BufferGeometry();
    buildBgStars();
    bgMat = new THREE.PointsMaterial({
      size: 0.04, map: glowTex, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, vertexColors: true, opacity: 0.7
    });
    bgStars = new THREE.Points(bgGeom, bgMat);
    bgStars.scale.set(1.5, 1.5, 1.5);
    scene.add(bgStars);

    /* 启动循环 */
    loop();
  }

  function makeGlowTex(size) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.04, 'rgba(240,250,255,1)');
    g.addColorStop(0.2, 'rgba(180,230,255,0.8)');
    g.addColorStop(0.45, 'rgba(80,160,240,0.3)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }

  /* ---- 4 种粒子形态 ---- */
  function buildShape(index) {
    var fn = [shapeRose, shapeLotus, shapeCrystal, shapeSpiral][index % 4];
    currentShape = index % 4;
    var pos = new Float32Array(PARTICLE_COUNT * 3);
    var col = new Float32Array(PARTICLE_COUNT * 3);
    fn(pos, col, PARTICLE_COUNT);
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }

  function setColor(col, i, h, s, l) {
    var c = new THREE.Color().setHSL(h % 1, s, l);
    col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b;
  }

  function shapeRose(pos, col, n) {
    var layers = 4, pl = Math.floor(n / layers);
    for (var i = 0; i < n; i++) {
      var L = Math.floor(i / pl), i3 = i * 3;
      var a = (i % pl) / pl * Math.PI * 2;
      var r = 1.2 + L * 0.5 + Math.sin(a * 6) * 0.35 + Math.sin(a * 3 + L) * 0.2;
      pos[i3] = Math.cos(a) * r;
      pos[i3 + 1] = Math.sin(a) * r + L * 0.3;
      pos[i3 + 2] = (Math.random() - 0.5) * (0.25 + L * 0.15);
      setColor(col, i3, 0.55 + L * 0.05 + Math.random() * 0.03, 0.35, 0.7 + Math.random() * 0.25);
    }
  }

  function shapeLotus(pos, col, n) {
    var layers = 3, pl = Math.floor(n / layers);
    for (var i = 0; i < n; i++) {
      var L = Math.floor(i / pl), i3 = i * 3;
      var a = (i % pl) / pl * Math.PI * 2;
      var p = Math.abs(Math.sin(a * 5 * (1 + L * 0.3))) * (0.8 - L * 0.1);
      var r = 1 + L * 0.65;
      pos[i3] = Math.cos(a) * (r - p * 0.4);
      pos[i3 + 1] = L * 0.55 + p * 0.25;
      pos[i3 + 2] = Math.sin(a) * (r - p * 0.25);
      setColor(col, i3, 0.58 + L * 0.04 + Math.random() * 0.03, 0.3, 0.68 + Math.random() * 0.28);
    }
  }

  function shapeCrystal(pos, col, n) {
    for (var i = 0; i < n; i++) {
      var i3 = i * 3;
      var x = (Math.random() - 0.5) * 3.6;
      var y = (Math.random() - 0.5) * 3.6;
      var z = (Math.random() - 0.5) * 3.6;
      var f = 1.8 / (Math.abs(x) + Math.abs(y) + Math.abs(z));
      pos[i3] = x * f; pos[i3 + 1] = y * f; pos[i3 + 2] = z * f;
      setColor(col, i3, 0.54 + Math.random() * 0.1, 0.3, 0.68 + Math.random() * 0.28);
    }
  }

  function shapeSpiral(pos, col, n) {
    var arms = 6;
    for (var i = 0; i < n; i++) {
      var i3 = i * 3;
      var t = i / n;
      var a = (i % arms) / arms * Math.PI * 2 + t * Math.PI * 3.5;
      var r = 0.2 + t * 2;
      pos[i3] = Math.cos(a) * r;
      pos[i3 + 1] = (t - 0.5) * 2.8;
      pos[i3 + 2] = Math.sin(a) * r;
      setColor(col, i3, 0.52 + t * 0.14, 0.35, 0.62 + t * 0.33);
    }
  }

  function buildBgStars() {
    var pos = new Float32Array(BG_COUNT * 3);
    var col = new Float32Array(BG_COUNT * 3);
    for (var i = 0; i < BG_COUNT; i++) {
      var i3 = i * 3;
      pos[i3] = (Math.random() - 0.5) * 10;
      pos[i3 + 1] = (Math.random() - 0.5) * 10;
      pos[i3 + 2] = (Math.random() - 0.5) * 6;
      setColor(col, i3, 0.56 + Math.random() * 0.08, 0.2, 0.6 + Math.random() * 0.3);
    }
    bgGeom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    bgGeom.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }

  /* ---- 鼠标 → 3D ---- */
  function projectMouse(e) {
    var r = renderer.domElement.getBoundingClientRect();
    mouseNDC.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouseNDC.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(mouseNDC, camera);
    var p = new THREE.Vector3();
    raycaster.ray.intersectPlane(plane, p);
    return p;
  }

  /* ---- 帧循环 ---- */
  function loop() {
    if (disposed) return;
    rafId = requestAnimationFrame(loop);
    time += 0.016;

    mouseX += (targetMouseX - mouseX) * 0.06;
    mouseY += (targetMouseY - mouseY) * 0.06;
    zoom += (targetZoom - zoom) * 0.08;
    camera.position.z = zoom;

    points.rotation.y += 0.002 + mouseX * 0.0006;
    points.rotation.x += 0.0006 + mouseY * 0.0004;
    if (bgStars) {
      bgStars.rotation.y += 0.0006;
      bgStars.rotation.z += 0.0003;
    }

    // 16s 自动换形
    shapeTimer += 0.016;
    if (shapeTimer > 16) {
      shapeTimer = 0;
      buildShape((currentShape + 1) % 4);
    }

    // 呼吸
    material.opacity = 0.78 + Math.sin(time * 1.2) * 0.06;

    renderer.render(scene, camera);
  }

  /* ---- 事件 ---- */
  splash.addEventListener('mousemove', function (e) {
    var p = projectMouse(e);
    if (p) { targetMouseX = p.x; targetMouseY = p.y; }
  }, { passive: true });

  splash.addEventListener('touchmove', function (e) {
    if (e.touches.length > 0) {
      var p = projectMouse(e.touches[0]);
      if (p) { targetMouseX = p.x; targetMouseY = p.y; }
    }
  }, { passive: true });

  splash.addEventListener('wheel', function (e) {
    e.preventDefault();
    targetZoom += e.deltaY > 0 ? 0.5 : -0.5;
    targetZoom = Math.max(zoomMin, Math.min(zoomMax, targetZoom));
  }, { passive: false });

  splash.addEventListener('click', function (e) {
    if ((e.target === splash || e.target === renderer.domElement) && points) {
      buildShape((currentShape + 1) % 4);
    }
  });

  splashEnter.addEventListener('click', function () {
    disposed = true;
    cancelAnimationFrame(rafId);
    splash.classList.add('splash-hidden');
    document.body.style.overflow = '';
    if (scene && points) scene.remove(points);
    if (scene && bgStars) scene.remove(bgStars);
    if (geom) geom.dispose();
    if (bgGeom) bgGeom.dispose();
    if (material) material.dispose();
    if (bgMat) bgMat.dispose();
    if (glowTex) glowTex.dispose();
    if (renderer) renderer.dispose();
    if (container && renderer) container.removeChild(renderer.domElement);
  });

  window.addEventListener('resize', function () {
    if (!renderer) return;
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });
})();

/* ===== 导航系统 ===== */
CLUI.initNav({ scrollProgressSelector: '#scrollProgress', sectionsSelector: '.section, .hero' });

/* ===== 点阵画布 ===== */
CLUI.initDotCanvas({ excludeSelector: '.work-card, button:not(#backTop), input, textarea, .btn, .nav-link, .logo, .menu-toggle, .social-link' });

/* ===== 联系表单验证 ===== */
(function () {
  var form = document.getElementById('contactForm');
  var feedback = document.getElementById('formFeedback');
  if (!form || !feedback) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var inputs = form.querySelectorAll('input[required], textarea[required]');
    var valid = true;

    inputs.forEach(function (inp) {
      inp.classList.remove('error');
      if (!inp.value.trim()) {
        inp.classList.add('error');
        valid = false;
      }
    });

    var email = form.querySelector('input[type="email"]');
    if (email && email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      email.classList.add('error');
      valid = false;
    }

    if (!valid) {
      feedback.textContent = '请正确填写所有必填字段';
      feedback.className = 'form-feedback error';
      return;
    }

    feedback.textContent = '发送中...';
    feedback.className = 'form-feedback';

    setTimeout(function () {
      feedback.textContent = '消息已发送成功！感谢您的联系。';
      feedback.className = 'form-feedback success';
      form.reset();
    }, 1200);
  });
})();

/* ===== 邮箱一键复制 ===== */
(function () {
  var copyBtn = document.getElementById('copyEmail');
  if (!copyBtn) return;

  var email = 'hello@cailuying.design';
  var timer = null;

  copyBtn.addEventListener('click', function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(function () {
        showCopied();
      }).catch(legacyCopy);
    } else {
      legacyCopy();
    }
  });

  function legacyCopy() {
    var ta = document.createElement('textarea');
    ta.value = email;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      showCopied();
    } catch (e) { /* 复制失败 */ }
    document.body.removeChild(ta);
  }

  function showCopied() {
    copyBtn.classList.add('copied');
    var span = copyBtn.querySelector('span');
    var original = span.textContent;
    span.textContent = '已复制';
    clearTimeout(timer);
    timer = setTimeout(function () {
      copyBtn.classList.remove('copied');
      span.textContent = original;
    }, 1800);
  }
})();

/* ===== 滚动揭示 ===== */
var revealObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('.section-title, .work-card').forEach(function (el) {
  el.classList.add('reveal');
  revealObserver.observe(el);
});

/* ===== 字母乱序交互动画 ===== */
(function () {
  var heroName = document.querySelector('.hero-name');
  if (!heroName) return;

  var RADIUS = 120;
  var SCRAMBLE_CHARS = '.:!?@#$%&*+-=<>/\\';
  var BASE_INTERVAL = 70;

  var chars = heroName.textContent.trim().split('');
  var charEls = [];
  var timers = [];
  var hero = document.querySelector('.hero');
  var positions = [];
  var heroRect;

  // 拆分每个字母为独立 span
  heroName.innerHTML = '';
  chars.forEach(function (ch) {
    var span = document.createElement('span');
    span.className = 'hero-char';
    span.textContent = ch;
    span.setAttribute('data-char', ch);
    heroName.appendChild(span);
    charEls.push(span);
    timers.push(null);
    positions.push({ cx: 0, cy: 0 });
  });

  function cachePositions() {
    heroRect = hero.getBoundingClientRect();
    charEls.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      positions[i].cx = r.left - heroRect.left + r.width / 2;
      positions[i].cy = r.top - heroRect.top + r.height / 2;
    });
  }

  function getRandomChar() {
    return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
  }

  function restoreChar(idx) {
    if (timers[idx]) {
      clearInterval(timers[idx]);
      timers[idx] = null;
    }
    charEls[idx].textContent = charEls[idx].getAttribute('data-char');
  }

  function scrambleChar(idx, intensity) {
    if (intensity < 0.06) {
      restoreChar(idx);
      return;
    }

    var el = charEls[idx];
    var interval = BASE_INTERVAL / intensity;
    var original = el.getAttribute('data-char');

    if (timers[idx]) clearInterval(timers[idx]);

    timers[idx] = setInterval(function () {
      el.textContent = getRandomChar();
    }, interval);

    clearTimeout(el._restoreTimer);
    el._restoreTimer = setTimeout(function () {
      restoreChar(idx);
    }, 350 * (1 - intensity) + 80);
  }

  var throttleTimer;
  function onMouseMove(e) {
    var mx = e.clientX - heroRect.left;
    var my = e.clientY - heroRect.top;

    charEls.forEach(function (el, i) {
      var dx = mx - positions[i].cx;
      var dy = my - positions[i].cy;
      var dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < RADIUS) {
        scrambleChar(i, 1 - dist / RADIUS);
      } else {
        restoreChar(i);
      }
    });

    clearTimeout(throttleTimer);
    throttleTimer = setTimeout(cachePositions, 500);
  }

  hero.addEventListener('mousemove', onMouseMove, { passive: true });
  hero.addEventListener('mouseleave', function () {
    charEls.forEach(function (el, i) { restoreChar(i); });
  });

  window.addEventListener('resize', cachePositions);

  // 注入字符样式
  var charStyle = document.createElement('style');
  charStyle.textContent = '.hero-char{display:inline-block;transition:color .3s}';
  document.head.appendChild(charStyle);

  cachePositions();
})();

/* 标题逐字揭示已替换为 variable-proximity.js */

/* ===== Hero 光标光晕 ===== */
(function () {
  var glow = document.getElementById('cursorGlow');
  var hero = document.querySelector('.hero');
  if (!glow || !hero) return;

  var hasTouch = ('ontouchstart' in window) ||
    (navigator.maxTouchPoints > 0) ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  if (hasTouch) { glow.remove(); return; }

  var tx = -9999, ty = -9999;
  var cx = -9999, cy = -9999;
  var visible = false;
  var rafId = null;

  function lerp(a, b, t) { return a + (b - a) * t; }

  function animate() {
    var settled = Math.abs(cx - tx) < 0.3 && Math.abs(cy - ty) < 0.3;
    if (settled && !visible) {
      glow.style.opacity = '0';
      rafId = null;
      return;
    }
    cx = lerp(cx, tx, 0.07);
    cy = lerp(cy, ty, 0.07);
    glow.style.transform = 'translate(-50%,-50%) translate3d(' + cx + 'px,' + cy + 'px,0)';
    rafId = requestAnimationFrame(animate);
  }

  function startLoop() {
    if (!rafId) rafId = requestAnimationFrame(animate);
  }

  hero.addEventListener('mousemove', function (e) {
    var r = hero.getBoundingClientRect();
    tx = e.clientX - r.left;
    ty = e.clientY - r.top;
    if (!visible) {
      visible = true;
      cx = tx; cy = ty;
      glow.style.opacity = '1';
    }
    startLoop();
  }, { passive: true });

  hero.addEventListener('mouseleave', function () {
    visible = false;
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  });
})();

/* ===== 3D 磁性倾斜卡片 ===== */
(function () {
  var cards = document.querySelectorAll('.work-card');
  if (cards.length === 0) return;

  var MAX_TILT = 7.5;
  var PERSPECTIVE = 900;
  var LERP_SPEED = 0.12;

  cards.forEach(function (card) {
    var glare = document.createElement('div');
    glare.className = 'card-glare';
    card.appendChild(glare);
    card.setAttribute('data-tilt-cx', '0');
    card.setAttribute('data-tilt-cy', '0');
    card.setAttribute('data-tilt-tx', '0');
    card.setAttribute('data-tilt-ty', '0');
    card.setAttribute('data-tilt-gx', '50');
    card.setAttribute('data-tilt-gy', '50');
  });

  var rafId = null;
  var interactingCards = [];

  function lerp(a, b, t) { return a + (b - a) * t; }

  function updateLoop() {
    var anyActive = false;
    for (var i = 0; i < interactingCards.length; i++) {
      var card = interactingCards[i];
      if (card.getAttribute('data-tilt-active') !== '1') continue;

      var cx = parseFloat(card.getAttribute('data-tilt-cx'));
      var cy = parseFloat(card.getAttribute('data-tilt-cy'));
      var tx = parseFloat(card.getAttribute('data-tilt-tx'));
      var ty = parseFloat(card.getAttribute('data-tilt-ty'));

      var nx = lerp(cx, tx, LERP_SPEED);
      var ny = lerp(cy, ty, LERP_SPEED);
      card.setAttribute('data-tilt-cx', nx);
      card.setAttribute('data-tilt-cy', ny);

      card.style.transform =
        'perspective(' + PERSPECTIVE + 'px) ' +
        'rotateX(' + ny.toFixed(2) + 'deg) ' +
        'rotateY(' + nx.toFixed(2) + 'deg) ' +
        'translateY(-0.42vw)';

      var intensity = Math.sqrt(nx * nx + ny * ny) / MAX_TILT;
      card.style.boxShadow =
        (-nx * 0.15).toFixed(2) + 'vw ' +
        (Math.abs(ny) * 0.2 + 0.25).toFixed(2) + 'vw ' +
        (1.5 + intensity * 1.8).toFixed(2) + 'vw rgba(0,0,0,' + (0.06 + intensity * 0.1).toFixed(2) + ')';

      if (Math.abs(nx - tx) > 0.05 || Math.abs(ny - ty) > 0.05) anyActive = true;
    }
    if (anyActive) rafId = requestAnimationFrame(updateLoop);
    else { rafId = null; interactingCards = []; }
  }

  function ensureLoop() {
    if (!rafId) rafId = requestAnimationFrame(updateLoop);
  }

  function onMouseMove(e, card) {
    var rect = card.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;
    var nx = (x / rect.width) * 2 - 1;
    var ny = (y / rect.height) * 2 - 1;
    card.setAttribute('data-tilt-tx', (ny * MAX_TILT).toFixed(3));
    card.setAttribute('data-tilt-ty', (nx * MAX_TILT).toFixed(3));
    card.setAttribute('data-tilt-gx', ((x / rect.width) * 100).toFixed(1));
    card.setAttribute('data-tilt-gy', ((y / rect.height) * 100).toFixed(1));
    card.style.setProperty('--glare-x', card.getAttribute('data-tilt-gx') + '%');
    card.style.setProperty('--glare-y', card.getAttribute('data-tilt-gy') + '%');
    card.setAttribute('data-tilt-active', '1');
    card.classList.add('tilt-active');
    if (interactingCards.indexOf(card) === -1) interactingCards.push(card);
    ensureLoop();
  }

  function onMouseLeave(card) {
    card.setAttribute('data-tilt-active', '0');
    card.setAttribute('data-tilt-tx', '0');
    card.setAttribute('data-tilt-ty', '0');
    card.setAttribute('data-tilt-gx', '50');
    card.setAttribute('data-tilt-gy', '50');
    card.classList.remove('tilt-active');
    card.style.transform = '';
    card.style.boxShadow = '';
    card.style.setProperty('--glare-x', '50%');
    card.style.setProperty('--glare-y', '50%');
    var idx = interactingCards.indexOf(card);
    if (idx !== -1) interactingCards.splice(idx, 1);
  }

  var isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

  if (isTouchDevice) {
    /* Mobile scroll-based tilt */
    var mobileCards = [];
    cards.forEach(function (card) { mobileCards.push(card); });
    var mobileRaf = null;

    function mobileTiltLoop() {
      var vh = window.innerHeight;
      var vc = vh / 2;
      for (var i = 0; i < mobileCards.length; i++) {
        var card = mobileCards[i];
        var rect = card.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > vh + 100) continue;
        var cardCenter = rect.top + rect.height / 2;
        var dist = (cardCenter - vc) / vc;
        var tilt = Math.max(-1, Math.min(1, dist)) * 3.5;
        card.style.transform = 'perspective(' + PERSPECTIVE + 'px) rotateX(' + (-tilt).toFixed(2) + 'deg)';
      }
      mobileRaf = requestAnimationFrame(mobileTiltLoop);
    }

    var scrollTimer;
    window.addEventListener('scroll', function () {
      if (!mobileRaf) mobileRaf = requestAnimationFrame(mobileTiltLoop);
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        if (mobileRaf) { cancelAnimationFrame(mobileRaf); mobileRaf = null; }
      }, 200);
    }, { passive: true });

    /* Mobile touch tilt on individual cards */
    cards.forEach(function (card) {
      card.addEventListener('touchmove', function (e) {
        if (e.touches.length === 1) {
          e.preventDefault();
          var rect = card.getBoundingClientRect();
          var x = e.touches[0].clientX - rect.left;
          var y = e.touches[0].clientY - rect.top;
          var nx = (x / rect.width) * 2 - 1;
          var ny = (y / rect.height) * 2 - 1;
          card.setAttribute('data-tilt-tx', (ny * MAX_TILT).toFixed(3));
          card.setAttribute('data-tilt-ty', (nx * MAX_TILT).toFixed(3));
          card.setAttribute('data-tilt-gx', ((x / rect.width) * 100).toFixed(1));
          card.setAttribute('data-tilt-gy', ((y / rect.height) * 100).toFixed(1));
          card.style.setProperty('--glare-x', card.getAttribute('data-tilt-gx') + '%');
          card.style.setProperty('--glare-y', card.getAttribute('data-tilt-gy') + '%');
          card.style.transform =
            'perspective(' + PERSPECTIVE + 'px) ' +
            'rotateX(' + (ny * MAX_TILT).toFixed(2) + 'deg) ' +
            'rotateY(' + (nx * MAX_TILT).toFixed(2) + 'deg)';
          card.classList.add('tilt-touch');
        }
      }, { passive: false });

      card.addEventListener('touchend', function () {
        onMouseLeave(card);
        card.classList.remove('tilt-touch');
      });
      card.addEventListener('touchcancel', function () {
        onMouseLeave(card);
        card.classList.remove('tilt-touch');
      });
    });

  } else {
    /* Desktop magnetic tilt */
    cards.forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        onMouseMove(e, card);
      }, { passive: true });

      card.addEventListener('mouseleave', function () {
        onMouseLeave(card);
      });
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (mobileRaf) { cancelAnimationFrame(mobileRaf); mobileRaf = null; }
    }
  });
})();

/* ===== GlareHover — 光标跟随镜面高光 + 3D 微倾斜 ===== */
(function () {
  var btns = document.querySelectorAll('.glare-hover');
  if (btns.length === 0) return;

  var rafId = null;
  var activeBtns = [];

  function lerp(a, b, t) { return a + (b - a) * t; }

  function updateLoop() {
    var anyActive = false;
    for (var i = 0; i < activeBtns.length; i++) {
      var btn = activeBtns[i];
      var cx = parseFloat(btn.style.getPropertyValue('--gh-x')) || 50;
      var cy = parseFloat(btn.style.getPropertyValue('--gh-y')) || 50;
      var tx = parseFloat(btn.getAttribute('data-gh-tx'));
      var ty = parseFloat(btn.getAttribute('data-gh-ty'));
      if (isNaN(tx) || isNaN(ty)) continue;

      var nx = lerp(cx, tx, 0.12);
      var ny = lerp(cy, ty, 0.12);

      btn.style.setProperty('--gh-x', nx + '%');
      btn.style.setProperty('--gh-y', ny + '%');

      var tiltX = (ny - 50) / 50 * 5;
      var tiltY = (nx - 50) / 50 * -5;
      btn.style.transform = 'perspective(600px) rotateX(' + tiltX.toFixed(2) + 'deg) rotateY(' + tiltY.toFixed(2) + 'deg)';

      if (Math.abs(nx - tx) > 0.1 || Math.abs(ny - ty) > 0.1) anyActive = true;
    }
    if (anyActive) rafId = requestAnimationFrame(updateLoop);
    else rafId = null;
  }

  function onEnter(btn) {
    btn.style.setProperty('--gh-opacity', '1');
    btn.setAttribute('data-gh-active', '1');
    if (activeBtns.indexOf(btn) === -1) activeBtns.push(btn);
    if (!rafId) rafId = requestAnimationFrame(updateLoop);
  }

  function onMove(e, btn) {
    var rect = btn.getBoundingClientRect();
    var x = (e.clientX - rect.left) / rect.width * 100;
    var y = (e.clientY - rect.top) / rect.height * 100;
    btn.setAttribute('data-gh-tx', x.toFixed(2));
    btn.setAttribute('data-gh-ty', y.toFixed(2));
  }

  function onLeave(btn) {
    btn.style.setProperty('--gh-opacity', '0');
    btn.setAttribute('data-gh-active', '0');
    btn.setAttribute('data-gh-tx', '50');
    btn.setAttribute('data-gh-ty', '50');
    btn.style.transform = '';
    var idx = activeBtns.indexOf(btn);
    if (idx !== -1) activeBtns.splice(idx, 1);
  }

  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (isTouch) return;

  btns.forEach(function (btn) {
    btn.setAttribute('data-gh-tx', '50');
    btn.setAttribute('data-gh-ty', '50');
    btn.addEventListener('mouseenter', function () { onEnter(btn); });
    btn.addEventListener('mousemove', function (e) { onMove(e, btn); }, { passive: true });
    btn.addEventListener('mouseleave', function () { onLeave(btn); });
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  });
})();
