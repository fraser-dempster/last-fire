import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// The browser tests have a backend of their own, on another port.
const api = `http://127.0.0.1:${process.env.API_PORT ?? 3001}`;

/**
 * What the pages may load and run, so text that ever slips through as code does nothing. Only in
 * the build, because the dev server needs scripts this would block.
 */
function contentPolicy(): Plugin {
  let policy: string;
  return {
    name: 'content-policy',
    apply: 'build',
    configResolved({ env }) {
      const backend = env.VITE_API_URL ? ` ${new URL(env.VITE_API_URL).origin}` : '';
      policy = [
        "default-src 'none'",
        "script-src 'self'",
        "style-src 'self'",
        "font-src 'self' data:", // Vite puts the smallest font straight into the CSS.
        "img-src 'self'",
        `connect-src 'self'${backend}`,
        "base-uri 'none'",
        "form-action 'none'",
        "require-trusted-types-for 'script'",
        "trusted-types 'none'",
      ].join('; ');
    },
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        injectTo: 'head-prepend',
      },
    ],
  };
}

export default defineConfig({
  plugins: [react(), contentPolicy()],
  server: { proxy: { '/api': api } },
  build: { rollupOptions: { input: ['index.html', 'art.html', 'privacy.html'] } },
});
