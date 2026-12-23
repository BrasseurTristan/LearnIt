import { AppWindow, Globe, Package, ShieldCheck, Skull, Store } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 15
const DT = 0.5 // une image par jour : 30 jours
const FIX_DAY = 4 // le correctif paraît dans trixie-security
const ATTACK_DAY = 10
const FAKE_DAY = 14 // tu mets l'application à jour ; ce jour-là, le miroir du dépôt tiers est piégé
const APP_DAY = 20 // seconde mise à jour, miroir réparé : la v2 change le fichier de configuration
const FOREIGN = 380 // paquets passés à testing, dans cet exemple

type Src = 'stable' | 'secu' | 'test'
type Key = 'trusted' | 'signed'
type Auto = 'manual' | 'auto'
type Conf = 'new' | 'keep'

/** Trente jours de mises à jour d'un serveur Debian 13 qui héberge une application venue d'un dépôt tiers. */
export function simulateAptMonth(config: SimConfig): SimResult {
  const src = (config.settings.src ?? 'stable') as Src
  const key = (config.settings.key ?? 'trusted') as Key
  const auto = (config.settings.auto ?? 'manual') as Auto
  const conf = (config.settings.conf ?? 'new') as Conf

  const hasSecurity = src !== 'stable'
  // unattended-upgrades passe chaque jour ; à la main, le premier « apt upgrade » du mois a lieu le jour 14.
  const patchDay = !hasSecurity ? Infinity : auto === 'auto' ? FIX_DAY + 1 : FAKE_DAY
  const patched = patchDay < ATTACK_DAY
  const fake = key === 'trusted'
  const mixed = src === 'test' // « apt upgrade » prend la plus haute version disponible : celle de testing
  const lostPort = conf === 'new'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  for (let k = 0; k * DT < DURATION - 1e-9; k++) {
    const t = k * DT
    const day = k + 1
    const hole = day >= FIX_DAY && day < patchDay
    const hacked = !patched && day >= ATTACK_DAY
    const infected = fake && day >= FAKE_DAY
    const foreign = mixed && day >= FAKE_DAY ? FOREIGN : 0
    const down = lostPort && day >= APP_DAY

    const badges: SimFrame['badges'] = {}
    if (day >= FIX_DAY) badges.secu = { text: 'correctif publié', status: 'ok' }
    if (day >= FAKE_DAY && day < 18) badges.tiers = { text: 'miroir piégé', status: 'hot' }
    if (day === FAKE_DAY || day === FAKE_DAY + 1) badges.apt = fake ? { text: 'accepté', status: 'hot' } : { text: 'refusé', status: 'ok' }
    if (foreign) badges.apt = { text: 'versions mélangées', status: 'hot' }
    badges.app = hacked
      ? { text: 'piraté par la faille', status: 'hot' }
      : infected
        ? { text: 'paquet piégé', status: 'hot' }
        : down
          ? { text: 'port 8080 : injoignable', status: 'hot' }
          : hole
            ? { text: 'faille ouverte', status: 'warn' }
            : { text: 'port 8096', status: 'ok' }

    frames.push({ t, load: {}, down: [], badges, metrics: { hole: hole ? 1 : 0, foreign, off: down ? day - APP_DAY + 1 : 0 } })

    if (hasSecurity && (day === patchDay || (auto === 'auto' && day % 5 === 0))) events.push({ t, path: ['secu', 'apt', 'app'], kind: 'res', dur: 1.2 })
    else if (day % 5 === 0) events.push({ t, path: ['debian', 'apt'], kind: 'res', dur: 1 })
    if (day === ATTACK_DAY || day === ATTACK_DAY + 6) events.push({ t, path: ['bad', 'app'], kind: 'err', dur: 1, ...(hole || hacked ? {} : { stopAt: 0.8 }) })
    if (day === FAKE_DAY) events.push({ t, path: fake ? ['tiers', 'apt', 'app'] : ['tiers', 'apt'], kind: 'err', dur: 1.4, ...(fake ? {} : { stopAt: 0.85 }) })
    if (day === APP_DAY) events.push({ t, path: ['tiers', 'apt', 'app'], kind: 'hit', dur: 1.4 })
  }

  const checks = [
    {
      label: 'La faille est corrigée avant l’attaque du jour 10',
      ok: patched,
      detail: patched ? `correctif installé le jour ${patchDay}` : hasSecurity ? 'le correctif attend ton passage du jour 14' : 'le correctif est dans un dépôt que tu ne lis pas',
    },
    {
      label: 'Le paquet piégé est refusé',
      ok: !fake,
      detail: fake ? 'Trusted: yes accepte un dépôt mal signé' : 'signature invalide : apt écarte ce catalogue',
    },
    {
      label: 'Debian 13 reste une Debian 13',
      ok: !mixed,
      detail: mixed ? 'apt upgrade a pris les versions de testing' : 'un seul dépôt de base, une seule version',
    },
    {
      label: 'L’application répond encore sur le port 8096',
      ok: !lostPort,
      detail: lostPort ? 'ton fichier a été remplacé, le port est revenu à 8080' : 'ton fichier est gardé, le nouveau est à côté',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ src, key, auto, conf, pass }) }
}

