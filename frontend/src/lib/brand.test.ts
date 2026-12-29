import { describe, expect, it } from 'vitest'
import { APP_NAME, NAME_LEAD, NAME_TAIL, UPSTREAM, brand } from './brand.ts'
import { t } from './i18n-core.ts'

describe('the app\'s name', () => {
  it('swaps upstream\'s name wherever it stands in a string, and leaves the rest alone', () => {
    expect(brand('Welcome to openGym', 'HugeAF')).toBe('Welcome to HugeAF')
    expect(brand('openGym and openGym again', 'HugeAF')).toBe('HugeAF and HugeAF again')
    expect(brand('opengym.ch and OPENGYM stay', 'HugeAF')).toBe('opengym.ch and OPENGYM stay')
    expect(brand('Nothing to see', 'HugeAF')).toBe('Nothing to see')
    expect(brand('openGym', UPSTREAM)).toBe('openGym')
  })

  it('the suite itself runs under upstream\'s name, so its quoted copy still matches', () => {
    expect(APP_NAME).toBe(UPSTREAM)
    expect(NAME_LEAD + NAME_TAIL).toBe(UPSTREAM)
    expect(t('openGym')).toBe('openGym')
  })
})
