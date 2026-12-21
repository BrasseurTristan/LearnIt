import type { Lesson } from '../lesson/types'
import { dockerNetwork } from './dockerNetwork'
import { httpBasics } from './http'
import { loadBalancing } from './loadBalancing'
import { reverseProxy } from './reverseProxy'
import { vmNetwork } from './vmNetwork'

/** Partie 8 : Web & services. Les leçons de cette partie, dans l’ordre voulu (le tri par niveau est fait par index.ts). */
export const part08 = {
  title: 'Web & services',
  tagline: 'HTTP, reverse proxy, répartition de charge, réseau des conteneurs et des VM.',
  items: [httpBasics, reverseProxy, loadBalancing, dockerNetwork, vmNetwork] as Lesson[],
}
