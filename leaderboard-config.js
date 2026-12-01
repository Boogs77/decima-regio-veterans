/* Firebase project used by the online leaderboard (the same project as Save Classic Arcade 1 and 2, another collection).
   Leave projectId and apiKey empty to keep the scores on each phone only.
   These values identify the project and are meant to be public: access is limited by firestore.rules. */
window.LEADERBOARD_CONFIG = {
  projectId: 'save-classic-arcade',
  apiKey: 'AIzaSyAEEe-8up4YQbayXDLph_3HQh4Rv0JWlpY',
  collection: 'scores3'
};
