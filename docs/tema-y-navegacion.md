# Tema y navegación

Los colores, fuentes y componentes base están en `docs/sistema-de-diseno.md`. Las pantallas que todavía no se rehicieron usan los nombres anteriores (`brand`, `brand-ink`, `accent`, `canvas`, `ink`), que apuntan a la paleta nueva.

Inicio y bienvenida usan el fondo y texto del tema; la imagen decorativa y la sesión rápida también tienen variantes claras. En una instalación sin preferencia guardada, MentIA sigue el tema del sistema. Una selección anterior se conserva. El botón de cambio de tema alterna según el tema efectivo, incluso al usar Sistema.

El encabezado común no contiene botón Volver. Cada cambio de pantalla genera una entrada en el historial del navegador, por lo que el botón Atrás o el gesto del celular vuelve entre pantallas. Durante un ejercicio, Atrás solicita la confirmación de salida y detiene el cronómetro. Volver a una entrada de un juego ya cerrado abre la preparación en vez de reiniciar esa partida. El botón de cierre del ejercicio permanece disponible.

Esta navegación corresponde a la app web. Un contenedor nativo futuro deberá delegar su acción Atrás al historial de la WebView.

## Direcciones

Cada pantalla tiene su dirección (`src/context/routes.ts`): `/inicio`, `/entrenar`, `/juegos`, `/progreso`, `/progreso/historial`, `/progreso/logros`, `/perfil`, `/registro`, `/ingreso`, `/recuperar`, `/preferencias`, `/evaluacion`, `/resultado` y `/panel`. Se puede abrir una pantalla desde un enlace o recargar sin volver al principio: si hay sesión guardada, se restaura y se queda en esa pantalla. Las públicas (bienvenida, ingreso, registro) y el resultado de una sesión llevan al inicio. Un juego no se reabre desde la dirección: se vuelve a Entrenar, que retoma la sesión abierta si la hay. `/admin` sigue siendo el panel de métricas de uso, aparte.

## Estructura

El fondo azul con luces difusas está detrás de toda la app. El encabezado deja ver el fondo: marca a la izquierda y, a la derecha, racha, nivel y botones redondos de tema, panel admin y perfil; en celulares la marca queda solo con el logo. El menú principal es una barra de vidrio flotante abajo con Entrenar como botón central cobalto y, desde 1100 px, una columna lateral con Entrenar primero.
