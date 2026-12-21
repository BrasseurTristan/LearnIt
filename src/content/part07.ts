import type { Lesson } from '../lesson/types'
import { firewall } from './firewall'
import { zones } from './zones'
import { portForward } from './portForward'
import { wireguard } from './wireguard'
import { tls } from './tls'

/** Partie 7 : Sécurité. Les leçons de cette partie, dans l’ordre voulu (le tri par niveau est fait par index.ts). */
export const part07 = {
  title: 'Sécurité',
  tagline: 'Pare-feu, zones, exposition, VPN et certificats : ouvrir juste ce qu’il faut.',
  items: [firewall, zones, portForward, wireguard, tls] as Lesson[],
}
