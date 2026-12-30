/* El movimiento del sitio, sobre fotos reales:
   la entrada, cruzar el espejo, la cámara sobre el reformer, girar por el estudio y el relieve de las fotos.
   Con movimiento reducido no hay nada de esto: solo cambia el encuadre del reformer, sin animación. */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { entrada } from './entrada';
import { cubrir, relieve, type Relieve } from './relieve';

gsap.registerPlugin(ScrollTrigger);
const mueve = document.documentElement.classList.contains('mueve');
const ancho = matchMedia('(min-width: 900px)');
const $ = <T extends HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const $$ = <T extends HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const { clamp } = gsap.utils;

const camara = $('.camara');
const escena = $('.reformer-escena');
const ficha = $('.ficha');
const items = $$('[data-parte]');
const puntos = $$('.punto');

/** Encuadre que lleva un punto de la foto al centro del área libre, sin salirse de la foto. */
const encuadre = (i: number) => {
  const W = escena.clientWidth,
    H = escena.clientHeight,
    w = camara.offsetWidth,
    h = camara.offsetHeight;
  const d = ancho.matches;
  const z = i < 0 ? 1 : d ? 1.45 : 1.25;
  const libreX = d ? ficha.offsetLeft + ficha.offsetWidth : 0;
  const libreY = d ? H : ficha.offsetTop;
  const px = i < 0 ? 0.5 : Number(items[i].dataset.x) / 100;
  const py = i < 0 ? 0.42 : Number(items[i].dataset.y) / 100;
  const cx = libreX + (W - libreX) / 2,
    cy = d ? H * 0.5 : libreY * 0.56;
  return { x: clamp(W - w * z, 0, cx - px * w * z), y: clamp(H - h * z, 0, cy - py * h * z), scale: z };
};
let activa = -1;
const activar = (i: number) => {
  if (i === activa) return;
  activa = i;
  items.forEach((li, n) => {
    li.classList.toggle('activa', n === i);
    $('button', li).setAttribute('aria-expanded', String(n === i));
  });
  puntos.forEach((p, n) => p.classList.toggle('activo', n === i));
  if (!ancho.matches) items[0].parentElement!.scrollTo({ left: $('button', items[i]).offsetLeft, behavior: mueve ? 'smooth' : 'auto' });
};
camara.style.setProperty('--z', '1.35');

/** En modo estático un botón cambia el encuadre; con recorrido, lleva el scroll a esa parada. */
const fijar = (i: number) => {
  activar(i);
  gsap.set(camara, encuadre(i));
};
let ir = fijar;
items.forEach((li, i) => $('button', li).addEventListener('click', () => ir(i)));
fijar(0);
addEventListener('resize', () => ir === fijar && fijar(activa));

