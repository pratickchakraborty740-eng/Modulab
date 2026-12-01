import type { ChannelModel, DecisionResult, ModulationEvaluation, ModulationScheme, NoiseLevel } from '../types'
import { MODULATION_SCHEMES } from './modulation'
import { estimateBer } from './ber'
import { classifyChannelQuality, effectiveSnr, noiseLevelOffsetDb } from './channel'

export interface DecisionInputs {
  snrDb: number
  noiseLevel: NoiseLevel
  targetBer: number
  channelModel: ChannelModel
  availableSchemes?: ModulationScheme[]
}

export function decideModulation(inputs: DecisionInputs): DecisionResult {
  const snr = effectiveSnr(inputs)
  const candidates = inputs.availableSchemes ?? MODULATION_SCHEMES.map((m) => m.scheme)

  const evaluations: ModulationEvaluation[] = MODULATION_SCHEMES.filter((m) => candidates.includes(m.scheme)).map((profile) => {
    const estimatedBer = estimateBer(profile.scheme, { snrDb: snr, channelModel: inputs.channelModel })
    return { scheme: profile.scheme, bitsPerSymbol: profile.bitsPerSymbol, estimatedBer, meetsTarget: estimatedBer <= inputs.targetBer }
  })

  const qualifying = evaluations.filter((e) => e.meetsTarget)
  let recommended: ModulationScheme
  let reasoning: string

  if (qualifying.length > 0) {
    const best = qualifying.reduce((a, b) => (b.bitsPerSymbol > a.bitsPerSymbol ? b : a))
    recommended = best.scheme
    const nextHigher = evaluations.filter((e) => e.bitsPerSymbol > best.bitsPerSymbol).sort((a, b) => a.bitsPerSymbol - b.bitsPerSymbol)[0]
    reasoning = nextHigher
      ? `${nextHigher.scheme} exceeds the target BER under the current channel condition, while ${best.scheme} satisfies the target and provides the highest spectral efficiency among qualifying schemes.`
      : `${best.scheme} satisfies the target BER and offers the highest spectral efficiency of all supported schemes under the current channel condition.`
  } else {
    const mostRobust = evaluations.reduce((a, b) => (b.estimatedBer < a.estimatedBer ? b : a))
    recommended = mostRobust.scheme
    reasoning = `No scheme meets the target BER at the current channel quality. ${mostRobust.scheme} is selected as the most robust available option (lowest estimated BER), but link margin should be improved.`
  }

  return { recommended, evaluations, reasoning, channelQuality: classifyChannelQuality(snr) }
}

export { noiseLevelOffsetDb }
