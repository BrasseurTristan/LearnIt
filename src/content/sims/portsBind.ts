import { Camera, Container, Database, KeyRound, Laptop, Server } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 12
const DT = 0.25

/** Un serveur du homelab, trois services : qui doit écouter où, et que laisse passer le pare-feu ? */
export function simulatePortsBind(config: SimConfig): SimResult {
  const web = config.settings.web ?? '127.0.0.1'
  const db = config.settings.db ?? '0.0.0.0'
  const fw = config.settings.fw ?? 'off'

  // Le pare-feu de l'hôte (« web » : seul 3000 ouvert ; « web-ssh » : 22 et 3000).
  const fwAllows = (port: number) => fw === 'off' || port === 3000 || (fw === 'web-ssh' && port === 22)
  const webOk = web === '0.0.0.0' && fwAllows(3000)
  const sshOk = fwAllows(22)
  const dbExposed = db === '0.0.0.0' && fwAllows(5432)

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let pages = 0
  let refused = 0
  let scans = 0
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const badges: SimFrame['badges'] = {}
    // Le PC ouvre le tableau de bord toutes les secondes.
    if (k % 4 === 0) {
      if (webOk) {
        pages++
        events.push({ t, path: ['pc', 'srv', 'web', 'srv', 'pc'], kind: 'req', dur: 2 })
        // Le tableau de bord interroge sa base en local, par 127.0.0.1 : ça marche dans tous les cas.
        events.push({ t: t + 0.9, path: ['web', 'db', 'web'], kind: 'res', dur: 0.8 })
      } else {
        refused++
        events.push({ t, path: ['pc', 'srv', 'pc'], kind: 'err', dur: 1.4 })
      }
    }
    // SSH toutes les 2 s.
    if (k % 8 === 2) {
      events.push(
        sshOk
          ? { t, path: ['pc', 'srv', 'ssh', 'srv', 'pc'], kind: 'hs', dur: 2 }
          : { t, path: ['pc', 'srv'], kind: 'err', dur: 1, stopAt: 0.9 },
      )
    }
    // La caméra compromise scanne le port 5432 toutes les 1,5 s.
    if (k % 6 === 3) {
      if (dbExposed) {
        scans++
        events.push({ t, path: ['cam', 'srv', 'db', 'srv', 'cam'], kind: 'err', dur: 2 })
      } else if (fwAllows(5432)) events.push({ t, path: ['cam', 'srv', 'cam'], kind: 'err', dur: 1.4 })
      else events.push({ t, path: ['cam', 'srv'], kind: 'err', dur: 1, stopAt: 0.9 })
    }

    badges.web = webOk ? { text: 'écoute 0.0.0.0:3000', status: 'ok' } : { text: `écoute ${web}:3000`, status: web === '0.0.0.0' ? 'ok' : 'warn' }
    badges.db = dbExposed ? { text: 'exposée au LAN', status: 'hot' } : { text: `écoute ${db}:5432`, status: 'ok' }
    badges.ssh = sshOk ? { text: 'écoute 0.0.0.0:22', status: 'ok' } : { text: 'bloqué par le pare-feu', status: 'hot' }
    if (fw !== 'off') badges.srv = { text: fw === 'web' ? 'pare-feu : 3000' : 'pare-feu : 22, 3000', status: 'ok' }
    else if (!webOk && k % 4 < 2) badges.srv = { text: 'connexion refusée', status: 'warn' }

    frames.push({ t, load: {}, down: [], badges, metrics: { pages, refused, scans } })
    k++
  }

  const checks = [
    {
      label: 'Le tableau de bord s’ouvre depuis le PC',
      ok: webOk,
      detail: webOk
        ? `${pages} pages servies sur 192.168.1.10:3000`
        : 'connexion refusée : le service n’écoute que sur 127.0.0.1, que le PC ne peut pas atteindre',
    },
    {
      label: 'La base de données reste invisible depuis le LAN',
      ok: !dbExposed,
      detail: dbExposed
        ? `la caméra atteint le port 5432 ${scans} fois`
        : db === '127.0.0.1'
          ? 'Postgres n’écoute que sur 127.0.0.1'
          : 'le pare-feu jette tout ce qui vise le port 5432',
    },
    {
      label: 'SSH reste accessible pour administrer',
      ok: sshOk,
      detail: sshOk ? 'le port 22 répond' : 'le pare-feu jette le port 22 : tu viens de t’enfermer dehors',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ web, db, fw, webOk, dbExposed, sshOk, pass }) }
}

