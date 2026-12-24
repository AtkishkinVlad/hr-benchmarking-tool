import { describe, expect, it } from 'vitest'
import { Downloads } from './download'

describe('filenameFromHeaders', () => {
  it('parses filename', () => {
    expect(Downloads.filenameFromHeaders('attachment; filename="data.xlsx"')).toBe('data.xlsx')
    expect(Downloads.filenameFromHeaders('attachment; filename=plain.xlsx')).toBe('plain.xlsx')
  })

  it('parses filename* (RFC 5987)', () => {
    expect(Downloads.filenameFromHeaders("attachment; filename*=UTF-8''%D0%BE%D1%82%D1%87%D0%B5%D1%82.xlsx")).toBe('отчет.xlsx')
  })

  it('prefers filename* over filename', () => {
    const header = "attachment; filename=\"fallback.xlsx\"; filename*=UTF-8''%D0%B4%D0%B0%D0%BD%D0%BD%D1%8B%D0%B5.xlsx"
    expect(Downloads.filenameFromHeaders(header)).toBe('данные.xlsx')
  })

  it('fallback на дефолтное имя', () => {
    expect(Downloads.filenameFromHeaders(undefined)).toBe('hr_data_template.xlsx')
    expect(Downloads.filenameFromHeaders(42)).toBe('hr_data_template.xlsx')
    expect(Downloads.filenameFromHeaders('attachment')).toBe('hr_data_template.xlsx')
  })
})
