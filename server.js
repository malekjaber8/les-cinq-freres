const express = require('express');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 8080;
const ROOT = __dirname;

// Forcer UTF-8 sur tous les fichiers HTML
app.use((req, res, next) => {
  if (req.path.endsWith('.html') || req.path === '/' || !path.extname(req.path)) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
  }
  next();
});

// Bloque l'accès direct à des fichiers/dossiers internes sensibles,
// même s'ils existent sur le disque (defense en profondeur, en plus
// du .gitignore qui les empêche d'être déployés). Placé AVANT
// express.static pour intercepter la requête avant qu'elle ne soit
// servie. Le chemin est décodé une seule fois (comme le fait
// express.static en interne) pour détecter aussi les adresses
// encodées (ex. /%73cripts/...), et les règles sont insensibles à
// la casse pour couvrir /Scripts/, /SERVER.JS, etc.
const BLOCKED_PATHS = [
  /(^|\/)\.[^/]+/i,            // tout fichier/dossier commençant par un point (.git, .gitignore, .env...)
  /^\/scripts(\/|$)/i,
  /^\/node_modules(\/|$)/i,
  /^\/server\.js$/i,
  /\.md$/i,
  /^\/package(-lock)?\.json$/i
];
app.use((req, res, next) => {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch (e) {
    return res.status(404).sendFile(path.join(ROOT, '404.html'));
  }
  if (BLOCKED_PATHS.some(re => re.test(decodedPath))) {
    return res.status(404).sendFile(path.join(ROOT, '404.html'));
  }
  next();
});

// Servir les fichiers statiques
app.use(express.static(ROOT, {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
    }
  }
}));

// Anciens URLs sans extension → redirection 301 vers le catalogue
app.get('*', (req, res) => {
  const hasExtension = path.extname(req.path) !== '';
  if (!hasExtension) {
    return res.redirect(301, '/catalogue.html');
  }
  res.status(404).sendFile(path.join(ROOT, '404.html'));
});

app.listen(PORT, () => console.log(`Site en ligne sur le port ${PORT}`));