function insight(o: { src: Src; key: Key; auto: Auto; conf: Conf; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Les correctifs de Debian s’installent seuls, la clé du dépôt tiers bloque le paquet falsifié, aucune autre version de Debian ne s’invite, et tes réglages survivent à la mise à jour.'
  if (o.src === 'stable')
    return 'Les correctifs de sécurité ont leur propre dépôt, trixie-security. Sans lui, tu les attends jusqu’à la prochaine révision de Debian 13, même en mettant à jour tous les jours.'
  if (o.src === 'test')
    return 'Avec testing dans les sources, apt upgrade préfère la version la plus haute : presque tout le système bascule. C’est le mélange que Debian déconseille.'
  if (o.auto === 'manual')
    return 'Le correctif était prêt dès le jour 4, mais personne ne l’a installé avant l’attaque. unattended-upgrades passe chaque jour, sans toi.'
  if (o.key === 'trusted')
    return 'Trusted: yes demande à apt d’accepter ce dépôt même si la signature est fausse. Le miroir piégé a donc livré son paquet, installé en root.'
  if (o.conf === 'new')
    return 'Tu as pris le fichier du paquet : ton port 8096 est redevenu 8080. Garde ta version, puis compare-la avec le fichier .dpkg-dist posé à côté.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-debian-apt', from: 'debian', to: 'apt' },
  { id: 'e-secu-apt', from: 'secu', to: 'apt' },
  { id: 'e-tiers-apt', from: 'tiers', to: 'apt' },
  { id: 'e-apt-app', from: 'apt', to: 'app' },
  { id: 'e-bad-app', from: 'bad', to: 'app' },
]

export const aptMonth: SandboxScenario = {
  id: 'linux-apt-mois',
  title: 'Construis-le : un mois sans surprise',
  situation: [
    'Ton serveur Debian 13 héberge une application venue d’un **dépôt tiers**. Tu as changé son port : 8096 au lieu de 8080, dans son fichier de `/etc`.',
    'Ce mois-ci : une faille est corrigée le jour 4 et attaquée le jour 10. Tu mets l’application à jour le jour 14, quand son miroir est piégé, puis le jour 20, quand la v2 change le fichier de réglages.',
  ],
  goal: 'La faille est bouchée à temps, le paquet piégé est refusé, le système reste une Debian 13 et ton port ne bouge pas.',
  fixedNodes: [
    { id: 'secu', shape: 'block', at: [-6, -4.5], color: 'rose', icon: ShieldCheck, title: 'Sécurité', subtitle: 'trixie-security', size: 0.9, height: 0.8 },
    { id: 'debian', shape: 'block', at: [-6, 0], color: 'stone', icon: Globe, title: 'Debian', subtitle: 'trixie', size: 0.9, height: 0.8 },
    { id: 'tiers', shape: 'block', at: [-6, 4.5], color: 'stone', icon: Store, title: 'Dépôt tiers', size: 0.9, height: 0.8 },
    { id: 'apt', shape: 'block', at: [0, 0], color: 'amber', icon: Package, title: 'apt', height: 1 },
    { id: 'app', shape: 'block', at: [6, 0], color: 'mint', icon: AppWindow, title: 'Application', height: 1.1 },
    { id: 'bad', shape: 'block', at: [6, -5.5], color: 'stone', icon: Skull, title: 'Attaquant', size: 0.8, height: 0.7 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'src',
      label: 'Dépôts Debian déclarés',
      default: 'stable',
      options: [
        { value: 'stable', label: 'trixie seul' },
        { value: 'secu', label: 'trixie + trixie-security' },
        { value: 'test', label: 'trixie + sécurité + testing', hint: 'pour des versions plus récentes' },
      ],
    },
    {
      id: 'auto',
      label: 'Correctifs de Debian',
      default: 'manual',
      options: [
        { value: 'manual', label: 'À la main', hint: 'premier passage le jour 14' },
        { value: 'auto', label: 'unattended-upgrades', hint: 'chaque jour' },
      ],
    },
    {
      id: 'key',
      label: 'Dépôt tiers',
      default: 'trusted',
      options: [
        { value: 'trusted', label: 'Trusted: yes', hint: 'plus aucune erreur de signature' },
        { value: 'signed', label: 'Signed-By: sa clé' },
      ],
    },
    {
      id: 'conf',
      label: 'Question de dpkg sur ton fichier',
      default: 'new',
      options: [
        { value: 'new', label: 'Y : version du paquet' },
        { value: 'keep', label: 'N : garder la mienne' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'hole', label: 'Faille ouverte', unit: '', danger: (v) => v > 0 },
    { key: 'foreign', label: 'Paquets d’une autre version', unit: '', danger: (v) => v > 0 },
    { key: 'off', label: 'Panne de l’application', unit: 'jours', danger: (v) => v > 0 },
  ],
  simulate: simulateAptMonth,
  speed: 1,
  timeLabel: (t, duration) => `jour ${Math.min(30, Math.floor(t / DT) + 1)} / ${duration / DT}`,
  hints: [
    'Les correctifs de sécurité ne sont pas publiés dans le même dépôt que le reste. Et ils ne servent qu’une fois installés.',
    'Un miroir piégé ne possède pas la clé de l’éditeur. Quel réglage oblige apt à la vérifier ?',
  ],
}
