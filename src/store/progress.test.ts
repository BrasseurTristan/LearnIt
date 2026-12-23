import { beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  })
})

describe('progression', () => {
  it('recommencer une formation ne touche pas à l’autre', async () => {
    const { useProgress } = await import('./progress')
    useProgress.setState({
      seen: { nat: [0, 1], 'linux-noyau': [0] },
      quiz: { 'nat:4': 1, 'linux-noyau:6': 0 },
      wins: { 'home-lan': true, 'linux-droits': true },
    })
    useProgress.getState().reset(['linux-noyau'], ['linux-droits'])
    const { seen, quiz, wins } = useProgress.getState()
    expect({ seen, quiz, wins }).toEqual({ seen: { nat: [0, 1] }, quiz: { 'nat:4': 1 }, wins: { 'home-lan': true } })
  })
})
