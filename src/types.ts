/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ScreenTab =
  | "landing"
  | "inicio"
  | "biblioteca"
  | "entrenar"
  | "progreso"
  | "ranking"
  | "perfil"
  | "registro"
  | "ingreso"
  | "recuperacion"
  | "configuracion"
  | "evaluacion"
  | "juego"
  | "resultado"
  | "historial"
  | "logros"
  | "admin"
  | "acompanar";

export type AppTheme = "dark" | "light" | "system";

export interface SymbolNode {
  id: string; // e.g. "1" to "9"
  numStr: string; // "01" to "09"
  name: string;
  icon: string;
  targetOrder?: number; // expected order if part of sequence
}

export interface SequenceStep {
  slotIndex: number;
  symbol: SymbolNode;
}

export interface UserStats {
  name: string;
  username: string;
  title: string;
  level: number;
  xp: number;
  streakDays: number;
  accuracy: number;
  completedActivities: number;
  weeklySessions: number;
  totalPlayTime: string;
}
