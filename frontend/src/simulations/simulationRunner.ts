import type { ModulationScheme } from '../types'
import { getModulationProfile } from '../services/modulation'
import { modulate, demodulate } from './modulator'
import { applyAwgn } from './awgn'

export interface SimulationInput { bits: number[]; scheme: ModulationScheme; snrDb: number; seed?: number }

export interface SimulationResult {
  txBits: number[]
  rxBits: number[]
  errorPositions: number[]
  totalBits: number
  errorBits: number
  ber: number
  usedBits: number
}

/** Full simulated chain: bits -> modulate -> AWGN -> demodulate -> compare -> BER. */
export function runSimulation(input: SimulationInput): SimulationResult {
  const { bitsPerSymbol } = getModulationProfile(input.scheme)
  const usable = Math.floor(input.bits.length / bitsPerSymbol) * bitsPerSymbol
  const txBits = input.bits.slice(0, usable)

  const symbols = modulate(input.scheme, txBits)
  const received = applyAwgn(symbols, input.snrDb, input.seed ?? Date.now() % 100000)
  const rxBits = demodulate(input.scheme, received)

  const errorPositions: number[] = []
  for (let i = 0; i < txBits.length; i++) if (txBits[i] !== rxBits[i]) errorPositions.push(i)

  return {
    txBits, rxBits, errorPositions,
    totalBits: txBits.length,
    errorBits: errorPositions.length,
    ber: txBits.length > 0 ? errorPositions.length / txBits.length : 0,
    usedBits: usable,
  }
}

export function generateRandomBits(length: number, seed = Date.now()): number[] {
  let s = seed
  const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff }
  return Array.from({ length }, () => (rand() < 0.5 ? 0 : 1))
}

export function validateBinaryString(input: string): { valid: boolean; error?: string; bits?: number[] } {
  const trimmed = input.trim()
  if (trimmed.length === 0) return { valid: false, error: 'Binary input cannot be empty.' }
  if (!/^[01]+$/.test(trimmed)) return { valid: false, error: 'Binary input can contain only 0 and 1.' }
  if (trimmed.length > 20000) return { valid: false, error: 'Binary input is too long (max 20,000 bits).' }
  return { valid: true, bits: trimmed.split('').map(Number) }
}
