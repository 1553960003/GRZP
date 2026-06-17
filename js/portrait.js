/* ===== 交互式线段断开肖像 ===== */
(function () {
  var canvas = document.getElementById('portraitCanvas');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  var W = 1000, H = 1080;  // 内部坐标系
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var displayW = 0, displayH = 0;

  var segments = [];

  function add(a, b, width, alpha) {
    segments.push({ a: a, b: b, width: width || 1, alpha: alpha || 1, gaps: [] });
  }

  function poly(points, close, width, alpha) {
    for (var i = 0; i < points.length - 1; i++) add(points[i], points[i + 1], width, alpha);
    if (close) add(points[points.length - 1], points[0], width, alpha);
  }

  function ellipse(cx, cy, rx, ry, steps, width, alpha) {
    var pts = [];
    for (var i = 0; i < (steps || 16); i++) {
      var t = Math.PI * 2 * i / (steps || 16);
      pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]);
    }
    poly(pts, true, width, alpha);
  }

  function build() {
    segments.length = 0;

    // 外轮廓
    poly([[500,65],[395,78],[300,125],[248,230],[238,390],[270,520],[342,650],[430,710],[500,735],[570,710],[658,650],[730,520],[762,390],[752,230],[700,125],[605,78],[500,65]], true, 2.3);
    poly([[238,390],[190,382],[180,470],[220,548],[270,520]], false, 2.2);
    poly([[762,390],[810,382],[820,470],[780,548],[730,520]], false, 2.2);

    // 头发
    poly([[235,245],[300,130],[455,80],[500,65],[545,80],[700,130],[765,245]], false, 2.2);
    poly([[300,130],[342,315],[395,180],[430,350],[462,185],[490,360],[530,185],[565,350],[605,180],[658,315],[700,130]], false, 1.8);
    var bangs = [[330,315],[375,240],[390,350],[430,215],[450,360],[490,210],[505,360],[535,210],[555,350],[600,235],[615,330],[660,260]];
    for (var bi = 0; bi < bangs.length - 1; bi += 2) add(bangs[bi], bangs[bi + 1], 1.8);
    for (var x = 290; x <= 710; x += 42) add([x, 155 + Math.sin(x) * 15], [x + 55, 100 + Math.cos(x) * 20], 0.75, 0.65);

    // 眉眼
    poly([[338,342],[382,325],[455,340]], false, 2.0);
    poly([[545,340],[618,325],[662,342]], false, 2.0);
    poly([[342,390],[380,365],[448,386],[410,415],[360,405]], true, 1.7);
    poly([[552,386],[620,365],[658,390],[640,405],[590,415]], true, 1.7);
    ellipse(405, 390, 20, 22, 18, 1.4);
    ellipse(595, 390, 20, 22, 18, 1.4);
    ellipse(405, 390, 8, 9, 12, 1.8);
    ellipse(595, 390, 8, 9, 12, 1.8);

    // 鼻子与嘴
    poly([[500,355],[470,510],[500,560],[530,510],[500,355]], false, 1.3);
    poly([[462,515],[485,498],[500,510],[515,498],[538,515]], false, 1.5);
    poly([[420,630],[465,610],[500,620],[535,610],[580,630]], false, 1.6);
    poly([[420,630],[470,658],[500,648],[530,658],[580,630]], false, 1.4);
    add([455,690], [545,690], 1.2, 0.75);

    // 脖子、衣领、肩膀
    poly([[382,720],[382,830],[500,850],[618,830],[618,720]], false, 1.8);
    poly([[75,950],[270,790],[390,955],[500,850],[610,955],[730,790],[925,950]], false, 2.0);
    poly([[390,955],[500,1040],[610,955]], false, 1.3);
    ellipse(500, 935, 18, 18, 16, 1.4);
    ellipse(500, 1020, 18, 18, 16, 1.4);

    // 面部低多边形网格
    var faceNodes = [
      [500,80],[380,130],[620,130],[300,240],[700,240],[270,410],[730,410],
      [330,520],[670,520],[342,650],[658,650],[500,735],[500,355],[405,390],[595,390],
      [462,515],[538,515],[500,560],[420,630],[580,630],[430,710],[570,710],
      [382,720],[618,720],[500,850],[270,790],[730,790],[75,950],[925,950],
      [500,1040],[330,950],[670,950]
    ];
    var tris = [
      [0,1,2],[1,3,12],[2,4,12],[3,5,13],[4,6,14],[5,7,15],[6,8,16],
      [13,12,15],[14,12,16],[15,17,18],[16,17,19],[18,17,19],[7,18,9],[8,19,10],
      [9,20,11],[10,21,11],[20,22,11],[21,23,11],[22,24,23],[25,22,24],[26,23,24],
      [27,25,30],[28,26,31],[30,24,29],[31,24,29],[25,30,24],[26,31,24],
      [3,13,12],[4,14,12],[7,15,13],[8,16,14],[5,13,7],[6,14,8]
    ];
    tris.forEach(function (t) {
      add(faceNodes[t[0]], faceNodes[t[1]], 0.85, 0.62);
      add(faceNodes[t[1]], faceNodes[t[2]], 0.85, 0.62);
      add(faceNodes[t[2]], faceNodes[t[0]], 0.85, 0.62);
    });

    // 背景装饰线
    var bg = [[80,120],[180,300],[80,510],[160,760],[60,980],[920,120],[820,300],[920,510],[840,760],[940,980],[500,65],[500,735]];
    for (var bgI = 0; bgI < bg.length - 1; bgI++) add(bg[bgI], bg[bgI + 1], 0.7, 0.28);
    add([80,510],[500,735], 0.7, 0.22);
    add([920,510],[500,735], 0.7, 0.22);
  }

  function distToSegment(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var len2 = dx * dx + dy * dy;
    if (len2 === 0) return { d: Math.hypot(px - ax, py - ay), t: 0 };
    var t = ((px - ax) * dx + (py - ay) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    var x = ax + t * dx, y = ay + t * dy;
    return { d: Math.hypot(px - x, py - y), t: t };
  }

  function addGap(line, t, amount) {
    amount = amount || 0.12;
    var start = Math.max(0, t - amount / 2);
    var end = Math.min(1, t + amount / 2);
    line.gaps.push([start, end]);
    line.gaps.sort(function (a, b) { return a[0] - b[0]; });

    var merged = [];
    for (var i = 0; i < line.gaps.length; i++) {
      var gap = line.gaps[i];
      var last = merged[merged.length - 1];
      if (!last || gap[0] > last[1]) merged.push(gap);
      else last[1] = Math.max(last[1], gap[1]);
    }
    line.gaps = merged;
  }

  function drawSegment(line) {
    var ax = line.a[0], ay = line.a[1];
    var bx = line.b[0], by = line.b[1];
    var gaps = line.gaps;
    var cursor = 0;

    ctx.lineWidth = line.width;
    ctx.globalAlpha = line.alpha;
    ctx.strokeStyle = '#111';
    ctx.lineCap = 'round';

    function pointAt(t) {
      return [ax + (bx - ax) * t, ay + (by - ay) * t];
    }

    for (var i = 0; i < gaps.length; i++) {
      var g0 = gaps[i][0], g1 = gaps[i][1];
      if (g0 > cursor) {
        var p1 = pointAt(cursor), p2 = pointAt(g0);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }
      cursor = Math.max(cursor, g1);
    }

    if (cursor < 1) {
      var p1 = pointAt(cursor), p2 = pointAt(1);
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    }
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (var i = 0; i < segments.length; i++) drawSegment(segments[i]);
    ctx.globalAlpha = 1;
  }

  function resize() {
    var rect = canvas.parentElement.getBoundingClientRect();
    var w = Math.max(1, Math.floor(rect.width));
    var h = Math.max(1, Math.floor(rect.height));
    if (h < 100) h = Math.round(w * H / W);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    displayW = w;
    displayH = h;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 缩放坐标系到 canvas 显示尺寸
    ctx.save();
    ctx.scale(w / W, h / H);
    draw();
    ctx.restore();
  }

  function pointerPos(e) {
    var rect = canvas.getBoundingClientRect();
    var sx = W / rect.width;
    var sy = H / rect.height;
    return {
      x: (e.clientX - rect.left) * sx,
      y: (e.clientY - rect.top) * sy
    };
  }

  function redraw() {
    var sw = displayW || 1;
    var sh = displayH || 1;
    ctx.save();
    ctx.scale(sw / W, sh / H);
    draw();
    ctx.restore();
  }

  canvas.addEventListener('mousemove', function (e) {
    var p = pointerPos(e);
    var radius = 30;
    var changed = false;
    for (var i = 0; i < segments.length; i++) {
      var line = segments[i];
      var hit = distToSegment(p.x, p.y, line.a[0], line.a[1], line.b[0], line.b[1]);
      if (hit.d < radius) {
        var breakSize = 0.08 + (radius - hit.d) / radius * 0.12;
        addGap(line, hit.t, breakSize);
        changed = true;
      }
    }
    if (changed) redraw();
  });

  canvas.addEventListener('mouseleave', function () {
    for (var i = 0; i < segments.length; i++) {
      segments[i].gaps.length = 0;
    }
    redraw();
  });

  build();
  resize();
  window.addEventListener('resize', resize);
})();
