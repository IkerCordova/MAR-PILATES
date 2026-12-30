# mar. pilates studio

Sitio de una página para Mar Pilates Studio (Tepic, Nayarit). Astro estático, GSAP, Lenis y WebGL2 propio, sin librería 3D.

## Uso

```bash
npm install
npm run dev      # desarrollo
npm run check    # tipos
npm run build    # genera dist/
npm run preview  # sirve dist/
```

## Cambiar información

Todo sale de `src/data/estudio.ts`. Las listas vacías ocultan su sección; al llenarlas, aparece sola.

| Qué | Dónde | Qué pasa al llenarlo |
|---|---|---|
| Teléfono, WhatsApp, dirección, redes | `estudio` | Cambia en todo el sitio, incluidos los datos para Google |
| Horarios | `horarios` | Aparecen junto al mapa y en los datos para Google |
| Paquetes y precios | `paquetes` | Tabla en "la fuerza está en el regreso." |
| Instructoras | `instructoras` | Pantalla nueva: "quién te acompaña." |
| Testimonios | `testimonios` | Sustituyen a las frases del estudio en "Voces" |

Ejemplo de testimonio (solo reseñas reales y con permiso):

```ts
export const testimonios: Testimonio[] = [
  { texto: '…', nombre: 'Nombre', fuente: 'Google', enlace: 'https://…' },
];
```

Foto de una instructora: ponla en `src/assets/fotos/`, impórtala al inicio de `estudio.ts` y úsala en `foto`.

## Publicar

El sitio se sirve con GitHub Pages desde la rama `gh-pages`, que guarda solo el resultado compilado. El código está en `main`.

```bash
SITE_URL=https://ikercordova.github.io BASE_PATH=/MAR-PILATES npm run build
```

El contenido de `dist/` es lo que va en la rama `gh-pages`.

Con dominio propio, o en Cloudflare Pages, Netlify o Vercel, no hace falta `BASE_PATH`:

```bash
SITE_URL=https://tu-dominio.mx npm run build
```

## Cómo está hecho

- **Entrada** (`src/scripts/entrada.ts`): extruye en 3D el trazo SVG del logo y abre su punto hasta el arco de la portada. Dura unos 4 s; se salta con el botón, un toque, scroll o una tecla. No aparece con movimiento reducido, sin JavaScript, en enlaces directos (`#reservar`) ni al volver con "atrás".
- **Pantallas** (`.diapo` > `.lamina`): cada sección queda fija y la siguiente sube encima.
- **Relieve de las fotos** (`src/scripts/relieve.ts`): la foto real más un mapa de profundidad en `src/assets/profundidad/`. Los mapas se generaron aparte con Depth Anything V2 Small (licencia Apache 2.0). Si cambias una de esas fotos, hay que generar su mapa de nuevo o quitarle `data-relieve` / `data-prof`.
- Sin tarjeta gráfica el sitio usa las fotos normales y un logo plano. `?3d` en la dirección fuerza el 3D para probar.

`npm audit` marca 5 avisos (css-what y domutils, a través de svgo, que usa Astro). Son herramientas de compilación: nada de eso llega a quien visita. La corrección forzada bajaría la versión de Astro, por eso no se aplicó.
