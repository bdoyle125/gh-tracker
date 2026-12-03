import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  'connect-src https://api.github.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'"
].join('; ')

// Adds the CSP meta tag to production builds only; the Vite dev server needs inline scripts and websockets.
function contentSecurityPolicy(): Plugin {
  return {
    name: 'gh-tracker-csp',
    apply: 'build',
    transformIndexHtml() {
      const cspTag = {
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: CONTENT_SECURITY_POLICY
        },
        injectTo: 'head-prepend' as const
      }
      return [cspTag]
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Relative base + hash routing lets the build run from any GitHub Pages path.
  base: './',
  plugins: [vue(), tailwindcss(), contentSecurityPolicy()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
