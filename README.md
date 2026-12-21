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
- Vitest para tests unitarios en Node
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

| Script              | Descripción                                    |
| ------------------- | ---------------------------------------------- |
| `pnpm dev`          | Inicia el servidor de desarrollo               |
| `pnpm build`        | Verifica tipos y genera el build de producción |
| `pnpm preview`      | Sirve el build de producción localmente        |
| `pnpm check`        | Verifica tipos con `tsc -b`                    |
| `pnpm lint`         | Ejecuta ESLint                                 |
| `pnpm lint:fix`     | Ejecuta ESLint y corrige lo auto-corregible    |
| `pnpm format`       | Formatea con Prettier                          |
| `pnpm format:check` | Verifica el formato sin modificar archivos     |
| `pnpm test`         | Ejecuta los tests unitarios con Vitest         |
| `pnpm test:watch`   | Ejecuta Vitest en modo observación             |
| `pnpm commitlint`   | Valida mensajes de commit                      |

## Estructura

```text
src/
  assets/       Logo SVG y fuente Electrolize auto-hospedada (OFL)
  components/   Componentes reutilizables (Button, CustomLink, Profile, ThemeToggle)
  hooks/        Hooks de estado y datos (theme, productos, categorías)
  layouts/      Secciones de la interfaz (navbar, hero, búsqueda, categorías, productos)
  lib/          Esquemas Zod, formateadores, búsqueda, carrito, debounce y utilidades
                (fixtures reales de FakeStore en lib/__fixtures__/)
  page/         Páginas de la aplicación
  services/     Cliente HTTP de la API y errores tipados
  styles/       Tokens de diseño y estilos globales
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
  cancelación al desmontar y una función `retry`.
- **Helpers puros:** formato de precio en USD, rating y categorías en español;
  búsqueda normalizada sin acentos; filtro por categoría; totales de carrito
  calculados en centavos; y `debounce` cancelable.
- **Tests:** Vitest en entorno Node cubre esquemas, errores, cliente HTTP (cache,
  deduplicación, reintentos, timeout y cancelación), helpers, búsqueda y debounce,
  usando fixtures con respuestas reales de FakeStore API.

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
- **Accesibilidad base:** foco visible global, `prefers-reduced-motion` respetado y
  objetivos táctiles de al menos 44 px.

## Calidad

- Conventional Commits validados con commitlint y Husky.
- Lint con ESLint (flat config) y `eslint-plugin-jsx-a11y`.
- Formato con Prettier y ordenamiento de clases de Tailwind.
- Tests unitarios de dominio con Vitest en entorno Node.
- Integración continua en GitHub Actions (check, lint, formato, tests y build).
