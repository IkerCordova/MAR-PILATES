/* La entrada en 3D. El logo real se extruye en el navegador (no es un modelo descargado) y se cuelga como rótulo
   retroiluminado en la pared de la portada. Dura unos 4 s, se puede saltar y nunca bloquea la página. */
import earcut from 'earcut';
import { contexto, medir, mezcla, programa, suave, textura } from './gl';

const raiz = document.documentElement;
const capa = document.querySelector<HTMLElement>('#entrada');

/* Logo → mundo: 1 unidad = 1000 del viewBox (3048 × 978), centrado. */
const X = (x: number) => (x - 1524) / 1000;
const Y = (y: number) => (489 - y) / 1000;
const PUNTO = { x: X(2940), y: Y(878), r: 0.067 };
const FONDO = 0.05; // separación de la pared
const GRUESO = 0.15;
const BISEL = 0.007;

/** Contornos del trazo SVG (solo usa M, L, C y Z en absoluto). A mano: `getPointAtLength` congela un teléfono varios segundos. */
function contornos(d: string) {
  const PASO = 13;
  return d
    .split(/(?=M)/)
    .filter((s) => s.trim())
    .map((s) => {
      const pts: [number, number][] = [];
      let x = 0, y = 0;
      const pon = (a: number, b: number) => {
        const v: [number, number] = [X(a), Y(b)];
        const u = pts.at(-1);
        if (!u || Math.hypot(u[0] - v[0], u[1] - v[1]) > 0.002) pts.push(v);
      };
      for (const [, letra, resto] of s.matchAll(/([MLC])([^MLCZ]*)/g)) {
        const n = (resto.match(/-?[\d.]+/g) ?? []).map(Number);
        const de = letra === 'C' ? 6 : 2;
        for (let i = 0; i + de <= n.length; i += de) {
          const q = n.slice(i, i + de);
          const [fx, fy] = q.slice(-2);
          if (letra === 'M') pon(fx, fy);
          else {
            const [ax, ay, bx, by] = de === 6 ? q : [x + (fx - x) / 3, y + (fy - y) / 3, x + ((fx - x) * 2) / 3, y + ((fy - y) * 2) / 3];
            const pasos = Math.max(1, Math.round((Math.hypot(ax - x, ay - y) + Math.hypot(bx - ax, by - ay) + Math.hypot(fx - bx, fy - by)) / PASO));
            for (let k = 1; k <= pasos; k++) {
              const t = k / pasos, r = 1 - t;
              pon(r ** 3 * x + 3 * r * r * t * ax + 3 * r * t * t * bx + t ** 3 * fx, r ** 3 * y + 3 * r * r * t * ay + 3 * r * t * t * by + t ** 3 * fy);
            }
          }
          [x, y] = [fx, fy];
        }
      }
      const [u, v] = [pts[0], pts.at(-1)!];
      if (Math.hypot(u[0] - v[0], u[1] - v[1]) < 0.004) pts.pop();
      return pts;
    });
}
const area = (p: [number, number][]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** Extrusión con bisel: x, y, z, nx, ny, nz por vértice. */
function extruir(d: string) {
  const todos = contornos(d);
  const v: number[] = [];
  const f: number[] = [];
  const vert = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => v.push(x, y, z, nx, ny, nz) / 6 - 1;
  // El hueco de la «a» va dentro de la primera figura; el punto es una figura aparte.
  const grande = [...todos].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  const cuerpo = grande[0];
  const dentro = (q: [number, number], poly: [number, number][]) =>
    poly.reduce((c, a, i) => { const b = poly[(i + 1) % poly.length]; return a[1] > q[1] !== b[1] > q[1] && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0] ? !c : c; }, false);
  const huecos = grande.slice(1).filter((c) => dentro(c[0], cuerpo));
  const sueltos = grande.slice(1).filter((c) => !huecos.includes(c));
  const figuras = [[cuerpo, ...huecos], ...sueltos.map((s) => [s])];

  for (const anillos of figuras) {
    const cara: number[] = [];
    const agujeros: number[] = [];
    const indices: number[] = [];
    anillos.forEach((r, k) => {
      // normales hacia fuera del material: exterior antihorario, huecos horario
      if (area(r) > 0 === k > 0) r.reverse();
      if (k) agujeros.push(cara.length / 2);
      const n = r.length;
      const nor = r.map((_, i) => {
        const a = r[(i + n - 1) % n], b = r[(i + 1) % n];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      });
      const base = v.length / 6;
      r.forEach(([x, y], i) => {
        const [nx, ny] = nor[i];
        const ix = x - nx * BISEL, iy = y - ny * BISEL;
        cara.push(ix, iy);
        vert(x, y, FONDO, nx, ny, 0);
        vert(x, y, FONDO + GRUESO - BISEL, nx, ny, 0);
        vert(x, y, FONDO + GRUESO - BISEL, nx * 0.8, ny * 0.8, 0.6);
        vert(ix, iy, FONDO + GRUESO, nx * 0.45, ny * 0.45, 0.89);
        indices.push(vert(ix, iy, FONDO + GRUESO, 0, 0, 1));
      });
      for (let i = 0; i < n; i++) {
        const a = base + i * 5, b = base + ((i + 1) % n) * 5;
        for (const o of [0, 2]) f.push(a + o, b + o, b + o + 1, a + o, b + o + 1, a + o + 1);
      }
    });
    f.push(...earcut(cara, agujeros).map((i) => indices[i]));
  }
  return { v: new Float32Array(v), f: new Uint32Array(f) };
}

