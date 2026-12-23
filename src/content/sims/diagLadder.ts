import { Globe, Network, Search, ShieldCheck, Split } from 'lucide-react'
import type { IsoEdge, PacketKind } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const STEP = 3 // secondes par test
const DT = 0.25
const MAX_TESTS = 3

interface Test {
  label: string
  layer: number
  ok: boolean
  /** Ce que la commande affiche dans ce scénario. */
  out: string
  path: string[]
  kind: PacketKind
  stopAt?: number
}

// La panne de ce scénario : le pare-feu n'autorise pas VLAN 30 → 10.0.20.20:443 (règle oubliée).
export const TESTS: Record<string, Test> = {
  link: { label: 'ip link', layer: 1, ok: true, out: 'eth0 : UP, LOWER_UP', path: ['pc', 'sw'], kind: 'hs' },
  ip: { label: 'ip a', layer: 2, ok: true, out: 'inet 10.0.30.112/24', path: ['pc', 'sw', 'gw', 'sw', 'pc'], kind: 'hs' },
  gw: { label: 'ping 10.0.30.1', layer: 3, ok: true, out: '3/3 reçus, 0,4 ms', path: ['pc', 'sw', 'gw', 'sw', 'pc'], kind: 'req' },
  inet: { label: 'ping 1.1.1.1', layer: 4, ok: true, out: '3/3 reçus, 12 ms', path: ['pc', 'sw', 'gw', 'isp', 'gw', 'sw', 'pc'], kind: 'req' },
  dig: {
    label: 'dig jellyfin.home.arpa',
    layer: 5,
    ok: true,
    out: '→ 10.0.20.20',
    path: ['pc', 'sw', 'gw', 'sw', 'dns', 'sw', 'gw', 'sw', 'pc'],
    kind: 'hs',
  },
  nc: { label: 'nc -vz 10.0.20.20 443', layer: 6, ok: false, out: 'délai dépassé', path: ['pc', 'sw', 'gw'], kind: 'err', stopAt: 0.97 },
  tcpdump: { label: 'tcpdump sur le serveur', layer: 6, ok: false, out: '0 paquet vers :443', path: ['pc', 'sw', 'gw'], kind: 'err', stopAt: 0.97 },
  fwlog: { label: 'journal du pare-feu', layer: 6, ok: false, out: 'refusé : 10.0.30.112 → 10.0.20.20:443', path: ['pc', 'sw', 'gw'], kind: 'err', stopAt: 0.97 },
  curl: { label: 'curl -v https://jellyfin.home.arpa', layer: 7, ok: false, out: 'Trying 10.0.20.20:443… délai dépassé', path: ['pc', 'sw', 'gw'], kind: 'err', stopAt: 0.97 },
}

const DIAG: Record<string, string> = {
  link: 'le câble ou le Wi-Fi',
  ip: 'l’adresse IP (DHCP)',
  gw: 'la passerelle',
  dns: 'le DNS',
  fw: 'le pare-feu qui bloque le port',
  app: 'l’application Jellyfin',
}

