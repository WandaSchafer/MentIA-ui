/**
 * Cliente de MentIA-api según su contrato (openapi.yaml del backend).
 * Los errores llegan como ProblemDetail con un `code` estable; ApiError los expone tal cual.
 */
const baseUrl = (import.meta.env.VITE_API_URL || "/api/v1").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public errors: { field: string; message: string }[] = [],
  ) {
    super(message);
  }
}

/** Se invoca ante un 401 en una request autenticada (token vencido o revocado). */
let onUnauthorized: ((token: string) => void) | null = null;
export function setUnauthorizedHandler(handler: ((token: string) => void) | null) {
  onUnauthorized = handler;
}
let replacementToken: ((token: string) => Promise<string | null>) | null = null;
export function setReplacementTokenHandler(handler: typeof replacementToken) { replacementToken = handler; }

export async function apiRequest<T>(path: string, options: RequestInit = {}, token?: string, retried = false): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "No pudimos conectarnos con MentIA. Revisá tu conexión e intentá de nuevo.");
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    if (response.status === 401 && token) {
      // Una request que salió justo antes de renovar puede traer el token anterior.
      if (!retried && path !== "/auth/refresh") {
        const next = await replacementToken?.(token);
        if (next && next !== token) return apiRequest<T>(path, options, next, true);
      }
      onUnauthorized?.(token);
    }
    throw new ApiError(
      response.status,
      problem.code || "HTTP_ERROR",
      problem.errors?.[0]?.message || problem.detail || problem.title || "No pudimos completar la solicitud.",
      problem.errors || [],
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

// ---- Tipos del contrato ----

export type AgeRange = "18-24" | "25-30" | "31-40" | "41+";
export type Role = "USER" | "ADMIN" | "SUPERVISOR" | "SUPERVISED";
export type SessionType = "INITIAL_ASSESSMENT" | "TRAINING" | "TRIAL";
export type SessionStatus = "GENERATED" | "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
export type ExerciseType =
  | "VISUAL_RECOGNITION"
  | "SPATIAL_GRID"
  | "ODD_ONE_OUT"
  | "STROOP"
  | "REVERSE_SEQUENCE"
  | "N_BACK"
  | "AUDITORY_SEQUENCE"
  // E2-20: se suman en el nivel 6 de su área.
  | "MEMORY_PAIRS"
  | "SYMBOL_SEARCH"
  | "SPEED_MATCH";

/** `profiles`: perfiles a los que puede cambiar la cuenta, empezando por su tipo de cuenta (E2-02). */
export interface TokenResponse { accessToken: string; tokenType: string; expiresIn: number; role: Role; profiles?: Role[] }
export interface Profile {
  ageRange: AgeRange;
  educationLevel?: string | null;
  sessionMinutes: number;
  goals: string[];
  onboardingCompleted: boolean;
  assessmentCompleted: boolean;
  /** Paleta de los juegos y ocultar los juegos de color (E2-13). Opcionales para convivir con una API anterior. */
  colorPalette?: ColorPalette;
  hideColorGames?: boolean;
}
/** Preferencia de juego, no un dato de salud. */
export type ColorPalette = "DEFAULT" | "RED_GREEN_SAFE" | "BLUE_YELLOW_SAFE" | "HIGH_CONTRAST";
export interface ProfileUpdate {
  ageRange?: AgeRange;
  sessionMinutes?: number;
  goals?: string[];
  onboardingCompleted?: boolean;
  colorPalette?: ColorPalette;
  hideColorGames?: boolean;
}
export interface Category { code: string; name: string; description?: string; mvp: boolean }
export interface PerformanceProfile {
  /** `progress`: puntos dentro del nivel, de 0 (piso) a 100 (techo). */
  categories: {
    category: string; score: number; level: number; progress: number; updatedAt?: string;
    /** Etapa del nivel (cada 10 niveles). Opcionales para convivir con una API anterior. */
    stage?: number;
    /** La próxima sesión del área trae el desafío de etapa (E2-11). Nunca para el supervisado. */
    challengeReady?: boolean;
    /** Etapas cerradas pasando su desafío: una insignia por etapa. */
    stageBadges?: number[];
  }[];
}
export interface SessionItem {
  sessionItemId: string;
  position: number;
  exerciseCode: string;
  exerciseType: ExerciseType;
  category: string;
  modality: "VISUAL" | "AUDITORY";
  difficultyLevel: number;
  variantKey: string;
  seed: number;
  params: Record<string, unknown>;
  content: Record<string, unknown>;
  instructions: string;
}
export interface RationaleEntry { code: string; category?: string | null; message: string }
export interface Session {
  id: string;
  type: SessionType;
  status: SessionStatus;
  plannedMinutes: number;
  estimatedDurationSeconds: number;
  items: SessionItem[];
  rationale?: RationaleEntry[];
  createdAt: string;
}
export interface AttemptRequest {
  clientAttemptId: string;
  sessionItemId: string;
  response?: Record<string, unknown>;
  isCorrect: boolean;
  accuracy: number;
  responseTimeMs: number;
  metrics?: Record<string, unknown>;
}
export interface CategoryResult {
  category: string;
  itemsCompleted: number;
  accuracy: number;
  avgResponseTimeMs?: number | null;
  difficultyLevelBefore: number;
  difficultyLevelAfter: number;
  /** Puntos dentro del nivel antes y después (0 a 100). En la evaluación inicial no hay "antes". */
  levelProgressBefore?: number | null;
  levelProgressAfter?: number | null;
  /** Desafío de etapa del área en esta sesión (E2-11), o null si no lo había. */
  stageChallenge?: { stage: number; passed: boolean } | null;
}
export interface GameResult {
  exerciseCode: string;
  category: string;
  itemsCompleted: number;
  accuracy: number;
  difficultyLevelBefore: number;
  difficultyLevelAfter: number;
  levelProgressBefore?: number | null;
  levelProgressAfter?: number | null;
  stageChallenge?: { stage: number; passed: boolean } | null;
}
export interface SessionResult {
  sessionId: string;
  type: SessionType;
  status: SessionStatus;
  itemsTotal: number;
  itemsCompleted: number;
  correctCount: number;
  errorCount: number;
  accuracy: number;
  totalTimeMs: number;
  categories: CategoryResult[];
  adaptations: { category: string; from: number; to: number; direction: "UP" | "KEEP" | "DOWN" }[];
  /** Nivel de cada juego antes y después (E2-22). No viene en resultados anteriores. */
  games?: GameResult[] | null;
  comparison?: { previousAccuracy: number; accuracyDelta: number } | null;
  gamification?: {
    xpEarned: number;
    xpTotal: number;
    level: number;
    leveledUp: boolean;
    unlockedAchievements: { code: string; name: string }[];
  } | null;
}
export interface SessionSummary {
  id: string;
  type: SessionType;
  status: SessionStatus;
  finishedAt?: string | null;
  accuracy?: number | null;
  itemsCompleted: number;
  totalTimeMs: number;
}
export interface SessionHistoryPage { items: SessionSummary[]; page: number; size: number; totalElements: number }
export interface GamificationState { xp: number; level: number; xpIntoLevel: number; xpForNextLevel: number }
export interface ProgressSummary {
  sessionsCompleted: number;
  sessionsAbandoned: number;
  activeDaysLast30: number;
  lastSessionAt?: string | null;
  currentStreakDays?: number | null;
  dailyGoal?: { target: number; completedToday: number } | null;
  gamification?: GamificationState;
}
export interface CategoryProgress {
  category: string;
  points: { periodStart: string; accuracy: number; avgDifficultyLevel: number; sessions: number }[];
}
export interface Achievement { code: string; name: string; description: string; unlocked: boolean; unlockedAt?: string | null }
export interface ConsistencyGroup {
  label: string;
  minActiveDays: number;
  maxActiveDays?: number | null;
  users: number;
  sessionsCompleted: number;
  sessionsAbandoned: number;
  avgSessionsPerUser?: number | null;
  abandonRate?: number | null;
  usersWithTrend: number;
  avgFirstAccuracy?: number | null;
  avgLastAccuracy?: number | null;
  avgAccuracyDelta?: number | null;
  avgLevelDelta?: number | null;
  categories: { category: string; users: number; avgLevelDelta: number }[];
}
export interface ConsistencyReport {
  generatedAt: string;
  timeZone: string;
  totals: { users: number; usersWithStartingPoint: number; usersWithTraining: number; sessionsCompleted: number; sessionsAbandoned: number; abandonRate?: number | null };
  groups: ConsistencyGroup[];
}

/** Juego de la biblioteca (E2-06, E2-21): el nivel que lo desbloquea es el de su área. */
export interface UnlockGame {
  exerciseCode: string;
  exerciseType: string;
  name: string;
  description: string;
  unlocked: boolean;
  unlockLevel?: number | null;
  source?: "START" | "LEVEL" | "CHOICE" | "MANUAL" | "HISTORY" | null;
  unlockedAt?: string | null;
  trialAvailable: boolean;
  /** Nivel propio del juego. Mientras el back no lo mande, se usa el del área. */
  level?: number | null;
  /** Partidas terminadas de este juego. */
  plays?: number | null;
}
/** Ranking por XP de la semana (E2-10). Nunca usa nivel ni score. */
export interface RankingEntry { position: number; username: string; xp: number; activeDays: number; me: boolean }
export interface GlobalRanking { weekStart: string; weekEnd: string; participating: boolean; me: RankingEntry | null; entries: RankingEntry[] }
export interface League { tier: number; name: string; visualKey: string }
export type LeagueZone = "PROMOTE" | "STAY" | "DEMOTE";
export interface LeagueEntry extends RankingEntry { zone: LeagueZone }
export interface LeagueRanking {
  weekStart: string;
  weekEnd: string;
  participating: boolean;
  league: League | null;
  promoteCount: number | null;
  demoteCount: number | null;
  me: LeagueEntry | null;
  entries: LeagueEntry[];
  lastWeek: { from: League; to: League; change: "UP" | "DOWN" | "SAME" } | null;
}
export interface RankingPreferences { global: boolean; leagues: boolean }
/** Grupos con meta común (E2-18): la meta es de sesiones completadas entre todos en la semana. */
export interface GroupWeeklyGoal { target: number; progress: number; met: boolean }
export interface GroupSummary { id: string; name: string; members: number; owner: boolean; weeklyGoal: GroupWeeklyGoal }
export interface GroupDetail {
  id: string;
  name: string;
  owner: boolean;
  weekStart: string;
  weekEnd: string;
  weeklyGoal: GroupWeeklyGoal;
  ranking: { position: number; username: string; xp: number; sessions: number; me: boolean }[];
}
export interface GroupInvite { groupId: string; code: string }
export interface Unlocks { categories: { category: string; level: number; games: UnlockGame[] }[] }

/** Vínculo de acompañamiento (E2-03): `username` es el alias de la otra persona. */
export interface SupervisionLink { linkId: string; username: string; since: string }
export interface SupervisedSummary extends SupervisionLink { progress: ProgressSummary; achievements: Achievement[] }
export interface SupervisionInvite { code: string; expiresAt: string }

export interface PushConfig { enabled: boolean; publicKey: string | null }
export interface TestPushResult { devices: number; sent: number; removed: number; failed: number; failures?: Record<string, number> }

// ---- Operaciones ----

const json = (body: unknown) => JSON.stringify(body);

export const mentiaApi = {
  register: (username: string, password: string, ageRange: AgeRange) =>
    apiRequest<{ userId: string; recoveryCode: string | null }>("/auth/register", {
      method: "POST",
      body: json({ username, password, ageRange }),
    }),
  login: (username: string, password: string) =>
    apiRequest<TokenResponse>("/auth/login", { method: "POST", body: json({ username, password }) }),
  logout: (token: string) => apiRequest<void>("/auth/logout", { method: "POST" }, token),
  refreshSession: (token: string) => apiRequest<TokenResponse>("/auth/refresh", { method: "POST" }, token),
  resetPassword: (username: string, recoveryCode: string, newPassword: string) =>
    apiRequest<{ recoveryCode: string }>("/auth/recovery/reset", {
      method: "POST",
      body: json({ username, recoveryCode, newPassword }),
    }),
  regenerateRecoveryCode: (token: string, password: string) =>
    apiRequest<{ recoveryCode: string }>("/auth/recovery/regenerate", { method: "POST", body: json({ password }) }, token),

  /** Suma el perfil acompañante a la cuenta; no cambia el perfil activo. */
  enableSupervisorProfile: (token: string) => apiRequest<void>("/auth/profiles/supervisor", { method: "POST" }, token),
  /** Token nuevo con el perfil pedido; el servidor revoca el anterior. */
  switchProfile: (token: string, profile: Role) =>
    apiRequest<TokenResponse>("/auth/switch-profile", { method: "POST", body: json({ profile }) }, token),

  // Acompañamiento (E2-03). El supervisado invita con un código; el acompañante lo ingresa.
  createSupervisionInvite: (token: string) => apiRequest<SupervisionInvite>("/supervision/invites", { method: "POST" }, token),
  acceptSupervisionInvite: (token: string, code: string) =>
    apiRequest<SupervisionLink>("/supervision/links", { method: "POST", body: json({ code }) }, token),
  revokeSupervisionLink: (token: string, linkId: string) =>
    apiRequest<void>(`/supervision/links/${encodeURIComponent(linkId)}`, { method: "DELETE" }, token),
  supervised: (token: string) => apiRequest<SupervisionLink[]>("/supervision/supervised", {}, token),
  supervisedSummary: (token: string, linkId: string) =>
    apiRequest<SupervisedSummary>(`/supervision/supervised/${encodeURIComponent(linkId)}/summary`, {}, token),
  supervisors: (token: string) => apiRequest<SupervisionLink[]>("/supervision/supervisors", {}, token),

  profile: (token: string) => apiRequest<Profile>("/profile", {}, token),
  updateProfile: (token: string, profile: ProfileUpdate) =>
    apiRequest<Profile>("/profile", { method: "PUT", body: json(profile) }, token),
  performance: (token: string) => apiRequest<PerformanceProfile>("/profile/performance", {}, token),
  categories: (token: string) => apiRequest<Category[]>("/categories", {}, token),

  startAssessment: (token: string, restart = false) =>
    apiRequest<Session>(`/assessment/start${restart ? "?restart=true" : ""}`, { method: "POST" }, token),
  skipAssessment: (token: string) => apiRequest<void>("/assessment/skip", { method: "POST" }, token),

  /**
   * Sin opciones, la sesión mezcla todas las áreas; con `category`, solo trae actividades de esa área; con
   * `exerciseCode` (biblioteca), solo ese juego.
   */
  createSession: (token: string, options: { durationMinutes?: number; category?: string; exerciseCode?: string } = {}) =>
    apiRequest<Session>(
      "/sessions",
      options.durationMinutes || options.category || options.exerciseCode ? { method: "POST", body: json(options) } : { method: "POST" },
      token,
    ),
  /** Juegos por área con su estado de desbloqueo. */
  unlocks: (token: string) => apiRequest<Unlocks>("/unlocks", {}, token),
  leagueRanking: (token: string) => apiRequest<LeagueRanking>("/rankings/league", {}, token),
  globalRanking: (token: string) => apiRequest<GlobalRanking>("/rankings/global", {}, token),
  groups: (token: string) => apiRequest<GroupSummary[]>("/groups", {}, token),
  group: (token: string, id: string) => apiRequest<GroupDetail>(`/groups/${encodeURIComponent(id)}`, {}, token),
  createGroup: (token: string, name: string, weeklyGoal: number) =>
    apiRequest<GroupInvite>("/groups", { method: "POST", body: json({ name, weeklyGoal }) }, token),
  joinGroup: (token: string, code: string) => apiRequest<GroupDetail>("/groups/join", { method: "POST", body: json({ code }) }, token),
  newGroupCode: (token: string, id: string) =>
    apiRequest<GroupInvite>(`/groups/${encodeURIComponent(id)}/invite-code`, { method: "POST" }, token),
  leaveGroup: (token: string, id: string) =>
    apiRequest<void>(`/groups/${encodeURIComponent(id)}/members/me`, { method: "DELETE" }, token),
  rankingPreferences: (token: string) => apiRequest<RankingPreferences>("/rankings/preferences", {}, token),
  updateRankingPreferences: (token: string, body: RankingPreferences) =>
    apiRequest<RankingPreferences>("/rankings/preferences", { method: "PUT", body: json(body) }, token),
  /** Probar una vez un juego bloqueado: sesión TRIAL que no mueve nivel, XP ni racha. */
  startTrial: (token: string, exerciseCode: string) =>
    apiRequest<Session>(`/unlocks/${encodeURIComponent(exerciseCode)}/trial`, { method: "POST" }, token),
  session: (token: string, id: string) => apiRequest<Session>(`/sessions/${id}`, {}, token),
  startSession: (token: string, id: string) => apiRequest<Session>(`/sessions/${id}/start`, { method: "POST" }, token),
  recordAttempt: (token: string, sessionId: string, attempt: AttemptRequest) =>
    apiRequest<{ attemptId: string; recordedAt: string }>(
      `/sessions/${sessionId}/attempts`,
      { method: "POST", body: json(attempt) },
      token,
    ),
  completeSession: (token: string, id: string) =>
    apiRequest<SessionResult>(`/sessions/${id}/complete`, { method: "POST" }, token),
  abandonSession: (token: string, id: string) => apiRequest<void>(`/sessions/${id}/abandon`, { method: "POST" }, token),
  sessionResult: (token: string, id: string) => apiRequest<SessionResult>(`/sessions/${id}/result`, {}, token),
  sessions: (token: string, page = 0, size = 20) =>
    apiRequest<SessionHistoryPage>(`/sessions?page=${page}&size=${size}`, {}, token),

  progressSummary: (token: string) => apiRequest<ProgressSummary>("/progress/summary", {}, token),
  categoryProgress: (token: string, granularity: "day" | "week" | "month" = "week", from?: string, to?: string) =>
    apiRequest<CategoryProgress[]>(`/progress/categories?${new URLSearchParams({ granularity, ...(from ? { from } : {}), ...(to ? { to } : {}) })}`, {}, token),
  gamification: (token: string) => apiRequest<GamificationState>("/gamification/me", {}, token),
  achievements: (token: string) => apiRequest<Achievement[]>("/achievements", {}, token),
  /** Recordatorios de racha por push: si el servidor los tiene habilitados y la clave pública para suscribirse. */
  pushConfig: (token: string) => apiRequest<PushConfig>("/notifications/push-config", {}, token),
  subscribePush: (token: string, endpoint: string, keys?: { p256dh: string; auth: string }) =>
    apiRequest<void>("/notifications/push-subscription", { method: "PUT", body: json({ endpoint, ...keys }) }, token),
  unsubscribePush: (token: string, endpoint: string) =>
    apiRequest<void>("/notifications/push-subscription", { method: "DELETE", body: json({ endpoint }) }, token),
  /** Solo ADMIN (debug): manda ya el aviso de recordatorio a los dispositivos de una cuenta. */
  sendTestPush: (token: string, username: string) =>
    apiRequest<TestPushResult>("/admin/notifications/test", { method: "POST", body: json({ username }) }, token),
  /** Solo ADMIN: evolución del desempeño según la constancia, en agregados por grupo. */
  consistencyReport: (token: string) => apiRequest<ConsistencyReport>("/admin/metrics/consistency", {}, token),
};
