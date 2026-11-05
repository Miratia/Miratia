"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

// Accueil animé, juste après la connexion (étape 11, décisions 28 et 29).
// Les animations sont en CSS (app/globals.css) ; ce composant ne fait
// qu'enchaîner les phases :
// intro : halos, « Bonjour, », prénom, reflet ;
// leave : l'accueil s'efface ;
// enter : le dashboard apparaît élément par élément.
type Phase = "intro" | "leave" | "enter";

// Écart entre « départ » (effacement) et apparition du dashboard.
const DASHBOARD_AFTER_LEAVE_MS = 550;

// Dernier accueil joué dans cet onglet. Un retour arrière vers le dashboard
// réaffiche la même page : on ne rejoue pas l'accueil.
let lastPlayedId: string | null = null;

// Minutage, en ms depuis le début de l'accueil.
function timing(letterCount: number) {
  // Décision 29 : les lettres tiennent dans 550 ms au plus.
  const stagger = Math.min(50, 550 / Math.max(1, letterCount));
  const lettersEnd = 600 + letterCount * stagger + 650;
  const gloss = lettersEnd - 100;
  const leave = gloss + 1250;
  return { stagger, gloss, leave };
}

export function Welcome({ id, name }: { id: string; name: string }) {
  // Décidé une fois, au premier affichage.
  const [show] = useState(() => lastPlayedId !== id);
  return show ? <WelcomeIntro id={id} name={name} /> : null;
}

function WelcomeIntro({ id, name }: { id: string; name: string }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const timers = useRef<number[]>([]);

  // Array.from découpe correctement les lettres accentuées.
  const letters = Array.from(name).map((letter) => (letter === " " ? " " : letter));
  const { stagger, gloss, leave } = timing(letters.length);

  const scheduleLeave = useCallback((delay: number) => {
    timers.current.push(
      window.setTimeout(() => setPhase("leave"), delay),
      window.setTimeout(() => setPhase("enter"), delay + DASHBOARD_AFTER_LEAVE_MS),
    );
  }, []);

  useEffect(() => {
    lastPlayedId = id;
    // Retire ?bienvenue=… de l'adresse : un rechargement ne rejoue pas
    // l'accueil. Sans recharger la page (API History, prise en charge par Next).
    window.history.replaceState(null, "", "/");
    scheduleLeave(leave);
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.length = 0;
    };
  }, [id, leave, scheduleLeave]);

  // Passer : effacement tout de suite, puis le dashboard.
  const skip = useCallback(() => {
    if (phase !== "intro") return;
    timers.current.forEach(clearTimeout);
    timers.current.length = 0;
    scheduleLeave(0);
  }, [phase, scheduleLeave]);

  // Échap passe aussi l'accueil (Entrée et Espace : via le bouton).
  useEffect(() => {
    if (phase !== "intro") return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") skip();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, skip]);

  // Après l'effacement : un repère invisible reste dans la page, pour que
  // les apparitions du dashboard se jouent (voir app/globals.css).
  if (phase === "enter") return <div className="welcome" data-phase="enter" hidden />;

  return (
    <div className="welcome" data-phase={phase}>
      <div className="welcome-text stage">
        <p className="welcome-hello">Bonjour,</p>
        <p
          className="welcome-name"
          style={{ "--letters": letters.length } as CSSProperties}
        >
          {/* Lu par les lecteurs d'écran, une seule fois. */}
          <span className="sr-only">{name}</span>
          <span aria-hidden="true">
            {letters.map((letter, index) => (
              <span
                key={index}
                className="welcome-letter"
                style={{ animationDelay: `${600 + index * stagger}ms` }}
              >
                {letter}
              </span>
            ))}
            {/* Reflet : seconde couche superposée au prénom, en un seul bloc. */}
            <span className="welcome-gloss" style={{ animationDelay: `${gloss}ms` }}>
              {letters.join("")}
            </span>
          </span>
        </p>
      </div>
      <button
        type="button"
        className="welcome-skip"
        aria-label="Passer l'accueil"
        onClick={skip}
        autoFocus
      />
    </div>
  );
}
