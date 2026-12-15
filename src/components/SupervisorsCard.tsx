import React, { useEffect, useState } from "react";
import { Copy, HeartHandshake, KeyRound } from "lucide-react";
import { useJourney } from "../context/JourneyContext";
import { ApiError, mentiaApi, type SupervisionInvite, type SupervisionLink } from "../services/api";
import { Button, Panel } from "../ui";

const timeFormat = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/**
 * Quién acompaña a la persona supervisada (E2-03). Ella decide: genera el código que invita a alguien y puede
 * dejar de compartir su resumen cuando quiera. Invitar es su consentimiento.
 */
export function SupervisorsCard() {
  const { token } = useJourney();
  const [links, setLinks] = useState<SupervisionLink[] | null>(null);
  const [invite, setInvite] = useState<SupervisionInvite | null>(null);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    mentiaApi.supervisors(token)
      .then((list) => active && setLinks(list))
      .catch(() => active && setError("No pudimos cargar quién te acompaña."));
    return () => { active = false; };
  }, [token]);

  async function createInvite() {
    if (!token) return;
    setWorking(true);
    setError("");
    setCopied(false);
    try {
      setInvite(await mentiaApi.createSupervisionInvite(token));
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "No pudimos generar el código. Probá de nuevo.");
    } finally {
      setWorking(false);
    }
  }

  async function copy() {
    if (!invite) return;
    try {
      await navigator.clipboard.writeText(invite.code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function remove(link: SupervisionLink) {
    if (!token) return;
    setWorking(true);
    setError("");
    try {
      await mentiaApi.revokeSupervisionLink(token, link.linkId);
    } catch (failure) {
      if (!(failure instanceof ApiError && failure.code === "LINK_NOT_FOUND")) {
        setError("No pudimos quitar a esa persona. Probá de nuevo.");
        setWorking(false);
        return;
      }
    }
    setLinks((list) => (list ?? []).filter((l) => l.linkId !== link.linkId));
    setConfirming(null);
    setWorking(false);
  }

  return (
    <Panel as="section" className="screen-section" aria-labelledby="te-acompanan-titulo">
      <div className="account-head">
        <div>
          <h2 id="te-acompanan-titulo">Quién te acompaña</h2>
          <p>Las personas que sumes ven tu racha, tus días de entrenamiento y tus logros. No ven tus respuestas.</p>
        </div>
      </div>

      {links == null && !error && <p role="status" className="screen-note">Cargando…</p>}
      {links?.length === 0 && <p className="supervisor-empty">Todavía no te acompaña nadie.</p>}
      {!!links?.length && (
        <ul className="supervised-list">
          {links.map((link) => (
            <li key={link.linkId} className="supervisor-row">
              <span className="supervised-avatar" aria-hidden="true">{link.username.charAt(0).toUpperCase()}</span>
              <span className="supervised-person-text"><strong>{link.username}</strong><span>Te acompaña</span></span>
              {confirming === link.linkId ? (
                <span className="supervised-remove-actions">
                  <Button size="sm" variant="secondary" disabled={working} onClick={() => setConfirming(null)}>No</Button>
                  <Button size="sm" className="supervised-remove-confirm" disabled={working} onClick={() => remove(link)}
                    aria-label={`Sí, quitar a ${link.username}`}>
                    Sí, quitar
                  </Button>
                </span>
              ) : (
                <button className="flow-link supervisor-row-remove" onClick={() => setConfirming(link.linkId)}
                  aria-label={`Quitar a ${link.username}`}>
                  Quitar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {invite ? (
        <div className="invite-code" role="status">
          <p>Pasale este código a la persona que quieras sumar. Sirve una sola vez.</p>
          <code className="account-code select-all">{invite.code}</code>
          <p className="screen-note">Vence el {timeFormat.format(new Date(invite.expiresAt))}.</p>
          <div className="supervised-remove-actions">
            <Button size="sm" variant="secondary" icon={<Copy size={16} aria-hidden="true" />} onClick={copy}>
              {copied ? "Copiado" : "Copiar código"}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setInvite(null)}>Listo</Button>
          </div>
        </div>
      ) : (
        <Button variant="secondary" icon={links?.length ? <KeyRound size={18} aria-hidden="true" /> : <HeartHandshake size={18} aria-hidden="true" />}
          disabled={working} onClick={createInvite}>
          {links?.length ? "Sumar a otra persona" : "Invitar a alguien"}
        </Button>
      )}
      {error && <p role="alert" className="supervisor-error">{error}</p>}
    </Panel>
  );
}
