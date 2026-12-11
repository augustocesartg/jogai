import { describe, expect, it } from 'vitest'
import { temaEfetivo } from './tema'

describe('tema', () => {
  it('automático segue o celular; claro e escuro valem sempre', () => {
    expect(temaEfetivo('auto', true)).toBe('escuro')
    expect(temaEfetivo('auto', false)).toBe('claro')
    expect(temaEfetivo('claro', true)).toBe('claro')
    expect(temaEfetivo('escuro', false)).toBe('escuro')
  })
})
