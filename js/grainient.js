/* ===== Grainient - WebGL 程序化渐变背景 ===== */
(function () {
  /* 配色 (可修改) */
  var COLOR1 = [0.85, 0.91, 0.96];     // #d9e8f5 柔和浅蓝
  var COLOR2 = [0.62, 0.74, 0.86];     // #9ebddb 中蓝灰
  var COLOR3 = [0.38, 0.52, 0.68];     // #6185ae 蓝灰

  /* ----- WebGL 着色器 ----- */
  var vertexSrc = '#version 300 es\n' +
    'in vec2 position;\n' +
    'void main() {\n' +
    '  gl_Position = vec4(position, 0.0, 1.0);\n' +
    '}\n';

  var fragmentSrc = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform vec2 iResolution;\n' +
    'uniform float iTime;\n' +
    'uniform float uTimeSpeed;\n' +
    'uniform float uColorBalance;\n' +
    'uniform float uWarpStrength;\n' +
    'uniform float uWarpFrequency;\n' +
    'uniform float uWarpSpeed;\n' +
    'uniform float uWarpAmplitude;\n' +
    'uniform float uBlendAngle;\n' +
    'uniform float uBlendSoftness;\n' +
    'uniform float uRotationAmount;\n' +
    'uniform float uNoiseScale;\n' +
    'uniform float uGrainAmount;\n' +
    'uniform float uGrainScale;\n' +
    'uniform float uGrainAnimated;\n' +
    'uniform float uContrast;\n' +
    'uniform float uGamma;\n' +
    'uniform float uSaturation;\n' +
    'uniform vec2 uCenterOffset;\n' +
    'uniform float uZoom;\n' +
    'uniform vec3 uColor1;\n' +
    'uniform vec3 uColor2;\n' +
    'uniform vec3 uColor3;\n' +
    'out vec4 fragColor;\n' +
    '#define S(a,b,t) smoothstep(a,b,t)\n' +
    'mat2 Rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}\n' +
    'vec2 hash(vec2 p){p=vec2(dot(p,vec2(2127.1,81.17)),dot(p,vec2(1269.5,283.37)));return fract(sin(p)*43758.5453);}\n' +
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);\n' +
    'float n=mix(mix(dot(-1.0+2.0*hash(i+vec2(0.0,0.0)),f-vec2(0.0,0.0)),dot(-1.0+2.0*hash(i+vec2(1.0,0.0)),f-vec2(1.0,0.0)),u.x),mix(dot(-1.0+2.0*hash(i+vec2(0.0,1.0)),f-vec2(0.0,1.0)),dot(-1.0+2.0*hash(i+vec2(1.0,1.0)),f-vec2(1.0,1.0)),u.x),u.y);return 0.5+0.5*n;}\n' +
    'void mainImage(out vec4 o, vec2 C){\n' +
    '  float t=iTime*uTimeSpeed;\n' +
    '  vec2 uv=C/iResolution.xy;\n' +
    '  float ratio=iResolution.x/iResolution.y;\n' +
    '  vec2 tuv=uv-0.5+uCenterOffset;\n' +
    '  tuv/=max(uZoom,0.001);\n' +
    '  float degree=noise(vec2(t*0.1,tuv.x*tuv.y)*uNoiseScale);\n' +
    '  tuv.y*=1.0/ratio;\n' +
    '  tuv*=Rot(radians((degree-0.5)*uRotationAmount+180.0));\n' +
    '  tuv.y*=ratio;\n' +
    '  float frequency=uWarpFrequency;\n' +
    '  float ws=max(uWarpStrength,0.001);\n' +
    '  float amplitude=uWarpAmplitude/ws;\n' +
    '  float warpTime=t*uWarpSpeed;\n' +
    '  tuv.x+=sin(tuv.y*frequency+warpTime)/amplitude;\n' +
    '  tuv.y+=sin(tuv.x*(frequency*1.5)+warpTime)/(amplitude*0.5);\n' +
    '  vec3 colLav=uColor1;\n' +
    '  vec3 colOrg=uColor2;\n' +
    '  vec3 colDark=uColor3;\n' +
    '  float b=uColorBalance;\n' +
    '  float s=max(uBlendSoftness,0.0);\n' +
    '  mat2 blendRot=Rot(radians(uBlendAngle));\n' +
    '  float blendX=(tuv*blendRot).x;\n' +
    '  float edge0=-0.3-b-s;\n' +
    '  float edge1=0.2-b+s;\n' +
    '  float v0=0.5-b+s;\n' +
    '  float v1=-0.3-b-s;\n' +
    '  vec3 layer1=mix(colDark,colOrg,S(edge0,edge1,blendX));\n' +
    '  vec3 layer2=mix(colOrg,colLav,S(edge0,edge1,blendX));\n' +
    '  vec3 col=mix(layer1,layer2,S(v0,v1,tuv.y));\n' +
    '  vec2 grainUv=uv*max(uGrainScale,0.001);\n' +
    '  if(uGrainAnimated>0.5){grainUv+=vec2(iTime*0.05);}\n' +
    '  float grain=fract(sin(dot(grainUv,vec2(12.9898,78.233)))*43758.5453);\n' +
    '  col+=(grain-0.5)*uGrainAmount;\n' +
    '  col=(col-0.5)*uContrast+0.5;\n' +
    '  float luma=dot(col,vec3(0.2126,0.7152,0.0722));\n' +
    '  col=mix(vec3(luma),col,uSaturation);\n' +
    '  col=pow(max(col,0.0),vec3(1.0/max(uGamma,0.001)));\n' +
    '  col=clamp(col,0.0,1.0);\n' +
    '  o=vec4(col,1.0);\n' +
    '}\n' +
    'void main(){\n' +
    '  vec4 o=vec4(0.0);\n' +
    '  mainImage(o,gl_FragCoord.xy);\n' +
    '  fragColor=o;\n' +
    '}\n';

  /* ----- 编译着色器 ----- */
  function compileShader(gl, type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('Grainient shader error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    var vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    var program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('Grainient link error:', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return null;
    }
    return program;
  }

  /* ----- 初始化 ----- */
  var canvas = document.createElement('canvas');
  canvas.className = 'grainient-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:block;';
  document.body.prepend(canvas);

  var gl = canvas.getContext('webgl2', { alpha: true, antialias: false });
  if (!gl) {
    /* WebGL2 不可用，静默降级 */
    canvas.remove();
    return;
  }

  var program = createProgram(gl, vertexSrc, fragmentSrc);
  if (!program) { canvas.remove(); return; }

  /* 全屏三角形 (两个三角形覆盖视口) */
  var positions = new Float32Array([-1, -1, 3, -1, -1, 3]);
  var vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  var vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
  var posLoc = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  /* 获取 uniform 位置 */
  var u = {};
  var uniformNames = [
    'iResolution', 'iTime', 'uTimeSpeed', 'uColorBalance', 'uWarpStrength',
    'uWarpFrequency', 'uWarpSpeed', 'uWarpAmplitude', 'uBlendAngle',
    'uBlendSoftness', 'uRotationAmount', 'uNoiseScale', 'uGrainAmount',
    'uGrainScale', 'uGrainAnimated', 'uContrast', 'uGamma', 'uSaturation',
    'uCenterOffset', 'uZoom', 'uColor1', 'uColor2', 'uColor3'
  ];
  uniformNames.forEach(function (name) {
    u[name] = gl.getUniformLocation(program, name);
  });

  /* 设置固定值 */
  gl.useProgram(program);
  gl.uniform1f(u.uTimeSpeed, 0.25);
  gl.uniform1f(u.uColorBalance, 0.0);
  gl.uniform1f(u.uWarpStrength, 1.0);
  gl.uniform1f(u.uWarpFrequency, 5.0);
  gl.uniform1f(u.uWarpSpeed, 2.0);
  gl.uniform1f(u.uWarpAmplitude, 50.0);
  gl.uniform1f(u.uBlendAngle, 0.0);
  gl.uniform1f(u.uBlendSoftness, 0.05);
  gl.uniform1f(u.uRotationAmount, 500.0);
  gl.uniform1f(u.uNoiseScale, 2.0);
  gl.uniform1f(u.uGrainAmount, 0.08);
  gl.uniform1f(u.uGrainScale, 2.0);
  gl.uniform1f(u.uGrainAnimated, 0.0);
  gl.uniform1f(u.uContrast, 1.05);
  gl.uniform1f(u.uGamma, 1.0);
  gl.uniform1f(u.uSaturation, 0.85);
  gl.uniform2f(u.uCenterOffset, 0.0, 0.0);
  gl.uniform1f(u.uZoom, 0.85);
  gl.uniform3fv(u.uColor1, COLOR1);
  gl.uniform3fv(u.uColor2, COLOR2);
  gl.uniform3fv(u.uColor3, COLOR3);

  /* 渲染循环 */
  var rafId = 0;
  var t0 = performance.now();
  var isVisible = true;
  var isPageVisible = !document.hidden;

  function render() {
    var t = performance.now();
    gl.uniform1f(u.iTime, (t - t0) * 0.001);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    rafId = requestAnimationFrame(render);
  }

  function tryStart() {
    if (isVisible && isPageVisible && rafId === 0) {
      rafId = requestAnimationFrame(render);
    }
  }

  function tryStop() {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  /* 调整尺寸 */
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.floor(window.innerWidth));
    var h = Math.max(1, Math.floor(window.innerHeight));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.iResolution, canvas.width, canvas.height);
  }

  window.addEventListener('resize', resize);
  resize();

  /* IntersectionObserver: 离屏暂停 */
  var io = new IntersectionObserver(function (entries) {
    isVisible = entries[0].isIntersecting;
    isVisible ? tryStart() : tryStop();
  }, { threshold: 0 });
  io.observe(canvas);

  /* 页面可见性 */
  document.addEventListener('visibilitychange', function () {
    isPageVisible = !document.hidden;
    isPageVisible ? tryStart() : tryStop();
  });

  tryStart();
})();
