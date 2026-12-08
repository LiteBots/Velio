/* VELIO — warstwa premium strony publicznej: płynne przewijanie (Lenis), przejścia między podstronami,
   świetlisty znak V w WebGL na stronie głównej i drobne efekty. Bez zależności poza /assets/js/vendor/lenis.min.js. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(pointer: fine)').matches;
  const body = document.body;

  // ---------- Płynne przewijanie ----------
  let lenis = null;
  if (window.Lenis && !RM) {
    try {
      lenis = new window.Lenis({
        lerp: 0.09,
        // okna, listy i pola z własnym przewijaniem przewijają się normalnie
        prevent: (node) => Boolean(node.closest?.('[data-lenis-prevent], dialog, .modal, .configurator, .lightbox, .nav.open, .table-wrap, textarea, select')),
      });
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
      // okno wyceny / menu blokuje przewijanie strony
      const sync = () => {
        const lock = body.classList.contains('modal-open') || $('#main-nav')?.classList.contains('open') || document.documentElement.style.overflow === 'hidden';
        lock ? lenis.stop() : lenis.start();
      };
      new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['class'] });
      new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
      const nav = $('#main-nav');
      if (nav) new MutationObserver(sync).observe(nav, { attributes: true, attributeFilter: ['class'] });
      // linki do kotwic na tej samej stronie
      // na window — po obsłudze w site.js, która może anulować kliknięcie
      addEventListener('click', (e) => {
        const a = e.target.closest('a[href*="#"]');
        if (!a || e.defaultPrevented) return;
        const url = new URL(a.href, location.href);
        if (url.pathname !== location.pathname || !url.hash || url.hash === '#') return;
        const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
        if (!el) return;
        e.preventDefault();
        lenis.scrollTo(el, { offset: -100 });
        history.pushState(null, '', url.hash);
      });
      if (location.hash) {
        const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (el) setTimeout(() => lenis.scrollTo(el, { offset: -100, immediate: true }), 60);
      }
    } catch { lenis = null; }
  }

  // ---------- Przejście między podstronami (fioletowa kurtyna ze znakiem V) ----------
  const wipe = $('.page-wipe');
  if (wipe && !RM) {
    if (sessionStorage.getItem('velio-wipe') === '1') {
      sessionStorage.removeItem('velio-wipe');
      wipe.classList.add('is-out');
    }
    addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download') || a.dataset.noWipe !== undefined || a.hasAttribute('data-open-config')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || /^\/(admin|panel|api|media)\b/.test(url.pathname) || /\.(pdf|xml|txt|jpg|png|webp|zip)$/i.test(url.pathname)) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // kotwice na tej samej stronie
      e.preventDefault();
      sessionStorage.setItem('velio-wipe', '1');
      wipe.classList.remove('is-out');
      wipe.classList.add('is-in');
      setTimeout(() => { location.href = url.href; }, 520);
      setTimeout(() => { sessionStorage.removeItem('velio-wipe'); wipe.classList.remove('is-in'); }, 4000); // gdyby przejście nie nastąpiło
    });
    // powrót przyciskiem „wstecz” (strona z pamięci przeglądarki)
    addEventListener('pageshow', (e) => { if (e.persisted) { wipe.classList.remove('is-in'); wipe.classList.add('is-out'); } });
  }

  // ---------- Manifest: słowa rozjaśniane podczas przewijania ----------
  const mf = $('#p-mf');
  let words = [];
  if (mf) {
    const parts = [];
    mf.childNodes.forEach((n) => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach((w) => parts.push(/^\s+$/.test(w) || !w ? w : `<w>${w.replace(/</g, '&lt;')}</w>`));
      else if (n.nodeName === 'EM') parts.push(`<w class="e">${n.textContent}</w>`);
    });
    mf.innerHTML = parts.join('');
    words = $$('w', mf);
  }
  const onScroll = () => {
    if (!words.length) return;
    const r = mf.getBoundingClientRect(), vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.3)));
    const k = p * words.length * 1.15;
    words.forEach((w, i) => { w.style.opacity = RM ? 1 : Math.max(0.14, Math.min(1, k - i)); });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Podgląd przy usługach (podąża za kursorem) ----------
  const pv = $('#pv');
  if (pv && FINE && $('[data-pv]')) {
    const PV = {
      web: '<div class="mw"><div class="dots"><i></i><i></i><i></i></div><div class="bar p" style="width:55%;height:14px;margin-top:6px"></div><div class="bar" style="width:80%"></div><div class="bar" style="width:64%"></div><div class="bar v" style="width:38%;height:22px;border-radius:11px;margin-top:6px"></div><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:auto"><div class="bar" style="height:34px"></div><div class="bar" style="height:34px"></div><div class="bar" style="height:34px"></div></div></div>',
      seo: '<div class="mw" style="gap:10px"><div class="bar" style="height:22px;border-radius:11px"></div><div style="background:rgba(115,87,255,.18);border-radius:10px;padding:9px"><div class="bar l" style="width:60%"></div><div class="bar" style="width:85%;margin-top:6px"></div></div><div style="padding:0 9px"><div class="bar" style="width:50%"></div><div class="bar" style="width:75%;margin-top:6px;opacity:.6"></div></div><div style="padding:0 9px"><div class="bar" style="width:44%"></div><div class="bar" style="width:70%;margin-top:6px;opacity:.6"></div></div></div>',
      ads: '<div class="mw"><div class="bars"><i style="height:30%"></i><i style="height:42%"></i><i style="height:38%"></i><i style="height:56%"></i><i style="height:64%"></i><i style="height:78%"></i><i style="height:96%"></i></div></div>',
      ai: '<div class="mw" style="justify-content:center;gap:10px"><div class="bub">Ile kosztuje strona dla firmy?</div><div class="bub me">Chętnie pomogę. Jaki zakres Pan planuje?</div><div class="bub">Strona + Google Ads</div></div>',
      brand: '<div class="sw"><i style="background:#7357ff"></i><i style="background:#f3f1fa"></i><i style="background:#b4a6ff"></i><i style="background:#0d0b16"></i><i style="background:#2a2150"></i><i style="background:#dcd5ff"></i></div>',
      grow: '<div class="mw" style="justify-content:center;align-items:center;gap:7px"><div class="bar l" style="width:92%;height:20px"></div><div class="bar" style="width:72%;height:20px;background:#9c88ff"></div><div class="bar v" style="width:52%;height:20px"></div><div class="bar p" style="width:30%;height:20px"></div></div>',
    };
    pv.innerHTML = Object.entries(PV).map(([k, v]) => `<div data-k="${k}">${v}</div>`).join('');
    let px = 0, py = 0, tx = 0, ty = 0, on = false;
    document.addEventListener('mouseover', (e) => { const a = e.target.closest('[data-pv]'); if (a) { $$('[data-k]', pv).forEach((d) => d.classList.toggle('on', d.dataset.k === a.dataset.pv)); pv.classList.add('on'); on = true; } });
    document.addEventListener('mouseout', (e) => { const a = e.target.closest('[data-pv]'); if (a && !a.contains(e.relatedTarget)) { pv.classList.remove('on'); on = false; } });
    let cx = -1, cy = -1;
    addEventListener('mousemove', (e) => { cx = e.clientX; cy = e.clientY; tx = Math.min(e.clientX + 190, innerWidth - 160); ty = e.clientY; });
    // przewijanie kółkiem nie wywołuje mouseout — sprawdzamy, co jest teraz pod kursorem
    addEventListener('scroll', () => { if (on && !document.elementFromPoint(cx, cy)?.closest('[data-pv]')) { pv.classList.remove('on'); on = false; } }, { passive: true });
    const mv = () => { if (on || pv.classList.contains('on')) { px += (tx - px) * 0.14; py += (ty - py) * 0.14; pv.style.left = `${px}px`; pv.style.top = `${py}px`; } requestAnimationFrame(mv); };
    mv();
  }

  // ---------- Panel klienta: lekkie pochylenie za kursorem ----------
  const tilt = $('#p-tilt');
  if (tilt && FINE && !RM) {
    const app = tilt.firstElementChild;
    tilt.addEventListener('mousemove', (e) => { const r = tilt.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; app.style.setProperty('--ry', `${x * 14 - 4}deg`); app.style.setProperty('--rx', `${-y * 10 + 4}deg`); });
    tilt.addEventListener('mouseleave', () => { app.style.removeProperty('--ry'); app.style.removeProperty('--rx'); });
  }

  // ---------- Hero: świetlisty znak V (WebGL) ----------
  const cv = $('#gl');
  const startIntro = () => requestAnimationFrame(() => setTimeout(() => body.classList.add('p-go'), 60));
  if (cv) {
    const fallback = () => { cv.style.display = 'none'; const f = $('.p-vfb'); if (f) f.style.display = 'block'; };
    let gl = null;
    try { gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch { gl = null; }
    if (!gl) fallback();
    else {
      const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
      const FS = `precision highp float;
uniform vec2 R;uniform float T;uniform vec2 M;uniform vec3 C;uniform float I;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
float sg(vec2 p,vec2 a,vec2 b,inout float s){vec2 e=b-a,w=p-a;vec2 q=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);bvec3 c=bvec3(p.y>=a.y,p.y<b.y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;return dot(q,q);}
float sq(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d){float s=1.;float m=sg(p,a,b,s);m=min(m,sg(p,b,c,s));m=min(m,sg(p,c,d,s));m=min(m,sg(p,d,a,s));return s*sqrt(m);}
void main(){
 vec2 f=gl_FragCoord.xy;vec2 uv=f/R;
 vec2 lp=vec2((f.x-C.x)/C.z+16.,(C.y-f.y)/C.z+16.5);
 float px=1.2/C.z;float t=T;
 float dL=sq(lp,vec2(2.,5.),vec2(8.6,5.),vec2(15.9,20.4),vec2(15.9,27.8));
 float dR=sq(lp,vec2(30.,5.),vec2(23.4,5.),vec2(16.1,20.4),vec2(16.1,27.8));
 vec3 col=vec3(.027,.023,.043);
 float rd=length((lp-vec2(16.,14.))*vec2(.75,1.));
 float neb=fbm(lp*.08+vec2(t*.02,-t*.035));
 col+=vec3(.22,.13,.62)*smoothstep(.35,.95,neb)*exp(-rd*.075)*I;
 col+=vec3(.10,.07,.30)*exp(-rd*.1)*I;
 float pt=0.;
 for(int k=0;k<40;k++){float fk=float(k);float r1=h(vec2(fk,1.3)),r2=h(vec2(fk,7.1)),r3=h(vec2(fk,3.7));
  float pr=fract(t*(.05+.07*r2)+r3);
  vec2 st=vec2(5.+r1*22.,-9.+r2*7.);
  vec2 pp=mix(st,vec2(16.,20.5),pr*pr);
  float d=length(lp-pp);float sz=.07+.1*r1;
  pt+=(smoothstep(sz+px,sz*.2,d)+exp(-d*d*5.)*.12)*smoothstep(0.,.1,pr)*(1.-.4*pr);}
 col+=vec3(.85,.80,1.)*pt*I;
 float ad=length(lp-vec2(16.,20.5));
 col+=vec3(.55,.45,1.)*(.5/(1.+ad*ad*.25))*(.8+.2*sin(t*2.5))*I;
 float fl=fbm(lp*.32+vec2(0.,t*.22));float fl2=fbm(lp*.65+fl*2.2+vec2(t*.08,-t*.18));
 float sx=(lp.x*.55+lp.y-mod(t*8.,110.)+25.+M.x*4.)/2.6;float sw=exp(-sx*sx);
 vec3 cL=mix(vec3(.74,.72,.86),vec3(.99,.98,1.),fl2);
 cL*=.78+.3*smoothstep(28.,5.,lp.y)+M.y*.05;cL+=sw*.45;
 vec3 cR=mix(vec3(.27,.19,.86),vec3(.60,.50,1.),fl2);
 cR*=.7+.45*smoothstep(28.,5.,lp.y);cR+=sw*vec3(.55,.5,1.)*.6;
 float iL=smoothstep(px,-px,dL),iR=smoothstep(px,-px,dR);
 cL+=exp(min(dL,0.)*7.)*iL*.22;cR+=exp(min(dR,0.)*7.)*iR*vec3(.65,.6,1.)*.7;
 float gR=max(dR,0.),gL=max(dL,0.);col+=vec3(.45,.34,1.)*(.22/(1.+gR*gR*.35))*I+vec3(.7,.68,.9)*(.07/(1.+gL*gL*.5))*I;
 col=mix(col,cL,iL*I);col=mix(col,cR,iR*I);
 float ig=fract(52.9829189*fract(dot(f+fract(t*13.)*vec2(47.,17.),vec2(.06711056,.00583715))));col+=(ig-.5)*(2.5/255.);
 col*=1.-.42*pow(length(uv-vec2(.6,.5)),1.6);
 gl_FragColor=vec4(col,1.);}`;
      try {
        const sh = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
        const pg = gl.createProgram();
        gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg); gl.useProgram(pg);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const lc = gl.getAttribLocation(pg, 'p'); gl.enableVertexAttribArray(lc); gl.vertexAttribPointer(lc, 2, gl.FLOAT, false, 0, 0);
        const U = {}; ['R', 'T', 'M', 'C', 'I'].forEach((k) => { U[k] = gl.getUniformLocation(pg, k); });
        let W = 0, H = 0, D = 1, vis = true, mx = 0, my = 0, tmx = 0, tmy = 0;
        const t0 = performance.now();
        const draw = (now) => {
          if (!W) return;
          const t = (now - t0) / 1000; mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
          const a = Math.min(1, t / 1.8);
          gl.uniform1f(U.T, t + 12); gl.uniform2f(U.M, mx, my); gl.uniform1f(U.I, RM ? 1 : a * (2 - a));
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        const rs = () => {
          D = Math.min(devicePixelRatio || 1, 1.5);
          const r = cv.getBoundingClientRect(); W = r.width; H = r.height; if (!W) return;
          cv.width = Math.round(W * D); cv.height = Math.round(H * D); gl.viewport(0, 0, cv.width, cv.height);
          let cx, cy, s;
          if (W > 900) { cx = W * 0.71; cy = H * 0.42; s = Math.min(H * 0.74 / 23, W * 0.44 / 28); } else { cx = W * 0.5; cy = H * 0.27; s = Math.min(W * 0.8 / 28, H * 0.34 / 23); }
          gl.uniform2f(U.R, cv.width, cv.height); gl.uniform3f(U.C, cx * D, (H - cy) * D, s * D);
          draw(performance.now());
        };
        new ResizeObserver(rs).observe(cv); rs();
        new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(cv);
        addEventListener('mousemove', (e) => { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; });
        if (!RM) { const loop = (now) => { if (vis && !document.hidden) draw(now); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
      } catch (err) { console.warn('[velio] WebGL:', err.message); fallback(); }
    }
    const fontsReady = document.fonts?.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]) : Promise.resolve();
    fontsReady.then(startIntro);
  } else startIntro();
})();
