import type { ExerciseType, SessionItem } from "../services/api";

export interface DemoTile { text: string; selected?: boolean; color?: string }
export interface DemoFrame {
  title: string;
  caption: string;
  tiles: DemoTile[];
  grid?: boolean;
  action?: string;
}
export interface Tutorial { summary: string; frames: DemoFrame[] }
const tiles = (values: string[], selected: number[] = []): DemoTile[] => values.map((text, i) => ({ text, selected: selected.includes(i) }));

/** Ejemplos independientes: nunca usan el seed ni las respuestas de la actividad real. */
export function tutorialFor(item: Pick<SessionItem, "exerciseType" | "params">): Tutorial {
  const type = item.exerciseType;
  if (type === "N_BACK") {
    const value = Number(item.params.n ?? 1);
    const n = Number.isFinite(value) ? Math.max(1, Math.floor(value)) : 1;
    const previous = Array.from({ length: n }, (_, i) => String.fromCharCode(65 + (i % 24)));
    const comparison = n === 1 ? "el anterior" : `el de ${n} lugares atrás`;
    return {
      summary: `Compará cada símbolo con ${comparison}. Tocá «Coincide» solo si son iguales. Si son distintos, esperá sin tocar nada.`,
      frames: [
        ...previous.map((symbol, i): DemoFrame => ({ title: `Primero, memorizá · ${i + 1} de ${n}`, caption: "Aparecen de a uno. Todavía no hay suficientes símbolos para comparar.", tiles: tiles([symbol]) })),
        { title: "Ahora sí, compará", caption: `A coincide con ${comparison}: A. Tocá «Coincide». Los símbolos anteriores se muestran acá solo como ayuda.`, tiles: tiles([...previous, "A"], [0, n]), action: "Coincide ✓" },
        { title: "Si son distintos, esperá", caption: `Ahora aparece Z. No coincide con ${n === 1 ? "el anterior (A)" : `el de ${n} lugares atrás (${previous[1]})`}. No toques «Coincide»: esperá el siguiente.`, tiles: tiles([...previous, "A", "Z"]), action: "Esperá sin tocar" },
      ],
    };
  }
  if (type === "REVERSE_SEQUENCE" || type === "AUDITORY_SEQUENCE") {
    const reverse = type === "REVERSE_SEQUENCE";
    const answer = reverse ? ["★", "●", "◆"] : ["◆", "●", "★"];
    return {
      summary: reverse
        ? "Mirá los símbolos que aparecen de a uno. Cuando termine la secuencia, elegilos al revés: del último al primero. Después confirmá."
        : "En esta versión la secuencia es visual, sin audio. Mirá los símbolos de a uno y después elegilos en el mismo orden. Al terminar, confirmá.",
      frames: [
        ...["◆", "●", "★"].map((symbol, i): DemoFrame => ({ title: `Mirá el símbolo ${i + 1} de 3`, caption: "Recordá el orden. Durante esta parte todavía no respondés.", tiles: tiles([symbol]) })),
        ...answer.map((symbol, i): DemoFrame => ({
          title: `Tu turno · elegí ${symbol}`,
          caption: i === 2 ? `La respuesta queda ${answer.join(" → ")}. Ya completaste todos los lugares: confirmá. Podés usar «Deshacer» si te equivocás.` : reverse ? `Viste ◆, ●, ★. Respondé desde el último al primero. Ahora tocá ${symbol}.` : `Viste ◆, ●, ★. Respondé en el mismo orden. Ahora tocá ${symbol}.`,
          tiles: tiles(answer.map((value, index) => index <= i ? value : "·"), Array.from({ length: i + 1 }, (_, index) => index)),
          action: i === 2 ? "Confirmar respuesta" : `Toque en ${symbol}`,
        })),
      ],
    };
  }
  const tutorials: Record<Exclude<ExerciseType, "N_BACK" | "REVERSE_SEQUENCE" | "AUDITORY_SEQUENCE">, Tutorial> = {
    VISUAL_RECOGNITION: {
      summary: "Memorizá las imágenes. Después aparecerán mezcladas con otras: marcá solo las que viste antes y confirmá tu selección.",
      frames: [
        { title: "1. Memorizá", caption: "En este ejemplo, recordá la manzana y la bicicleta.", tiles: tiles(["🍎", "🚲"]) },
        { title: "2. Buscá las que viste", caption: "Ahora hay imágenes nuevas mezcladas con las anteriores.", tiles: tiles(["🚲", "🌻", "🍎", "⚽"]) },
        { title: "3. Marcá y confirmá", caption: "Seleccioná la bicicleta y la manzana. Dejá las otras sin marcar. Podés tocar otra vez una imagen para desmarcarla.", tiles: tiles(["🚲", "🌻", "🍎", "⚽"], [0, 2]), action: "Confirmar selección" },
      ],
    },
    SPATIAL_GRID: {
      summary: "Recordá qué casillas se encienden. Cuando se apaguen, marcá esas mismas posiciones y confirmá. El orden no importa.",
      frames: [
        { title: "1. Memorizá las posiciones", caption: "Se encienden tres casillas. Fijate dónde están.", tiles: tiles(Array(9).fill(""), [0, 4, 8]), grid: true },
        { title: "2. Las luces se apagan", caption: "Ahora te toca recordar las posiciones.", tiles: tiles(Array(9).fill("")), grid: true },
        { title: "3. Marcá las mismas casillas", caption: "En este ejemplo, elegí la esquina superior izquierda, el centro y la esquina inferior derecha. Después confirmá.", tiles: tiles(Array(9).fill(""), [0, 4, 8]), grid: true, action: "Confirmar" },
      ],
    },
    ODD_ONE_OUT: {
      summary: "Buscá el único elemento distinto y tocalo antes de que se termine el tiempo. Cada toque pasa a la siguiente ronda: no hace falta confirmar.",
      frames: [
        { title: "1. Buscá el distinto", caption: "Casi todos son círculos. Hay uno con otra forma.", tiles: tiles(["●", "●", "●", "◆", "●", "●"]) },
        { title: "2. Tocá el rombo", caption: "El rombo es el único diferente. Al tocarlo, respondés esta ronda.", tiles: tiles(["●", "●", "●", "◆", "●", "●"], [3]), action: "Toque en ◆ ✓" },
        { title: "3. Buscá otra vez", caption: "En la siguiente ronda cambia la ubicación. Volvé a buscar el distinto.", tiles: tiles(["●", "◆", "●", "●", "●", "●"], [1]) },
      ],
    },
    STROOP: {
      summary: "Elegí el color con el que está pintada la palabra. Ignorá lo que dice. Respondé antes de que se termine el tiempo: cada toque pasa a la siguiente palabra.",
      frames: [
        { title: "1. Mirá el color de la tinta", caption: "La palabra dice ROJO, pero está pintada de azul.", tiles: [{ text: "ROJO", color: "#2563eb" }] },
        { title: "2. Elegí «azul»", caption: "La respuesta es azul porque ese es el color de las letras.", tiles: [{ text: "ROJO", color: "#2563eb" }], action: "azul ✓" },
        { title: "3. Aplicá la misma regla", caption: "Ahora dice AZUL y la tinta es roja. Elegí «rojo».", tiles: [{ text: "AZUL", color: "#e53935" }], action: "rojo ✓" },
      ],
    },
  };
  return tutorials[type];
}