/* Región de la pared que cubre el mapa de luz */
const RX = 2.6, RY = 1.3;
/** R: halo de los LED · G: sombra de contacto · B: «pilates studio» */
async function mapaPared(d: string) {
  const W = 2048, H = 1024, Q = 4;
  const hacer = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d', { alpha: false })!;
    x.fillRect(0, 0, w, h);
    return x;
  };
  const logo = new Path2D(d);
  const k = W / (2 * RX) / 1000;
  // Los desenfoques se hacen a un cuarto de tamaño: es luz difusa y cuesta 16 veces menos
  const dibuja = (c: CanvasRenderingContext2D, color: string, blur: number, dx = 0, dy = 0) => {
    const w = W / Q, h = H / Q, z = k / Q;
    c.save();
    // el desenfoque sale de la sombra: funciona también donde canvas no tiene filter
    c.shadowColor = color;
    c.shadowBlur = blur / Q;
    c.shadowOffsetX = w * 2 + dx / Q;
    c.shadowOffsetY = dy / Q;
    c.translate(w / 2 - 1524 * z - w * 2, h / 2 - 489 * z);
    c.scale(z, z);
    c.fill(logo, 'evenodd');
    c.restore();
  };
  const luz = hacer(W / Q, H / Q), sombra = hacer(W / Q, H / Q), todo = hacer(W, H);
  for (const [blur, alfa] of [[300, 0.5], [150, 0.45], [60, 0.5], [18, 0.5]]) dibuja(luz, `rgba(255,0,0,${alfa})`, blur);
  dibuja(sombra, 'rgba(0,255,0,.9)', 26, 10, 18);
  todo.globalCompositeOperation = 'lighter'; // cada canal guarda su dato
  todo.imageSmoothingQuality = 'high';
  for (const c of [luz, sombra]) todo.drawImage(c.canvas, 0, 0, W, H);
  await Promise.race([document.fonts.load('600 60px "Red Hat Display Variable"', 'PILATES'), new Promise((r) => setTimeout(r, 350))]).catch(() => {});
  todo.fillStyle = '#00f';
  todo.textBaseline = 'middle';
  todo.font = `600 ${138 * k}px "Red Hat Display Variable", sans-serif`;
  const letras = [...'PILATES STUDIO'];
  const espacio = 138 * k * 0.42;
  const ancho = letras.reduce((s, l) => s + todo.measureText(l).width + espacio, -espacio);
  let x = W / 2 - ancho / 2;
  for (const l of letras) { todo.fillText(l, x, H / 2 + (1215 - 489) * k); x += todo.measureText(l).width + espacio; }
  return todo.canvas;
}

const COMUN = `
uniform float t, mar, luz, letra, sale, e;
uniform vec4 arco;    // centro x, y y semiejes, en px desde arriba
uniform vec2 radios;  // radio arriba y abajo
uniform float altoPx;
float agua(vec2 p){
  vec2 q = mod(p * 6.2832, 6.2832) - 250., i = q; float c = 1.;
  for (int n = 0; n < 5; n++) {
    float s = (t * .55 + 20.) * (1. - 3.5 / float(n + 1));
    i = q + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x));
    c += 1. / length(vec2(q.x / (sin(i.x + s) / .005), q.y / (cos(i.y + s) / .005)));
  }
  c /= 5.; c = 1.17 - pow(c, 1.4); return pow(abs(c), 7.);
}
float arcoSd(){
  vec2 p = vec2(gl_FragCoord.x, altoPx - gl_FragCoord.y) - arco.xy;
  float r = p.y < 0. ? radios.x : radios.y;
  vec2 q = abs(p) - arco.zw + r;
  return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r;
}`;

