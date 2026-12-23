import { FileCheck, FilePen, FileText, Laptop, ShieldCheck } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 12
const DT = 0.5
const EDIT_AT = 2
const TEST_AT = 5
const APPLY_AT = 7
const CONNECT_AT = 8.5

type FileState = 'intact' | 'faute' | 'bon'

/**
 * Modifier sshd_config à distance, avec une faute de frappe au premier essai.
 * Comportement relevé sur Debian 13 : avec une option inconnue, `systemctl reload ssh` échoue et l’ancien
 * serveur continue ; `systemctl restart ssh` arrête l’ancien, le nouveau ne démarre pas, et les nouvelles
 * connexions sont refusées (les sessions déjà ouvertes survivent).
 */
export function simulateSafeEdit(config: SimConfig): SimResult {
  const open = config.settings.open ?? 'nano'
  const bak = config.settings.bak === 'yes'
  const test = config.settings.test === 'yes'
  const apply = config.settings.apply ?? 'restart'

  const saved = open !== 'nano'
  const file: FileState = !saved ? 'intact' : test ? 'bon' : 'faute'
  const down = file === 'faute' && apply === 'restart'
  const refused = file === 'faute' && apply === 'reload'
  const active = file === 'bon' && apply !== 'none'

  const events: SimEvent[] = []
  if (bak) events.push({ t: 0, path: ['file', 'bak'], kind: 'res', dur: 1.4 })
  events.push({ t: EDIT_AT, path: ['pc', 'nano', 'file'], kind: saved ? 'req' : 'err', dur: 1.8, ...(saved ? {} : { stopAt: 0.9 }) })
  if (test) events.push({ t: TEST_AT, path: ['file', 'nano'], kind: saved ? 'err' : 'res', dur: 1 })
  if (test && saved) events.push({ t: TEST_AT + 1, path: ['nano', 'file'], kind: 'hit', dur: 0.8 })
  if (apply !== 'none') events.push({ t: APPLY_AT, path: ['file', 'sshd'], kind: file === 'faute' ? 'err' : 'res', dur: 1.2 })

  const frames: SimFrame[] = []
  let ok = 0
  let ko = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    if (t >= CONNECT_AT && (t - CONNECT_AT) % 1 === 0) {
      if (down) ko++
      else ok++
      events.push({ t, path: down ? ['new', 'sshd'] : ['new', 'sshd', 'new'], kind: down ? 'err' : 'hs', dur: 0.9, ...(down ? { stopAt: 0.85 } : {}) })
    }
    const badges: SimFrame['badges'] = {}
    if (bak && t >= 1.5) badges.bak = { text: 'copie faite', status: 'ok' }
    if (t >= EDIT_AT + 1.5) {
      badges.file = !saved
        ? { text: 'Permission denied', status: 'hot' }
        : file === 'bon' && t >= TEST_AT + 1.5
          ? { text: 'faute corrigée', status: 'ok' }
          : test && t >= TEST_AT + 0.5
            ? { text: 'ligne 33 refusée', status: 'hot' }
            : { text: 'modifié', status: 'warn' }
    }
    if (t >= APPLY_AT + 1)
      badges.sshd = down
        ? { text: 'arrêté', status: 'hot' }
        : active
          ? { text: 'nouveau réglage', status: 'ok' }
          : { text: refused ? 'rechargement refusé' : 'ancien réglage', status: 'warn' }
    if (t >= CONNECT_AT + 0.5) badges.new = down ? { text: 'Connection refused', status: 'hot' } : { text: 'connecté', status: 'ok' }
    frames.push({ t, load: {}, down: down && t >= APPLY_AT + 1 ? ['sshd'] : [], badges, metrics: { ok, ko } })
  }

  const checks = [
    {
      label: 'Le fichier enregistré est valide et modifié',
      ok: file === 'bon',
      detail:
        file === 'intact' ? 'sans sudo, nano ne peut pas écrire dans /etc/ssh' : file === 'bon' ? 'sshd -t a signalé la ligne 33, tu l’as corrigée' : 'la faute de frappe est toujours à la ligne 33',
    },
    {
      label: 'Le nouveau réglage est actif',
      ok: active,
      detail: active
        ? 'sshd a relu un fichier valide'
        : file === 'bon'
          ? 'le fichier est bon, mais sshd ne l’a pas relu'
          : file === 'intact'
            ? 'rien n’a changé dans le fichier'
            : 'sshd refuse une option inconnue',
    },
    {
      label: 'Une nouvelle connexion SSH passe',
      ok: !down,
      detail: down ? 'sshd arrêté : Connection refused' : active ? 'tu peux fermer l’ancienne session' : 'l’ancien réglage répond encore',
    },
    { label: 'La version d’origine est à portée de main', ok: bak, detail: bak ? 'sshd_config.bak' : 'aucune copie : à toi de te souvenir de ce qui a changé' },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ saved, file, down, refused, active, bak, pass }) }
}

