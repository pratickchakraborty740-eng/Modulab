export type ModulationScheme = 'BPSK' | 'QPSK' | '16-QAM' | '64-QAM'
export type ChannelModel = 'AWGN' | 'RAYLEIGH' | 'RICIAN' | 'MULTIPATH'
export type NoiseLevel = 'LOW' | 'MEDIUM' | 'HIGH'

export interface ModulationProfile {
  scheme: ModulationScheme
  bitsPerSymbol: number
  order: number
  order_rank: number
}

export interface ChannelState {
  snrDb: number
  noiseLevel: NoiseLevel
  targetBer: number
  channelModel: ChannelModel
}

export interface ModulationEvaluation {
  scheme: ModulationScheme
  bitsPerSymbol: number
  estimatedBer: number
  meetsTarget: boolean
}

export interface DecisionResult {
  recommended: ModulationScheme
  evaluations: ModulationEvaluation[]
  reasoning: string
  channelQuality: 'POOR' | 'FAIR' | 'GOOD' | 'EXCELLENT'
}

export interface HistoryEntry {
  id: string
  timestamp: string
  snrDb: number
  ber: number
  recommended: ModulationScheme
  targetBer: number
  scheme?: ModulationScheme
  totalBits?: number
  errorBits?: number
  channelModel?: ChannelModel
}

export interface DatasetRow {
  snr: number
  noise: NoiseLevel
  ber_bpsk: number
  ber_qpsk: number
  ber_16qam: number
  ber_64qam: number
  target_ber: number
  best_modulation: ModulationScheme
}