const VS = `
in vec3 a; in vec3 n;
uniform mat4 vp; uniform float alza;
out vec3 P, N;
void main(){ P = a; N = n; gl_Position = vp * vec4(a, 1.); }`;

const FS_PARED = COMUN + `
in vec3 P, N; out vec4 color; uniform sampler2D mapa;
float az(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(az(i), az(i + vec2(1, 0)), f.x), mix(az(i + vec2(0, 1)), az(i + 1.), f.x), f.y); }
float muro(vec2 p){ return ru(p * 5.) * .5 + ru(p * 13. + 7.) * .3 + ru(p * 41.) * .2; }
void main(){
  vec2 uv = vec2(P.x / ${(2 * RX).toFixed(1)} + .5, .5 - P.y / ${(2 * RY).toFixed(1)});
  vec3 m = texture(mapa, uv).rgb;
  float g = muro(P.xy), rel = (g - muro(P.xy + vec2(.02, .03))) * .2;
  vec3 yeso = mix(vec3(.863, .804, .729), vec3(.804, .725, .631), clamp(.5 - P.y * .35, 0., 1.)) * (.985 + g * .03);
  float c = agua(P.xy * .5 + vec2(t * .02, 0.));
  float caida = exp(-dot(P.xy * vec2(.42, .6), P.xy * vec2(.42, .6)));
  vec3 marino = yeso * (vec3(.030, .055, .12) + vec3(.30, .55, .86) * c * (.22 + 1.05 * caida) + vec3(.06, .11, .21) * caida) * (1. + rel);
  marino *= 1. - m.g * .7;
  float queda = 1. - smoothstep(.04, .30, sale);             // el rótulo se apaga al abrirse el punto
  float halo = (m.r * m.r * .75 + m.r * .72) * smoothstep(0., .45, luz) * queda;
  float w = smoothstep(0., 1., luz * 3.1 - length(P.xy * vec2(.36, .5)));  // la luz sale del rótulo hacia fuera
  float abre = smoothstep(0., .55, sale);
  vec3 calido = yeso * mix(vec3(.80, .75, .68) * (.84 + .20 * caida), vec3(1.), abre) * (1. + rel * .5) * (1. - m.g * .34 * queda);
  vec3 col = mix(marino * mar, calido, w);
  col = 1. - (1. - col) * (1. - vec3(1., .84, .62) * min(halo, .95));
  col = mix(col, mix(vec3(.62, .72, .9) * mar, vec3(1., .985, .95), luz), m.b * letra * queda);
  float d = arcoSd(), dentro = 0., aro = 0.;
  if (arco.z > 0.) {
    dentro = smoothstep(.75, -.75, d);
    aro = exp(-max(d, 0.) / (9. * e)) * .9 + exp(-max(d, 0.) / (46. * e)) * .5;
    col = mix(col, vec3(1., .95, .84), min(aro, 1.) * smoothstep(1.05, .75, sale));
    col = mix(col, vec3(1., .985, .94), smoothstep(4.5 * e, 3. * e, d));
  }
  float alfa = mix(1. - smoothstep(.60, 1., sale), 1. - smoothstep(.46, .72, sale), dentro);
  color = vec4(col * alfa, alfa);
}`;

const FS_LETRA = COMUN + `
in vec3 P, N; out vec4 color; uniform vec3 ojo; uniform float brillo;
void main(){
  vec3 n = normalize(N), v = normalize(ojo - P);
  float c = agua(P.xy * .5 + vec2(t * .02, 0.) + P.z * .3);
  vec3 crema = vec3(.985, .965, .93);
  float cenit = max(dot(n, normalize(vec3(-.25, .8, .55))), 0.);
  vec3 h = normalize(normalize(vec3(brillo - P.x, 1.1, 1.6)) + v);
  float esp = pow(max(dot(n, h), 0.), 46.);
  float borde = pow(1. - max(dot(n, v), 0.), 3.);
  vec3 marino = crema * (vec3(.06, .10, .19) + vec3(.40, .62, .92) * c * (.35 + .75 * max(n.z, 0.)) + vec3(.16, .23, .36) * cenit) + vec3(.55, .72, 1.) * (esp * .8 + borde * .16);
  float canto = 1. - smoothstep(.0, .55, n.z);
  float junto = 1. - smoothstep(${FONDO.toFixed(2)}, ${(FONDO + GRUESO).toFixed(2)}, P.z);
  vec3 calido = crema * (.70 + .27 * max(n.z, 0.) + .18 * cenit) * mix(vec3(1.), vec3(1., .80, .55), canto * .75) + vec3(1., .78, .45) * canto * junto * .55 + vec3(1., .95, .85) * esp * .5;
  vec3 col = min(mix(marino * mar, calido, luz), 1.);
  if (arco.z > 0. && arcoSd() < 0.) discard;
  float alfa = 1. - smoothstep(.04, .30, sale);
  color = vec4(col * alfa, alfa);
}`;

