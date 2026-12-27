import { afterEach, describe, expect, it, vi } from 'vitest'
import { DataStore } from './data'

describe('DataStore.init', () => {
  afterEach(() => { vi.unstubAllGlobals() })

  function load(ephem: Response) {
    const grid = { n: 1, file: 'grid.bin' }
    const manifest = { dem: { far: grid, mid: grid }, ephem: { file: 'ephem.bin', rows: 2, epoch_utc: '2023-01-01T00:00:00' } }
    vi.stubGlobal('fetch', async (url: string) => {
      if (url === 'manifest.json') return Response.json(manifest)
      if (url === 'grid.bin') return new Response(new Int16Array(1))
      return ephem
    })
    return new DataStore('').init()
  }

  it('reports the HTTP status when the manifest fails to load', async () => {
    vi.stubGlobal('fetch', async () => new Response('Not found', { status: 404 }))
    await expect(new DataStore('').init()).rejects.toThrow('manifest.json: 404')
  })

  it('rejects an error page in place of the ephemeris', async () => {
    await expect(load(new Response('Busy', { status: 503 }))).rejects.toThrow('ephem.bin: 503')
  })

  it('requires eight floats per hourly row', async () => {
    await expect(load(new Response(new Float32Array(8)))).rejects.toThrow('ephem.bin: expected 64 bytes, got 32')
    await expect(load(new Response(new Float32Array(16)))).resolves.toBeUndefined()
  })
})
