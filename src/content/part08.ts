import type { Lesson } from '../lesson/types'
import { dockerNetwork } from './dockerNetwork'
import { fileSharing } from './fileSharing'
import { httpBasics } from './http'
import { loadBalancing } from './loadBalancing'
import { reverseProxy } from './reverseProxy'
import { vmNetwork } from './vmNetwork'

/** Partie 8 : Web & services. L’ordre des leçons est l’ordre affiché. */
export const part08 = {
  title: 'Web & services',
  tagline: 'HTTP, reverse proxy, partage de fichiers, réseau des conteneurs et des VM.',
  items: [httpBasics, reverseProxy, dockerNetwork, fileSharing, vmNetwork, loadBalancing] as Lesson[],
}