/* Cámara */
const persp = (fov: number, asp: number) => { const f = 1 / Math.tan(fov / 2), n = 0.05, l = 40; return [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, (2 * l * n) / (n - l), 0]; };
type V3 = [number, number, number];
const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const punto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unidad = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const mirar = (o: V3, c: V3) => { const z = unidad(resta(o, c)), x = unidad(cruz([0, 1, 0], z)), y = cruz(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, o), -punto(y, o), -punto(z, o), 1]; };
const por = (a: number[], b: number[]) => { const r: number[] = []; for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) r.push([0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + f] * b[c * 4 + k], 0)); return new Float32Array(r); };

const cubica = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const llega = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 4;

export const SALE = 2.75; // segundo en que el punto empieza a abrirse
const FIN = SALE + 1.35;

export async function entrada() {
  const terminar = () => {
    if (!raiz.classList.contains('entrando')) return;
    raiz.classList.remove('entrando');
    raiz.classList.add('dentro-ya');
    dispatchEvent(new Event('mar:dentro'));
    capa?.remove();
  };
  if (!capa || !raiz.classList.contains('entrando')) return;

  let adelanto = 0;
  let inicio = -1;
  const ahora = () => (inicio < 0 ? 0 : (performance.now() - inicio) / 1000 + adelanto);
  let rapido = false;
  const saltar = () => { if (rapido) return; rapido = true; adelanto += Math.max(0, SALE - ahora()); if (inicio < 0) terminar(); };
  const suelta = new AbortController();
  const o = { signal: suelta.signal, passive: true } as const;
  capa.addEventListener('click', saltar, o);
  addEventListener('wheel', saltar, o);
  addEventListener('touchmove', saltar, o);
  addEventListener('keydown', saltar, o);

  // Primero la foto de la portada: así ya está pintada cuando el arco se abre. Como mucho espera 1.2 s.
  const foto = document.querySelector<HTMLImageElement>('.portal img')!;
  await Promise.race([foto.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1200))]);
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
  if (!raiz.classList.contains('entrando')) return;

  try {
    const d = capa.querySelector('path')!.getAttribute('d')!;
    const lienzo = capa.querySelector('canvas')!;
    const gl = contexto(lienzo, { antialias: true });
    if (!gl) throw new Error('sin webgl');
    const malla = extruir(d);
    const mapa = await mapaPared(d);
    const pared = programa(gl, VS, FS_PARED), letra = programa(gl, VS, FS_LETRA);
    const vao = (datos: Float32Array, indices: Uint32Array, p: WebGLProgram) => {
      const a = gl.createVertexArray();
      gl.bindVertexArray(a);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      for (const [n, off] of [['a', 0], ['n', 12]] as const) {
        const l = gl.getAttribLocation(p, n);
        if (l < 0) continue;
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, off);
      }
      return a;
    };
    const S = 14;
    const vPared = vao(new Float32Array([-S, -S, 0, 0, 0, 1, S, -S, 0, 0, 0, 1, S, S, 0, 0, 0, 1, -S, S, 0, 0, 0, 1]), new Uint32Array([0, 1, 2, 0, 2, 3]), pared.p);
    const vLetra = vao(malla.v, malla.f, letra.p);
    textura(gl, mapa, { orilla: gl.CLAMP_TO_EDGE });
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const halo = document.querySelector<HTMLElement>('.portada .halo')!;
    let tope: number | undefined;
    let lentos = 0, previo = 0, cuadros = 0;
    const cuadro = () => {
      if (!raiz.classList.contains('entrando')) return;
      const ms = performance.now();
      // los dos primeros cuadros son para que la tarjeta gráfica compile; el reloj empieza después
      if (++cuadros === 3) inicio = ms;
      // si el equipo va justo, se baja la resolución en vez de perder fluidez
      if (cuadros > 3 && ms - previo > 45 && ++lentos === 8) tope = 1;
      previo = ms;
      // si ni así alcanza, no se hace esperar a nadie: se funde y se entra
      if (cuadros === 9 && !rapido && ms - inicio > 1200) {
        raiz.classList.add('entrada-corta', 'abriendo');
        suelta.abort();
        setTimeout(terminar, 450);
        return;
      }
      const s = ahora();
      const e = medir(lienzo, tope);
      const W = lienzo.width, H = lienzo.height;
      const asp = W / H;
      const fov = 0.52;
      // distancia para que el rótulo ocupe la parte de pantalla que toca
      const ocupa = asp > 1 ? Math.min(0.62, 1180 / lienzo.clientWidth) : 0.8;
      const lejos = 3.05 / (2 * Math.tan(fov / 2) * asp * ocupa);
      const llego = llega(s / 2.7);
      const sale = Math.min(1, Math.max(0, (s - SALE) / (FIN - SALE)));
      const empuje = cubica(sale);
      const giro = mezcla(-0.62, 0, llego), sube = mezcla(-0.30, 0, llego);
      const dist = mezcla(lejos * 0.62, lejos, llego) * mezcla(1, 0.72, empuje);
      const c: V3 = [mezcla(mezcla(-0.55, 0, llego), 0.5, empuje), mezcla(-0.08, mezcla(-0.08, -0.2, empuje), llego), 0.06];
      const ojo: V3 = [c[0] + Math.sin(giro) * dist, c[1] + Math.sin(sube) * dist, c[2] + Math.cos(giro) * Math.cos(sube) * dist];
      const vp = por(persp(fov, asp), mirar(ojo, c));

      // el punto de «mar.» en pantalla, y su camino hasta el arco
      const q = [PUNTO.x, PUNTO.y, FONDO + GRUESO, 1];
      const cl = [0, 1, 3].map((f) => vp[f] * q[0] + vp[4 + f] * q[1] + vp[8 + f] * q[2] + vp[12 + f]);
      const px = ((cl[0] / cl[2]) * 0.5 + 0.5) * W, py = (0.5 - (cl[1] / cl[2]) * 0.5) * H;
      const r0 = ((PUNTO.r * (1 / Math.tan(fov / 2))) / cl[2]) * 0.5 * H;
      const b = halo.getBoundingClientRect();
      const m = cubica(Math.min(1, sale / 0.64));
      const ar = [mezcla(px, (b.left + b.width / 2) * e, m), mezcla(py, (b.top + b.height / 2) * e, m), mezcla(r0, (b.width / 2) * e, m), mezcla(r0, (b.height / 2) * e, m)];
      const rt = mezcla(r0, (b.width / 2) * e, m), rb = mezcla(r0, 14 * e, m ** 2);

      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const [{ p, u }, v, n] of [[pared, vPared, 6], [letra, vLetra, malla.f.length]] as const) {
        gl.useProgram(p);
        gl.bindVertexArray(v);
        gl.uniformMatrix4fv(u.vp, false, vp);
        gl.uniform1f(u.t, s);
        gl.uniform1f(u.mar, mezcla(0.3, 1, suave(0, 0.8, s)));
        gl.uniform1f(u.luz, suave(1.15, 2.05, s));
        gl.uniform1f(u.letra, suave(1.5, 2.2, s));
        gl.uniform1f(u.sale, sale);
        gl.uniform1f(u.e, e);
        gl.uniform1f(u.altoPx, H);
        gl.uniform4f(u.arco, ar[0], ar[1], sale > 0 ? ar[2] : 0, ar[3]);
        gl.uniform2f(u.radios, rt, rb);
        gl.uniform3f(u.ojo, ...ojo);
        gl.uniform1f(u.brillo, mezcla(-3, 3.4, suave(0.2, 2.6, s)));
        gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0);
      }
      if (cuadros > 2) raiz.classList.add('entrada-3d');
      if (s >= SALE + 0.25) raiz.classList.add('abriendo');
      if (s >= FIN) {
        suelta.abort();
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        terminar();
      } else requestAnimationFrame(cuadro);
    };
    lienzo.addEventListener('webglcontextlost', () => { suelta.abort(); terminar(); });
    if (rapido) return terminar();
    requestAnimationFrame(cuadro);
  } catch {
    // Sin WebGL: el logo plano aparece y se desvanece
    raiz.classList.add('entrada-plana');
    setTimeout(() => { suelta.abort(); terminar(); }, rapido ? 0 : 1900);
  }
}
