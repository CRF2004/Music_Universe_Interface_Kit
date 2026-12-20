import { act3Registration } from './act3Registration'
import { createSlicePreload } from './slicePreload'
import { loadPhrase } from './sound'

export const afternoonPreload = createSlicePreload()
afternoonPreload.register(1, 'shared-score', loadPhrase)
if (act3Registration?.preload) afternoonPreload.register(3, 'act3-assets', act3Registration.preload)
