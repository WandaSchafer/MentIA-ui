/*
 * Motor de movimiento de Minti. Es el de la landing (minti.js) pasado a TypeScript,
 * con dos cambios para la app: arranca y se apaga solo (no queda nada corriendo si no hay
 * mascotas en pantalla) y suma el modo "tranquilo", que no cambia de emoción por su cuenta.
 *
 * Reacciones (las mismas de la landing, sin agregados): feliz (festeja con salto y destellos),
 * saludar, triste, sorprendido, dormir/despertar y mirar un elemento.
 */
import { dibujarMinti } from "./drawing";

export type MintiMode = "libre" | "saludo" | "tranquilo";

export interface MintiOptions {
  imagen: string;
  /** La mirada sigue al puntero. Por defecto sí. */
  seguir?: boolean;
  /**
   * libre: cambia de emoción sola cada 6 a 11 s y se duerme si nadie interactúa.
   * saludo: saluda cada tanto hasta que se llama a empezarJuego().
   * tranquilo: parpadea, mira y se duerme, pero solo cambia de emoción cuando se lo piden.
   */
  modo?: MintiMode;
  /** Milisegundos sin actividad hasta dormirse (0 = no se duerme). */
  dormirTras?: number;
}

type Paso = [pose: string, ms: number];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const ahoraMs = () => performance.now();

function prefiereMenosMovimiento() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
}

/* ---------- bucle y eventos compartidos: solo existen mientras haya alguna mascota ---------- */
const instancias = new Set<Minti>();
const puntero = { x: 0, y: 0, ultimo: 0 };
let contador = 0;
let cuadroPedido = 0;
let anterior = 0;
let observador: IntersectionObserver | null = null;

function actividad(e?: Event) {
  if (e && "clientX" in e) {
    const p = e as PointerEvent;
    puntero.x = p.clientX;
    puntero.y = p.clientY;
    puntero.ultimo = ahoraMs();
  }
  instancias.forEach((m) => m.actividad());
}
const sinPuntero = () => actividad();

function cuadro(ahora: number) {
  const dt = Math.min(0.05, (ahora - anterior) / 1000);
  anterior = ahora;
  instancias.forEach((m) => {
    if (m.visible) m.tick(ahora, dt);
  });
  cuadroPedido = requestAnimationFrame(cuadro);
}

function registrar(m: Minti) {
  if (instancias.size === 0 && typeof window !== "undefined") {
    addEventListener("pointermove", actividad, { passive: true });
    addEventListener("pointerdown", actividad, { passive: true });
    addEventListener("keydown", sinPuntero);
    addEventListener("scroll", sinPuntero, { passive: true });
    if ("IntersectionObserver" in window) {
      observador = new IntersectionObserver((entradas) =>
        entradas.forEach((e) => {
          instancias.forEach((i) => {
            if (i.host === e.target) i.visible = e.isIntersecting;
          });
        }),
      );
    }
    if (typeof requestAnimationFrame === "function") {
      anterior = ahoraMs();
      cuadroPedido = requestAnimationFrame(cuadro);
    }
  }
  instancias.add(m);
  observador?.observe(m.host);
}

function soltar(m: Minti) {
  observador?.unobserve(m.host);
  instancias.delete(m);
  if (instancias.size === 0) {
    removeEventListener("pointermove", actividad);
    removeEventListener("pointerdown", actividad);
    removeEventListener("keydown", sinPuntero);
    removeEventListener("scroll", sinPuntero);
    observador?.disconnect();
    observador = null;
    if (cuadroPedido) cancelAnimationFrame(cuadroPedido);
    cuadroPedido = 0;
  }
}

export class Minti {
  readonly host: HTMLElement;
  visible = true;
  private readonly svg: SVGSVGElement | null;
  private readonly reducido = prefiereMenosMovimiento();
  private readonly seguir: boolean;
  private readonly modo: MintiMode;
  private readonly emociones: boolean;
  private dormirTras: number;

  private pose = "";
  private secuencia: Paso[] = [];
  private finPaso = 0;
  private parpadeoHasta = 0;
  private proxParpadeo = ahoraMs() + rnd(1500, 4000);
  private durmiendo = false;
  private dormidoDesde = 0;
  private somnoliento = false;
  private ultimaActividad = ahoraMs();
  private elementoMirado: Element | null = null;
  private vistazo = { x: 0, y: 0 };
  private proxVistazo = 0;
  private mirada = { x: 0, y: 0 };
  private poseMirada = "mira-izquierda"; // nunca se usa la vista centrada
  private candidata = "";
  private desdeCandidata = 0;
  private jugando = false;
  private proxSaludo = ahoraMs() + rnd(700, 1400);
  private proxEmocion = ahoraMs() + rnd(4000, 8000);
  private ultimaEmocion = "";
  private cuerpo = { x: 0, rot: 0 };
  private salto = { y: 0, vy: 0, aplastar: 0, va: 0 };
  private readonly t0 = ahoraMs();
  private readonly alTocar = () => (this.durmiendo ? this.despertar() : this.saludar());

