// Réglages de la page des auteurs.
//
// Les jetons d'API CloudKit sont publics par nature (ils sont dans toute page
// web qui utilise CloudKit JS) : ce sont les rôles de sécurité qui protègent
// les données. Sans le rôle « Auteur », un compte connecté ne lit ni le
// catalogue ni les brouillons. Voir docs/backend.md.
//
// La page vise la Production, sauf avec `?env=development` dans l'adresse
// (ou si le jeton de Production n'est pas encore renseigné).

window.ESSAYER = {
  container: 'iCloud.com.cabbry.essayer',
  team: 'R6TQZGC68V', // pour les liens vers la console CloudKit
  tokens: {
    development: 'eb5a4bdc419025d4f39b9068d083db591b9d621497870b876b25487ad8099f9b',
    production: '2a8ace7ca18cddce324a0c316084da8de821bfc91bb7c1f008b09aa5bf933d5d',
  },
};
