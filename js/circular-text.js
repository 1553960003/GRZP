/* ===== Circular Text — 环形旋转文字 =====
   Vanilla port from React/motion CircularText component
   ==================================================== */
(function () {
  var container = document.getElementById('circularText');
  if (!container) return;

  var TEXT = 'CAILUYING';
  var SPIN_DURATION = 20;     // 正常旋转一圈秒数
  var ON_HOVER = 'speedUp';   // hover 行为

  var radius = 0;
  var letters = TEXT.split('');
  var spans = [];
  var currentSpeed = 1 / SPIN_DURATION;  // 当前角速度 (圈/秒)
  var targetSpeed = currentSpeed;
  var angle = 0;              // 当前旋转角度 (度)
  var ctCenter = container.querySelector('.ct-center');
  var lastTime = 0;
  var pauseCtrl = window.CLUI ? window.CLUI.createPauseController() : null;

  /* 构建 DOM */
  container.classList.add('circular-text');
  letters.forEach(function (ch, i) {
    var span = document.createElement('span');
    span.textContent = ch;
    span.className = 'ct-char';
    container.appendChild(span);
    spans.push(span);
  });

  /* 计算半径并布局 */
  function layout() {
    var containerW = container.offsetWidth;
    var containerH = container.offsetHeight;
    if (containerW === 0 || containerH === 0) {
      containerW = container.parentElement.offsetWidth || 400;
      containerH = container.parentElement.offsetHeight || 100;
    }
    radius = Math.min(containerW, containerH) * 0.38;
    if (radius < 20) radius = Math.max(containerW * 0.42, 30);

    var n = letters.length;
    spans.forEach(function (span, i) {
      var a = (360 / n) * i - 90;
      span.style.transform = 'rotate(' + a + 'deg) translateY(-' + radius + 'px)';
    });
  }

  layout();

  /* 动画循环 */
  function animate(timestamp) {
    if (!lastTime) lastTime = timestamp;
    var dt = Math.min((timestamp - lastTime) / 1000, 0.1);
    lastTime = timestamp;

    var speedDiff = targetSpeed - currentSpeed;
    if (Math.abs(speedDiff) > 0.0001) {
      currentSpeed += speedDiff * 0.08;
      if (Math.abs(speedDiff) < 0.0002) currentSpeed = targetSpeed;
    }

    angle += currentSpeed * 360 * dt;
    container.style.transform = 'rotate(' + angle + 'deg)';
    if (ctCenter) ctCenter.style.transform = 'rotate(' + (-angle) + 'deg)';
  }

  if (pauseCtrl) {
    pauseCtrl.tryStart(animate);
    /* IntersectionObserver: 滚出视口时暂停 */
    var io = new IntersectionObserver(function (entries) {
      pauseCtrl.setVisible(entries[0].isIntersecting);
    }, { threshold: 0 });
    io.observe(container);
  } else {
    function loop(t) { animate(t); requestAnimationFrame(loop); }
    requestAnimationFrame(loop);
  }

  /* Hover 交互 */
  container.addEventListener('mouseenter', function () {
    switch (ON_HOVER) {
      case 'slowDown':
        targetSpeed = 1 / (SPIN_DURATION * 2);
        break;
      case 'speedUp':
        targetSpeed = 1 / (SPIN_DURATION / 4);
        break;
      case 'pause':
        targetSpeed = 0;
        break;
      case 'goBonkers':
        targetSpeed = 1 / (SPIN_DURATION / 20);
        break;
      default:
        targetSpeed = 1 / SPIN_DURATION;
    }
  });

  container.addEventListener('mouseleave', function () {
    targetSpeed = 1 / SPIN_DURATION;
  });

  /* 响应窗口大小变化 */
  window.addEventListener('resize', function () {
    layout();
  });
})();
