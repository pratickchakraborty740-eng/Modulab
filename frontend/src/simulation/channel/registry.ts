export type ChannelId = 'AWGN' | 'RAYLEIGH' | 'RICIAN' | 'MULTIPATH'

export interface ChannelSpec {
  id: ChannelId
  label: string
  implemented: boolean
  description: string
}

/**
 * Channel model registry. Only AWGN is implemented as a true sample-by-sample
 * channel; the others are architecture slots surfaced in the UI as disabled
 * "future extension" options rather than fake models.
 */
export const CHANNEL_REGISTRY: ChannelSpec[] = [
  { id: 'AWGN', label: 'AWGN', implemented: true, description: 'Additive white Gaussian noise: r = s + n, with noise power set by SNR.' },
  { id: 'RAYLEIGH', label: 'Rayleigh', implemented: true, description: 'Flat Rayleigh fading channel: r = h·s + n, modeling multipath scattering without line of sight.' },
  { id: 'RICIAN', label: 'Rician', implemented: true, description: 'Rician fading channel (K = 4): dominant line-of-sight path with scattered components.' },
  { id: 'MULTIPATH', label: 'Multipath', implemented: true, description: 'Frequency-selective 2-tap multipath channel producing inter-symbol interference (ISI).' },
]