  constructor(host: HTMLElement, opciones: MintiOptions) {
    this.host = host;
    this.seguir = opciones.seguir !== false;
    this.modo = opciones.modo ?? "libre";
    this.emociones = this.modo === "libre";
    this.dormirTras = this.modo === "saludo" ? 0 : (opciones.dormirTras ?? 30000);
    host.classList.add("minti");
    host.innerHTML = dibujarMinti(`minti${++contador}`, opciones.imagen);
    this.svg = host.querySelector<SVGSVGElement>(".minti-personaje");
    if (this.svg) this.svg.style.transformOrigin = "50% 96%";
    this.host.dataset.pose = this.poseMirada;
    host.addEventListener("click", this.alTocar);
    registrar(this);
  }

  destruir() {
    this.host.removeEventListener("click", this.alTocar);
    soltar(this);
    this.host.innerHTML = "";
  }

  // ---------- gestos ----------
  private gesto(pasos: Paso[]) {
    this.secuencia = pasos.slice();
    this.finPaso = 0;
    this.despertar(true);
  }
  feliz() {
    this.gesto([["festejo", 1250], ["feliz", 450]]);
    this.saltar(560);
  }
  saludar() {
    this.gesto([["saluda-1", 360], ["saluda-2", 340], ["saluda-1", 380], ["saluda-2", 340], ["feliz", 400]]);
    this.saltar(220);
  }
  triste() {
    this.gesto([["triste", 1700]]);
    if (!this.reducido) this.salto.va += 5;
  }
  sorprendido() {
    this.gesto([["sorprendido", 900]]);
    this.saltar(260);
  }
  dormir() {
    this.durmiendo = true;
    this.dormidoDesde = ahoraMs();
    this.secuencia = [];
  }
  despertar(silencioso = false) {
    if (this.durmiendo && !silencioso) this.saltar(240);
    this.durmiendo = false;
    this.somnoliento = false;
    this.ultimaActividad = ahoraMs();
  }
  mirar(el: Element | null) {
    this.elementoMirado = el ?? null;
    this.proxEmocion = ahoraMs() + rnd(5000, 9000);
  }
  empezarJuego() {
    this.jugando = true;
    this.secuencia = [];
  }
  private emocionAlAzar() {
    const opciones: Record<string, () => void> = {
      feliz: () => this.gesto([["feliz", 1700]]),
      sorprendido: () => this.sorprendido(),
      saludo: () => this.saludar(),
      festejo: () => this.feliz(),
      triste: () => this.gesto([["triste", 1400]]),
      enojado: () => this.gesto([["enojado", 1100]]),
    };
    const nombres = Object.keys(opciones).filter((n) => n !== this.ultimaEmocion);
    const elegida = nombres[Math.floor(Math.random() * nombres.length)];
    this.ultimaEmocion = elegida;
    opciones[elegida]();
  }
  actividad() {
    this.ultimaActividad = ahoraMs();
    if (this.durmiendo) this.despertar();
  }
  private saltar(v: number) {
    if (!this.reducido) this.salto.vy = -v;
  }