/**
 * Explicación paso a paso para el modo pausado (perfil supervisado o quien lo elija en su perfil):
 * frases cortas, una acción por paso y qué pasa si se equivoca.
 */
export function guidedStepsFor(item: Pick<SessionItem, "exerciseType" | "params">): string[] {
  const type = item.exerciseType;
  if (type === "N_BACK") {
    const value = Number(item.params.n ?? 1);
    const n = Number.isFinite(value) ? Math.max(1, Math.floor(value)) : 1;
    const back = n === 1 ? "el símbolo anterior" : `el símbolo de ${n} lugares atrás`;
    return [
      "Van a aparecer símbolos en la pantalla, de a uno por vez.",
      `Cada vez que aparece uno nuevo, comparalo con ${back}.`,
      "Si son iguales, tocá el botón «Coincide».",
      "Si son distintos, no toques nada. Esperá el siguiente.",
      "Equivocarse es parte de practicar. No pasa nada si te confundís.",
    ];
  }
  if (type === "REVERSE_SEQUENCE" || type === "AUDITORY_SEQUENCE") {
    const reverse = type === "REVERSE_SEQUENCE";
    return [
      "Van a aparecer algunos símbolos, de a uno por vez. Solo miralos y recordá el orden.",
      "Mientras aparecen no hace falta tocar nada.",
      reverse
        ? "Cuando terminen, tocá los mismos símbolos pero al revés: empezá por el último que viste."
        : "Cuando terminen, tocá los mismos símbolos en el mismo orden en que aparecieron.",
      "Si tocaste uno que no querías, usá «Deshacer».",
      "Cuando tengas todos, tocá «Confirmar respuesta». Si te acercás, también suma.",
    ];
  }
  const steps: Record<Exclude<ExerciseType, "N_BACK" | "REVERSE_SEQUENCE" | "AUDITORY_SEQUENCE">, string[]> = {
    VISUAL_RECOGNITION: [
      "Primero vas a ver algunas imágenes. Miralas con calma y tratá de recordarlas.",
      "Después aparecen mezcladas con imágenes nuevas.",
      "Tocá solo las que ya habías visto. Si tocás una por error, tocala de nuevo para quitarla.",
      "Cuando termines, tocá «Confirmar selección».",
    ],
    SPATIAL_GRID: [
      "Vas a ver una cuadrícula. Algunas casillas se van a iluminar.",
      "Fijate bien en qué lugar están las casillas iluminadas.",
      "Después se apagan. Tocá las mismas casillas que se habían iluminado. El orden no importa.",
      "Cuando termines, tocá «Confirmar».",
    ],
    ODD_ONE_OUT: [
      "Vas a ver varios dibujos casi iguales.",
      "Uno solo es distinto a los demás. Buscalo con calma.",
      "Cuando lo encuentres, tocalo. Con ese toque pasás a la siguiente ronda.",
      "Hay un tiempo para cada ronda. Si no llegás, no pasa nada: sigue la próxima.",
    ],
    STROOP: [
      "Vas a ver el nombre de un color escrito con letras de otro color.",
      "No leas la palabra: mirá de qué color están pintadas las letras.",
      "Tocá el botón con ese color. Por ejemplo, si dice ROJO pintado de azul, tocá «azul».",
      "Con cada toque pasás a la siguiente palabra. Si te equivocás, seguí con la próxima.",
    ],
  };
  return steps[type];
}
