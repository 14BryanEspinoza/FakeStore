# FakeStore

Tienda virtual de práctica construida con React 19, Vite 7, TypeScript estricto y
Tailwind CSS v4. Consume el catálogo público de [FakeStore API](https://fakestoreapi.com/)
y simula el flujo completo de compra sin backend propio.

![Captura de la página de inicio de FakeStore](public/og-image.png)

## Demo

- Producción en Vercel: <https://fakestore-two-ashy.vercel.app/>
- Ejecución local: `pnpm install && pnpm dev`
- API de datos: <https://fakestoreapi.com/products>

> El deploy usa `vercel.json`: build `pnpm build`, salida `dist`, rewrites SPA para
> todas las rutas, caché inmutable para assets hasheados y headers de seguridad. La
> integración Git de Vercel publica `main` en producción y genera previews por PR.

## Stack

- React 19 + React Router 7
- Vite 7 + TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`)
- Tailwind CSS v4 con tokens de diseño en CSS
- Zod 4 para validación de datos y formularios en tiempo de ejecución
- Vitest + Testing Library + happy-dom (proyectos `unit` y `dom`)
- `axe-core`, Chromium headless/CDP y Lighthouse CI para calidad real
- pnpm 11

## Requisitos

- Node.js `^22.22.3 || ^24.16.0 || >=26.3.0` (ver `.nvmrc`; Node 24 recomendado)
- pnpm `11.21.0`
- Chrome/Chromium para `pnpm smoke` y `pnpm lighthouse` (`CHROME_PATH` opcional)

## Inicio rápido

```bash
pnpm install
pnpm dev
```

Para probar el build de producción:

```bash
pnpm build
pnpm preview
```

## Scripts

| Script               | Descripción                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| `pnpm dev`           | Inicia el servidor de desarrollo con HMR                                     |
| `pnpm build`         | Verifica tipos y genera el build de producción en `dist/`                    |
| `pnpm preview`       | Sirve el build de producción localmente                                      |
| `pnpm check`         | Verifica tipos con `tsc -b`                                                  |
| `pnpm lint`          | Ejecuta ESLint (flat config + `jsx-a11y`)                                    |
| `pnpm lint:fix`      | Ejecuta ESLint y corrige lo auto-corregible                                  |
| `pnpm format`        | Formatea con Prettier y ordena clases de Tailwind                            |
| `pnpm format:check`  | Verifica el formato sin modificar archivos                                   |
| `pnpm test`          | Ejecuta los tests con Vitest                                                 |
| `pnpm test:coverage` | Ejecuta los tests y exige los umbrales de cobertura                          |
| `pnpm test:watch`    | Ejecuta Vitest en modo observación                                           |
| `pnpm smoke`         | Smoke E2E offline por CDP sobre `vite preview` (requiere `pnpm build`)       |
| `pnpm lighthouse`    | Lighthouse CI con presupuestos (requiere build con `VITE_API_BASE_URL=/api`) |
| `pnpm commitlint`    | Valida mensajes de commit (Conventional Commits)                             |

### Smoke E2E offline

`pnpm smoke` levanta `vite preview`, lanza Chromium headless por CDP e intercepta
`https://fakestoreapi.com/*` con fixtures locales; no consume red ni cuota. Recorre
catálogo, búsqueda, filtros, detalle, carrito y checkout simulado, perfil, contacto,
404, overflow horizontal en 320/375/768/1024/1440 px, tema persistente y reduced
motion. En cada estado ejecuta `axe-core` (WCAG A/AA), inspecciona el árbol AX, valida
headings y landmarks, y falla ante errores de consola, excepciones, respuestas HTTP
≥ 400 o requests externos inesperados. El reporte queda en `.smoke/report.json`.

```bash
pnpm build
pnpm smoke
```

### Lighthouse CI

Para que Lighthouse mida el build sin depender de la red, compila la app apuntando a
`/api` y deja que `scripts/lighthouse-server.mjs` sirva `dist/` con fallback SPA, el
mock de la API y las imágenes:

```bash
VITE_API_BASE_URL=/api pnpm build
pnpm lighthouse
```

`lighthouserc.cjs` audita `/` y `/products/1` (2 runs por URL) con presupuestos de
accesibilidad 100, SEO 100, best practices ≥ 95, `errors-in-console` en 0, CLS ≤ 0.1,
scripts ≤ 400 000 B y total ≤ 480 000 B. Los reportes quedan en `.lighthouse/`.

## Alcance y límites

**Incluido:**

- Catálogo desde FakeStore API con estados de carga, error, reintento y vacío.
- Búsqueda con debounce y filtro por categoría sincronizados con la URL.
- Detalle de producto con validación de ids inválidos o inexistentes.
- Carrito persistente con cantidades (1–99), totales en centavos, drawer accesible y
  checkout simulado sin cobro real.
- Perfil editable y formulario de contacto con validación Zod y persistencia local.
- Tema claro/oscuro persistente, reset de estilos y `prefers-reduced-motion`.
- Tests unitarios/de componentes, cobertura, smoke E2E, Lighthouse y CI.

**Fuera de alcance (por ser una demo):**

- No hay backend, autenticación ni cuentas reales.
- No hay pasarela de pago ni creación de pedidos; el checkout solo vacía el carrito y
  muestra una confirmación simulada.
- El formulario de contacto no envía datos a ningún servidor.
- Carrito y perfil viven en `localStorage`; no se sincronizan entre dispositivos.
- La disponibilidad del catálogo depende de `fakestoreapi.com`; el smoke y Lighthouse
  usan fixtures locales para ser deterministas y offline.
- No se ejecutó una pasada manual con lector de pantalla real (NVDA/VoiceOver); la
  accesibilidad se verificó con `axe-core`, árbol AX de Chromium, teclado y tests de
  componentes.

## Características

### Catálogo, búsqueda y filtros

- Rutas: `/` (inicio + catálogo), `/products` (listado), `/products/:id` (detalle),
  `/contact` (contacto) y `*` (404).
- Búsqueda normalizada sin acentos, con `debounce` de 300 ms y sincronización con `?q=`.
- Filtros por categoría con `aria-pressed` y sincronización con `?category=`; ambos
  filtros se combinan y se limpian sin recargar.
- Cards con imagen `loading="lazy"`, dimensiones explícitas, categoría traducida,
  rating, precio formateado y acciones reales.
- Detalle con descripción completa, imagen `fetchPriority="high"`, estado 404 para ids
  inválidos/inexistentes y reintento ante errores de red.

### Carrito y compra simulada

- `CartProvider` + reducer puro: `addItem`, `incrementItem`, `decrementItem`,
  `removeItem`, `clearCart`, `checkout`, `buyNow`, `openCart` y `closeCart`.
- Persistencia en `localStorage` (`fakestore:cart`) validada con Zod y tolerante a datos
  corruptos o storage no disponible.
- Drawer con `role="dialog"`, `aria-modal`, foco atrapado, Escape/backdrop,
  restauración de foco, anuncios `aria-live` y etapas “Tu carrito”, “Confirmar compra”
  y “Compra confirmada”.
- “Comprar ahora” agrega el producto y abre el carrito; “Finalizar compra” confirma el
  resumen y vacía carrito y storage.

### Perfil y contacto

- Perfil editable con nombre, email, ubicación y teléfono (`profileSchema`), errores por
  campo (`aria-invalid`, `aria-describedby`), resumen `role="alert"`, confirmación
  `role="status"`, iniciales derivadas del nombre y persistencia en
  `fakestore:profile`.
- Contacto con nombre, correo y mensaje (mínimo 10 caracteres) validados con Zod en
  cliente, errores asociados, confirmación de éxito y reset del formulario.

### Tema y sistema de diseño

- Tokens en `src/styles/style.css` (`background`, `surface`, `foreground`, `muted`,
  `border`, `accent`, `danger`, `focus`, radios y sombras) con paleta de marca
  `brand-50` a `brand-950`.
- Tema claro por defecto; `ThemeToggle` alterna claro/oscuro con `data-theme`,
  `color-scheme` y persistencia en `fakestore:theme`; un script mínimo en `index.html`
  aplica el tema guardado antes del primer pintado.
- Tipografía: `Electrolize` local (WOFF2 de 16.68 kB, licencia SIL OFL 1.1) para
  títulos y pila del sistema para el cuerpo; sin solicitudes a Google Fonts.

## Accesibilidad

- Landmarks (`header`, `nav`, `main`, `footer`), enlace “Saltar al contenido
  principal”, jerarquía de headings sin saltos, `lang="es"` global y `lang="en"` en
  títulos/descripciones de producto.
- Navegación completa por teclado: menú móvil, búsqueda, filtros, cards, carrito,
  perfil y contacto; foco visible global y restauración de foco en diálogos.
- Contraste AA verificado en ambos temas (texto ≥ 5.67:1 en claro y ≥ 7.24:1 en
  oscuro; controles/foco ≥ 3.01:1 en claro y ≥ 3.33:1 en oscuro).
- Objetivos táctiles de al menos 44 px, estados hover/active/disabled y
  `prefers-reduced-motion` con transiciones/animaciones en 0.01 ms y `scroll-behavior:
auto`.
- `axe-core` (WCAG A/AA) y árbol AX integrados al smoke; los únicos casos `incomplete`
  son el gradiente del hero (verificados manualmente, ≥ 10.29:1).

## Arquitectura y estructura

```text
src/
  assets/       Logo SVG y fuente Electrolize auto-hospedada (OFL)
  components/   Button, CustomLink, ProductCard, CartDrawer, Profile, ScrollManager,
                SkipLink, ThemeToggle y estilos de botón
  context/      CartProvider y reducer puro del carrito
  hooks/        useAsyncData, useTheme, useCatalogFilters, useProducts, useProduct,
                useCategories, useCart, useProfile, useDialog
  layouts/      Navbar, Header, Footer, Catalog, Search, Category y Products
  lib/          Esquemas Zod, formateadores, búsqueda, filtros URL, contacto, carrito,
                perfil, storage, debounce, tema y fixtures reales en __fixtures__/
  page/         HomePage, ProductsPage, ProductDetailPage, ContactPage y NotFoundPage
  services/     Cliente HTTP con cache, deduplicación, timeout, reintentos y errores
                tipados (ApiError)
  styles/       Tokens de diseño y estilos globales
  test/         Helpers (render con router, API mockeada, storage en memoria)
scripts/
  smoke.mjs             Smoke E2E offline por CDP
  lighthouse-server.mjs Server estático + mock de API para Lighthouse
public/                 Favicon, OG image y robots.txt
docs/                   Captura de pantalla para documentación
```

**Flujo de datos:** las páginas consumen hooks (`useProducts`, `useProduct`,
`useCategories`) sobre `useAsyncData`; el cliente HTTP valida respuestas con Zod,
cachea en memoria, deduplica solicitudes concurrentes, aplica `AbortController`,
timeout de 10 s y un reintento acotado para errores de red y `408/425/429/5xx`. Los
errores se clasifican con `ApiError` (`network`, `http`, `invalid-response`,
`aborted`, `not-found`). Carrito y perfil se hidratan desde `localStorage` con
validación Zod y degradación segura.

## Decisiones de diseño

- **React 19 + Vite 7 + TypeScript estricto:** build rápido, tipos verificados con
  `tsc -b` y sin `any`.
- **Zod en los bordes:** toda respuesta de la API y todo dato persistido en
  `localStorage` se validan antes de entrar al estado de la aplicación.
- **Dominio puro y testeable:** reducer de carrito, búsqueda, filtros, cálculo de
  totales en centavos, validación de perfil/contacto y storage separados de React.
- **Accesibilidad como requisito:** HTML semántico, diálogos con foco atrapado,
  contraste AA y `prefers-reduced-motion`; el smoke audita `axe-core` y el árbol AX
  en cada estado.
- **Sin code splitting por ahora:** el bundle único queda en 367 kB (112 kB gzip) de
  JS y cumple el presupuesto; el peso está dominado por React, router y Zod.
- **Pruebas deterministas:** el smoke y Lighthouse usan los mismos fixtures locales de
  FakeStore API; `VITE_API_BASE_URL` permite apuntar la app a `/api` solo para la
  auditoría offline.
- **Deploy en Vercel:** <https://fakestore-two-ashy.vercel.app/>. `vercel.json` define
  build, salida `dist`, rewrites SPA, cache inmutable de assets hasheados y headers de
  seguridad; producción y previews se delegan a la integración Git de Vercel sin
  secretos en Actions.

## Calidad y CI/CD

- **Tests y cobertura:** Vitest con proyectos `unit` (Node) y `dom` (happy-dom +
  Testing Library + jest-dom); 26 archivos / 117 tests. Umbrales de cobertura sobre
  `src/`: 90 % líneas, sentencias y funciones; 85 % ramas (resultado local: 96.19 %
  statements, 94.52 % branches, 96.94 % functions, 97.05 % lines).
- **Smoke:** 11 escenarios / 345 aserciones; 31 ejecuciones de `axe-core`, 18 estados
  de árbol AX, 26 checks responsive, 0 errores de runtime.
- **Lighthouse local:** `/` performance 96, accesibilidad 100, best practices 100, SEO
  100, CLS 0; `/products/1` performance 91, accesibilidad 100, best practices 100, SEO
  100, CLS 0; todas las aserciones en verde.
- **GitHub Actions** (`.github/workflows/ci.yml`) en push a `main`/`develop` y PRs:
  - `validate`: check de tipos, lint, formato, tests con cobertura, commitlint en PRs,
    build, smoke y artefacto `.smoke/report.json`.
  - `lighthouse`: build con `VITE_API_BASE_URL=/api`, Lighthouse CI y artefacto
    `.lighthouse/` (siempre se publica, incluso si falla una aserción).
  - Caché de pnpm y Node según `.nvmrc`.
- **Git:** Conventional Commits con commitlint + Husky, ramas `feat/*` desde
  `develop`, merge `--no-ff` a `develop`, `main` protegida y PR final
  `develop → main`.

## Créditos

- Datos e imágenes del catálogo: [FakeStore API](https://fakestoreapi.com/).
- Librerías: React, React Router, Vite, Tailwind CSS, Zod, react-icons (Lucide) y
  Vitest/Testing Library.
- Tipografía [Electrolize](https://fonts.google.com/specimen/Electrolize), SIL Open
  Font License 1.1.
- Iconografía y sistema de diseño propios.

## Licencia

MIT © Bryan Espinoza.
