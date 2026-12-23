import { Bot, FileKey, KeyRound, Server, SquareTerminal, UserX } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 14
const DT = 0.5
const GUESSED_AT = 7 // s : le robot tombe sur le mot de passe d’Alice, dans cet exemple
const STOLEN_AT = 10 // s : le voleur essaie la clé copiée sur le portable

type Pass = 'none' | 'agent'
type Mode = '666' | '644' | '600'
type Pwd = 'yes' | 'no'

/**
 * Alice veut entrer sur srv avec sa clé ; un robot essaie des mots de passe, un voleur a copié le fichier de clé.
 * sshd (StrictModes yes) ignore un authorized_keys que d’autres peuvent modifier.
 */
export function simulateSshDoor(config: SimConfig): SimResult {
  const pass = (config.settings.pass ?? 'none') as Pass
  const mode = (config.settings.mode ?? '666') as Mode
  const pwd = (config.settings.pwd ?? 'yes') as Pwd
  const pcPriv = config.placed.pcKey === 'priv'
  const srvPub = config.placed.srvKey === 'pub'
  const srvPriv = config.placed.srvKey === 'priv'

  const modesOk = mode !== '666'
  const keyOk = pcPriv && srvPub && modesOk
  const aliceIn = keyOk || pwd === 'yes'
  const botIn = pwd === 'yes'
  const thiefIn = keyOk && pass === 'none'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const guessed = botIn && t >= GUESSED_AT
    const stolen = thiefIn && t >= STOLEN_AT
    const badges: SimFrame['badges'] = {}
    if (t >= 1)
      badges.pc = keyOk
        ? { text: 'entre avec sa clé', status: 'ok' }
        : aliceIn
          ? { text: 'mot de passe demandé', status: 'warn' }
          : { text: 'Permission denied', status: 'hot' }
    if (t >= 2)
      badges.bot = guessed
        ? { text: 'mot de passe trouvé', status: 'hot' }
        : botIn
          ? { text: 'essaie des mots de passe', status: 'warn' }
          : { text: 'refusé d’office', status: 'ok' }
    if (t >= STOLEN_AT)
      badges.thief = stolen ? { text: 'entre avec la clé', status: 'hot' } : { text: 'repart bredouille', status: 'ok' }
    if (guessed || stolen) badges.shell = { text: 'intrus connecté', status: 'hot' }

    frames.push({
      t,
      load: {},
      down: [],
      badges,
      metrics: {
        alice: t >= 1 && aliceIn ? 1 : 0,
        tries: botIn && t >= 2 ? Math.floor((Math.min(t, GUESSED_AT) - 2) / 1.5) + 1 : 0,
        intruders: (guessed ? 1 : 0) + (stolen ? 1 : 0),
      },
    })

    if (k % 6 === 2)
      events.push(aliceIn ? { t, path: ['pc', 'srv', 'shell'], kind: 'req', dur: 1.6 } : { t, path: ['pc', 'srv'], kind: 'err', dur: 1.1, stopAt: 0.9 })
    if (t >= 2 && k % 3 === 1)
      events.push(guessed ? { t, path: ['bot', 'srv', 'shell'], kind: 'err', dur: 1.6 } : { t, path: ['bot', 'srv'], kind: 'err', dur: 1, stopAt: 0.88 })
    if (t >= STOLEN_AT && k % 4 === 0)
      events.push(stolen ? { t, path: ['thief', 'srv', 'shell'], kind: 'err', dur: 1.8 } : { t, path: ['thief', 'srv'], kind: 'err', dur: 1.2, stopAt: 0.92 })
    k++
  }

  const aliceDetail = keyOk
    ? 'la clé privée prouve l’identité, la clé publique l’autorise'
    : !pcPriv || !srvPub
      ? 'il faut la clé privée sur le poste et la clé publique sur le serveur'
      : 'sshd ignore authorized_keys : d’autres peuvent le modifier'
  const checks = [
    { label: 'Alice entre avec sa clé', ok: keyOk, detail: aliceDetail },
    {
      label: 'Aucun mot de passe accepté',
      ok: !botIn,
      detail: botIn ? `le robot trouve celui d’Alice à t = ${GUESSED_AT} s` : 'PasswordAuthentication no : le robot n’a rien à deviner',
    },
    {
      label: 'La clé copiée ne sert à rien',
      ok: pass === 'agent',
      detail: pass === 'agent' ? 'le fichier est chiffré par la phrase de passe' : 'le fichier copié est utilisable tel quel',
    },
  ]
  const passAll = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass: passAll, insight: insight({ pcPriv, srvPub, srvPriv, modesOk, keyOk, pass, pwd, passAll }) }
}

