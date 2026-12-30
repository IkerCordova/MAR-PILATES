/**
 * Datos del estudio. Todo lo que aparece en el sitio sale de aquí.
 * Solo se incluye lo confirmado; lo que falta está en PENDIENTES.md, que se guarda fuera del repositorio.
 * Las listas vacías ocultan su sección: al llenarlas, la sección aparece sola.
 */
export const estudio = {
  nombre: 'Mar Pilates Studio',
  telefono: '+523111178806',
  telefonoVisible: '311 117 8806',
  whatsapp: '523111178806',
  direccion: { calle: 'Calle I 46', colonia: '15 de Mayo', cp: '63190', ciudad: 'Tepic', estado: 'Nayarit' },
  coordenadas: { lat: 21.475967, lng: -104.889511 },
  maps: 'https://maps.app.goo.gl/8HuBdo9pRrTpxagR6',
  mapaEmbed: 'https://www.google.com/maps?q=Mar+Pilates+Studio,+C.+I+46,+15+de+Mayo,+63190+Tepic,+Nay.&hl=es&z=16&output=embed',
  instagram: 'https://www.instagram.com/marpilates.mx/',
  facebook: 'https://www.facebook.com/p/MAR-estudio-de-pilates-61566813700220/',
};

export interface Horario { dias: string; abre: string; cierra: string; schema: string[] }
/** Ej.: { dias: 'Lunes a viernes', abre: '06:00', cierra: '21:00', schema: ['Monday', ...] } */
export const horarios: Horario[] = [];

export interface Instructora { nombre: string; especialidad: string; foto: ImageMetadata; alt: string }
export const instructoras: Instructora[] = [];

export interface Testimonio { texto: string; nombre: string; fuente: string; enlace?: string }
export const testimonios: Testimonio[] = [];

export interface Paquete { nombre: string; clases: string; precio: string; vigencia: string }
export const paquetes: Paquete[] = [];

/** Lo que mar. ha escrito en su Instagram, tal cual (solo se corrigió una tilde). Rotan en «en voz de mar.». */
export const frases = [
  'Solo tienes que dar el primer paso.',
  'No sirve de nada estar en tus 30’s si tu columna se siente de 50’s.',
  'Esta es tu señal para dedicarle un momento de tu día a tu cuerpo.',
  'Hazlo por y para ti. Nos vemos en mar.',
];

/** x, y: lugar en la foto (%). z: profundidad en ese punto, para que la cámara 3D gire alrededor de la pieza. */
export const partes = [
  { id: 'barra', nombre: 'la barra', x: 31.4, y: 23.1, z: 0.46, texto: 'Aquí apoyas los pies o las manos. Empujas y el carro se mueve.' },
  { id: 'resortes', nombre: 'los resortes', x: 27.8, y: 35.7, z: 0.41, texto: 'Ponen la resistencia. Con más o con menos, el mismo ejercicio cambia por completo.' },
  { id: 'carro', nombre: 'el carro', x: 42.3, y: 40.3, z: 0.48, texto: 'La plataforma que se desliza contigo encima. Las hombreras te mantienen en tu lugar.' },
  { id: 'cuerdas', nombre: 'las cuerdas', x: 66, y: 44.5, z: 0.51, texto: 'Jalas con manos o pies y el carro responde. El reto es que regrese sin prisa.' },
  { id: 'cajon', nombre: 'el cajón', x: 87.3, y: 61, z: 0.63, texto: 'Se coloca sobre el carro para trabajar sentada o acostada, a otra altura.' },
];

export const wa = (mensaje: string) => `https://wa.me/${estudio.whatsapp}?text=${encodeURIComponent(mensaje)}`;
