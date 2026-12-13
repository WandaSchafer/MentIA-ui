import React, { useState } from "react";
import { Send } from "lucide-react";
import { ApiError, mentiaApi, type TestPushResult } from "../services/api";
import { Button, Panel, TextField } from "../ui";

const failureDescriptions: Record<string, string> = {
  UNAUTHORIZED: "El proveedor exige autenticación válida (HTTP 401). Revisar la configuración VAPID del backend.",
  FORBIDDEN: "El proveedor rechazó la autorización (HTTP 403). Revisar las claves VAPID del backend y renovar las notificaciones en el perfil.",
  RATE_LIMITED: "El proveedor limitó los envíos (HTTP 429). Esperá unos minutos antes de reintentar.",
  PROVIDER_UNAVAILABLE: "El proveedor de notificaciones tuvo un error (HTTP 5xx). Volvé a intentar más tarde.",
  REJECTED: "El proveedor rechazó la solicitud. Revisar la configuración y el estado HTTP del envío en el backend.",
  CONNECTION_FAILED: "El backend no pudo conectarse al proveedor de notificaciones. Revisar su conexión de salida y los tiempos de espera.",
  FAILED: "Se produjo un error interno al preparar o enviar el aviso. Revisar el backend.",
};

/** Diagnóstico de administración con códigos seguros, sin URLs de suscripción ni secretos. */
export function describeTestPush(result: TestPushResult): string {
  if (result.devices === 0) return "Esa cuenta no tiene el recordatorio activado en ningún dispositivo.";
  const parts: string[] = [];
  if (result.sent) parts.push(`Aviso enviado a ${result.sent} ${result.sent === 1 ? "dispositivo" : "dispositivos"}.`);
  if (result.removed) parts.push(`${result.removed} ${result.removed === 1 ? "suscripción ya no existía y se borró" : "suscripciones ya no existían y se borraron"}.`);
  if (result.failed && Object.keys(result.failures ?? {}).length === 0) parts.push(`${result.failed} ${result.failed === 1 ? "envío falló" : "envíos fallaron"}. Esta versión de la API no informa el motivo. Actualizá el backend para verlo en este panel.`);
  for (const [code, count] of Object.entries(result.failures ?? {})) {
    parts.push(`${count} ${count === 1 ? "dispositivo" : "dispositivos"} · ${failureDescriptions[code] ?? "El servidor informó un fallo de envío."}`);
  }
  return parts.join(" ");
}

/**
 * Herramienta de debug para admins: manda un aviso de prueba a una cuenta elegida por su alias. El alias se escribe a
 * mano: el panel no lista usuarios.
 */
export function AdminPushTest({ token }: { token: string }) {
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function send(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      setMessage(describeTestPush(await mentiaApi.sendTestPush(token, username.trim().toLowerCase())));
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "No pudimos mandar el aviso. Probá de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel as="section" className="screen-section" aria-label="Probar notificaciones">
      <h2>Probar notificaciones</h2>
      <p className="screen-note">
        Herramienta de debug: manda ahora el aviso de recordatorio a una cuenta, sin mirar su racha. La cuenta tiene que
        haber activado el recordatorio en su navegador. No cuenta como el aviso del día.
      </p>
      <form className="admin-push-form" onSubmit={send}>
        <TextField label="Alias de la cuenta" required maxLength={30} autoComplete="off"
          value={username} onChange={(e) => setUsername(e.target.value)} />
        <Button type="submit" icon={<Send aria-hidden="true" size={18} />} disabled={busy || !username.trim()}>
          {busy ? "Enviando…" : "Enviar aviso de prueba"}
        </Button>
      </form>
      {message && <p role="status" className="admin-message">{message}</p>}
      {error && <p role="alert" className="admin-message" data-tone="danger">{error}</p>}
    </Panel>
  );
}
