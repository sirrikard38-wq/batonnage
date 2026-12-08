// Proširuje app.json. Za GitHub Pages aplikacija živi na podadresi (npr. /batonnage),
// pa se ta putanja zadaje varijablom EXPO_BASE_URL kod web builda.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...(config.experiments || {}),
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {})
  }
});
