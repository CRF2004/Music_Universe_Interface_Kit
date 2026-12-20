export type SliceAct = 1 | 2 | 3

// Shared promise cache for loaders outside mounted scenes (audio, for example).
// Register before mounting the shell; rejected loads can be retried.
export function createSlicePreload() {
  const loaders = new Map<string, { act: SliceAct; load: () => Promise<unknown>; pending?: Promise<unknown> }>()
  return {
    register(act: SliceAct, id: string, load: () => Promise<unknown>) {
      if (loaders.has(id)) throw new Error(`Duplicate slice preload: ${id}`)
      loaders.set(id, { act, load })
    },
    async preload(acts: readonly SliceAct[] = [1, 2, 3]) {
      await Promise.all([...loaders.values()].filter(entry => acts.includes(entry.act)).map(entry => {
        entry.pending ??= Promise.resolve().then(entry.load).catch(error => {
          entry.pending = undefined
          throw error
        })
        return entry.pending
      }))
    },
  }
}
