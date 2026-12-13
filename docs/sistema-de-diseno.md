# Sistema de diseño

Base visual de la app nueva, según la guía de diseño (dic 2026): azul noche con verde menta como único acento, paneles de vidrio esmerilado, Unbounded para títulos y Onest para el texto.

## Dónde está

- `src/styles/tokens.css`: paleta y roles. Los componentes usan roles (`--surface-canvas`, `--text-secondary`, `--action`, etc.), nunca hex sueltos.
- `src/styles/components.css`: estilos de los componentes base (clases `ui-*`).
- `src/ui/`: componentes React: `Button`, `Panel`, `Chip`, `ProgressBar`, `Tabs`, `TextField`, `Title`, `AppBackground`.
- `src/brand.ts`: nombre de la app en un solo lugar (la marca va a cambiar).
- Las fuentes se sirven desde el propio build con `@fontsource-variable` (no dependen de Google Fonts).

## Revisar los componentes

```sh
npm run dev
```

Abrir http://localhost:3000/design.html. Tiene selectores para comparar la paleta azul noche con la variante azul marino, y el tema oscuro con el claro. Esta página no entra en el build de producción.

## Paletas y temas

- Paleta principal: azul noche (`#161E31`) con menta (`#7FD3AE`).
- Variante azul marino: `data-palette="marino"` en `<html>`. Cambia solo los azules; claros y verde quedan iguales.
- Tema claro: se mantiene como opción junto al oscuro y se diseña a la par en cada pantalla. Usa los mismos roles, con contraste AA sobre fondo claro.

## Reglas de uso

- Un solo acento: el menta marca lo que se toca o se logra (botón principal, racha, aciertos). No decora.
- Un botón principal por bloque. El resto, secundario o de texto.
- Texto en `--text-primary` o `--text-secondary`; sobre el menta, `--text-on-accent`.
- Para texto o íconos en acento usar `--action-text`, que en el tema claro se oscurece para mantener contraste.
- Barras de progreso: `default` en sea foam, `strong` en menta para lo que cuesta más, `xp` con el único degradé.
- Títulos con mayúsculas y minúsculas normales, sin etiquetas en mayúsculas sostenidas.

## Transición

Las pantallas actuales todavía usan los nombres anteriores (`brand`, `accent`, `canvas`, `ink`). Al final de `src/index.css` hay un puente que los apunta a los roles nuevos, así toda la app ya toma la paleta y las fuentes. Ese puente se borra cuando la última pantalla pase a usar `src/ui`.
