import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** 生产打包注入标准安全 CSP：防护明文与 iframe 注入，同时保留未来按需使用 HTTPS 联网能力 */
function standardCspPlugin(): Plugin {
  return {
    name: 'qingya-standard-csp',
    apply: 'build',
    transformIndexHtml(html) {
      const cspTag =
        '    <meta http-equiv="Content-Security-Policy" content="default-src \'self\' data: blob:; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob: https:; connect-src \'self\' https:; frame-src \'none\'; object-src \'none\';" />';
      return html.replace(
        '<meta name="theme-color"',
        `${cspTag}\n    <meta name="theme-color"`,
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), standardCspPlugin()],
  base: './',
});
