import { describe, expect, it } from 'vitest'
import enMeta from '../../locale/en.json'
import zhMeta from '../../locale/zh.json'
import { en, zh } from '../../src/client/locales.ts'

const meta = (locale: 'en' | 'zh'): { meta: { title: string; description: string } } =>
  locale === 'en' ? enMeta : zhMeta

describe('locales', () => {
  it('keeps the en and zh key sets identical', () => {
    expect(Object.keys(en).toSorted()).toEqual(Object.keys(zh).toSorted())
  })

  it('provides plugin metadata for both supported languages', () => {
    for (const locale of ['en', 'zh'] as const) {
      const value = meta(locale)
      expect(value.meta.title.length).toBeGreaterThan(0)
      expect(value.meta.description.length).toBeGreaterThan(0)
    }
  })
})
