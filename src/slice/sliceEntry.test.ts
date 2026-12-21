import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseSliceEntry } from './sliceEntry'

test('slice routes preserve prior entries and accept act 3 explicitly', () => {
  assert.equal(parseSliceEntry('?play=afternoon-slice'), 'slice')
  assert.equal(parseSliceEntry('?play=afternoon-act2'), 'act2')
  assert.equal(parseSliceEntry('?play=afternoon-act3&test=1'), 'act3')
  assert.equal(parseSliceEntry('?play=golden-slice'), 'golden')
  assert.equal(parseSliceEntry('?play=starfall-25d&act=2'), 'golden')
  assert.equal(parseSliceEntry('?play=golden-slices'), undefined)
  assert.equal(parseSliceEntry('?play=afternoon'), undefined)
  assert.equal(parseSliceEntry('?play=afternoon-act30'), undefined)
  assert.equal(parseSliceEntry(''), undefined)
})
