export function parseSliceEntry(search: string): 'slice' | 'act2' | 'act3' | undefined {
  switch (new URLSearchParams(search).get('play')) {
    case 'afternoon-slice': return 'slice'
    case 'afternoon-act2': return 'act2'
    case 'afternoon-act3': return 'act3'
  }
}
