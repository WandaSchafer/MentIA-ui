# Sistema de diseño

Base visual de la app nueva, tomada de las referencias elegidas por Wanda (dic 2026): pantallas azules con vidrio esmerilado, tarjetas cobalto con números grandes, botones e íconos en círculos y esquinas muy redondeadas. El menta queda solo para logros, aciertos, racha y la mascota.

## Referencias

| Pin | Qué se toma | Dónde |
| --- | --- | --- |
| Meditación (grafito con manchas de color) | Título grande con palabra resaltada, dos botones píldora, chips de filtro, plan del día en checklist, filas con play | Inicio |
| Ciclismo (azul hielo) | Botones redondos, tarjeta azul con número gigante, tarea diaria con porcentaje, selector de números en rueda | Inicio, Preferencias, Resultado |
| Banco (azul con hoja marino) | Carrusel de tarjetas, acciones en círculos, hoja marino con lista, gráfico de onda con selector de período | Progreso |
| Fitness (azul oscuro con imagen) | Paneles de vidrio sobre imagen, anillo de progreso, medidor, ingreso en tarjeta de vidrio con flecha | Bienvenida, ingreso, sesión |
| LingGuang (azul claro y oscuro, objetos 3D de vidrio) | Listas de ajustes con flecha en círculo, botón central destacado en el menú | Perfil, menú |

## Dónde está

- `src/styles/tokens.css`: paleta y roles. Los componentes usan roles (`--surface-canvas`, `--text-secondary`, `--action`, `--success`, etc.), nunca hex sueltos.
- `src/styles/components.css`: estilos de los componentes base (clases `ui-*`).
- `src/styles/shell.css`: encabezado, menú y secciones de la estructura de la app.
- `src/ui/`: `Button`, `IconButton`, `Panel`, `Chip`, `ProgressBar`, `ProgressRing`, `Stat`, `ActionRow`, `Tabs`, `TextField`, `Title` y `AppBackground`.
- `src/brand.ts`: nombre de la app en un solo lugar (la marca va a cambiar).
- Fuente: Onest para todo, servida desde el build con `@fontsource-variable`.

## Revisar los componentes

```sh
npm run dev
```

Abrir http://localhost:3000/design.html. Tiene un ejemplo de composición tipo Inicio y el botón para pasar de oscuro a claro. Esta página no entra en el build de producción.

## Temas

- Oscuro: fondo marino con luces azules difusas.
- Claro: fondo hielo con vidrio blanco.
- Los dos se diseñan a la par en cada pantalla.

## Reglas de uso

- Cobalto (`--action`) para lo que se toca y lo destacado. Un botón principal por bloque.
- Menta (`--success`) solo para lo que se logra: aciertos, racha, logros, meta cumplida.
- Tarjeta destacada (`Panel tone="highlight"`) para el dato principal de la pantalla, con un número grande (`Stat`).
- Hoja (`Panel tone="inverse"`) para listas o datos que tienen que contrastar con el fondo.
- Para texto o íconos en acento usar `--action-text`, que se ajusta al tema para mantener contraste.
- En un título se puede resaltar una palabra con `<mark>`.
- Títulos con mayúsculas y minúsculas normales, sin etiquetas en mayúsculas sostenidas.

## Transición

Las pantallas actuales todavía usan los nombres anteriores (`brand`, `accent`, `canvas`, `ink`). En `src/index.css` hay un puente que los apunta a los roles nuevos. Ese puente se borra cuando la última pantalla pase a usar `src/ui`.

## Mascota

Minti, el pulpito, está en `src/mascot`. Es el mismo dibujo y el mismo motor de movimiento de la landing (`minti.js` + `minti-base.webp`), pasado a TypeScript y envuelto en el componente `<Mascot>`.

- Reacciones: `feliz` (festeja con salto y destellos), `saludar`, `triste`, `sorprendido`, `dormir`/`despertar` y `mirar(elemento)`. No tiene accesorios ni reacciones nuevas.
- Modos: `tranquilo` (por defecto en la app: parpadea, mira y se duerme, pero solo cambia de cara cuando se lo piden), `libre` (cambia de emoción sola, como en la landing) y `saludo`.
- Es decorativa (`aria-hidden`) y con "reducir movimiento" no salta ni se balancea.
- Dónde aparece por ahora: Inicio (saluda, o festeja si ya cumpliste la meta del día) y el resultado de la sesión (festeja si subiste de nivel, desbloqueaste un logro o acertaste al menos 6 de cada 10; si no, saluda; nunca se pone triste ahí).
- Los colores del pulpito son propios y no cambian con el tema; solo cambia su sombra.