/** Dépannage : choisir peu de tests, dans le bon ordre, et conclure sur une preuve. */
export function simulateDiagLadder(config: SimConfig): SimResult {
  const chosen = ['t1', 't2', 't3', 't4'].map((k) => config.settings[k] ?? 'none').filter((v) => v !== 'none' && TESTS[v])
  const diag = config.settings.diag ?? 'app'
  const tests = chosen.map((id) => ({ id, ...TESTS[id] }))
  const duration = Math.max(4, tests.length * STEP + 1.5)

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  tests.forEach((tst, i) => {
    const t = i * STEP + 0.25
    events.push({ t, path: tst.path, kind: tst.kind, dur: 0.3 * tst.path.length + 0.6, stopAt: tst.stopAt })
    if (tst.id === 'tcpdump') events.push({ t: t + 1, path: tst.path, kind: 'err', dur: 1.2, stopAt: 0.97 })
  })
  for (let t = 0; t < duration - 1e-9; t += DT) {
    const done = tests.filter((_, i) => i * STEP + 1.5 <= t)
    const last = done[done.length - 1]
    const badges: SimFrame['badges'] = {}
    if (last) badges.pc = { text: `${done.length}. ${last.label} : ${last.out}`, status: last.ok ? 'ok' : 'hot' }
    if (done.some((x) => x.id === 'tcpdump')) badges.srv = { text: 'en ligne · rien ne m’arrive', status: 'warn' }
    if (done.some((x) => x.id === 'dig')) badges.dns = { text: 'répond', status: 'ok' }
    if (done.some((x) => !x.ok)) badges.gw = { text: 'SYN jeté ?', status: 'warn' }
    frames.push({
      t,
      load: {},
      down: [],
      badges,
      metrics: { tests: done.length, ok: done.filter((x) => x.ok).length, fail: done.filter((x) => !x.ok).length },
    })
  }

  const timedOut = tests.some((x) => x.id === 'nc' || x.id === 'curl')
  const sawServer = tests.some((x) => x.id === 'tcpdump')
  const sawLog = tests.some((x) => x.id === 'fwlog')
  const found = diag === 'fw' && (sawLog || (timedOut && sawServer))
  // Un test réussi valide les couches en dessous ; après un échec, redescendre est légitime.
  const wasted = tests.find((x, i) => tests.slice(0, i).some((p) => p.ok && p.layer >= x.layer))
  const ordered = !wasted
  const few = tests.length >= 1 && tests.length <= MAX_TESTS

  const foundDetail =
    diag !== 'fw'
      ? `diagnostic « ${DIAG[diag] ?? diag} » : ${diag === 'app' ? 'une application en panne répondrait (refus ou erreur HTTP), pas un silence' : 'cette couche fonctionne dans ce scénario'}`
      : sawLog
        ? 'le journal du pare-feu montre la connexion refusée'
        : !timedOut
          ? 'aucun test n’a touché le port 443'
        : !sawServer
          ? 'délai dépassé : pare-feu, ou serveur éteint ? Rien ne le prouve encore'
          : 'le SYN part, n’arrive jamais au serveur pourtant en ligne : le pare-feu le jette'
  const checks = [
    { label: 'Panne trouvée, preuve à l’appui', ok: found, detail: foundDetail },
    { label: `Au plus ${MAX_TESTS} tests`, ok: few, detail: tests.length ? `${tests.length} test${tests.length > 1 ? 's' : ''} : ${tests.map((x) => x.label).join(' → ')}` : 'aucun test lancé' },
    { label: 'Aucun test sur une couche déjà validée', ok: ordered && tests.length > 0, detail: wasted ? `« ${wasted.label} » vient après un test plus haut déjà réussi` : 'chaque test apprend quelque chose de nouveau' },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration, frames, events, checks, pass, insight: insight({ tests, diag, found, ordered, few, timedOut: timedOut || sawLog, sawServer: sawServer || sawLog, pass }) }
}

function insight(o: { tests: { id: string }[]; diag: string; found: boolean; ordered: boolean; few: boolean; timedOut: boolean; sawServer: boolean; pass: boolean }) {
  if (o.pass)
    return 'Bien isolé ! Le SYN part du PC et n’arrive jamais au serveur : le pare-feu le jette, et ton test le prouve (capture sur le serveur, ou journal du pare-feu). Un test réussi valide toutes les couches en dessous : inutile de tout remonter un par un.'
  if (!o.timedOut)
    return 'Tes tests valident le lien, l’adresse, la passerelle ou Internet… qui marchent tous. Le service ne répond pas : commence plus haut, par le port lui-même (`nc -vz`), et ne redescends que s’il échoue.'
  if (!o.few)
    return 'Tu trouves la panne, mais en remontant les couches une par une. Un `ping 1.1.1.1` ou un `dig` qui réussit prouve d’un coup que tout ce qui est en dessous marche : saute directement là où ça casse.'
  if (o.diag !== 'fw')
    return 'Un délai dépassé n’est pas une erreur d’application : une application en panne refuse la connexion (RST, « Connection refused ») ou renvoie une erreur HTTP. Un silence total, c’est un paquet jeté en route.'
  if (!o.sawServer)
    return 'Délai dépassé : le pare-feu jette le paquet… ou le serveur est éteint. Pour trancher, regarde sur le serveur avec `tcpdump` (en ligne et rien n’arrive : c’est le chemin), ou lis le journal du pare-feu.'
  if (!o.ordered)
    return 'Les bons tests, mais dans le désordre : un test qui redescend vers une couche déjà validée ne t’apprend rien. Teste le port, puis observe le serveur.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-pc-sw', from: 'pc', to: 'sw', via: [[-1.5, 5]] },
  { id: 'e-dns-sw', from: 'dns', to: 'sw' },
  { id: 'e-srv-sw', from: 'srv', to: 'sw', via: [[-1.5, -3.5]] },
  { id: 'e-sw-gw', from: 'sw', to: 'gw' },
  { id: 'e-gw-isp', from: 'gw', to: 'isp', style: 'dashed' },
]

