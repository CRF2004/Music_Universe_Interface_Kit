import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSlicePreload } from './slicePreload'

test('preloading all acts once shares pending and completed work', async () => {
  const registry = createSlicePreload()
  const calls: number[] = []
  for (const act of [1, 2, 3] as const) registry.register(act, `asset-${act}`, async () => { calls.push(act) })
  await Promise.all([registry.preload(), registry.preload()])
  await registry.preload([3])
  assert.deepEqual(calls, [1, 2, 3])
})

test('failed loads retry while successful loads stay cached', async () => {
  const registry = createSlicePreload()
  let attempts = 0
  registry.register(3, 'chime', async () => { if (++attempts === 1) throw Error('offline') })
  await registry.preload([1, 2])
  assert.equal(attempts, 0)
  await assert.rejects(registry.preload(), /offline/)
  await registry.preload()
  assert.equal(attempts, 2)
})
