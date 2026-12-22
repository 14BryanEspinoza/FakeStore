# FakeStore

Tienda virtual de práctica construida con React 19, Vite, TypeScript y Tailwind CSS v4.

> Estado: proyecto en modernización por fases. El catálogo consume la API pública de
> [FakeStore API](https://fakestoreapi.com/) y la documentación completa se publicará al
> finalizar las fases de producto.

## Stack

- React 19 + React Router 7
- Vite 7 + TypeScript (strict)
- Tailwind CSS v4 con tokens de diseño
- Zod 4 para validación en tiempo de ejecución
- Vitest + Testing Library (unitarios en Node y componentes en happy-dom)
- pnpm

## Requisitos

- Node.js `^22.22.3 || ^24.16.0 || >=26.3.0` (ver `.nvmrc`)
- pnpm `11.21.0`

## Inicio rápido

```bash
pnpm install
pnpm dev
```

## Scripts

| Script               | Descripción                                         |
| -------------------- | --------------------------------------------------- |
| `pnpm dev`           | Inicia el servidor de desarrollo                    |
| `pnpm build`         | Verifica tipos y genera el build de producción      |
| `pnpm preview`       | Sirve el build de producción localmente             |
| `pnpm check`         | Verifica tipos con `tsc -b`                         |
| `pnpm lint`          | Ejecuta ESLint                                      |
| `pnpm lint:fix`      | Ejecuta ESLint y corrige lo auto-corregible         |
| `pnpm format`        | Formatea con Prettier                               |
| `pnpm format:check`  | Verifica el formato sin modificar archivos          |
| `pnpm test`          | Ejecuta los tests unitarios con Vitest              |
| `pnpm test:coverage` | Ejecuta los tests y exige los umbrales de cobertura |
| `pnpm test:watch`    | Ejecuta Vitest en modo observación                  |
| `pnpm smoke`         | Smoke E2E offline por CDP sobre `vite preview`      |
| `pnpm lighthouse`    | Lighthouse CI con presupuestos de calidad           |
| `pnpm commitlint`    | Valida mensajes de commit                           |

> `pnpm smoke` requiere un build previo (`pnpm build`) y un Chrome/Chromium local
> (`CHROME_PATH` o una instalación estándar). El smoke intercepta la API de FakeStore
> con los fixtures locales, por lo que no consume red ni cuota.
>
> `pnpm lighthouse` sirve el build con un mock local de la API; para eso el build debe
> generarse con la API apuntando al mismo origen:
>
> ```bash
> VITE_API_BASE_URL=/api pnpm build
> pnpm lighthouse
> ```

## Estructura

```text
src/
  assets/       Logo SVG y fuente Electrolize auto-hospedada (OFL)
  components/   Componentes reutilizables (Button, CustomLink, ProductCard, CartDrawer,
                Profile, ScrollManager, ThemeToggle)
  context/      Estado compartido del carrito (CartProvider, cartReducer y contexto)
  hooks/        Hooks de estado y datos (theme, filtros, productos, categorías, carrito,
                perfil, diálogo)
  layouts/      Secciones de la interfaz (navbar, hero, búsqueda, categorías, catálogo)
  lib/          Esquemas Zod, formateadores, búsqueda, filtros de URL, contacto,
                carrito, perfil, persistencia (storage, cartStorage, profileStorage),
                debounce y utilidades (fixtures reales en lib/__fixtures__/)
  page/         Páginas de la aplicación (inicio, productos, detalle, contacto, 404)
  services/     Cliente HTTP de la API y errores tipados
  styles/       Tokens de diseño y estilos globales
  test/         Helpers de tests (render con router, API mockeada con fixtures)
```

## Datos y dominio

- **Esquemas Zod:** `productSchema`, `productsSchema`, `categoriesSchema` y
  `cartItemSchema` en `src/lib/schemas.ts`; los tipos `Product`, `Category` y
  `CartItem` se derivan con `z.infer`.
- **Cliente HTTP:** `src/services/api.ts` expone `createApiClient` y las funciones
  `fetchProducts`, `fetchCategories`, `fetchProduct` y `fetchProductsByCategory`
  contra `https://fakestoreapi.com`.
- **Errores tipados:** `ApiError` clasifica `network`, `http`, `invalid-response`,
  `aborted` y `not-found` con mensajes en español neutral. Una respuesta vacía en el
  detalle de producto o un `404` se resuelven como `not-found`; una respuesta con
  forma inválida se resuelve como `invalid-response`.
- **Resiliencia:** cada solicitud usa `AbortController`, timeout de 10 s y un
  reintento acotado con espera para errores de red y respuestas `408`, `425`, `429`
  o `5xx`. Las respuestas exitosas se cachean en memoria por recurso y las
  solicitudes concurrentes al mismo recurso se deduplican.
- **Hooks:** `useProducts`, `useProduct(id)` y `useCategories` derivan de
  `useAsyncData` y exponen los estados `idle`, `loading`, `success` y `error`, con
  cancelación al desmontar y una función `retry`; `useCart` y `useProfile` consumen el
  estado persistido y `useDialog` gestiona foco, Escape y scroll de modales.
- **Helpers puros:** formato de precio en USD, rating y categorías en español;
  búsqueda normalizada sin acentos; filtro por categoría; carrito (`addProductToCart`,
  `setCartItemQuantity`, `removeProductFromCart`, `getCartItemCount`,
  `getCartTotal`) con cantidades acotadas entre 1 y 99 y totales calculados en
  centavos; perfil (`profileSchema`, `validateProfile`, `DEFAULT_PROFILE`,
  `getProfileInitials`); persistencia tolerante a storage corrupto o no disponible; y
  `debounce` cancelable.
- **Tests:** Vitest con dos proyectos: `unit` en Node cubre esquemas, errores,
  cliente HTTP (cache, deduplicación, reintentos, timeout y cancelación), filtros de
  URL, contacto, helpers, búsqueda, carrito (reducer y storage), perfil (validación y
  storage) y debounce; `dom` con `happy-dom`, Testing Library y `jest-dom` cubre
  catálogo, navegación, detalle, drawer de carrito con checkout simulado, perfil,
  contacto, tema y componentes críticos, con `fetch` mockeado desde fixtures reales
  de FakeStore API.
- **Cobertura:** `pnpm test:coverage` usa `@vitest/coverage-v8` y falla si no se
  alcanzan los umbrales configurados (90 % en líneas, sentencias y funciones; 85 % en
  ramas) sobre `src/`.

## Catálogo, carrito, perfil y contacto

- **Rutas:** `/` (inicio y catálogo), `/products` (listado), `/products/:id`
  (detalle), `/contact` (contacto) y `*` (404). La navegación usa `NavLink` con estado
  activo y `ScrollManager` restaura el scroll al cambiar de ruta o al navegar a un
  ancla (`#search`, `#products`).
- **Búsqueda y filtros en URL:** el buscador aplica `debounce` de 300 ms y guarda `?q=`;
  las categorías guardan `?category=` y exponen `aria-pressed`; ambos filtros se
  combinan y se limpian sin recargar. El input se sincroniza con la URL (atrás/adelante
  y enlaces directos).
- **Estados del catálogo:** skeletons de carga, mensaje vacío “No encontramos
  productos” con limpieza de filtros, error con reintento y contador anunciado con
  `aria-live`. La cancelación con `AbortController` y el estado derivado evitan
  parpadeos bajo `StrictMode`.
- **Cards y detalle:** cards responsive con imagen `loading="lazy"` de dimensiones
  explícitas, categoría traducida, rating, precio formateado y acciones reales (ver
  detalle y agregar al carrito). El detalle muestra descripción completa, precio,
  rating, imagen y un estado 404 para ids inválidos o inexistentes.
- **Carrito:** `CartProvider` mantiene `items`, `itemCount`, `total`, `isOpen` y las
  acciones `addItem`, `incrementItem`, `decrementItem`, `removeItem`, `clearCart`,
  `checkout`, `buyNow`, `openCart` y `closeCart`, respaldadas por el reducer puro de
  `src/context/cartReducer.ts`. Las cantidades se limitan entre 1 y 99, el total se
  calcula en centavos y cada cambio se anuncia por `aria-live`. “Agregar al carrito”
  suma y anuncia; “Comprar ahora” suma y abre el drawer. El contador del icono es un
  botón accesible (`Carrito: N producto(s)`) que abre el carrito.
- **Drawer y compra simulada:** `CartDrawer` se monta en un portal con
  `role="dialog"`, `aria-modal`, foco atrapado, cierre con Escape/backdrop,
  restauración de foco y bloqueo de scroll (`useDialog`). Permite ajustar cantidades,
  quitar líneas, vaciar, revisar el resumen y confirmar una compra simulada sin cobro
  real; al confirmar se vacían carrito y storage y se muestra el resumen. Vacío
  muestra “Tu carrito está vacío” con enlace al catálogo.
- **Persistencia local:** carrito en `localStorage` bajo `fakestore:cart` y perfil
  bajo `fakestore:profile`, validados con Zod al leer (`cartStorage`,
  `profileStorage`). Datos corruptos, formas inválidas o storage no disponible
  degradan a carrito vacío o perfil por defecto; los cambios se sincronizan entre
  pestañas con el evento `storage`.
- **Perfil editable:** `Profile` usa `useProfile` (nombre, email, ubicación y
  teléfono) con `profileSchema`/`validateProfile`, modal accesible (`role="dialog"`,
  `aria-modal`, Escape/backdrop, focus trap y foco inicial en el primer campo),
  errores por campo (`aria-invalid`, `aria-describedby`), resumen `role="alert"`,
  confirmación `role="status"`, iniciales derivadas del nombre y persistencia local.
- **Contacto:** formulario con nombre, correo y mensaje validados con Zod en cliente,
  errores asociados por campo (`aria-invalid`, `aria-describedby`), resumen de errores
  y confirmación de éxito; esta demo no envía datos a un servidor.

## Sistema de diseño

Los tokens viven en `src/styles/style.css` dentro de `@theme`, `@theme inline` y
`:root`.

- **Superficies y texto:** `background`, `surface`, `surface-muted`, `foreground`,
  `muted`, `border`, `border-strong`.
- **Marca y estado:** paleta `brand-50` a `brand-950`; tokens semánticos `accent`,
  `accent-hover`, `accent-foreground`, `accent-subtle`, `accent-text`, `danger`,
  `overlay` y `focus`.
- **Radios y sombras:** `rounded-card`, `rounded-field`, `shadow-card`,
  `shadow-header`.
- **Tipografía:** `font-sans` usa la pila del sistema y `font-display` usa
  `Electrolize` (WOFF2 local de 17 KB, licencia SIL OFL 1.1 en
  `src/assets/fonts/Electrolize-OFL.txt`). Sin solicitudes a Google Fonts.
- **Tema:** claro por defecto. `ThemeToggle` alterna claro/oscuro, lo aplica con
  `data-theme` en `<html>`, declara `color-scheme` y lo persiste en
  `localStorage` bajo la clave `fakestore:theme`. Un script mínimo en `index.html`
  aplica el tema guardado antes del primer pintado. Los pares de color principales
  cumplen contraste WCAG AA (4.5:1 para texto y 3:1 para controles y foco) en ambos
  temas.
- **Assets locales:** logo SVG, `public/favicon.svg` y `favicon.ico` de 32×32
  (~1.2 KB); el hero se resuelve con gradientes y patrón CSS, sin imágenes remotas.
- **Accesibilidad:** landmarks (`header`, `nav`, `main`, `footer`), enlace «Saltar al
  contenido principal», jerarquía de headings coherente, foco visible global, estados
  hover/active/disabled, `prefers-reduced-motion` respetado, objetivos táctiles de al
  menos 44 px y diálogos con foco atrapado, cierre con Escape y restauración de foco.
  El smoke con Chromium headless verifica `axe-core` (WCAG A/AA) y el árbol AX.

## Calidad

- Conventional Commits validados con commitlint y Husky.
- Lint con ESLint (flat config) y `eslint-plugin-jsx-a11y`.
- Formato con Prettier y ordenamiento de clases de Tailwind.
- Tests de dominio con Vitest en Node y de componentes con Testing Library en
  happy-dom; cobertura mínima exigida en `test:coverage`.
- **Smoke E2E offline:** `scripts/smoke.mjs` levanta `vite preview`, lanza Chromium
  headless por CDP e intercepta la API con fixtures locales. Cubre catálogo,
  búsqueda, filtros, detalle, carrito y checkout simulado, perfil, contacto, 404,
  overflow horizontal en 5 viewports, tema y reduced motion; en cada estado ejecuta
  `axe-core` (WCAG A/AA), revisa el árbol AX, la estructura de headings/landmarks y
  falla ante errores de consola, excepciones, respuestas HTTP ≥ 400 o requests
  externos inesperados. Deja el reporte en `.smoke/report.json`.
- **Rendimiento:** `scripts/lighthouse-server.mjs` sirve el build con fallback SPA y
  un mock local de la API e imágenes; `lighthouserc.cjs` audita `/` y `/products/1`
  con Lighthouse CI y presupuestos de accesibilidad (100), SEO (100), best practices
  (≥ 95), CLS (≤ 0.1) y peso de scripts/total. Los reportes quedan en `.lighthouse/`.
- **Integración continua:** GitHub Actions ejecuta `validate` (check, lint, formato,
  tests con cobertura, commitlint en PRs, build y smoke) y `lighthouse` en push a
  `main`/`develop` y pull requests, con caché de pnpm y artefactos de reporte.
