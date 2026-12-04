/// <reference types="vitest" />
import { createHash } from 'node:crypto';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Keeps the strict `script-src 'self'` Content Security Policy working in dev.
 * Vite injects one inline React-Refresh preamble during development; instead of
 * loosening the policy with 'unsafe-inline', we whitelist that exact script by
 * its SHA-256 hash. Production builds contain no inline scripts.
 */
function cspHashPlugin(): Plugin {
  return {
    name: 'careeros-csp-hash',
    enforce: 'post',
    apply: 'serve',
    transformIndexHtml(html) {
      const hashes: string[] = [];
      const inlineScript = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
      let match: RegExpExecArray | null;
      while ((match = inlineScript.exec(html)) !== null) {
        const body = match[1];
        if (body.trim().length === 0) continue;
        const digest = createHash('sha256').update(body).digest('base64');
        hashes.push(`'sha256-${digest}'`);
      }
      if (hashes.length === 0) return html;
      return html.replace(
        /script-src 'self';/,
        `script-src 'self' ${hashes.join(' ')};`,
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), cspHashPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    // Manus preview/published domains must be explicitly trusted.
    allowedHosts: ['.manus.computer', '.manus.space'],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: 'dist/client',
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    css: false,
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
