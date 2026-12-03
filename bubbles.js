/* Liquid blobs: liquid-glass metaballs that refract what is behind them,
   split colour at the rim and carry a thin-film rainbow (shader from Mirage's LiquidLens).
   Hero only: shapeless liquid-glass blobs over the headline; the largest follows the pointer. */
(() => {
  const MAX = 7;
  const VERT = 'attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}';
  const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uB[${MAX}];
uniform float uFade;
uniform int uMode;
// Each blob is three soft balls slowly orbiting each other: a lava-lamp form.
vec3 field(vec2 p){
  vec2 asp = vec2(uRes.x/uRes.y, 1.0);
  float f = 0.0; vec2 g = vec2(0.0);
  for (int i = 0; i < ${MAX}; i++) {
    vec3 b = uB[i];
    if (b.z <= 0.0) continue;
    float k = float(i);
    for (int j = 0; j < 3; j++) {
      float q = float(j)*2.094 + k*1.3;
      float w = 0.35 + 0.08*k;
      vec2 c = b.xy*asp + b.z*vec2(0.5*cos(uTime*w + q), 0.42*sin(uTime*w*1.27 + q*1.4));
      float r = b.z*(0.66 + 0.08*sin(uTime*0.9 + q));
      vec2 d = p - c;
      float dd = dot(d, d) + 1e-5;
      float r2 = r*r;
      f += r2/dd;
      g += -2.0*r2*d/(dd*dd);
    }
  }
  return vec3(f, g);
}
void main(){
  vec2 uv = vec2(gl_FragCoord.x/uRes.x, 1.0-gl_FragCoord.y/uRes.y);
  vec2 asp = vec2(uRes.x/uRes.y, 1.0);
  vec2 p = uv*asp;
  vec3 F = field(p);
  float f = F.x; vec2 g = F.yz;
  float inside = smoothstep(0.96, 1.06, f);
  if (inside <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec2 nrm = g/(f*f);                               // smooth, zero in the middle
  vec2 outward = -normalize(g + 1e-6);
  float bevel = 1.0 - smoothstep(1.0, 1.5, f);
  float bend = bevel*bevel;
  float band = 1.0 - smoothstep(1.0, 1.2, f);
  float depth = 1.0 - 1.0/f;                       // 0 at the rim, ~1 deep inside
  vec2 L = normalize(vec2(-0.6, -0.8));
  float facing = 0.3 + 0.7*max(dot(outward, L), 0.0);
  float lip = 1.0 - smoothstep(1.0, 1.05, f);
  float glint = pow(max(dot(outward, L), 0.0), 7.0)*bevel;
  float sw = sin(p.x*5.0 + uTime*0.6) + sin(p.y*7.0 - uTime*0.45) + sin((p.x - p.y)*3.5 + uTime*0.3);

  // Lens: sample toward the blob centre (magnify) plus a hard bend at the rim.
  // Soft, size-independent lens: offset saturates at maxOff for every blob.
  float mag = uMode == 3 ? 0.42 : (uMode == 1 ? 0.22 : 0.12);
  vec2 v = nrm*mag*0.012;
  float maxOff = 0.010;
  vec2 lens = v/(1.0 + length(v)/maxOff);
  vec2 off = (lens - outward*0.018*bend)/asp;
  vec2 ca = -outward*0.0035*bend/asp;
  vec4 cr = texture2D(uTex, uv + off + ca);
  vec4 cg = texture2D(uTex, uv + off);
  vec4 cb = texture2D(uTex, uv + off - ca);
  vec3 tx = vec3(cr.r, cg.g, cb.b);
  float ta = max(max(cr.a, cg.a), cb.a);

  vec3 outc; float alpha = 1.0;
  if (uMode == 2) {
    // Oil slick: the whole body flows with thin-film colour, text shows through.
    float film = depth*2.2 + sw*0.28 + uTime*0.08 + uv.x*0.6;
    vec3 iri = 0.5 + 0.5*cos(6.2831*(film + vec3(0.0, 0.33, 0.67)));
    iri = mix(iri, iri*iri*1.4, 0.5);
    vec3 base = mix(vec3(0.0), tx, ta);
    outc = mix(base, iri, 0.55 - 0.25*ta) + iri*band*0.4;
  } else {
    // Glass body: the page itself, refracted (dark glass with depth).
    vec3 base = mix(vec3(0.0), tx, ta);
    float shade = uMode == 1 ? 0.55 : 0.9;
    base *= mix(1.0, shade, bevel*(1.0 - band));
    float film = band*1.5 + uTime*0.05 + sw*0.12 + uv.x*0.4;
    vec3 iri = 0.55 + 0.45*cos(6.2831*(film + vec3(0.0, 0.33, 0.67)));
    float fa = uMode == 1 ? 0.75 : 0.35;
    outc = mix(base, base*0.6 + iri*0.6, band*fa);
    if (uMode == 1) {
      // Mercury: metallic sheen sweeping across the body.
      float sheen = pow(0.5 + 0.5*sin(dot(-nrm*0.08, L)*3.0 + depth*3.0 - uTime*0.8), 6.0)*smoothstep(0.0, 0.3, bevel + 0.1);
      outc += vec3(0.85, 0.9, 1.0)*sheen*0.18*(1.0 - ta);
    }
  }
  outc += vec3(1.0, 0.98, 0.95)*lip*facing*0.9 + vec3(1.0)*glint*0.6;
  gl_FragColor = vec4(outc, alpha*inside*uFade);
}`;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function makeGL(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
    if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : (console.warn(gl.getShaderInfoLog(o)), null); };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'aPos'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const u = n => gl.getUniformLocation(pr, n);
    return { gl, tex, uRes: u('uRes'), uTime: u('uTime'), uB: u('uB'), uFade: u('uFade'), uMode: u('uMode') };
  }

  // Dot grid matching the CSS `--dots` background.
  function paintDots(ctx, w, h, dpr, step, ox, oy) {
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    for (let y = oy + step / 2; y < h / dpr; y += step)
      for (let x = ox + step / 2; x < w / dpr; x += step) { ctx.beginPath(); ctx.arc(x * dpr, y * dpr, 1.1 * dpr, 0, 6.2832); ctx.fill(); }
  }

  // Redraw the real text of `els` word by word at its on-screen position.
  function paintText(ctx, els, origin, dpr) {
    for (const el of els) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const cs = getComputedStyle(node.parentElement);
        ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * dpr}px ${cs.fontFamily}`;
        if ('letterSpacing' in ctx) ctx.letterSpacing = `${(parseFloat(cs.letterSpacing) || 0) * dpr}px`;
        ctx.fillStyle = cs.color;
        ctx.textBaseline = 'alphabetic';
        const up = cs.textTransform === 'uppercase';
        const asc = ctx.measureText('H').fontBoundingBoxAscent || parseFloat(cs.fontSize) * dpr * 0.9;
        const re = /\S+/g; let m;
        while ((m = re.exec(node.data))) {
          const r = document.createRange(); r.setStart(node, m.index); r.setEnd(node, m.index + m[0].length);
          const b = r.getBoundingClientRect();
          if (!b.width) continue;
          ctx.fillText(up ? m[0].toUpperCase() : m[0], (b.left - origin.left) * dpr, (b.top - origin.top) * dpr + asc);
        }
      }
    }
  }

  function Field(host, opts) {
    const canvas = document.createElement('canvas');
    canvas.className = 'bub ' + (opts.cls || '');
    canvas.setAttribute('aria-hidden', 'true');
    opts.mount(canvas);
    const ctx = makeGL(canvas);
    if (!ctx) { canvas.remove(); return; }
    const { gl, tex } = ctx;
    const off = document.createElement('canvas');
    const oc = off.getContext('2d');
    let dpr = 1, W = 1, H = 1;

    const paint = () => {
      const r = canvas.getBoundingClientRect();
      oc.clearRect(0, 0, off.width, off.height);
      opts.paint(oc, off.width, off.height, dpr, r);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
    };
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(canvas.clientWidth * dpr)); H = Math.max(1, Math.round(canvas.clientHeight * dpr));
      canvas.width = off.width = W; canvas.height = off.height = H;
      gl.viewport(0, 0, W, H); gl.uniform2f(ctx.uRes, W, H);
      paint();
    };
    gl.uniform1i(ctx.uMode, 1); // mercury
    resize();
    new ResizeObserver(resize).observe(canvas);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { paint(); setTimeout(paint, 1600); });

    let ptr = null;
    if (opts.follow) {
      addEventListener('pointermove', e => {
        const r = canvas.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        ptr = x > -0.1 && x < 1.1 && y > -0.1 && y < 1.1 ? { x, y, t: performance.now(), m: e.pointerType === 'mouse' } : null;
      }, { passive: true });
    }

    let visible = false, raf = 0, fade = 0;
    const data = new Float32Array(MAX * 3);
    const cam = { x: opts.start[0], y: opts.start[1] };
    const t0 = performance.now();
    let lastPaint = 0;
    const frame = now => {
      raf = visible ? requestAnimationFrame(frame) : 0;
      if (opts.repaint && now - lastPaint > opts.repaint) { lastPaint = now; paint(); }
      const t = reduce ? 4 : (now - t0) / 1000 + opts.seed;
      const asp = W / H;
      fade += (1 - fade) * 0.04;
      // Lead bubble: follows a live pointer, otherwise wanders.
      const live = ptr && (ptr.m || now - ptr.t < 2500);
      const tx = live ? ptr.x : opts.start[0] + Math.sin(t * 0.37) * 0.16 + Math.sin(t * 0.13) * 0.05;
      const ty = live ? ptr.y : opts.start[1] + Math.cos(t * 0.29) * 0.18;
      cam.x += (tx - cam.x) * (live ? 0.12 : 0.04);
      cam.y += (ty - cam.y) * (live ? 0.12 : 0.04);
      const keep = (v, r, a) => Math.min(1 - r / a - 0.01, Math.max(r / a + 0.01, v));
      // Sizes are set for a landscape box; on a tall box scale them to its width.
      const k = asp < 1 ? asp * 1.25 : 1;
      const R = opts.lead * k;
      data[0] = keep(cam.x, R, asp); data[1] = keep(cam.y, R, 1); data[2] = R;
      for (let i = 1; i < MAX; i++) {
        const r = (opts.sizes[i - 1] || 0) * k;
        if (!r) { data[i * 3 + 2] = 0; continue; }
        const sp = 0.18 + i * 0.045, ph = i * 1.9 + opts.seed;
        let bx = 0.5 + Math.sin(t * sp + ph) * (0.36 + (i % 3) * 0.04);
        let by = 0.5 + Math.cos(t * sp * 0.83 + ph * 1.3) * (0.3 + (i % 2) * 0.06);
        // Lean toward the lead bubble, as in the original.
        const dx = (data[0] - bx) * asp, dy = data[1] - by, dist = Math.hypot(dx, dy);
        const pull = dist < 0.35 ? (1 - dist / 0.35) * 0.06 : 0;
        if (dist > 0) { bx += dx / dist * pull / asp; by += dy / dist * pull; }
        data[i * 3] = keep(bx, r, asp); data[i * 3 + 1] = keep(by, r, 1); data[i * 3 + 2] = r;
      }
      gl.uniform1f(ctx.uTime, t); gl.uniform1f(ctx.uFade, fade); gl.uniform3fv(ctx.uB, data);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    new IntersectionObserver(es => {
      visible = es[0].isIntersecting;
      if (visible && !raf) { paint(); raf = requestAnimationFrame(frame); }
    }).observe(host);
  }

  // Hero: bubbles over the headline, refracting its real text.
  const hero = document.querySelector('.hero');
  if (hero) {
    const texts = [...hero.querySelectorAll('.eyebrow, .display, .lead, .link-arrow')];
    Field(hero, {
      cls: 'bub-hero', follow: true, seed: 0, start: [0.72, 0.42],
      lead: 0.14, sizes: [0.08, 0.055, 0.1, 0.04, 0.065, 0.05],
      mount: c => hero.appendChild(c),
      paint: (oc, w, h, dpr, r) => {
        paintDots(oc, w, h, dpr, 22, 0, 0);
        // Same soft mask as .hero-bg.
        oc.globalCompositeOperation = 'destination-in';
        const gr = oc.createRadialGradient(w * .75, h * .3, 0, w * .75, h * .3, Math.max(w * .7, h * .8) * .7);
        gr.addColorStop(0.14, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        oc.fillStyle = gr; oc.fillRect(0, 0, w, h);
        oc.globalCompositeOperation = 'source-over';
        paintText(oc, texts, r, dpr);
      },
    });
  }

})();
