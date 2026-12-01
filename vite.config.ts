import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

// In development, Vite answers any path with the game (SPA fallback). This plugin returns the
// real 404 page for extensionless addresses that are not the game. In production, the hosting server
// uses 404.html and 500.html (see docs/16-guia-de-extensao.md).
function notFoundPage(): Plugin {
  return {
    name: 'pagina-404',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '/').split('?')[0];
        const wantsHtml = req.method === 'GET' && (req.headers.accept ?? '').includes('text/html');
        const internal = url === '/' || url.startsWith('/@') || url.startsWith('/src/') || url.startsWith('/node_modules/');
        if (!wantsHtml || internal || /\.[a-z0-9]+$/i.test(url)) return next();
        const file = resolve(server.config.root, '404.html');
        if (!existsSync(file)) return next();
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(readFileSync(file, 'utf8'));
      });
    },
  };
}

export default defineConfig({
  plugins: [notFoundPage()],
  server: { port: 5173 },
  build: {
    target: 'es2020',
    // Phaser (~1.2 MB) in its own file: the browser caches it and does not download it again on every game change
    chunkSizeWarningLimit: 1300,
    // besides the game, publishes the sprite catalog, the story book, the manuscript and the error pages
    rollupOptions: {
      input: {
        main: 'index.html',
        sprites: 'sprites.html',
        history: 'history.html',
        manuscript: 'manuscript.html',
        book: 'book.html',
        notFound: '404.html',
        serverError: '500.html',
      },
      // canvasGuard goes along, at the start of the same file: it must run BEFORE Phaser (if it were in another
      // file, the browser would run the Phaser file first and the game would crash where pixel reads are blocked)
      output: { manualChunks: id => (id.includes('node_modules/phaser') || id.endsWith('/src/canvasGuard.ts') ? 'phaser' : undefined) },
    },
  },
});
