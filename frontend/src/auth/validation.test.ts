import { describe, expect, it } from 'vitest'
import { emailError, nameError, passwordProblems, passwordRules, passwordStrength } from './validation'

describe('email', () => {
  it.each(['a@b.co', 'first.last+tag@sub.example.org'])('accepts %s', (v) => expect(emailError(v)).toBeNull())
  it.each(['', '   ', 'plain', 'a@b', '@b.com', 'a b@c.com', 'a@b.c'])('rejects %j', (v) => expect(emailError(v)).not.toBeNull())
})
describe('name', () => {
  it('accepts normal names and rejects empty, 1-char and markup', () => {
    expect(nameError('Ada Lovelace')).toBeNull()
    for (const v of ['', ' ', 'A', '<script>']) expect(nameError(v), v).not.toBeNull()
  })
})
describe('password rules (mirror the server policy)', () => {
  it('accepts a strong password', () => expect(passwordProblems('Str0ngPassw0rd!x')).toEqual([]))
  it.each([['short1A', 'At least 10'], ['alllowercase123', 'uppercase'], ['ALLUPPERCASE123', 'lowercase'], ['NoDigitsHereAtAll', 'digit'], ['Password123', 'common']])(
    'rejects %s', (pw, fragment) => expect(passwordProblems(pw).join(' ')).toContain(fragment))
  it('rejects a password containing the email name', () => expect(passwordProblems('Ilovejohnsmith99X', 'johnsmith@x.com').join(' ')).toContain('email name'))
  it('reports each rule individually for the checklist', () => {
    const r = passwordRules('abc')
    expect(r.find((x) => x.id === 'lower')!.ok).toBe(true)
    expect(r.find((x) => x.id === 'len')!.ok).toBe(false)
  })
  it('strength rises with quality', () => {
    expect(passwordStrength('')).toBe(0)
    expect(passwordStrength('abc')).toBeLessThan(passwordStrength('Str0ngPassw0rd!x'))
  })
})
