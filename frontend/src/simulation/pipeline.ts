import type { ModulationScheme } from '../types'
import type { ChannelId } from './channel/registry'
import { bitsPerSymbol } from './modulation/registry'
import { modulate, demodulate, type IQSymbol } from '../simulations/modulator'
import { applyChannel } from '../simulations/channel'
import { noiseVariance } from '../simulations/awgn'

/**
 * A single symbol's full journey through the chain, retained so the Modulation
 * Lab can display every intermediate stage rather than just the final BER.
 */
export interface SymbolTrace {
  index: number
  bits: number[]
  tx: IQSymbol
  rx: IQSymbol
  decodedBits: number[]
  hasError: boolean
}

export interface PipelineResult {
  scheme: ModulationScheme
  snrDb: number
  channel: ChannelId
  txBits: number[]
  rxBits: number[]
  txSymbols: IQSymbol[]
  rxSymbols: IQSymbol[]
  traces: SymbolTrace[]
  totalBits: number
  errorBits: number
  ber: number
  symbolCount: number
  noiseVariance: number
  droppedBits: number
}

/**
 * Runs the complete communication chain and keeps the intermediate stages:
 *   bits -> grouping -> symbol mapping -> I/Q -> channel -> demodulation -> BER.
 *
 * `traceLimit` caps how many per-symbol traces are retained so that a 100,000-bit
 * run stays memory-light — the BER itself is always computed over every bit.
 */
export function runPipeline(
  bits: number[],
  scheme: ModulationScheme,
  snrDb: number,
  seed = 1,
  traceLimit = 64,
  channel: ChannelId = 'AWGN'
): PipelineResult {
  const k = bitsPerSymbol(scheme)
  const usable = Math.floor(bits.length / k) * k
  const txBits = bits.slice(0, usable)

  const txSymbols = modulate(scheme, txBits)
  const rxSymbols = applyChannel(txSymbols, channel, snrDb, seed)
  const rxBits = demodulate(scheme, rxSymbols)

  let errorBits = 0
  for (let i = 0; i < txBits.length; i++) if (txBits[i] !== rxBits[i]) errorBits++

  const traces: SymbolTrace[] = []
  const traceCount = Math.min(traceLimit, txSymbols.length)
  for (let s = 0; s < traceCount; s++) {
    const symBits = txBits.slice(s * k, s * k + k)
    const decodedBits = rxBits.slice(s * k, s * k + k)
    traces.push({
      index: s,
      bits: symBits,
      tx: txSymbols[s],
      rx: rxSymbols[s],
      decodedBits,
      hasError: symBits.some((b, i) => b !== decodedBits[i]),
    })
  }

  return {
    scheme,
    snrDb,
    channel,
    txBits,
    rxBits,
    txSymbols,
    rxSymbols,
    traces,
    totalBits: txBits.length,
    errorBits,
    ber: txBits.length > 0 ? errorBits / txBits.length : 0,
    symbolCount: txSymbols.length,
    noiseVariance: noiseVariance(snrDb),
    droppedBits: bits.length - usable,
  }
}
