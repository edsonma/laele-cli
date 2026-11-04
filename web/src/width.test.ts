import { describe, expect, it } from 'vitest'
import { cellWidth, layout, visible } from './width'

describe('cellWidth', () => {
  it('ASCII and accented Latin are one cell', () => {
    for (const c of ['a', ' ', 'é', 'ã', 'ç']) expect(cellWidth(c)).toBe(1)
  })
  it('CJK, Hangul and emoji are two cells', () => {
    for (const c of ['漢', 'あ', '한', '🌴', '🍤']) expect(cellWidth(c)).toBe(2)
  })
  it('combining marks, joiners and variation selectors take no cell', () => {
    for (const c of ['́', '‍', '️']) expect(cellWidth(c)).toBe(0)
  })
})

describe('layout', () => {
  it('counts cells, not UTF-16 units', () => {
    expect(layout(0, '漢字', 80)).toEqual({ row: 0, col: 4 })
    expect(layout(0, 'é', 80)).toEqual({ row: 0, col: 1 })
  })
  it('wraps a wide character that does not fit, leaving the last cell blank', () => {
    expect(layout(29, '漢', 30)).toEqual({ row: 1, col: 2 })
    expect(layout(28, '漢', 30)).toEqual({ row: 0, col: 30 }) // fits exactly: pending wrap
  })
  it('a full row is a pending wrap that is shown as the next row', () => {
    const p = layout(0, 'x'.repeat(30), 30)
    expect(p).toEqual({ row: 0, col: 30 })
    expect(visible(p, 30)).toEqual({ row: 1, col: 0 })
  })
})