function insight(o: { saved: boolean; file: FileState; down: boolean; refused: boolean; active: boolean; bak: boolean; pass: boolean }) {
  if (o.pass) return 'Ça tient ! Copie, édition, vérification, application : la faute de frappe n’a jamais atteint le service, et tu avais de quoi revenir en arrière.'
  if (!o.saved) return 'Le fichier appartient à root : ouvert avec ton compte, il est lisible mais pas modifiable. nano te prévient dès l’ouverture (`unwritable`). Il faut `sudoedit` ou `sudo nano`.'
  if (o.down)
    return '`restart` arrête l’ancien serveur puis lance le nouveau, qui refuse le fichier. Plus personne ne peut se connecter. Seule ta session déjà ouverte tient encore : si tu la fermes, il faudra passer par la console de la machine.'
  if (o.refused) return 'Tu as eu de la chance : sous Debian, `reload` lance d’abord `sshd -t` et s’arrête là. L’ancien réglage tourne encore, mais la faute attend dans le fichier : le prochain redémarrage du service échouera.'
  if (o.file === 'faute') return 'Rien n’est cassé… pour l’instant. La faute est dans le fichier et personne ne l’a vue : le prochain démarrage du service échouera.'
  if (!o.active) return 'Le fichier est bon, mais sshd ne le surveille pas : il ne relit sa configuration que si on le lui demande.'
  if (!o.bak) return 'Tout marche, mais sans copie. Le jour où la modification casse quelque chose de moins visible, tu n’auras rien à comparer ni à restaurer.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-pc-nano', from: 'pc', to: 'nano' },
  { id: 'e-nano-file', from: 'nano', to: 'file' },
  { id: 'e-file-bak', from: 'file', to: 'bak' },
  { id: 'e-file-sshd', from: 'file', to: 'sshd' },
  { id: 'e-new-sshd', from: 'new', to: 'sshd' },
]

export const safeEdit: SandboxScenario = {
  id: 'linux-editer-sshd',
  title: 'Construis-le : modifier SSH sans te couper l’accès',
  situation: [
    'Tu es connecté en SSH à un serveur sans écran. Tu veux interdire la connexion directe de root : à la ligne 33 de `/etc/ssh/sshd_config`, il faut `PermitRootLogin no`.',
    'Au premier essai, tu tapes `PermitRootLogn no`, sans le remarquer. À t = 8,5 s, un deuxième terminal essaie de se connecter.',
  ],
  goal: 'Le réglage est actif, une nouvelle connexion passe, et tu peux revenir en arrière.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-9, 0] },
    { id: 'nano', shape: 'block', at: [-4, 0], color: 'mint', icon: FilePen, title: 'Éditeur', subtitle: 'ta session', height: 0.9 },
    { id: 'file', shape: 'block', at: [1.5, 0], color: 'sky', icon: FileText, title: 'sshd_config', subtitle: '/etc/ssh', height: 1 },
    { id: 'bak', shape: 'block', at: [1.5, 5.5], color: 'stone', icon: FileCheck, title: '.bak', subtitle: 'copie', size: 0.9, height: 0.7 },
    { id: 'sshd', shape: 'block', at: [7.5, 0], color: 'amber', icon: ShieldCheck, title: 'sshd', subtitle: 'service ssh', height: 1.2 },
    { id: 'new', shape: 'block', at: [7.5, 5.5], color: 'stone', icon: Laptop, title: '2e terminal', size: 0.9, height: 0.7 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'bak',
      label: '1. Avant de toucher au fichier',
      default: 'no',
      options: [
        { value: 'no', label: 'Rien' },
        { value: 'yes', label: 'sudo cp -p sshd_config sshd_config.bak' },
      ],
    },
    {
      id: 'open',
      label: '2. Ouvrir le fichier',
      default: 'nano',
      options: [
        { value: 'nano', label: 'nano' },
        { value: 'sudo', label: 'sudo nano', hint: 'l’éditeur tourne en root' },
        { value: 'sudoedit', label: 'sudoedit', hint: 'l’éditeur tourne avec ton compte' },
      ],
    },
    {
      id: 'test',
      label: '3. Après l’enregistrement',
      default: 'no',
      options: [
        { value: 'no', label: 'Rien, ça a l’air bon' },
        { value: 'yes', label: 'sudo sshd -t', hint: 'et corriger ce qu’il signale' },
      ],
    },
    {
      id: 'apply',
      label: '4. Appliquer',
      default: 'restart',
      options: [
        { value: 'none', label: 'Rien : le fichier est enregistré' },
        { value: 'reload', label: 'sudo systemctl reload ssh' },
        { value: 'restart', label: 'sudo systemctl restart ssh' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'ok', label: 'Connexions acceptées', unit: '' },
    { key: 'ko', label: 'Connexions refusées', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateSafeEdit,
  speed: 1,
  hints: [
    'Le fichier appartient à root. Avec ton compte, peux-tu seulement l’enregistrer ?',
    'Quelle commande t’aurait dit « ligne 33 » avant que le service ne lise le fichier ?',
  ],
}