if (mueve) {
  const lenis = new Lenis({ autoRaf: true, anchors: { offset: 0 }, lerp: 0.12 });
  lenis.on('scroll', ScrollTrigger.update);
  $$<HTMLDialogElement>('dialog').forEach((d) =>
    new MutationObserver(() => (d.open ? lenis.stop() : lenis.start())).observe(d, { attributeFilter: ['open'] }),
  );

  /* Hacia dónde mira la cámara: el puntero en computadora, el propio scroll en teléfono */
  const mira = { x: 0, y: 0 };
  const mx = gsap.quickTo(mira, 'x', { duration: 1.1, ease: 'power3' }),
    my = gsap.quickTo(mira, 'y', { duration: 1.1, ease: 'power3' });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches)
    addEventListener('pointermove', (e) => { mx(e.clientX / innerWidth - 0.5); my(e.clientY / innerHeight - 0.5); }, { passive: true });
  /* Cada foto con relieve se prepara al acercarse, y nunca antes de que termine la entrada */
  const vivos: NonNullable<Relieve>[] = [];
  gsap.ticker.add(() => vivos.forEach((r) => r.pintar()));
  const adentro = new Promise<void>((si) => {
    if (document.documentElement.classList.contains('entrando')) addEventListener('mar:dentro', () => si(), { once: true });
    else si();
  });

  // En pantallas muy bajas (teléfono horizontal) no se fija nada: el contenido debe verse completo.
  gsap.matchMedia().add('(min-height: 540px)', () => {
    const diapos = $$('.diapo');
    const laminas = diapos.map((d) => $('.lamina', d));
    let vigente = true;
    const sumar = (seccion: HTMLElement, crear: () => Promise<Relieve>, listo?: (r: NonNullable<Relieve>) => void) => {
      const io = new IntersectionObserver(
        async ([e]) => {
          if (!e.isIntersecting) return;
          io.disconnect();
          const r = await crear().catch(() => null);
          if (!r) return;
          if (!vigente) return r.quitar();
          listo?.(r);
          vivos.push(r);
        },
        { rootMargin: '120% 0px' },
      );
      adentro.then(() => vigente && io.observe(seccion));
    };
    /** Scroll propio de una pantalla larga, sin contar el tramo en que la siguiente la cubre. */
    const largo = (d: HTMLElement) => Math.max(1, d.offsetHeight - 2 * $('.lamina', d).offsetHeight);

    /* Una lámina más alta que la pantalla se lee completa antes de quedarse fija.
       Se mide contra 100lvh y no contra innerHeight, que cambia cuando Safari esconde su barra. */
    const topes = () => laminas.forEach((l) => l.style.setProperty('--tope', `min(0px, 100lvh - ${l.offsetHeight}px)`));
    const ro = new ResizeObserver(topes);
    laminas.forEach((l) => ro.observe(l));
    topes();

    /* La siguiente sube y empuja a la anterior hacia el fondo */
    const velas = laminas.slice(0, -1).map((l, i) => {
      const vela = document.createElement('div');
      vela.className = 'vela';
      l.append(vela);
      gsap
        .timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: diapos[i + 1], start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true } })
        .fromTo(l, { scale: 1, rotationX: 0, transformPerspective: 1500, transformOrigin: () => `50% ${l.offsetHeight - innerHeight * 0.7}px` }, { scale: 0.88, rotationX: 7 }, 0)
        .fromTo(vela, { opacity: 0 }, { opacity: 0.72 }, 0);
      return vela;
    });

    /* Con teclado, el foco nunca queda debajo de otra lámina */
    const alEnfocar = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      const i = diapos.findIndex((d) => d.contains(t));
      if (i < 0 || t.closest('dialog') || !t.matches(':focus-visible')) return;
      const d = diapos[i];
      const arriba = d.getBoundingClientRect().top + scrollY;
      const n = items.findIndex((li) => li.contains(t));
      const a = $$('[data-arco]').findIndex((li) => li.contains(t));
      if (n >= 0) return ir(n);
      if (a >= 0) return lenis.scrollTo(arriba + (a / ($$('[data-arco]').length - 1)) * largo(d));
      const dentro = t.getBoundingClientRect().top - laminas[i].getBoundingClientRect().top;
      lenis.scrollTo(arriba + clamp(0, Math.max(0, laminas[i].offsetHeight - innerHeight), dentro - innerHeight * 0.5));
    };
    addEventListener('focusin', alEnfocar);

    /* 1. Cruzar el espejo */
    const portada = $('.portada');
    const halo = $('.halo');
    const portal = $('.portal');
    const img = $<HTMLImageElement>('img', portal);
    const caja = () => {
      const W = portal.offsetWidth,
        H = portal.offsetHeight;
      const l = halo.offsetLeft,
        t = halo.offsetTop,
        w = halo.offsetWidth,
        h = halo.offsetHeight;
      return { W, H, l, t, w, h, r: W - l - w, b: H - t - h };
    };
    const recorte = () => {
      const c = caja();
      return `inset(${c.t}px ${c.r}px ${c.b}px ${c.l}px round ${c.w / 2}px ${c.w / 2}px 14px 14px)`;
    };
    /** Dentro del arco la foto se ve más lejos: escala y se coloca para que el arco enmarque la zona elegida. */
    const lejos = () => {
      const c = caja();
      const s = Math.max((c.h * 1.12) / c.H, (c.w * 1.02) / c.W);
      const foco = ancho.matches ? 0.33 : 0.5;
      return {
        scale: s,
        x: clamp(c.l + c.w - c.W * s, c.l, c.l + c.w / 2 - foco * c.W * s),
        y: c.t + (c.h - c.H * s) * (ancho.matches ? 0.5 : 0.72),
      };
    };
    const paso = { v: 0 };
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: portada, start: 'top top', end: () => `+=${largo(portada)}`, scrub: 0.6, invalidateOnRefresh: true },
    });
    tl.fromTo(portal, { clipPath: recorte }, { clipPath: () => 'inset(0px 0px 0px 0px round 0px 0px 0px 0px)', duration: 0.62, ease: 'power2.inOut' }, 0)
      .fromTo(img, { scale: () => lejos().scale, x: () => lejos().x, y: () => lejos().y }, { scale: 1, x: 0, y: 0, duration: 0.62, ease: 'power2.inOut' }, 0)
      .fromTo(paso, { v: 0 }, { v: 1, duration: 1 }, 0)
      .to(halo, { scale: 1.5, autoAlpha: 0, duration: 0.24, ease: 'power1.in' }, 0)
      .to('.portada-texto', { autoAlpha: 0, x: () => (ancho.matches ? -60 : 0), y: () => (ancho.matches ? 0 : 40), duration: 0.3 }, 0.02)
      .to('.arco-lado', { x: () => innerWidth * 0.34, duration: 0.42, ease: 'power1.in' }, 0)
      .fromTo('.portal-sombra', { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.45)
      .fromTo('.dentro', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' }, 0.55)
      .to({}, { duration: 0.2 });
    sumar(portada, () =>
      relieve(img, ancho.matches ? portal.dataset.prof! : portal.dataset.profMovil!, portal, () => {
        const g = (p: string) => Number(gsap.getProperty(img, p));
        const s = g('scale');
        const c = cubrir(portal.offsetWidth, portal.offsetHeight, img.naturalWidth, img.naturalHeight);
        return { x: g('x') + c.x * s, y: g('y') + c.y * s, w: c.w * s, h: c.h * s, mx: mira.x * -0.035, my: mira.y * -0.02, avance: paso.v * 0.17, cx: 0.5, cy: 0.42, foco: 0.25 };
      }),
    );

    /* 2. Cámara sobre el reformer: avanza y gira alrededor de cada pieza */
    const reformer = $('.reformer');
    const n = items.length;
    const lente = { foco: 0.4, avance: 0, giro: 0 };
    const cam = gsap.timeline({
      defaults: { ease: 'power1.inOut' },
      scrollTrigger: {
        trigger: reformer,
        start: 'top top',
        end: () => `+=${largo(reformer)}`,
        scrub: 0.8,
        invalidateOnRefresh: true,
        onUpdate: (s) => activar(clamp(0, n - 1, Math.floor(s.progress * n))),
      },
    });
    const v = (i: number) => ({ x: () => encuadre(i).x, y: () => encuadre(i).y, scale: () => encuadre(i).scale });
    const l = (i: number) => ({ foco: Number(items[i].dataset.z), avance: 0.11, giro: (i % 2 ? -1 : 1) * 0.018 });
    cam.fromTo(camara, v(-1), { ...v(0), duration: 0.55 }, 0).fromTo(lente, { foco: 0.4, avance: 0, giro: 0 }, { ...l(0), duration: 0.9 }, 0);
    for (let i = 1; i < n; i++) cam.to(camara, { ...v(i), duration: 0.6 }, i - 0.15).to(lente, { ...l(i), duration: 1 }, i - 0.15);
    cam.to({}, { duration: 0.001 }, n);
    ir = (i) => {
      const st = cam.scrollTrigger!;
      lenis.scrollTo(st.start + ((i + 0.62) / n) * (st.end - st.start));
    };
    sumar(
      reformer,
      () =>
        relieve($<HTMLImageElement>('img', camara), escena.dataset.prof!, escena, () => {
          const g = (p: string) => Number(gsap.getProperty(camara, p));
          const s = g('scale'),
            w = camara.offsetWidth * s,
            h = camara.offsetHeight * s;
          return {
            x: g('x'), y: g('y'), w, h,
            mx: lente.giro + mira.x * -0.03, my: mira.y * -0.02, avance: lente.avance, foco: lente.foco,
            cx: Number(items[Math.max(0, activa)].dataset.x) / 100, cy: Number(items[Math.max(0, activa)].dataset.y) / 100,
          };
        }),
      // el lienzo va debajo de los puntos de luz
      (r) => escena.prepend(r.lienzo),
    );

    /* 3. Girar por el estudio */
    const estudio = $('.estudio');
    const arcos = $$('[data-arco]');
    const giro = { g: -0.7 };
    const m = arcos.length - 1;
    // la ronda es continua: el último arco queda a la izquierda del primero
    const vuelta5 = gsap.utils.wrap(-arcos.length / 2, arcos.length / 2);
    const poner = () => arcos.forEach((a, i) => { a.style.setProperty('--o', vuelta5(i - giro.g).toFixed(4)); a.classList.toggle('frente', Math.round(giro.g) === i); });
    gsap.fromTo(giro, { g: -0.7 }, { g: 0, ease: 'none', onUpdate: poner, scrollTrigger: { trigger: estudio, start: 'top bottom', end: 'top top', scrub: 0.6 } });
    const vuelta = gsap.timeline({ defaults: { ease: 'sine.inOut' }, onUpdate: poner, scrollTrigger: { trigger: estudio, start: 'top top', end: () => `+=${largo(estudio)}`, scrub: 0.7, invalidateOnRefresh: true } });
    for (let i = 1; i <= m; i++) vuelta.fromTo(giro, { g: i - 1 }, { g: i, duration: 1, immediateRender: false });
    poner();

    /* 4. Fotos con relieve: la clase, las voces y el segundo arco */
    $$('[data-relieve]').forEach((c) => {
      if (!c.offsetWidth) return;
      const foto = $<HTMLImageElement>('img', c);
      const lam = c.closest<HTMLElement>('.diapo')!;
      const lado = c.classList.contains('arco-lado');
      const pasa = { v: 0 };
      if (!lado) gsap.fromTo(pasa, { v: 0 }, { v: 1, ease: 'none', scrollTrigger: { trigger: lam, start: 'top 90%', end: () => `top+=${innerHeight * 0.9} top`, scrub: 0.8 } });
      // mismo encuadre que la foto en CSS
      let py = 0.5;
      const leer = () => (py = parseFloat(getComputedStyle(foto).objectPosition.split(' ')[1]) / 100);
      leer();
      addEventListener('resize', leer);
      const extra = c.classList.contains('clase-foto') ? 1.01 : 1.05;
      sumar(lam, () =>
        relieve(foto, c.dataset.relieve!, c, () => ({
          ...cubrir(c.offsetWidth, c.offsetHeight, foto.naturalWidth, foto.naturalHeight, 0.5, py, extra),
          mx: mira.x * -0.045 + (lado ? 0 : (0.5 - pasa.v) * 0.06), my: mira.y * -0.02, avance: lado ? 0 : pasa.v * 0.07, foco: Number(c.dataset.foco), cx: 0.5, cy: 0.5,
        })),
      );
    });

    /* 5. La tarjeta de regalo se voltea hacia quien la recibe */
    const tarjeta = $('.tarjeta');
    const vuelo = { y: -52, x: 24 };
    const inclinar = () => void gsap.set(tarjeta, { rotationY: vuelo.y + mira.x * 26, rotationX: vuelo.x - mira.y * 20, '--brillo': `${(mira.x * 90 - vuelo.y * 1.6).toFixed(1)}%` });
    gsap.fromTo(vuelo, { y: -52, x: 24 }, { y: -9, x: 5, ease: 'power2.out', scrollTrigger: { trigger: '.regalo', start: 'top 85%', end: 'top top', scrub: 0.8 } });
    gsap.ticker.add(inclinar);

    return () => {
      ir = fijar;
      vigente = false;
      vivos.splice(0).forEach((r) => r.quitar());
      ro.disconnect();
      removeEventListener('focusin', alEnfocar);
      gsap.ticker.remove(inclinar);
      gsap.set(tarjeta, { clearProps: 'transform' });
      velas.forEach((x) => x.remove());
      requestAnimationFrame(() => fijar(activa));
    };
  });

  entrada();
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
