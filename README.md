# FakeStore

Tienda virtual de práctica construida con React 19, Vite, TypeScript y Tailwind CSS v4.

> Estado: proyecto en modernización por fases. El catálogo consume la API pública de
> [FakeStore API](https://fakestoreapi.com/) y la documentación completa se publicará al
> finalizar las fases de producto.

## Stack

- React 19 + React Router 7
- Vite 7 + TypeScript (strict)
- Tailwind CSS v4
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
| `pnpm commitlint`   | Valida mensajes de commit                      |

## Estructura

```text
src/
  components/   Componentes reutilizables
  layouts/      Secciones de la interfaz (navbar, búsqueda, categorías, productos)
  page/         Páginas de la aplicación
  services/     Cliente de la API
  styles/       Estilos globales y Tailwind
```

## Calidad

- Conventional Commits validados con commitlint y Husky.
- Lint con ESLint (flat config) y `eslint-plugin-jsx-a11y`.
- Formato con Prettier y ordenamiento de clases de Tailwind.
- Integración continua en GitHub Actions.
