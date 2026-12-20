import type { Act3Registration } from './act3Registration'
import { FinaleStage } from './FinaleStage'
import { loadPhrase } from './sound'

export default { Scene: FinaleStage, preload: loadPhrase } satisfies Act3Registration
