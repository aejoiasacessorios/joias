 /* AE Joias & Acessórios | JavaScript puro. Respeita "reduzir movimento". Cada bloco roda isolado. */
(() => {
  'use strict';

  const WHATSAPP = '244975632169';
  const FAV_KEY = 'ae-favoritas';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = (n) => String(n).padStart(2, '0');
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = window.matchMedia('(pointer: fine)');
  const reduced = () => mqReduce.matches;
  const waLink = (msg) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  // Movimento real do rato: ao rolar, o navegador gera "movimentos falsos" que faziam botões e cards mexerem sozinhos
  let lastX = -1, lastY = -1, realMove = true;
  window.addEventListener('pointermove', (e) => { realMove = e.clientX !== lastX || e.clientY !== lastY; lastX = e.clientX; lastY = e.clientY; }, { capture: true, passive: true });
  const safe = (nome, fn) => { try { fn(); } catch (e) { console.error(`[AE] Falha em "${nome}":`, e); } };


  /* ---------- Rolagem, avisos, utilidades ---------- */
  const scrollFns = [];
  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; scrollFns.forEach((f) => f()); });
  }, { passive: true });

  const toast = (() => {
    const el = $('[data-toast]'); let t;
    return (msg) => { if (!el) return; el.textContent = msg; el.classList.add('is-visible'); clearTimeout(t); t = setTimeout(() => el.classList.remove('is-visible'), 3000); };
  })();

  function splitEl(el) {
    if (el.dataset.split === 'ok') return;
    const texto = el.textContent.trim();
    el.setAttribute('aria-label', texto);
    el.textContent = '';
    let idx = 0;
    texto.split(/(\s+)/).forEach((parte) => {
      if (/^\s+$/.test(parte)) { el.appendChild(document.createTextNode(' ')); return; }
      const w = document.createElement('span');
      w.className = 'word'; w.setAttribute('aria-hidden', 'true');
      Array.from(parte).forEach((l) => {
        const s = document.createElement('span');
        s.className = 'ch'; s.style.setProperty('--i', String(idx++)); s.textContent = l;
        w.appendChild(s);
      });
      el.appendChild(w);
    });
    el.dataset.split = 'ok';
  }
  const play = (el) => { el.classList.remove('is-play'); void el.offsetWidth; el.classList.add('is-play'); };

  /* ---------- Cabeçalho e menu ---------- */
  function initHeader() {
    const header = $('#siteHeader'), btn = $('.menu-toggle'), nav = $('#primary-nav');
    let lastY = window.scrollY;
    const setMenu = (open) => {
      header.classList.toggle('menu-open', open);
      header.classList.remove('is-hidden');
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    btn.addEventListener('click', () => setMenu(!header.classList.contains('menu-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
    scrollFns.push(() => {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 20);
      if (!header.classList.contains('menu-open')) {
        if (y > lastY + 8 && y > 320) header.classList.add('is-hidden');
        else if (y < lastY - 8) header.classList.remove('is-hidden');
      }
      lastY = y;
    });
  }

  function initScrollUI() {
    const bar = $('[data-progress]'), cta = $('.mobile-cta'), order = $('#encomendar'), wa = $('.wa-float');
    let inOrder = false;
    scrollFns.push(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${(max > 0 ? window.scrollY / max : 0).toFixed(4)})`;
      cta.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.7 && !inOrder);
      if (wa) wa.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.7);
    });
    new IntersectionObserver(([en]) => { inOrder = en.isIntersecting; scrollFns.forEach((f) => f()); }, { threshold: 0.2 }).observe(order);
  }

  /* ---------- Hero: 5 destaques (0 a 4) ---------- */
  function initHero() {
    const hero = $('.hero'), stage = $('[data-slides]');
    const slides = $$('.hero-slide', stage), tabs = $$('.hero-tab'), tabNav = $('.hero-tabs');
    const cur = $('[data-current]'), total = $('[data-total]');
    let index = 0;
    total.textContent = pad(slides.length);
    if (!reduced()) slides.forEach((s) => splitEl($('h1', s)));

    function go(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => {
        const on = n === index;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', String(!on));
        if (!on) $('h1', s).classList.remove('is-play');
      });
      tabs.forEach((t, n) => { t.classList.toggle('is-active', n === index); t.setAttribute('aria-pressed', String(n === index)); });
      cur.textContent = pad(index + 1);
      if (!reduced()) play($('h1', slides[index]));
    }

    tabNav.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) go(Number(b.dataset.go)); });
    tabNav.addEventListener('animationend', (e) => { if (e.animationName === 'fillBar') go(index + 1); });
    $('[data-prev]').addEventListener('click', () => go(index - 1));
    $('[data-next]').addEventListener('click', () => go(index + 1));
    hero.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(index + 1); if (e.key === 'ArrowLeft') go(index - 1); });

    let sx = null;
    stage.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    stage.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
    });
    const pause = (on) => hero.classList.toggle('is-paused', on);
    hero.addEventListener('pointerenter', () => { if (mqFine.matches) pause(true); });
    hero.addEventListener('pointerleave', () => pause(false));
    hero.addEventListener('focusin', () => pause(true));
    hero.addEventListener('focusout', (e) => { if (!hero.contains(e.relatedTarget)) pause(false); });
    // O carrossel só avança enquanto está à vista
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => hero.classList.toggle('is-paused-view', !en.isIntersecting), { threshold: 0.15 }).observe(hero);
    go(0);
  }

  function initMarquee() {
    const track = $('[data-marquee]');
    if (!track || reduced()) return;
    track.append(...Array.from(track.children, (n) => n.cloneNode(true)));
    const anim = track.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: 40000, iterations: Infinity });
    let lastY = window.scrollY, timer;
    scrollFns.push(() => {
      const dy = Math.abs(window.scrollY - lastY); lastY = window.scrollY;
      if (dy > 2) { anim.playbackRate = Math.min(3, 1 + dy / 30); clearTimeout(timer); timer = setTimeout(() => { anim.playbackRate = 1; }, 220); }
    });
  }

  /* ---------- Vitrines: área infantil e Coleção AE ----------
     Para mudar nome, preço, mundo ou foto de uma joia, edite só as listas abaixo.
     k = tipo · m = mundo do filtro · p = preço total em Kz · i = foto · partes = preço de cada peça */
  const fmtKz = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' Kz';

  const CFG_INFANTIL = {
    marca: 'da área infantil',
    TIPOS: {
      brinco: { rotulo: 'Brincos', desc: 'Delicado e encantador, ideal para bebés e crianças.', specs: ['Aço inoxidável', 'Banhado a ouro 18K', 'Hipoalergénico', 'Resistente à água'] },
      conjunto: { rotulo: 'Conjuntos', desc: 'Colar e brincos a combinar, para deixar o visual das pequenas ainda mais especial.', specs: ['Aço inox 316L', 'Ouro 18 quilates', 'Hipoalergénico', 'Corrente ajustável'] },
      colar: { rotulo: 'Colares', desc: 'Leve e delicado, perfeito para o uso diário das pequenas.', specs: ['Aço inox 316L', 'Ouro 18 quilates', 'Hipoalergénico', 'Corrente ajustável'] }
    },
    PECAS: [
      { n: 'Brinco Flor com Zircónia', k: 'brinco', m: 'flores', p: 10000, i: 'img/img-kid-1.webp' },
      { n: 'Brinco de Bolinha', k: 'brinco', m: 'formas', p: 10000, i: 'img/img-kid-2.webp' },
      { n: 'Brinco Flor de Bolinhas', k: 'brinco', m: 'flores', p: 10000, i: 'img/img-kid-3.webp' },
      { n: 'Brinco de Coração Aberto', k: 'brinco', m: 'formas', p: 10000, i: 'img/img-kid-4.webp' },
      { n: 'Brinco Cabeça do Mickey', k: 'brinco', m: 'bichinhos', p: 10000, i: 'img/img-kid-5.webp' },
      { n: 'Brinco Trevo de Quatro Folhas', k: 'brinco', m: 'formas', p: 10000, i: 'img/img-kid-6.webp' },
      { n: 'Brinco de Coelhinho Rosa', k: 'brinco', m: 'bichinhos', p: 10000, i: 'img/img-kid-7.webp' },
      { n: 'Brinco de Flor Rosa', k: 'brinco', m: 'flores', p: 10000, i: 'img/img-kid-8.jpg' },
      { n: 'Brinco de Borboleta', k: 'brinco', m: 'bichinhos', p: 10000, i: 'img/img-kid-9.webp' },
      { n: 'Brinco de Lacinho', k: 'brinco', m: 'formas', p: 10000, i: 'img/img-kid-10.webp' },
      { n: 'Conjunto Flor Colorida', k: 'conjunto', m: 'conjuntos', p: 27000, i: 'img/img-kid-11.webp', partes: [['Colar', 16000], ['Brincos', 12000]] },
      { n: 'Conjunto Borboleta Rosa', k: 'conjunto', m: 'conjuntos', p: 27000, i: 'img/img-kid-12.webp', partes: [['Colar', 16000], ['Brincos', 12000]] },
      { n: 'Conjunto Coração Rosé', k: 'conjunto', m: 'conjuntos', p: 27000, i: 'img/img-kid-13.webp', partes: [['Colar', 16000], ['Brincos', 12000]] },
      { n: 'Conjunto Borboleta Azul', k: 'conjunto', m: 'conjuntos', p: 27000, i: 'img/img-kid-14.webp', partes: [['Colar', 16000], ['Brincos', 12000]] },
      { n: 'Colar de Coração', k: 'colar', m: 'conjuntos', p: 16000, i: 'img/img-kid-15.webp' }
    ]
  };

  const CFG_COLECAO = {
    marca: 'da coleção AE',
    TIPOS: {
      conjunto: { rotulo: 'Conjuntos', specs: [] },
      colar: { rotulo: 'Colares', specs: [] },
      pulseira: { rotulo: 'Pulseiras', specs: [] },
      bracelete: { rotulo: 'Braceletes', specs: [] },
      anel: { rotulo: 'Anéis', specs: [] },
      pandora: { rotulo: 'Pandora', specs: ['Prata 925'] }
    },
    PECAS: [
      { n: 'Conjunto Borboleta', k: 'conjunto', m: 'conjuntos', p: 35000, i: 'img/img-adult-1.webp', partes: [['Colar', 20000], ['Brincos', 15000]] },
      { n: 'Conjunto Trevo', k: 'conjunto', m: 'conjuntos', p: 38000, i: 'img/img-adult-2.webp', partes: [['Colar', 20000], ['Pulseira', 18000]] },
      { n: 'Conjunto Flor de Cristal', k: 'conjunto', m: 'conjuntos', p: 48000, i: 'img/img-adult-3.webp', partes: [['Colar', 20000], ['Pulseira', 18000], ['Anel', 10000]] },
      { n: 'Conjunto Coroa', k: 'conjunto', m: 'conjuntos', p: 35000, i: 'img/img-adult-4.webp', partes: [['Colar', 20000], ['Brincos', 15000]] },
      { n: 'Conjunto Corações', k: 'conjunto', m: 'conjuntos', p: 53000, i: 'img/img-adult-5.webp', partes: [['Colar', 20000], ['Pulseira', 18000], ['Brincos', 15000]] },
      { n: 'Conjunto Gota', k: 'conjunto', m: 'conjuntos', p: 35000, i: 'img/img-adult-6.webp', partes: [['Colar', 20000], ['Brincos', 15000]] },
      { n: 'Pulseira de Corações', k: 'pulseira', m: 'pecas', p: 20000, i: 'img/img-adult-7.webp' },
      { n: 'Colar Borboleta', k: 'colar', m: 'pecas', p: 20000, i: 'img/img-adult-8.webp' },
      { n: 'Conjunto Solitário', k: 'conjunto', m: 'conjuntos', p: 30000, i: 'img/img-adult-9.webp', partes: [['Colar', 18000], ['Brincos', 12000]] },
      { n: 'Conjunto Navete', k: 'conjunto', m: 'conjuntos', p: 45000, i: 'img/img-adult-10.webp', partes: [['Colar', 20000], ['Brincos', 15000], ['Anel', 10000]] },
      { n: 'Pandora Coração Rosa', k: 'pandora', m: 'prata', p: 85000, i: 'img/img-adult-11.webp', partes: [['Colar', 49000], ['Brinco', 37000]] },
      { n: 'Pandora Coração Cristal', k: 'pandora', m: 'prata', p: 85000, i: 'img/img-adult-12.webp', partes: [['Colar', 49000], ['Brinco', 37000]] },
      { n: 'Bracelete Prego', k: 'bracelete', m: 'prego', p: 18000, i: 'img/img-adult-13.webp', s: ['Aço inoxidável', 'Ouro 18 quilates', 'Cravejado'] },
      { n: 'Anel Prego', k: 'anel', m: 'prego', p: 9000, i: 'img/img-adult-14.webp', s: ['Aço inoxidável', 'Ouro 18 quilates', 'Cravejado'] },
      { n: 'Bracelete Gota', k: 'bracelete', m: 'pecas', p: 35000, i: 'img/img-adult-15.webp' },
      { n: 'Conjunto Pérola', k: 'conjunto', m: 'conjuntos', p: 38000, i: 'img/img-adult-16.webp', partes: [['Colar', 20000], ['Brincos', 18000]] }
    ]
  };

  function montarVitrine(root, cfg) {
    const track = $('[data-kids-track]', root); if (!track) return;
    const bar = $('[data-kids-bar]', root), tabs = $$('[data-world]', root), resultado = $('[data-sorteio]', root);
    const reduz = reduced();
    const { PECAS, TIPOS } = cfg;
    const fmt = fmtKz;

    const descDe = (p) => {
      const t = TIPOS[p.k];
      if (t.desc) return t.desc;
      if (p.partes) return 'Inclui ' + p.partes.map((x) => x[0].toLowerCase()).join(' e ').replace(/ e ([^e]*) e /, ', $1 e ') + '.';
      return '';
    };
    const linkDe = (p) => {
      const partes = p.partes ? ` (${p.partes.map((x) => `${x[0]} ${fmt(x[1])}`).join(', ')})` : '';
      return waLink(`Olá! Tenho interesse no ${p.n} (${fmt(p.p)})${partes} ${cfg.marca}. Podem confirmar a disponibilidade?`);
    };

    track.innerHTML = PECAS.map((p, k) => {
      const t = TIPOS[p.k], specs = p.s || t.specs, desc = descDe(p);
      return `<article class="kid-card" data-mundo="${p.m}" data-tipo="${t.rotulo}" data-idx="${k}">
      <figure><img src="${p.i}" alt="${esc(p.n)}" width="800" height="800" loading="lazy" decoding="async"></figure>
      <div class="kid-info">
        <span class="kid-tipo">${t.rotulo}</span>
        <h3>${esc(p.n)}</h3>
        <p class="kid-preco">${fmt(p.p)}</p>
        ${p.partes ? `<ul class="kid-parts">${p.partes.map((x) => `<li><span>${x[0]}</span><b>${fmt(x[1])}</b></li>`).join('')}</ul>` : (desc ? `<p class="kid-desc">${desc}</p>` : '')}
        ${specs.length ? `<ul class="kid-specs">${specs.map((s) => `<li>${s}</li>`).join('')}</ul>` : ''}
        <a class="kid-pedir" href="${linkDe(p)}" target="_blank" rel="noopener">Pedir no WhatsApp</a>
      </div></article>`;
    }).join('');

    const cartoes = () => $$('.kid-card', track);
    const visiveis = () => cartoes().filter((c) => !c.hidden);

    tabs.forEach((t) => {
      const w = t.dataset.world;
      const n = w === 'todos' ? PECAS.length : PECAS.filter((p) => p.m === w).length;
      const s = $('span', t); if (s) s.textContent = String(n);
    });

    function atualizar() {
      const largura = track.clientWidth / Math.max(1, track.scrollWidth);
      const max = track.scrollWidth - track.clientWidth;
      const pct = max > 0 ? track.scrollLeft / max : 0;
      bar.style.width = `${Math.min(100, largura * 100)}%`;
      bar.style.left = `${pct * (1 - Math.min(1, largura)) * 100}%`;
    }
    function aplicar(f, animar) {
      tabs.forEach((t) => { const on = t.dataset.world === f; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', String(on)); });
      const mostra = [];
      cartoes().forEach((c) => { const ok = f === 'todos' || c.dataset.mundo === f; c.hidden = !ok; if (ok) mostra.push(c); });
      track.scrollTo({ left: 0, behavior: 'auto' });
      if (animar && !reduz) mostra.forEach((c, i) => c.animate(
        [{ opacity: 0, transform: 'translateY(22px) scale(.92)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
        { duration: 700, delay: i * 80, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
      requestAnimationFrame(atualizar);
    }
    tabs.forEach((t) => t.addEventListener('click', () => aplicar(t.dataset.world, true)));

    const passo = () => { const c = visiveis()[0]; return c ? c.getBoundingClientRect().width + 20 : 300; };
    $('[data-kids-prev]', root).addEventListener('click', () => track.scrollBy({ left: -passo(), behavior: 'smooth' }));
    $('[data-kids-next]', root).addEventListener('click', () => track.scrollBy({ left: passo(), behavior: 'smooth' }));
    track.addEventListener('scroll', () => requestAnimationFrame(atualizar), { passive: true });
    track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') track.scrollBy({ left: passo(), behavior: 'smooth' }); if (e.key === 'ArrowLeft') track.scrollBy({ left: -passo(), behavior: 'smooth' }); });
    window.addEventListener('resize', atualizar, { passive: true });

    if (!reduz) {
      track.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || !realMove) return;
        const c = e.target.closest('.kid-card'); if (!c) return;
        const r = c.getBoundingClientRect();
        c.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width) - 0.5) * 10}deg`);
        c.style.setProperty('--rx', `${(-((e.clientY - r.top) / r.height) + 0.5) * 10}deg`);
      });
      track.addEventListener('pointerleave', () => cartoes().forEach((c) => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); }));
    }

    let ultimo = null;
    $('[data-sortear]', root).addEventListener('click', (e) => {
      const lista = visiveis(); if (!lista.length) return;
      let escolhido = lista[Math.floor(Math.random() * lista.length)];
      if (lista.length > 1 && escolhido === ultimo) escolhido = lista[(lista.indexOf(escolhido) + 1) % lista.length];
      ultimo = escolhido;
      cartoes().forEach((c) => c.classList.remove('is-picked'));
      escolhido.classList.add('is-picked');
      const p = PECAS[+escolhido.dataset.idx];
      escolhido.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
      resultado.innerHTML = `<p>Sugestão para si: <strong>${esc(p.n)}</strong> · ${fmt(p.p)}</p><a class="btn magnetic" href="${linkDe(p)}" target="_blank" rel="noopener">Pedir esta joia</a>`;
      if (!reduz) {
        const host = e.currentTarget.parentElement; const base = e.currentTarget;
        const hr = host.getBoundingClientRect(), br = base.getBoundingClientRect();
        const cx = br.left - hr.left + br.width / 2, cy = br.top - hr.top + br.height / 2;
        for (let k = 0; k < 14; k++) {
          const d = document.createElement('span'); d.className = 'kids-dot';
          d.style.left = `${cx}px`; d.style.top = `${cy}px`;
          if (k % 3 === 1) d.style.background = 'var(--nude)';
          host.appendChild(d);
          const ang = (k / 14) * Math.PI * 2, dist = 60 + Math.random() * 50;
          const anim = d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px) scale(.3)`, opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' });
          anim.onfinish = () => d.remove();
        }
      }
    });
    aplicar('todos', false);
  }

  function initVitrines() {
    const k = $('[data-vitrine="infantil"]'); if (k) safe('infantil', () => montarVitrine(k, CFG_INFANTIL));
    const a = $('[data-vitrine="colecao"]'); if (a) safe('colecao', () => montarVitrine(a, CFG_COLECAO));
    // Botões "Ver as peças" (presente ideal, prata e dourado) levam à Coleção AE
    document.addEventListener('click', (e) => {
      const j = e.target.closest('[data-jump]');
      if (!j) return;
      e.preventDefault();
      const alvo = $('#colecao'); if (alvo) alvo.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    });
  }

  /* ---------- Furo humanizado: exemplos com foto inteira ao tocar ----------
     Para trocar o texto de um card, edite os atributos data-cap e data-alt no HTML. */
  function initLightbox() {
    const dlg = $('[data-lb-dialog]'); if (!dlg) return;
    const all = $$('[data-lb]');
    let cards = all; // o grupo de fotos da que foi tocada (furo ou embalagens)
    const img = $('[data-lb-img]', dlg), cap = $('[data-lb-cap]', dlg), count = $('[data-lb-count]', dlg);
    let idx = 0, opener = null;

    const show = (i) => {
      idx = (i + cards.length) % cards.length;
      const c = cards[idx];
      img.src = c.dataset.lb;
      img.alt = c.dataset.alt || '';
      cap.textContent = c.dataset.cap || '';
      count.textContent = `${pad(idx + 1)} / ${pad(cards.length)}`;
    };
    const open = (i, from) => {
      opener = from; show(i);
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      document.body.style.overflow = 'hidden';
    };
    const close = () => {
      if (!dlg.open) return;
      if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
    };

    all.forEach((c) => c.addEventListener('click', () => { cards = all.filter((x) => x.dataset.lbGroup === c.dataset.lbGroup); open(cards.indexOf(c), c); }));
    $('[data-lb-close]', dlg).addEventListener('click', close);
    $('[data-lb-prev]', dlg).addEventListener('click', () => show(idx - 1));
    $('[data-lb-next]', dlg).addEventListener('click', () => show(idx + 1));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(idx + 1); if (e.key === 'ArrowLeft') show(idx - 1); });
    dlg.addEventListener('close', () => { document.body.style.overflow = ''; if (opener) opener.focus(); });
  }

  /* ---------- Revelação: cards e letras ---------- */
  function initReveal() {
    $$('[data-stagger]').forEach((c) => Array.from(c.children).forEach((el, i) => el.style.setProperty('--i', String(i))));
    const h2s = $$('h2[data-split]');
    if (!reduced()) h2s.forEach(splitEl);
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduced()) {
      items.forEach((i) => i.classList.add('is-visible'));
      h2s.forEach((h) => h.classList.add('is-play'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        if (en.target.matches('h2[data-split]')) play(en.target); else en.target.classList.add('is-visible');
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((i) => io.observe(i));
    h2s.forEach((h) => io.observe(h));
    window.AE_REVEAL = io;
  }

  /* ---------- Prata e dourado: abas que avançam sozinhas ---------- */
  function initMateriais() {
    $$('[data-mtoggle]').forEach((b) => b.addEventListener('click', () => {
      const d = b.parentElement.querySelector('[data-mdetail]');
      const open = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', String(!open)); b.textContent = open ? 'Cuidados' : 'Fechar'; d.hidden = open;
    }));
  }

  /* ---------- Presente ideal ---------- */
  function initFinder() {
    const form = $('[data-finder]'), box = $('[data-f-result]'); if (!form) return;
    const who = $('[data-f-who]'), style = $('[data-f-style]'), styleLbl = $('[data-f-style-label]');
    const occ = $('[data-f-occ]'), bud = $('[data-f-budget]');
    const ehCrianca = () => /crian|beb/i.test(who.value);
    const OPC_ADULTO = [['Dourado', 'Dourado, quente e marcante'], ['Prata', 'Prata, discreto e clássico'], ['Qualquer', 'Qualquer um dos dois']];
    const OPC_CRIANCA = [['Brincos', 'Brincos'], ['Conjuntos e colares', 'Conjuntos e colares'], ['Qualquer', 'Qualquer peça']];
    const ajustar = () => {
      const k = ehCrianca();
      styleLbl.textContent = k ? 'Que tipo de peça?' : 'Qual é o tom preferido?';
      style.replaceChildren(...(k ? OPC_CRIANCA : OPC_ADULTO).map(([v, t]) => new Option(t, v)));
    };
    who.addEventListener('change', ajustar); ajustar();

    // Peças que combinam melhor com cada ocasião (nomes iguais aos das listas do site)
    const OCAS = {
      'Natal': ['Conjunto Pérola', 'Pandora Coração Rosa', 'Pandora Coração Cristal', 'Conjunto Flor de Cristal', 'Conjunto Corações', 'Conjunto Flor Colorida', 'Conjunto Coração Rosé', 'Brinco Trevo de Quatro Folhas', 'Conjunto Borboleta Rosa'],
      'Dia dos Namorados': ['Conjunto Corações', 'Pandora Coração Rosa', 'Pandora Coração Cristal', 'Pulseira de Corações', 'Colar Borboleta', 'Brinco de Coração Aberto', 'Conjunto Coração Rosé', 'Colar de Coração'],
      'Aniversário': ['Conjunto Borboleta', 'Conjunto Trevo', 'Conjunto Gota', 'Conjunto Solitário', 'Bracelete Gota', 'Conjunto Navete', 'Brinco Cabeça do Mickey', 'Brinco de Coelhinho Rosa', 'Conjunto Borboleta Azul', 'Brinco de Borboleta', 'Conjunto Flor Colorida'],
      'Dia da Mãe': ['Conjunto Pérola', 'Conjunto Trevo', 'Conjunto Navete', 'Conjunto Flor de Cristal', 'Pandora Coração Rosa', 'Conjunto Flor Colorida', 'Conjunto Coração Rosé', 'Brinco Flor com Zircónia'],
      'Sem ocasião': ['Colar Borboleta', 'Pulseira de Corações', 'Anel Prego', 'Bracelete Prego', 'Conjunto Solitário', 'Bracelete Gota', 'Brinco de Lacinho', 'Brinco de Bolinha', 'Brinco de Flor Rosa', 'Brinco Flor de Bolinhas']
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const k = ehCrianca(), cfg = k ? CFG_INFANTIL : CFG_COLECAO;
      const max = Number(bud.value) || Infinity;
      const ranked = cfg.PECAS.map((p, i) => {
        let sc = 0;
        if ((OCAS[occ.value] || []).includes(p.n)) sc += 3;
        if (k) {
          if (style.value === 'Brincos' && p.k === 'brinco') sc += 2;
          if (style.value === 'Conjuntos e colares' && (p.k === 'conjunto' || p.k === 'colar')) sc += 2;
        } else {
          const pand = p.k === 'pandora';
          if (style.value === 'Prata' && pand) sc += 4;
          if (style.value === 'Dourado' && !pand) sc += 2;
        }
        sc += p.p <= max ? 3 : -6;
        return { p, sc, i };
      }).sort((a, b) => b.sc - a.sc || a.i - b.i).slice(0, 3).map((x) => x.p);

      const dentro = ranked.every((p) => p.p <= max);
      const orcTxt = max === Infinity ? 'sem limite de orçamento' : `até ${fmtKz(max)}`;
      $('[data-f-title]', box).textContent = k ? 'Joias pequenas para quem você ama' : 'Escolhas pensadas para si';
      $('[data-f-text]', box).textContent = `${who.value}, ${occ.value === 'Sem ocasião' ? 'sem ocasião especial' : occ.value.toLowerCase()}, ${orcTxt}.` +
        (dentro ? '' : ' Dentro do orçamento escolhido temos poucas opções, por isso mostramos as mais próximas.');

      $('[data-f-list]', box).innerHTML = ranked.map((p) => {
        const link = waLink(`Olá! Gostei do ${p.n} (${fmtKz(p.p)}) ${cfg.marca}. Está disponível?`);
        return `<div class="rec"><img src="${esc(p.i)}" alt="${esc(p.n)}" width="84" height="84" loading="lazy">
          <div><p class="rec-n">${esc(p.n)}</p><p class="rec-p">${fmtKz(p.p)}</p><a href="${link}" target="_blank" rel="noopener">Pedir no WhatsApp</a></div></div>`;
      }).join('');

      const msg = `Olá! Procuro um presente. ${who.value}, ${occ.value === 'Sem ocasião' ? 'sem ocasião especial' : 'para ' + occ.value}, ${orcTxt}. ` +
        `Gostei de: ${ranked.map((p) => `${p.n} (${fmtKz(p.p)})`).join('; ')}. Podem ajudar a escolher?`;
      $('[data-f-actions]', box).innerHTML = `<a class="btn" href="${waLink(msg)}" target="_blank" rel="noopener">Enviar a minha escolha pelo WhatsApp</a>` +
        `<a class="btn-ghost" href="${k ? '#infantil' : '#colecao'}">${k ? 'Ver a área infantil' : 'Ver toda a coleção'}</a>`;
      box.classList.remove('is-changing'); void box.offsetWidth; box.classList.add('is-changing');
      toast('Sugestões prontas');
    });
  }

  /* ---------- Pedido ---------- */
  let setProduto = () => {};
  function initPedido() {
    const form = $('[data-order]');
    const prod = $('[data-o-product]'), sty = $('[data-o-style]'), qty = $('[data-o-qty]'), zone = $('[data-o-zone]');
    const note = $('[data-o-note]'), nome = $('[data-o-name]'), tel = $('[data-o-phone]'), consent = $('[data-o-consent]');
    const cerr = $('[data-consent-error]'), out = $('[data-o-result]');

    const sum = () => {
      $('[data-s-product]').textContent = prod.value || 'Ainda não escolhido';
      $('[data-s-style]').textContent = sty.value || 'A combinar';
      $('[data-s-qty]').textContent = qty.value || '1';
      $('[data-s-zone]').textContent = zone.value.trim() || 'Não informada';
    };
    setProduto = (v) => { if (!v) return; prod.value = Array.from(prod.options).some((o) => o.value === v) ? v : 'Outro'; sum(); };
    const setErr = (el, msg) => { const w = el.closest('.field'); if (!w) return; w.classList.toggle('has-error', Boolean(msg)); const s = w.querySelector('.error'); if (s) s.textContent = msg || ''; };

    [prod, sty].forEach((el) => el.addEventListener('change', sum));
    [qty, zone].forEach((el) => el.addEventListener('input', sum));
    [prod, qty, nome, tel].forEach((el) => { el.addEventListener('input', () => setErr(el, '')); el.addEventListener('change', () => setErr(el, '')); });
    consent.addEventListener('change', () => { cerr.textContent = ''; });
    tel.addEventListener('input', () => { const d = tel.value.replace(/\D/g, '').slice(0, 9); tel.value = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 9)].filter(Boolean).join(' '); });
    document.addEventListener('click', (e) => { const p = e.target.closest('[data-pick]'); if (p) setProduto(p.dataset.pick); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = Number(qty.value), digits = tel.value.replace(/\D/g, ''), n = nome.value.trim();
      const errs = {};
      if (!prod.value) errs.p = 'Escolha uma opção.';
      if (!Number.isInteger(q) || q < 1) errs.q = 'Informe uma quantidade de pelo menos 1.';
      if (n.length < 5 || n.split(/\s+/).length < 2) errs.n = 'Informe o seu nome completo.';
      if (digits.length !== 9 || digits[0] !== '9') errs.t = 'Use um número de 9 dígitos, começando por 9.';
      setErr(prod, errs.p || ''); setErr(qty, errs.q || ''); setErr(nome, errs.n || ''); setErr(tel, errs.t || '');
      const ok = consent.checked;
      cerr.textContent = ok ? '' : 'Confirme a autorização para continuar.';
      const first = [[errs.p, prod], [errs.q, qty], [errs.n, nome], [errs.t, tel]].find(([m]) => m);
      if (first || !ok) { out.replaceChildren(); (first ? first[1] : consent).focus(); return; }

      const msg = [
        'Olá! Quero fazer uma encomenda na AE Joias & Acessórios.',
        `Interesse: ${prod.value}`, `Tom: ${sty.value || 'a combinar'}`, `Quantidade: ${q}`,
        `Zona de entrega: ${zone.value.trim() || 'a combinar'}`, `Observações: ${note.value.trim() || 'nenhuma'}`,
        `Nome: ${n}`, `WhatsApp: ${tel.value}`
      ].join('\n');
      const a = document.createElement('a');
      a.href = waLink(msg); a.target = '_blank'; a.rel = 'noopener'; a.className = 'btn small'; a.textContent = 'Abrir o WhatsApp e enviar';
      const info = document.createElement('span');
      info.textContent = 'Pedido pronto. Toque no botão para enviar a mensagem.';
      out.replaceChildren(info, a);
      toast('Pedido pronto para enviar');
    });
    sum();
  }

  /* ---------- Perguntas ---------- */
  function initFaq() {
    const form = $('[data-faq-search]'), input = $('[data-faq-input]'), out = $('[data-faq-answer]');
    const items = $$('[data-faq] details');
    const STOP = new Set(['de', 'da', 'do', 'em', 'um', 'uma', 'que', 'com', 'para', 'os', 'as', 'no', 'na', 'eu', 'me', 'se', 'e', 'o', 'a', 'sao', 'meu', 'minha', 'posso', 'voces', 'fazem']);
    const tokens = (s) => norm(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !STOP.has(w));
    const toks = items.map((d) => tokens(`${d.dataset.kw || ''} ${$('summary', d).textContent}`));
    const say = (m, miss) => { out.textContent = m; out.classList.toggle('is-miss', miss); };
    const clear = () => items.forEach((d) => d.classList.remove('is-highlight'));
    form.addEventListener('submit', (e) => {
      e.preventDefault(); clear();
      const q = tokens(input.value);
      if (!q.length) { say('Escreva uma palavra ou uma pergunta curta.', true); return; }
      let best = -1, score = 0;
      toks.forEach((t, i) => {
        const s = q.filter((w) => t.some((x) => x === w || (w.length >= 4 && x.startsWith(w)) || (x.length >= 4 && w.startsWith(x)))).length;
        if (s > score) { score = s; best = i; }
      });
      if (best < 0) {
        say('Não encontrámos essa resposta. ', true);
        const a = document.createElement('a');
        a.href = waLink(`Olá! Tenho uma dúvida: ${input.value.trim()}`); a.target = '_blank'; a.rel = 'noopener';
        a.className = 'link-btn'; a.textContent = 'Enviar a pergunta pelo WhatsApp';
        out.append(a); return;
      }
      items.forEach((d, i) => { d.open = i === best; });
      items[best].classList.add('is-highlight');
      say(`Resposta encontrada: “${$('summary', items[best]).textContent}”`, false);
      items[best].scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
    });
    input.addEventListener('input', () => { if (!input.value.trim()) { clear(); say('', false); } });
    items.forEach((d) => d.addEventListener('toggle', () => { if (d.open) items.forEach((o) => { if (o !== d) o.open = false; }); }));
  }

  function initSectionNav() {
    const links = $$('.primary-nav > a:not(.nav-cta)');
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      const a = map.get(en.target.id);
      if (!a || !en.isIntersecting) return;
      links.forEach((l) => l.classList.remove('is-active')); a.classList.add('is-active');
    }), { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Efeitos de ponteiro (só com rato) ---------- */
  function initPointer() {
    if (!mqFine.matches || reduced()) return;
    document.body.classList.add('cursor-on');
    const cur = $('[data-cursor]'); let x = 0, y = 0, raf = false;
    window.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY;
      if (!raf) { raf = true; requestAnimationFrame(() => { cur.style.transform = `translate(${x}px, ${y}px)`; raf = false; }); }
      cur.classList.toggle('is-hover', Boolean(e.target.closest('a, button, .jcard, .kid-card, .furo-card, .bag-card, .chip, .duo-tab')));
    }, { passive: true });
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => { if (!realMove) return; const r = el.getBoundingClientRect(); el.style.translate = `${((e.clientX - (r.left + r.width / 2)) * 0.2).toFixed(1)}px ${((e.clientY - (r.top + r.height / 2)) * 0.26).toFixed(1)}px`; });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
    $$('[data-tilt]').forEach((el) => {
      el.addEventListener('pointermove', (e) => { if (!realMove) return; const r = el.getBoundingClientRect(); el.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 6).toFixed(2)}deg`); el.style.setProperty('--rx', `${(-((e.clientY - r.top) / r.height - 0.5) * 6).toFixed(2)}deg`); });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------- Arranque ---------- */
  [
    ['cabeçalho', initHeader], ['rolagem', initScrollUI], ['hero', initHero], ['faixa', initMarquee],
    ['revelação', initReveal], ['pedido', initPedido],
    ['materiais', initMateriais], ['presente', initFinder], ['vitrines', initVitrines], ['galeria do furo', initLightbox], ['perguntas', initFaq],
    ['menu ativo', initSectionNav], ['ponteiro', initPointer],
    ['ano', () => { const y = $('[data-year]'); if (y) y.textContent = String(new Date().getFullYear()); }]
  ].forEach(([n, f]) => safe(n, f));
  scrollFns.forEach((f) => f());
})();