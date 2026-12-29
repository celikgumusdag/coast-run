import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

/**
 * GitHub Pages can't turn caching off, so every deployment is stamped with a
 * version that the page compares against `version.json` (see index.html).
 */
function deploymentVersion(sha = process.env.GITHUB_SHA): Plugin {
  const version = sha ? `v-${sha.slice(0, 8)}` : null;
  return {
    name: 'deployment-version',
    apply: 'build',
    transformIndexHtml: (html) => (version ? html.replace("'__VERSION__'", `'${version}'`) : html),
    generateBundle() {
      if (!version) return;
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: `${JSON.stringify({ version })}\n`,
      });
    },
  };
}

/** The number under the loading bar: the release being built. */
const appVersion: Plugin = {
  name: 'app-version',
  transformIndexHtml: (html) => html.replace('__APP_VERSION__', pkg.version),
};

export default defineConfig({
  // Relative URLs, so the build works under any path (GitHub Pages serves /coast-run/).
  base: './',
  plugins: [deploymentVersion(), appVersion],
  // Keeps media queries and nesting readable for iPhones older than the Vite default.
  build: {
    cssTarget: 'safari15',
    // Three.js changes far less often than the game, so returning players keep it in their cache.
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } },
    },
  },
  test: { include: ['tests/unit/**/*.test.ts'], passWithNoTests: true },
});
