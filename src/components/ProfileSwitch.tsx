import React from "react";
import { HeartHandshake, Zap } from "lucide-react";
import { useJourney } from "../context/JourneyContext";
import { Button, Panel } from "../ui";

/**
 * Cambio entre entrenar y acompañar (E2-02): quien acompaña también entrena, con un perfil aparte en la misma
 * cuenta. Una cuenta supervisada no puede acompañar, así que no lo ve.
 */
export function ProfileSwitch() {
  const { role, profiles, switchProfile, busy, isSupervisor } = useJourney();
  if (!role || role === "SUPERVISED") return null;
  const account = profiles.find((p) => p !== "SUPERVISOR") ?? "USER";
  const enabled = profiles.includes("SUPERVISOR");
  return (
    <Panel as="section" className="screen-section" aria-labelledby="acompanar-titulo">
      <div className="account-head">
        <div>
          <h2 id="acompanar-titulo">{isSupervisor ? "Perfil acompañante" : "Acompañar a alguien"}</h2>
          <p>
            {isSupervisor
              ? "Estás acompañando. Para jugar tus sesiones, volvé a tu perfil de entrenamiento."
              : "Si alguien te invitó a seguir su entrenamiento, pasá al perfil acompañante y escribí su código. Tu entrenamiento queda igual."}
          </p>
        </div>
      </div>
      <div className="profile-switch">
        {isSupervisor ? (
          <Button variant="secondary" icon={<Zap size={18} aria-hidden="true" />} disabled={busy} onClick={() => switchProfile(account)}>
            Volver a entrenar
          </Button>
        ) : (
          <Button variant="secondary" icon={<HeartHandshake size={18} aria-hidden="true" />} disabled={busy}
            onClick={() => switchProfile("SUPERVISOR")}>
            {enabled ? "Cambiar a acompañante" : "Activar perfil acompañante"}
          </Button>
        )}
      </div>
    </Panel>
  );
}