function insight(o: { pcPriv: boolean; srvPub: boolean; srvPriv: boolean; modesOk: boolean; keyOk: boolean; pass: Pass; pwd: Pwd; passAll: boolean }) {
  if (o.passAll)
    return 'Ça tient ! La clé privée reste sur le poste, le serveur ne garde que la clé publique, dans un fichier que toi seul peux modifier. Le robot n’a plus rien à deviner, et une copie de la clé ne vaut rien sans la phrase de passe.'
  if (o.srvPriv)
    return 'La clé privée est partie sur le serveur : c’est l’inverse. Elle ne quitte jamais ton poste. Le serveur, lui, a besoin de la clé publique, dans authorized_keys.'
  if (!o.pcPriv || !o.srvPub)
    return `Il manque une moitié de la paire : la clé privée va sur le poste, la clé publique sur le serveur.${o.pwd === 'no' ? ' Et sans mot de passe, Alice est enfermée dehors.' : ''}`
  if (!o.modesOk)
    return `Les deux clés sont au bon endroit, mais authorized_keys est en 666 : ces droits laissent n’importe quel compte y ajouter sa clé. sshd l’ignore donc.${o.pwd === 'no' ? ' Les mots de passe étant coupés, Alice est enfermée dehors.' : ''}`
  if (o.pwd === 'yes')
    return 'Ta clé marche, mais la porte des mots de passe est restée ouverte à côté : le robot finit par trouver le bon. Une clé ne protège que si elle est la seule façon d’entrer.'
  if (o.pass === 'none')
    return 'Le robot est dehors, mais la clé privée est enregistrée en clair : une copie du fichier suffit pour entrer. La phrase de passe chiffre ce fichier, et l’agent t’évite de la retaper.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  const out: IsoEdge[] = [
    { id: 'e-pc-srv', from: 'pc', to: 'srv' },
    { id: 'e-srv-shell', from: 'srv', to: 'shell' },
    { id: 'e-bot-srv', from: 'bot', to: 'srv', style: 'dashed' },
    { id: 'e-thief-srv', from: 'thief', to: 'srv', via: [[-3, 6], [-3, 1]], style: 'dashed' },
  ]
  if (config.placed.pcKey) out.push({ id: 'e-pc-key', from: 'pc', to: 'pcKey' })
  if (config.placed.srvKey) out.push({ id: 'e-srv-key', from: 'srv', to: 'srvKey' })
  return out
}

export const sshDoor: SandboxScenario = {
  id: 'linux-ssh-porte',
  title: 'Construis-le : une porte qui n’ouvre qu’à ta clé',
  situation: [
    '**Alice** administre le serveur `srv`. Pose chaque moitié de sa paire de clés au bon endroit : à gauche `~/.ssh` sur son poste, à droite `~/.ssh/authorized_keys` sur le serveur.',
    'Un **robot** essaie des mots de passe et, dans cet exemple, trouve le bon à t = 7 s. À t = 10 s, un **voleur** se sert d’une copie de la clé privée d’Alice.',
  ],
  goal: 'Alice entre avec sa clé, et personne d’autre n’entre.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-7, 1] },
    { id: 'srv', shape: 'block', at: [1.5, 1], color: 'lilac', icon: Server, title: 'srv', subtitle: 'sshd', height: 1.2 },
    { id: 'shell', shape: 'block', at: [7, 1], color: 'mint', icon: SquareTerminal, title: 'Shell', subtitle: 'd’Alice', size: 0.9, height: 0.8 },
    { id: 'bot', shape: 'block', at: [1.5, 6.5], color: 'rose', icon: Bot, title: 'Robot', size: 0.8, height: 0.8 },
    { id: 'thief', shape: 'block', at: [-7, 6.5], color: 'rose', icon: UserX, title: 'Voleur', size: 0.8, height: 0.8 },
  ],
  labels: [{ id: 'l-pc', node: 'pc', text: 'poste d’Alice', dy: 88 }],
  slots: [
    { id: 'pcKey', at: [-7, -4.5], accepts: ['priv', 'pub'] },
    { id: 'srvKey', at: [1.5, -4.5], accepts: ['pub', 'priv'] },
  ],
  pieces: [
    { id: 'priv', name: 'Clé privée', icon: KeyRound, color: 'amber', shape: 'block', count: 1, title: 'Clé privée', subtitle: 'id_ed25519' },
    { id: 'pub', name: 'Clé publique', icon: FileKey, color: 'sky', shape: 'block', count: 1, title: 'Clé publique', subtitle: '.pub' },
  ],
  settings: [
    {
      id: 'pass',
      label: 'Protection de la clé privée',
      default: 'none',
      options: [
        { value: 'none', label: 'Sans phrase de passe', hint: 'rien à taper' },
        { value: 'agent', label: 'Phrase de passe et agent', hint: 'à taper une fois par session' },
      ],
    },
    {
      id: 'mode',
      label: 'Droits de authorized_keys',
      default: '666',
      options: [
        { value: '666', label: '666', hint: 'tout le monde peut le modifier' },
        { value: '644', label: '644', hint: 'tout le monde peut le lire' },
        { value: '600', label: '600', hint: 'réservé à Alice' },
      ],
    },
    {
      id: 'pwd',
      label: 'PasswordAuthentication',
      default: 'yes',
      options: [
        { value: 'yes', label: 'yes', hint: 'la valeur par défaut' },
        { value: 'no', label: 'no', hint: 'clés seulement' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'alice', label: 'Alice connectée', unit: '' },
    { key: 'tries', label: 'Mots de passe essayés', unit: '', danger: (v) => v > 0 },
    { key: 'intruders', label: 'Intrus connectés', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateSshDoor,
  speed: 1,
  hints: [
    'Quelle moitié de la paire peux-tu montrer à n’importe qui ? C’est celle-là que reçoit le serveur.',
    'Si un autre compte peut écrire dans authorized_keys, il peut y ajouter sa propre clé. Que fait sshd dans ce cas ?',
  ],
}
