// Indicateur d'attente, fallback de tous les <Suspense> (étape 12).
// Une ligne fine traversée par un éclat, là où « Bonjour, » de l'accueil
// animé apparaît. Styles dans app/globals.css (.loading).
export function LoadingIndicator() {
  return (
    <div role="status" className="loading stage">
      <span className="sr-only">Chargement</span>
      <div aria-hidden="true" className="loading-slot">
        <div className="loading-line">
          <div className="loading-glint" />
        </div>
      </div>
    </div>
  );
}
