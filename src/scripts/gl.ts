/* Lo mínimo de WebGL2 que necesitan la entrada y las fotos con relieve. */
export type Uniformes = Record<string, WebGLUniformLocation>;

/** Sin tarjeta gráfica (WebGL por software) no hay 3D: iría a tirones. `?3d` lo fuerza, solo para pruebas. */
const forzar = new URLSearchParams(location.search).has('3d');
export const contexto = (lienzo: HTMLCanvasElement, opciones: WebGLContextAttributes = {}) =>
  lienzo.getContext('webgl2', { alpha: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: !forzar, ...opciones });

export function programa(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [tipo, codigo] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + codigo);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error([...(gl.getAttachedShaders(p) ?? [])].map((s) => gl.getShaderInfoLog(s)).join('\n') || 'programa');
  const u: Uniformes = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(p, i)!;
    u[name] = gl.getUniformLocation(p, name)!;
  }
  return { p, u };
}

export function textura(gl: WebGL2RenderingContext, fuente: TexImageSource, { mip = true, orilla = gl.MIRRORED_REPEAT as number } = {}) {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, orilla);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, orilla);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}

/** Ajusta el lienzo a su caja. Devuelve los píxeles por punto usados. */
export function medir(lienzo: HTMLCanvasElement, tope = matchMedia('(pointer: coarse)').matches ? 1.5 : 2) {
  const d = Math.min(devicePixelRatio || 1, tope);
  const w = Math.round(lienzo.clientWidth * d),
    h = Math.round(lienzo.clientHeight * d);
  if (lienzo.width !== w || lienzo.height !== h) {
    lienzo.width = w;
    lienzo.height = h;
  }
  return d;
}

export const suave = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
