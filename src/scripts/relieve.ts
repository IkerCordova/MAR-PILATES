/* Fotos con relieve: la foto real más su mapa de profundidad. La cámara se mueve de verdad entre los objetos
   (lo cercano se desplaza más que lo lejano). Si WebGL no arranca, queda la foto normal. */
import { contexto, medir, programa, textura } from './gl';

const VS = `in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FS = `
uniform sampler2D foto, prof;
uniform vec4 caja;      // x, y, ancho y alto de la foto dentro del lienzo, en px
uniform vec2 alto;      // alto del lienzo en px, y luz general
uniform vec2 mira;      // desplazamiento lateral de la cámara
uniform vec2 centro;    // hacia dónde avanza
uniform float avance, foco;
out vec4 color;
float z(vec2 p){ return texture(prof, p).r; }
void main(){
  vec2 uv = (vec2(gl_FragCoord.x, alto.x - gl_FragCoord.y) - caja.xy) / caja.zw;
  vec2 k = mira + (uv - centro) * avance;
  const float N = 22.;
  float d = 1., antes = 0.;
  vec2 p = uv;
  for (float i = 0.; i <= N; i++) {
    d = 1. - i / N;
    p = uv - k * (d - foco);
    float dif = z(p) - d;
    if (dif >= 0.) { d += (1. / N) * dif / max(dif - antes, 1e-4); p = uv - k * (d - foco); break; }
    antes = dif;
  }
  color = vec4(texture(foto, p).rgb * alto.y, 1.);
}`;

export interface Vista { x: number; y: number; w: number; h: number; mx?: number; my?: number; cx?: number; cy?: number; avance?: number; foco?: number }

const cargar = (src: string) =>
  new Promise<HTMLImageElement>((si, no) => {
    const i = new Image();
    i.onload = () => si(i);
    i.onerror = no;
    i.src = src;
  });

/** Crea el lienzo encima de la foto. `vista` dice en cada cuadro dónde va la foto y cómo mira la cámara. */
export async function relieve(img: HTMLImageElement, profundidad: string, caja: HTMLElement, vista: () => Vista) {
  const lienzo = document.createElement('canvas');
  lienzo.className = 'relieve';
  lienzo.setAttribute('aria-hidden', 'true');
  const gl = contexto(lienzo, { antialias: false });
  if (!gl) return null;
  img.loading = 'eager';
  const [mapa] = await Promise.all([cargar(profundidad), img.decode().catch(() => {})]);
  if (!img.naturalWidth) return null;
  const { p, u } = programa(gl, VS, FS);
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.activeTexture(gl.TEXTURE1);
  textura(gl, mapa, { mip: false });
  gl.activeTexture(gl.TEXTURE0);
  textura(gl, img);
  gl.uniform1i(u.foto, 0);
  gl.uniform1i(u.prof, 1);

  let visible = true,
    ultima = '';
  const pintar = () => {
    if (!visible || gl.isContextLost()) return;
    const e = medir(lienzo);
    const v = vista();
    const firma = [lienzo.width, lienzo.height, ...Object.values(v).map((n) => n.toFixed(5))].join();
    if (firma === ultima) return; // nada cambió: no se dibuja
    ultima = firma;
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    gl.uniform4f(u.caja, v.x * e, v.y * e, v.w * e, v.h * e);
    gl.uniform2f(u.alto, lienzo.height, 1);
    gl.uniform2f(u.mira, v.mx ?? 0, v.my ?? 0);
    gl.uniform2f(u.centro, v.cx ?? 0.5, v.cy ?? 0.5);
    gl.uniform1f(u.avance, v.avance ?? 0);
    gl.uniform1f(u.foco, v.foco ?? 0.4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; pintar(); }, { rootMargin: '20%' });
  io.observe(caja);
  const quitar = () => {
    io.disconnect();
    lienzo.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  lienzo.addEventListener('webglcontextlost', () => lienzo.remove());
  img.after(lienzo);
  pintar();
  return { pintar, quitar, lienzo };
}
export type Relieve = Awaited<ReturnType<typeof relieve>>;

/** Caja que ocupa la foto con object-fit: cover y la posición dada. */
export function cubrir(W: number, H: number, w: number, h: number, px = 0.5, py = 0.5, extra = 1) {
  const s = Math.max(W / w, H / h) * extra;
  return { x: (W - w * s) * px, y: (H - h * s) * py, w: w * s, h: h * s };
}
