/**
 * Dynamic layer over app.json. Only `npm run build:web` sets GOAT_BASE_URL
 * (the GitHub Pages subpath), so `npm run web` and the native builds keep
 * serving from the domain root.
 */
module.exports = ({ config }) => {
  const baseUrl = process.env.GOAT_BASE_URL;
  if (!baseUrl) {
    return config;
  }
  return { ...config, experiments: { ...config.experiments, baseUrl } };
};
