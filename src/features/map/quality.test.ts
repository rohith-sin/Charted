import { describe, expect, it } from 'vitest'
import { qualityFor, startLevel, stepDown } from './quality'

describe('map quality', () => {
  it('keeps desktop at native resolution and caps phones at 1.5 and slow phones at 1', () => {
    expect(qualityFor('full', 2)).toEqual({ level: 'full', pixelRatio: 2, globe: true, animate: true })
    expect(qualityFor('mobile', 3).pixelRatio).toBe(1.5)
    expect(qualityFor('mobile', 1).pixelRatio).toBe(1)
    expect(qualityFor('lite', 3)).toMatchObject({ pixelRatio: 1, globe: true, animate: false })
    expect(qualityFor('flat', 3)).toMatchObject({ pixelRatio: 1, globe: false })
  })

  it('starts from the device', () => {
    expect(startLevel({ touch: false, narrow: false })).toBe('full')
    expect(startLevel({ touch: true, narrow: true, cores: 8, memoryGB: 8 })).toBe('mobile')
    expect(startLevel({ touch: true, narrow: true, cores: 4 })).toBe('lite')
    expect(startLevel({ touch: true, narrow: true, saveData: true })).toBe('lite')
    expect(startLevel({ touch: false, narrow: false, softwareGL: true })).toBe('flat')
  })

  it('remembers a step down for a week, and never a step up', () => {
    const now = 10 * 864e5
    expect(startLevel({ touch: true, narrow: true, stored: { level: 'flat', at: now - 864e5 }, now })).toBe('flat')
    expect(startLevel({ touch: true, narrow: true, stored: { level: 'flat', at: now - 8 * 864e5 }, now })).toBe('mobile')
    expect(startLevel({ touch: true, narrow: true, cores: 2, stored: { level: 'mobile', at: now }, now })).toBe('lite')
  })

  it('steps down one level at a time; desktops stop above the flat map', () => {
    expect(stepDown('mobile', false)).toBe('lite')
    expect(stepDown('lite', false)).toBe('flat')
    expect(stepDown('flat', false)).toBeUndefined()
    expect(stepDown('full', true)).toBe('mobile')
    expect(stepDown('lite', true)).toBeUndefined()
  })
})