function insight(o: { web: string; db: string; fw: string; webOk: boolean; dbExposed: boolean; sshOk: boolean; pass: boolean }) {
  if (o.pass)
    return o.db === '127.0.0.1'
      ? `Ça tient ! Le tableau de bord écoute sur toutes les interfaces (0.0.0.0) pour que le PC l’atteigne, la base n’écoute que sur 127.0.0.1 car seul le tableau de bord, sur la même machine, lui parle. ${
          o.fw === 'off' ? 'Tu peux ajouter une seconde barrière : le pare-feu, en autorisant 22 et 3000.' : 'Le pare-feu ajoute une seconde barrière.'
        }`
      : 'Ça tient, grâce au pare-feu seul : la base écoute encore sur toutes les interfaces. Le jour où une règle saute, elle est exposée. Fais-la écouter sur 127.0.0.1 : deux barrières valent mieux qu’une.'
  if (!o.webOk)
    return 'Le tableau de bord écoute sur 127.0.0.1, l’adresse de boucle locale : seule la machine elle-même peut le joindre. Le PC reçoit « connexion refusée ». Il doit écouter sur 0.0.0.0 (ou sur 192.168.1.10).'
  if (!o.sshOk)
    return 'Le pare-feu n’ouvre que le port 3000 : la prochaine connexion SSH est jetée, et tu n’as plus d’accès pour administrer le serveur. Ouvre toujours SSH avant d’activer un pare-feu à distance.'
  if (o.dbExposed)
    return 'Postgres écoute sur 0.0.0.0 et aucun pare-feu ne filtre : n’importe quel appareil du LAN, comme cette caméra compromise, peut tenter sa chance sur le port 5432. La base n’a besoin d’être jointe que depuis la machine elle-même.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-pc-srv', from: 'pc', to: 'srv', via: [[-6, -0.5]] },
  { id: 'e-cam-srv', from: 'cam', to: 'srv', via: [[-1, -5]] },
  { id: 'e-srv-web', from: 'srv', to: 'web' },
  { id: 'e-srv-db', from: 'srv', to: 'db', via: [[2.5, -0.5], [2.5, -4.5]] },
  { id: 'e-srv-ssh', from: 'srv', to: 'ssh', via: [[2.5, -0.5], [2.5, -8.5]] },
  { id: 'e-web-db', from: 'web', to: 'db', style: 'dashed' },
]

const bind = (id: string, label: string, def: string) => ({
  id,
  label,
  default: def,
  options: [
    { value: '127.0.0.1', label: '127.0.0.1', hint: 'Boucle locale : la machine elle-même seulement.' },
    { value: '0.0.0.0', label: '0.0.0.0', hint: 'Toutes les interfaces, donc tout le LAN.' },
  ],
})

export const portsBind: SandboxScenario = {
  id: 'ports-bind',
  title: 'Construis-le : pourquoi le service ne répond pas ?',
  situation: [
    'Ton serveur **192.168.1.10** fait tourner un **tableau de bord** web sur le port 3000, sa base **Postgres** sur le port 5432, et **SSH** sur le port 22.',
    'Depuis ton PC, le tableau de bord affiche « connexion refusée ». Et une caméra IP du LAN, mal sécurisée, scanne les ports de tout le monde.',
    'Choisis sur quelle adresse chaque service écoute, et ce que laisse passer le pare-feu du serveur.',
  ],
  goal: 'Le tableau de bord s’ouvre depuis le PC, la base reste invisible du LAN, et SSH répond toujours.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-6, 4] },
    { id: 'cam', shape: 'block', at: [-6, -5], icon: Camera, title: 'Caméra IP', subtitle: 'compromise', size: 0.9, height: 0.8 },
    { id: 'srv', shape: 'block', at: [-1, -0.5], color: 'lilac', icon: Server, title: 'Serveur', subtitle: '192.168.1.10', height: 1.4 },
    { id: 'web', shape: 'block', at: [6, -0.5], color: 'mint', icon: Container, title: 'Dashboard', subtitle: 'port 3000', size: 0.9, height: 1 },
    { id: 'db', shape: 'cylinder', at: [6, -4.5], color: 'mint', icon: Database, title: 'Postgres', subtitle: 'port 5432' },
    { id: 'ssh', shape: 'block', at: [6, -8.5], color: 'mint', icon: KeyRound, title: 'SSH', subtitle: 'port 22', size: 0.9, height: 1 },
  ],
  labels: [{ id: 'l-pc', node: 'pc', text: 'PC · 192.168.1.20', icon: Laptop, dy: 88 }],
  slots: [],
  pieces: [],
  settings: [
    bind('web', 'Adresse d’écoute du tableau de bord', '127.0.0.1'),
    bind('db', 'Adresse d’écoute de Postgres', '0.0.0.0'),
    {
      id: 'fw',
      label: 'Pare-feu du serveur',
      default: 'off',
      options: [
        { value: 'off', label: 'Désactivé', hint: 'Tous les ports en écoute sont joignables.' },
        { value: 'web', label: 'N’autoriser que 3000', hint: 'Tout le reste est jeté.' },
        { value: 'web-ssh', label: 'Autoriser 22 et 3000', hint: 'Tout le reste est jeté.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'pages', label: 'Pages servies', unit: '' },
    { key: 'refused', label: 'Connexions refusées', unit: '', danger: (v) => v > 0 },
    { key: 'scans', label: 'Scans réussis sur 5432', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulatePortsBind,
  speed: 1,
  hints: [
    '127.0.0.1 n’existe que sur la machine elle-même : un paquet venu du LAN ne peut pas l’atteindre.',
    'Qui a besoin de parler à Postgres ? Seulement le tableau de bord, qui tourne sur le même serveur.',
  ],
}
