import { vi } from "vitest";

/**
 * API de MentIA simulada en memoria para los tests del recorrido. Responde con la forma del contrato
 * (openapi.yaml del backend) y los mismos códigos de error. Cada sesión trae dos actividades de
 * "Secuencia inversa" con un único símbolo, así el test sabe la respuesta correcta.
 */
export interface FakeUser {
  password: string; role: "USER" | "ADMIN" | "SUPERVISED"; profile: Record<string, unknown>; hasLevels: boolean;
  /** Perfil acompañante activado en la cuenta (E2-02). */
  supervisor?: boolean;
  /** Preferencias de ranking (E2-10). */
  rankings?: { global: boolean; leagues: boolean };
}

interface FakeGroup { id: string; name: string; target: number; members: string[]; code: string }
function groupDetail(g: FakeGroup, username: string) {
  return {
    id: g.id, name: g.name, owner: g.members[0] === username, weekStart: "2026-12-14", weekEnd: "2026-12-20",
    weeklyGoal: { target: g.target, progress: 3, met: g.target <= 3 },
    ranking: g.members.map((m, i) => ({ position: i + 1, username: m, xp: 100 - i * 10, sessions: 3 - Math.min(i, 2), me: m === username })),
  };
}

export function installFakeApi() {
  const groups: FakeGroup[] = [];
  const users = new Map<string, FakeUser>();
  const tokens = new Map<string, string>();
  /** Perfil activo de cada token; sin entrada, el tipo de cuenta. */
  const active = new Map<string, string>();
  /** Personas que acompaña cada cuenta y códigos de invitación válidos (código → alias del supervisado). */
  const supervised = new Map<string, { linkId: string; username: string; since: string }[]>();
  const invites = new Map<string, string>();
  const sessions = new Map<string, Record<string, unknown>>();
  const history: Record<string, unknown>[] = [];
  const calls: { method: string; path: string; body?: unknown }[] = [];
  let counter = 0;

  const problem = (status: number, code: string, detail: string) =>
    new Response(JSON.stringify({ status, code, title: code, detail }), { status, headers: { "Content-Type": "application/problem+json" } });
  const ok = (body: unknown, status = 200) =>
    status === 204 ? new Response(null, { status }) : new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

  function newSession(username: string, type: string) {
    const id = `session-${++counter}`;
    const items = [1, 2].map((position) => ({
      sessionItemId: `${id}-item-${position}`,
      position,
      exerciseCode: "REVERSE_SEQUENCE",
      exerciseType: "REVERSE_SEQUENCE",
      category: position === 1 ? "MEMORIA_TRABAJO" : "ATENCION",
      modality: "VISUAL",
      difficultyLevel: 3,
      variantKey: "letras",
      seed: 42 + position,
      params: { sequenceLength: 2, itemDisplayMs: 500 },
      content: { symbols: ["A"] },
      instructions: "Vas a ver una secuencia de elementos. Repetila en el orden inverso.",
    }));
    const session = { id, username, type, status: "GENERATED", plannedMinutes: 10, estimatedDurationSeconds: 120, items, rationale: [], createdAt: new Date().toISOString(), attempts: 0 };
    sessions.set(id, session);
    return session;
  }
  const profilesOf = (u: FakeUser) => (u.supervisor ? [u.role, "SUPERVISOR"] : [u.role]);
  const view = (s: Record<string, unknown>) => {
    const { username: _u, attempts: _a, ...rest } = s;
    return rest;
  };

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), "http://localhost");
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const method = (init.method || "GET").toUpperCase();
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path, body });
    const auth = new Headers(init.headers).get("Authorization")?.replace("Bearer ", "");
    const username = auth ? tokens.get(auth) : undefined;
    const user = username ? users.get(username) : undefined;

    if (method === "POST" && path === "/auth/register") {
      if (users.has(body.username)) return problem(409, "USERNAME_TAKEN", "Ese nombre de usuario ya está en uso. Probá con otro.");
      users.set(body.username, {
        password: body.password, role: "USER", hasLevels: false,
        profile: { ageRange: body.ageRange, educationLevel: null, sessionMinutes: 10, goals: [], onboardingCompleted: false, assessmentCompleted: false },
      });
      return ok({ userId: `user-${body.username}`, recoveryCode: "7KQ2M-X9PTD-4HBWE-RC6ZN" }, 201);
    }
    if (method === "POST" && path === "/auth/login") {
      const found = users.get(body.username);
      if (!found || found.password !== body.password) return problem(401, "INVALID_CREDENTIALS", "El nombre de usuario o la contraseña no son correctos.");
      const token = `token-${++counter}`;
      tokens.set(token, body.username);
      return ok({ accessToken: token, tokenType: "Bearer", expiresIn: 2592000, role: found.role, profiles: profilesOf(found) });
    }
    if (method === "POST" && path === "/auth/recovery/reset") {
      const found = users.get(body.username);
      if (!found || body.recoveryCode !== "7KQ2M-X9PTD-4HBWE-RC6ZN") return problem(400, "INVALID_RECOVERY", "No pudimos restablecer la contraseña con esos datos.");
      found.password = body.newPassword;
      return ok({ recoveryCode: "ABCDE-FGHJK-LMNPQ-RSTUV" });
    }
    if (!user || !username) return problem(401, "UNAUTHORIZED", "Necesitás iniciar sesión para acceder a este recurso.");

    if (method === "POST" && path === "/auth/logout") { tokens.delete(auth!); return ok(null, 204); }
    const role = active.get(auth!) ?? user.role;
    if (method === "POST" && path === "/auth/refresh") {
      const token = `token-${++counter}`;
      tokens.set(token, username);
      active.set(token, role);
      tokens.delete(auth!);
      return ok({ accessToken: token, tokenType: "Bearer", expiresIn: 2592000, role, profiles: profilesOf(user) });
    }
    if (method === "POST" && path === "/auth/profiles/supervisor") { user.supervisor = true; return ok(null, 204); }
    if (method === "POST" && path === "/auth/switch-profile") {
      if (!profilesOf(user).includes(body.profile)) return problem(403, "PROFILE_NOT_AVAILABLE", "Ese perfil no está disponible.");
      const token = `token-${++counter}`;
      tokens.set(token, username);
      active.set(token, body.profile);
      tokens.delete(auth!);
      return ok({ accessToken: token, tokenType: "Bearer", expiresIn: 2592000, role: body.profile, profiles: profilesOf(user) });
    }
    if (path.startsWith("/supervision/") && role === "SUPERVISED") {
      // Quienes acompañan a esta persona: vínculos que la nombran en cualquier lista de acompañante.
      const mine = [...supervised.entries()].flatMap(([who, list]) => list.filter((l) => l.username === username).map((l) => ({ ...l, username: who })));
      if (method === "GET" && path === "/supervision/supervisors") return ok(mine);
      if (method === "POST" && path === "/supervision/invites") {
        const code = `INV${++counter}-ABCDE`;
        invites.set(code, username);
        return ok({ code, expiresAt: "2026-12-16T12:00:00Z" }, 201);
      }
      if (method === "DELETE") {
        const id = path.split("/").pop();
        for (const list of supervised.values()) {
          const index = list.findIndex((l) => l.linkId === id && l.username === username);
          if (index >= 0) { list.splice(index, 1); return ok(null, 204); }
        }
        return problem(404, "LINK_NOT_FOUND", "No encontramos ese vínculo.");
      }
    }
    if (path.startsWith("/supervision/")) {
      if (role !== "SUPERVISOR") return problem(403, "FORBIDDEN", "No tenés acceso a este recurso.");
      const list = supervised.get(username) ?? [];
      supervised.set(username, list);
      if (method === "GET" && path === "/supervision/supervised") return ok(list);
      if (method === "POST" && path === "/supervision/links") {
        const who = invites.get(String(body.code).toUpperCase());
        if (!who) return problem(400, "INVALID_INVITE", "El código no es válido o ya venció.");
        if (list.some((l) => l.username === who)) return problem(409, "LINK_EXISTS", "Ya acompañás a esa persona.");
        invites.delete(String(body.code).toUpperCase());
        const link = { linkId: `link-${++counter}`, username: who, since: "2026-12-01T12:00:00Z" };
        list.push(link);
        return ok(link, 201);
      }
      const summary = path.match(/^\/supervision\/supervised\/([^/]+)\/summary$/);
      const link = list.find((l) => l.linkId === (summary?.[1] ?? path.split("/").pop()));
      if (!link) return problem(404, "LINK_NOT_FOUND", "No encontramos ese vínculo.");
      if (summary) return ok({ ...link, progress: { sessionsCompleted: 9, sessionsAbandoned: 0, activeDaysLast30: 6, currentStreakDays: 3, lastSessionAt: new Date().toISOString(), dailyGoal: { target: 1, completedToday: 1 } },
        achievements: [{ code: "FIRST_SESSION", name: "Primer paso", description: "x", unlocked: true, unlockedAt: "2026-12-02T12:00:00Z" }, { code: "STREAK_7", name: "Una semana seguida", description: "x", unlocked: false }] });
      if (method === "DELETE") { list.splice(list.indexOf(link), 1); return ok(null, 204); }
    }
    // Como el servidor: el perfil acompañante no usa los endpoints de entrenamiento.
    if (role === "SUPERVISOR" && !path.startsWith("/auth/")) return problem(403, "FORBIDDEN", "No tenés acceso a este recurso.");
    if (method === "POST" && path === "/auth/recovery/regenerate") {
      if (body.password !== user.password) return problem(401, "INVALID_CREDENTIALS", "La contraseña no es correcta.");
      return ok({ recoveryCode: "NUEVO-CODIG-OPARA-PROBA" });
    }
    if (path === "/profile" && method === "GET") return ok(user.profile);
    if (path === "/profile" && method === "PUT") { Object.assign(user.profile, body); return ok(user.profile); }
    if (path === "/categories") return ok([
      { code: "ATENCION", name: "Atención", description: "Foco y respuesta selectiva.", mvp: true },
      { code: "MEMORIA_TRABAJO", name: "Memoria de trabajo", description: "Retener y reorganizar.", mvp: true },
      { code: "MEMORIA_VISUAL", name: "Memoria visual", description: "Imágenes y posiciones.", mvp: true },
    ]);
    if (path === "/profile/performance") return ok({ categories: user.hasLevels ? [{ category: "ATENCION", score: 70, level: 3, progress: 35 }] : [] });
    if (path === "/gamification/me") return ok({ xp: user.hasLevels ? 25 : 0, level: 1, xpIntoLevel: user.hasLevels ? 25 : 0, xpForNextLevel: 100 });
    if (path === "/progress/summary") return ok({ sessionsCompleted: history.filter((h) => h.status === "COMPLETED").length, sessionsAbandoned: history.filter((h) => h.status === "ABANDONED").length, activeDaysLast30: 1, currentStreakDays: 1, dailyGoal: null });
    if (path === "/progress/categories") return ok([]);
    if (path === "/sessions" && method === "GET") return ok({ items: history, page: 0, size: 30, totalElements: history.length });
    if (path === "/admin/metrics/consistency") {
      if (user.role !== "ADMIN") return problem(403, "FORBIDDEN", "No tenés acceso a este recurso.");
      const group = (label: string, min: number, max: number | null, users: number, accuracyDelta: number | null, levelDelta: number | null) => ({
        label, minActiveDays: min, maxActiveDays: max, users, sessionsCompleted: users * min, sessionsAbandoned: 0,
        avgSessionsPerUser: users ? min : null, abandonRate: users ? 0 : null, usersWithTrend: accuracyDelta == null ? 0 : users,
        avgFirstAccuracy: accuracyDelta == null ? null : 0.6, avgLastAccuracy: accuracyDelta == null ? null : 0.6 + accuracyDelta,
        avgAccuracyDelta: accuracyDelta, avgLevelDelta: levelDelta,
        categories: levelDelta == null ? [] : [{ category: "ATENCION", users, avgLevelDelta: levelDelta }],
      });
      return ok({
        generatedAt: "2026-11-07T12:00:00Z", timeZone: "America/Argentina/Buenos_Aires",
        totals: { users: 9, usersWithStartingPoint: 8, usersWithTraining: 7, sessionsCompleted: 30, sessionsAbandoned: 3, abandonRate: 0.091 },
        groups: [group("Sin sesiones completadas", 0, 0, 2, null, null), group("1 día", 1, 1, 3, null, 0), group("2 a 3 días", 2, 3, 2, 0.08, 0.5),
          group("4 a 7 días", 4, 7, 2, 0.15, 1.25), group("8 días o más", 8, null, 0, null, null)],
      });
    }
    if (path === "/achievements") return ok([
      { code: "FIRST_SESSION", name: "Primer paso", description: "Completaste tu primera sesión en MentIA.", unlocked: history.some((h) => h.status === "COMPLETED"), unlockedAt: null },
    ]);
    if (method === "POST" && path === "/assessment/skip") {
      if (user.role !== "ADMIN") return problem(403, "FORBIDDEN", "No tenés acceso a este recurso.");
      user.hasLevels = true;
      return ok(null, 204);
    }
    if (method === "POST" && path === "/assessment/start") return ok(view(newSession(username, "INITIAL_ASSESSMENT")), 201);
    if (path === "/groups" && method === "GET") return ok(groups.filter((g) => g.members.includes(username)).map((g) => ({
      id: g.id, name: g.name, members: g.members.length, owner: g.members[0] === username, weeklyGoal: { target: g.target, progress: 3, met: g.target <= 3 } })));
    if (path === "/groups" && method === "POST") {
      const g = { id: `group-${++counter}`, name: body.name, target: body.weeklyGoal, members: [username], code: `CODIGO${counter}` };
      groups.push(g);
      return ok({ groupId: g.id, code: g.code }, 201);
    }
    if (path === "/groups/join") {
      const g = groups.find((x) => x.code === body.code);
      if (!g) return problem(400, "INVALID_INVITE", "Ese código no existe o ya se cambió.");
      g.members.push(username);
      return ok(groupDetail(g, username));
    }
    const groupMatch = path.match(/^\/groups\/([^/]+)(\/invite-code|\/members\/me)?$/);
    if (groupMatch) {
      const g = groups.find((x) => x.id === groupMatch[1] && x.members.includes(username));
      if (!g) return problem(404, "GROUP_NOT_FOUND", "No encontramos ese grupo.");
      if (groupMatch[2] === "/invite-code") { g.code = `NUEVO${++counter}`; return ok({ groupId: g.id, code: g.code }); }
      if (groupMatch[2] === "/members/me") { g.members = g.members.filter((m) => m !== username); return ok(null, 204); }
      return ok(groupDetail(g, username));
    }
    if (path.startsWith("/rankings/") && user.role === "SUPERVISED") return problem(403, "FORBIDDEN", "No tenés acceso a este recurso.");
    if (path === "/rankings/preferences") {
      if (method === "PUT") user.rankings = { ...(body as { global: boolean; leagues: boolean }) };
      return ok(user.rankings ?? { global: false, leagues: true });
    }
    if (path === "/rankings/league") {
      const on = (user.rankings ?? { leagues: true }).leagues;
      return ok(on ? {
        weekStart: "2026-12-14", weekEnd: "2026-12-20", participating: true, league: { tier: 4, name: "Tortuga", visualKey: "tortuga" },
        promoteCount: 1, demoteCount: 1, me: { position: 1, username, xp: 120, activeDays: 3, me: true, zone: "PROMOTE" },
        entries: [
          { position: 1, username, xp: 120, activeDays: 3, me: true, zone: "PROMOTE" },
          { position: 2, username: "otra_persona", xp: 80, activeDays: 2, me: false, zone: "STAY" },
          { position: 3, username: "tercera", xp: 10, activeDays: 1, me: false, zone: "DEMOTE" },
        ],
        lastWeek: { from: { tier: 3, name: "Caballito de mar", visualKey: "caballito" }, to: { tier: 4, name: "Tortuga", visualKey: "tortuga" }, change: "UP" },
      } : { weekStart: "2026-12-14", weekEnd: "2026-12-20", participating: false, league: null, promoteCount: null, demoteCount: null, me: null, entries: [], lastWeek: null });
    }
    if (path === "/rankings/global") {
      const on = (user.rankings ?? { global: false }).global;
      return ok({ weekStart: "2026-12-14", weekEnd: "2026-12-20", participating: on,
        me: on ? { position: 7, username, xp: 120, activeDays: 3, me: true } : null,
        entries: on ? [{ position: 1, username: "la_primera", xp: 900, activeDays: 7, me: false }] : [] });
    }
    if (path === "/unlocks") return ok({ categories: [
      { category: "ATENCION", level: 3, games: [
        { exerciseCode: "ODD_ONE_OUT", exerciseType: "ODD_ONE_OUT", name: "El distinto", description: "Encontrá el que no es como los demás.", unlocked: true, unlockLevel: null, source: "START", unlockedAt: null, trialAvailable: false },
        { exerciseCode: "STROOP", exerciseType: "STROOP", name: "Color y palabra", description: "Elegí el color de la tinta, no la palabra.", unlocked: false, unlockLevel: 5, source: null, unlockedAt: null, trialAvailable: true },
      ] },
      { category: "MEMORIA_TRABAJO", level: 2, games: [
        { exerciseCode: "REVERSE_SEQUENCE", exerciseType: "REVERSE_SEQUENCE", name: "Secuencia inversa", description: "Repetí la secuencia al revés.", unlocked: true, unlockLevel: null, source: "START", unlockedAt: null, trialAvailable: false },
      ] },
    ] });
    if (method === "POST" && path.startsWith("/unlocks/") && path.endsWith("/trial")) return ok(view(newSession(username, "TRIAL")), 201);
    if (method === "POST" && path === "/sessions") {
      if (!user.hasLevels) return problem(409, "ASSESSMENT_REQUIRED", "Antes de entrenar necesitás completar la evaluación inicial.");
      return ok(view(newSession(username, "TRAINING")), 201);
    }
    const match = path.match(/^\/sessions\/([^/]+)\/(start|attempts|complete|abandon|result)$/);
    const session = match ? sessions.get(match[1]) : undefined;
    if (match && session) {
      const action = match[2];
      if (action === "start") { session.status = "IN_PROGRESS"; return ok(view(session)); }
      if (action === "attempts") { (session.attempts as number)++; return ok({ attemptId: `attempt-${++counter}`, recordedAt: new Date().toISOString() }, 201); }
      if (action === "abandon") {
        session.status = "ABANDONED";
        history.unshift({ id: session.id, type: session.type, status: "ABANDONED", finishedAt: new Date().toISOString(), accuracy: 1, itemsCompleted: session.attempts, totalTimeMs: 1000 });
        return ok(null, 204);
      }
      const result = {
        sessionId: session.id, type: session.type, status: "COMPLETED", itemsTotal: 2, itemsCompleted: session.attempts,
        correctCount: session.attempts, errorCount: 0, accuracy: 1, totalTimeMs: 2000,
        categories: [{ category: "ATENCION", itemsCompleted: 1, accuracy: 1, avgResponseTimeMs: 1000, difficultyLevelBefore: 3, difficultyLevelAfter: 5, levelProgressBefore: 80, levelProgressAfter: 50 }],
        adaptations: [{ category: "ATENCION", from: 3, to: 5, direction: "UP" }],
        games: session.type === "TRAINING"
          ? [{ exerciseCode: "ODD_ONE_OUT", category: "ATENCION", itemsCompleted: 1, accuracy: 1, difficultyLevelBefore: 3, difficultyLevelAfter: 5, levelProgressBefore: 80, levelProgressAfter: 50, stageChallenge: null }]
          : undefined,
        comparison: null,
        gamification: { xpEarned: 25, xpTotal: 25, level: 1, leveledUp: false, unlockedAchievements: [{ code: "FIRST_SESSION", name: "Primer paso" }] },
      };
      if (action === "complete") {
        session.status = "COMPLETED";
        session.result = result;
        user.hasLevels = true;
        if (session.type === "INITIAL_ASSESSMENT") user.profile.assessmentCompleted = true;
        history.unshift({ id: session.id, type: session.type, status: "COMPLETED", finishedAt: new Date().toISOString(), accuracy: 1, itemsCompleted: session.attempts, totalTimeMs: 2000 });
        return ok(result);
      }
      if (action === "result") return session.result ? ok(session.result) : problem(409, "SESSION_STATE_INVALID", "La sesión todavía no tiene resultado.");
    }
    return problem(404, "NOT_FOUND", `Ruta no simulada: ${method} ${path}`);
  });

  vi.stubGlobal("fetch", fetchMock);
  return { users, calls, fetchMock, invites, supervised };
}