const testOptions = [
  { value: 'none', label: '— aucun —' },
  { value: 'link', label: 'ip link', hint: 'Le lien physique est-il monté ?' },
  { value: 'ip', label: 'ip a', hint: 'Ai-je une adresse IP ?' },
  { value: 'gw', label: 'ping 10.0.30.1', hint: 'La passerelle répond-elle ?' },
  { value: 'inet', label: 'ping 1.1.1.1', hint: 'Internet est-il joignable ?' },
  { value: 'dig', label: 'dig jellyfin.home.arpa', hint: 'Le nom se résout-il ?' },
  { value: 'nc', label: 'nc -vz 10.0.20.20 443', hint: 'Le port accepte-t-il une connexion ?' },
  { value: 'tcpdump', label: 'tcpdump sur le serveur', hint: 'Le serveur voit-il arriver mes paquets ?' },
  { value: 'fwlog', label: 'Journal du pare-feu', hint: 'A-t-il jeté ma connexion ?' },
  { value: 'curl', label: 'curl -v https://jellyfin…', hint: 'L’application répond-elle ?' },
]

export const diagLadder: SandboxScenario = {
  id: 'depannage-panne',
  title: 'Construis-le : trouve la panne',
  situation: [
    'Depuis ton PC du VLAN Maison, `https://jellyfin.home.arpa` (servi par le reverse proxy, `10.0.20.20`) ne s’affiche plus : la page tourne dans le vide. Hier, ça marchait.',
    'Choisis jusqu’à 4 tests, dans l’ordre, puis ton diagnostic. Chaque test révèle son résultat pendant la simulation.',
  ],
  goal: 'Isoler la panne avec une preuve, en 3 tests au plus, sans retester une couche déjà validée.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-6, 5] },
    { id: 'dns', shape: 'block', at: [-6, 1], color: 'mint', icon: Search, title: 'DNS local', subtitle: '10.0.20.53', size: 0.9, height: 0.9 },
    { id: 'srv', shape: 'block', at: [-6, -3.5], color: 'lilac', icon: Split, title: 'Reverse\nproxy', subtitle: '10.0.20.20', size: 0.9, height: 1.2 },
    { id: 'sw', shape: 'block', at: [-1.5, 1], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
    { id: 'gw', shape: 'block', at: [3, 1], color: 'rose', icon: ShieldCheck, title: 'Pare-feu', subtitle: '10.0.30.1', height: 1.1 },
    { id: 'isp', shape: 'block', at: [7.5, 1], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
  ],
  labels: [{ id: 'l-pc', node: 'pc', text: 'ton PC · VLAN 30', dy: 88 }],
  slots: [],
  pieces: [],
  settings: [
    { id: 't1', label: 'Test 1', default: 'link', options: testOptions },
    { id: 't2', label: 'Test 2', default: 'ip', options: testOptions },
    { id: 't3', label: 'Test 3', default: 'gw', options: testOptions },
    { id: 't4', label: 'Test 4', default: 'inet', options: testOptions },
    {
      id: 'diag',
      label: 'Ton diagnostic',
      default: 'app',
      options: [
        { value: 'link', label: 'Câble ou Wi-Fi' },
        { value: 'ip', label: 'Adresse IP / DHCP' },
        { value: 'gw', label: 'Passerelle' },
        { value: 'dns', label: 'DNS' },
        { value: 'fw', label: 'Port bloqué par le pare-feu' },
        { value: 'app', label: 'Application en panne' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'tests', label: 'Tests lancés', unit: '', danger: (v) => v > MAX_TESTS },
    { key: 'ok', label: 'Réussis', unit: '' },
    { key: 'fail', label: 'En échec', unit: '' },
  ],
  simulate: simulateDiagLadder,
  speed: 1,
  timeLabel: (t, d) => `test ${Math.min(Math.floor(t / STEP) + 1, Math.max(1, Math.round((d - 1.5) / STEP)))}`,
  hints: [
    'Un test qui réussit valide toutes les couches en dessous de lui. Par où commencer pour économiser des tests ?',
    'Un délai dépassé a deux causes possibles : un paquet jeté en route, ou une machine éteinte. Quel test les départage ?',
  ],
}
