/**
 * Puntaje parcial de las secuencias (E2-12): qué tan cerca estuvo la respuesta, no solo bien o mal.
 * Usa la distancia de Damerau-Levenshtein restringida (OSA): cada sustitución, omisión, inserción o
 * transposición de dos elementos vecinos vale 1. accuracy = max(0, 1 − distancia / largo esperado).
 * El back controla que accuracy cierre con estas métricas (ver docs/contenido.md del api, "Puntaje parcial").
 */
export interface SequenceErrors {
  substitutions: number;
  omissions: number;
  insertions: number;
  transpositions: number;
}

export interface SequenceScore extends SequenceErrors {
  length: number;
  distance: number;
  accuracy: number;
  correctPositions: number;
}

export function scoreSequence<T>(expected: readonly T[], answer: readonly T[]): SequenceScore {
  const n = expected.length;
  const m = answer.length;
  const d: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = expected[i - 1] === answer[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && expected[i - 1] === answer[j - 2] && expected[i - 2] === answer[j - 1] && expected[i - 1] !== expected[i - 2]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }

  // Recorre un camino mínimo hacia atrás para contar cada tipo de error.
  const errors: SequenceErrors = { substitutions: 0, omissions: 0, insertions: 0, transpositions: 0 };
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && expected[i - 1] === answer[j - 1] && d[i][j] === d[i - 1][j - 1]) {
      i--; j--;
    } else if (i > 1 && j > 1 && expected[i - 1] === answer[j - 2] && expected[i - 2] === answer[j - 1]
      && expected[i - 1] !== expected[i - 2] && d[i][j] === d[i - 2][j - 2] + 1) {
      errors.transpositions++; i -= 2; j -= 2;
    } else if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + 1) {
      errors.substitutions++; i--; j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      errors.omissions++; i--;
    } else {
      errors.insertions++; j--;
    }
  }

  const distance = d[n][m];
  return {
    ...errors,
    length: n,
    distance,
    accuracy: n ? Math.max(0, 1 - distance / n) : 1,
    correctPositions: expected.filter((s, k) => answer[k] === s).length,
  };
}
