import { defineConfig } from 'vite'
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const DOSSIER_SOUVENIRS = resolve(import.meta.dirname, 'public/assets/souvenirs')
const ID = 'virtual:souvenirs-disponibles'

/**
 * Module virtuel listant les images présentes dans public/assets/souvenirs/.
 * Le code charge une image seulement si elle existe (pas de 404 dans la console) ;
 * déposer un nouveau fichier recharge la page en développement.
 */
function souvenirsDisponibles() {
  const lister = () => {
    try {
      return readdirSync(DOSSIER_SOUVENIRS).filter((f) => /\.(webp|jpe?g|png)$/i.test(f))
    } catch {
      return []
    }
  }
  return {
    name: 'souvenirs-disponibles',
    resolveId: (id) => (id === ID ? '\0' + ID : null),
    load: (id) => (id === '\0' + ID ? `export default ${JSON.stringify(lister())};` : null),
    configureServer(server) {
      server.watcher.add(DOSSIER_SOUVENIRS)
      const recharger = (fichier) => {
        if (!resolve(fichier).startsWith(DOSSIER_SOUVENIRS)) return
        const mod = server.moduleGraph.getModuleById('\0' + ID)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', recharger)
      server.watcher.on('unlink', recharger)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Sur GitHub Pages, le site est servi sous /musee-du-temps-2006-2046/ (build lancé par GitHub Actions).
  base: process.env.GITHUB_ACTIONS ? '/musee-du-temps-2006-2046/' : '/',
  plugins: [souvenirsDisponibles()],
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
})