  // ---------- cada cuadro ----------
  tick(ahora: number, dt: number) {
    const t = (ahora - this.t0) / 1000;

    // gesto en curso
    let poseGesto: string | null = null;
    if (this.secuencia.length) {
      if (!this.finPaso) this.finPaso = ahora + this.secuencia[0][1];
      if (ahora >= this.finPaso) {
        this.secuencia.shift();
        this.finPaso = this.secuencia.length ? ahora + this.secuencia[0][1] : 0;
      }
      if (this.secuencia.length) poseGesto = this.secuencia[0][0];
    }

    // sueño: se duerme si nadie interactúa y se despierta solo después de un rato
    if (this.durmiendo && this.dormidoDesde && ahora - this.dormidoDesde > 10000) {
      this.despertar();
      this.proxEmocion = ahora + rnd(1500, 3000);
    }
    const quieto = ahora - this.ultimaActividad;
    if (this.dormirTras && !poseGesto && !this.durmiendo) {
      this.somnoliento = quieto > this.dormirTras - 2500;
      if (quieto > this.dormirTras) this.dormir();
    }

    // emociones automáticas (solo en modo libre)
    if (this.emociones && !poseGesto && !this.durmiendo && !this.somnoliento && !this.elementoMirado && ahora > this.proxEmocion) {
      this.emocionAlAzar();
      this.proxEmocion = ahora + rnd(6000, 11000);
      poseGesto = this.secuencia.length ? this.secuencia[0][0] : null;
    }
    if (poseGesto) this.proxEmocion = Math.max(this.proxEmocion, ahora + 4000);

    // modo saludo: saluda cada tanto mientras nadie juega
    if (this.modo === "saludo" && !this.jugando && !poseGesto && ahora > this.proxSaludo) {
      this.saludar();
      this.proxSaludo = ahora + rnd(4500, 7500);
      poseGesto = this.secuencia[0][0];
    }

    // parpadeo
    if (!poseGesto && !this.durmiendo && ahora > this.proxParpadeo) {
      this.parpadeoHasta = ahora + 150;
      this.proxParpadeo = ahora + (Math.random() < 0.2 ? 320 : rnd(2500, 6000));
    }
    const parpadea = ahora < this.parpadeoHasta;

    // pose a mostrar
    let pose = this.poseMirada;
    if (poseGesto) pose = poseGesto;
    else if (this.durmiendo) pose = "dormido";
    else if (parpadea) pose = "ojos-cerrados";
    else if (this.somnoliento) pose = "ojos-medio";
    if (pose !== this.pose) {
      this.host.dataset.pose = pose;
      this.pose = pose;
    }

    // mirada continua (solo en reposo)
    const r = this.host.getBoundingClientRect();
    const cx = r.left + r.width * 0.55;
    const cy = r.top + r.height * 0.42;
    let ox = 0;
    let oy = 0;
    if (this.elementoMirado) {
      const b = this.elementoMirado.getBoundingClientRect();
      ox = (b.left + b.width / 2 - cx) / Math.max(120, r.width * 1.1);
      oy = (b.top + b.height / 2 - cy) / Math.max(120, r.width * 1.1);
    } else if (this.seguir && puntero.ultimo && ahora - puntero.ultimo < 5000) {
      ox = (puntero.x - cx) / Math.max(240, r.width * 2.2);
      oy = (puntero.y - cy) / Math.max(240, r.width * 2.2);
    } else {
      if (ahora > this.proxVistazo) {
        this.vistazo = Math.random() < 0.4 ? { x: 0, y: 0 } : { x: rnd(-1, 1), y: rnd(-0.7, 0.6) };
        this.proxVistazo = ahora + rnd(1500, 3800);
      }
      ox = this.vistazo.x;
      oy = this.vistazo.y;
    }
    ox = clamp(ox, -1, 1);
    oy = clamp(oy, -1, 1);
    const k = 1 - Math.pow(0.00002, dt);
    this.mirada.x = lerp(this.mirada.x, ox, k);
    this.mirada.y = lerp(this.mirada.y, oy, k);
    // elegir hacia dónde mira entre las 4 poses (izquierda por defecto, nunca al centro)
    let candidata = "mira-izquierda";
    if (Math.abs(oy) > Math.abs(ox) && Math.abs(oy) > 0.3) candidata = oy < 0 ? "mira-arriba" : "mira-abajo";
    else if (ox > 0.12) candidata = "mira-derecha";
    if (candidata !== this.candidata) {
      this.candidata = candidata;
      this.desdeCandidata = ahora;
    }
    if (candidata !== this.poseMirada && ahora - this.desdeCandidata > 220) this.poseMirada = candidata;

    if (this.reducido || !this.svg) return;

    // física: salto con gravedad + resorte de aplastado
    const S = this.salto;
    S.vy += 2400 * dt;
    S.y += S.vy * dt;
    if (S.y > 0) {
      if (S.vy > 150) S.va += S.vy * 0.016;
      S.y = 0;
      S.vy = 0;
    }
    S.va += (-190 * S.aplastar - 15 * S.va) * dt;
    S.aplastar += S.va * dt;
    const estirar = clamp(-S.vy / 2800, -0.1, 0.14);

    // respiración, inclinación hacia donde mira y vaivén
    const vel = this.durmiendo ? 0.5 : 1;
    const resp = Math.sin(((t * 2 * Math.PI) / 3.4) * vel) * (this.durmiendo ? 0.022 : 0.014);
    const triste = pose === "triste" ? 1 : 0;
    this.cuerpo.rot = lerp(this.cuerpo.rot, this.mirada.x * 4 + Math.sin(t * 1.2) * 1.1, 1 - Math.pow(0.05, dt));
    this.cuerpo.x = lerp(this.cuerpo.x, this.mirada.x * 1.5, 1 - Math.pow(0.05, dt));
    const sy = 1 + resp + estirar - S.aplastar * 0.05 - triste * 0.035;
    const sx = 1 - resp * 0.7 - estirar * 0.6 + S.aplastar * 0.05 + triste * 0.02;
    const alto = S.y * (r.width / 300);
    this.svg.style.transform = `translate(${this.cuerpo.x.toFixed(2)}%, ${alto.toFixed(2)}px) rotate(${this.cuerpo.rot.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
  }
}
