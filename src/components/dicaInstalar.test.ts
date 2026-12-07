import { describe, expect, it } from 'vitest'
import { ehAndroid, ehIOS } from './ehIOS'

describe('ehIOS', () => {
  it('reconhece iPhone e iPad', () => {
    expect(ehIOS('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 'iPhone', 5)).toBe(true)
    expect(ehIOS('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)', 'iPad', 5)).toBe(true)
  })
  it('reconhece iPad se passando por Mac', () => {
    expect(ehIOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5)).toBe(true)
  })
  it('ignora Mac de verdade e Android', () => {
    expect(ehIOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 0)).toBe(false)
    expect(ehIOS('Mozilla/5.0 (Linux; Android 14; Pixel 8)', 'Linux armv8l', 5)).toBe(false)
    expect(ehIOS('Mozilla/5.0 (Linux; Android 14; Pixel 8)', 'MacIntel', 5)).toBe(false)
  })

  it('reconhece Android', () => {
    expect(ehAndroid('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/130')).toBe(true)
    expect(ehAndroid('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe(false)
    expect(ehAndroid('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130')).toBe(false)
  })
})
