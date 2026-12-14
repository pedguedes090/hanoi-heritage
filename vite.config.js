import { defineConfig } from 'vite';

// Tunnels (ngrok, cloudflared, tailscale funnel) arrive with a foreign Host header,
// which Vite 8 rejects by default. Wildcard entries keep future tunnels working
// without editing this file again. Set TUNNEL=1 when the page is served over https
// through a tunnel so the HMR socket points at the public origin instead of localhost.
const tunnel = process.env.TUNNEL === '1';

// GitHub Pages serves a project site from /<repo>/, so the build needs that base.
// Local dev keeps base '/' so the ngrok tunnel and :5173 behave as usual.
const base = process.env.GH_PAGES ? '/hanoi-heritage/' : '/';

export default defineConfig({
  root: '.',
  base,
  server: {
    port: 5173,
    host: true,
    open: false,
    allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.io', '.trycloudflare.com', '.loca.lt', '.ts.net'],
    hmr: tunnel ? { protocol: 'wss', clientPort: 443 } : undefined,
  },
  preview: {
    port: 4173,
    host: true,
    allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.io', '.trycloudflare.com', '.loca.lt', '.ts.net'],
  },
  build: { outDir: 'dist', assetsInlineLimit: 2048, target: 'es2020' },
});
