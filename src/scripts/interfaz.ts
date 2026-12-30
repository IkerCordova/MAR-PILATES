import { estudio, wa } from '../data/estudio';

const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/* Menú móvil */
const menu = $<HTMLDialogElement>('#menu')!;
$('.nav-abrir')!.addEventListener('click', () => menu.showModal());
$('.menu-cerrar')!.addEventListener('click', () => menu.close());
$$('a', menu).forEach((a) => a.addEventListener('click', () => menu.close()));
matchMedia('(min-width: 900px)').addEventListener('change', (e) => e.matches && menu.close());

/* Visor de fotos */
const visor = $<HTMLDialogElement>('#visor')!;
const figuras = $$<HTMLElement>('figure', visor);
let actual = 0;
const ver = (i: number) => {
  actual = (i + figuras.length) % figuras.length;
  figuras.forEach((f, n) => (f.hidden = n !== actual));
};
$$<HTMLButtonElement>('[data-foto]').forEach((b, i) => b.addEventListener('click', () => { ver(i); visor.showModal(); }));
$$<HTMLButtonElement>('[data-ir]', visor).forEach((b) => b.addEventListener('click', () => ver(actual + Number(b.dataset.ir))));
$('[data-cerrar]', visor)!.addEventListener('click', () => visor.close());
visor.addEventListener('click', (e) => { if (e.target === visor || (e.target as Element).tagName === 'FIGURE') visor.close(); });
visor.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') ver(actual - 1);
  if (e.key === 'ArrowRight') ver(actual + 1);
});

/* Tarjeta de regalo */
const regalo = $<HTMLFormElement>('#form-regalo')!;
const datosRegalo = () => {
  const d = new FormData(regalo);
  return { para: String(d.get('para') ?? '').trim(), formato: String(d.get('formato')) };
};
regalo.addEventListener('input', () => {
  const { para, formato } = datosRegalo();
  $('[data-para]')!.textContent = para || 'ti';
  $('[data-formato]')!.textContent = `tarjeta ${formato}`;
});
regalo.addEventListener('submit', (e) => {
  e.preventDefault();
  const { para, formato } = datosRegalo();
  window.open(wa(`Hola, mar. Quiero una tarjeta de regalo ${formato}${para ? ` para ${para}` : ''}. ¿Qué opciones tienen?`), '_blank', 'noopener');
});

/* Reserva: arma el mensaje y lo abre en WhatsApp. No aparta nada por sí sola. */
const forma = $<HTMLFormElement>('#form-reserva')!;
const nombre = $<HTMLInputElement>('#nombre')!;
const error = $<HTMLElement>('#error-nombre')!;
const enviado = $<HTMLElement>('[data-enviado]')!;
const enviar = $<HTMLButtonElement>('button[type=submit]', forma)!;
const reabrir = $<HTMLAnchorElement>('[data-reabrir]')!;
const copiar = $<HTMLButtonElement>('[data-copiar]')!;

const tira = $<HTMLElement>('[data-dias]')!;
const hoy = new Date();
for (let i = 1; i <= 10; i++) {
  const f = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
  const largo = f.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  const corto = `${f.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '')}\n${f.getDate()} ${f.toLocaleDateString('es-MX', { month: 'short' }).replace('.', '')}`;
  const label = document.createElement('label');
  const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'dia', value: `el ${largo}` });
  input.setAttribute('aria-label', largo);
  const span = Object.assign(document.createElement('span'), { textContent: corto });
  label.append(input, span);
  tira.append(label);
}

const mensaje = () => {
  const d = new FormData(forma);
  const quien = String(d.get('nombre') ?? '').trim();
  return `Hola, mar.${quien ? ` Soy ${quien}.` : ''} Quiero reservar una clase de reformer.\n${d.get('experiencia')}.\nMe queda ${d.get('dia')}, ${d.get('hora')}.\n¿Qué lugares tienen?`;
};
const pintar = () => ($('[data-mensaje]')!.textContent = mensaje());
const validar = () => {
  const falta = !nombre.value.trim();
  error.hidden = !falta;
  nombre.setAttribute('aria-invalid', String(falta));
  return !falta;
};
forma.addEventListener('input', () => {
  pintar();
  enviado.hidden = true;
  enviar.hidden = false;
  if (!error.hidden) validar();
});
forma.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validar()) return nombre.focus();
  const url = wa(mensaje());
  reabrir.href = url;
  enviado.hidden = false;
  enviar.hidden = true;
  window.open(url, '_blank', 'noopener');
  enviado.focus({ preventScroll: true });
  setTimeout(() => enviado.scrollIntoView({ block: 'nearest' }), 80);
});
copiar.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(mensaje());
    copiar.textContent = 'Mensaje copiado';
  } catch {
    copiar.textContent = `No se pudo copiar. Escríbenos al ${estudio.telefonoVisible}`;
  }
  setTimeout(() => (copiar.textContent = 'Copiar mensaje'), 4000);
});
pintar();

/* Voces: una frase a la vez */
const voces = $$<HTMLElement>('[data-voz]');
let voz = 0;
$$<HTMLButtonElement>('[data-voz-ir]').forEach((b) =>
  b.addEventListener('click', () => {
    voces[voz].classList.remove('activa');
    voz = (voz + Number(b.dataset.vozIr) + voces.length) % voces.length;
    voces[voz].classList.add('activa');
  }),
);
