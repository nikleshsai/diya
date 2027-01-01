import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif']);
const MIME_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
};

function customAariFolderPlugin(): Plugin {
  const virtualModuleId = 'virtual:custom-aari';
  const resolvedVirtualModuleId = '\0' + virtualModuleId;
  let folderPath = '';

  const listImages = (): string[] => {
    if (!folderPath || !fs.existsSync(folderPath)) return [];
    return fs
      .readdirSync(folderPath, { withFileTypes: true })
      .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  };

  return {
    name: 'diya-custom-aari-folder',
    configResolved(config) {
      folderPath = path.resolve(config.root, 'custom-aari');
    },
    resolveId(id) {
      if (id === virtualModuleId) return resolvedVirtualModuleId;
      return null;
    },
    load(id) {
      if (id !== resolvedVirtualModuleId) return null;
      const files = listImages();
      const entries = files.map((fileName) => ({
        fileName,
        url: `/custom-aari-assets/${encodeURIComponent(fileName)}`,
      }));
      return `export default ${JSON.stringify(entries)};`;
    },
    configureServer(server) {
      if (folderPath) {
        server.watcher.add(folderPath);
        const triggerReload = (file: string) => {
          if (path.dirname(path.resolve(file)) === folderPath) {
            const mod = server.moduleGraph.getModuleById(resolvedVirtualModuleId);
            if (mod) server.moduleGraph.invalidateModule(mod);
            server.ws.send({ type: 'full-reload' });
          }
        };
        server.watcher.on('add', triggerReload);
        server.watcher.on('unlink', triggerReload);
        server.watcher.on('change', triggerReload);
      }

      server.middlewares.use('/custom-aari-assets', (req, res, next) => {
        const rawName = decodeURIComponent((req.url ?? '').split('?')[0].replace(/^\/+/, ''));
        if (!rawName || rawName.includes('..') || rawName.includes('/') || rawName.includes('\\')) {
          return next();
        }
        const target = path.join(folderPath, rawName);
        if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
          return next();
        }
        const ext = path.extname(rawName).toLowerCase();
        res.setHeader('Content-Type', MIME_TYPES[ext] ?? 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-cache');
        fs.createReadStream(target).pipe(res);
      });
    },
    generateBundle() {
      const files = listImages();
      for (const fileName of files) {
        const source = fs.readFileSync(path.join(folderPath, fileName));
        this.emitFile({
          type: 'asset',
          fileName: `custom-aari-assets/${fileName}`,
          source,
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), customAariFolderPlugin()],
  server: {
    port: Number(process.env.PORT) || 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_ORIGIN || 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    dedupe: ['react', 'react-dom', 'three'],
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'three', '@react-three/fiber', 'framer-motion', 'gsap', 'lucide-react'],
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber'],
          motion: ['framer-motion', 'gsap'],
        },
      },
    },
  },
});
