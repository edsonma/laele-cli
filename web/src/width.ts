// Terminal cell widths, matching xterm.js with the Unicode 11 addon closely enough for line editing.

const WIDE: ReadonlyArray<readonly [number, number]> = [
  [0x1100, 0x115f], // Hangul Jamo
  [0x2e80, 0xa4cf], // CJK radicals .. Yi
  [0xac00, 0xd7a3], // Hangul syllables
  [0xf900, 0xfaff], // CJK compatibility ideographs
  [0xfe30, 0xfe6f], // CJK compatibility forms
  [0xff00, 0xff60], // fullwidth forms
  [0xffe0, 0xffe6],
  [0x1f300, 0x1f64f], // pictographs and emoticons (🌴 is here)
  [0x1f900, 0x1f9ff], // supplemental symbols
  [0x20000, 0x3fffd], // CJK extensions
]

const COMBINING = /^[\p{Mn}\p{Me}]$/u

/** Number of terminal cells a single character (code point) occupies: 0, 1 or 2. */
export function cellWidth(ch: string): 0 | 1 | 2 {
  const cp = ch.codePointAt(0) ?? 0
  if (cp === 0x200b || cp === 0x200d || (cp >= 0xfe00 && cp <= 0xfe0f)) return 0 // ZWSP, ZWJ, variation selectors
  if (cp < 0x300) return 1
  if (COMBINING.test(ch)) return 0
  for (const [lo, hi] of WIDE) if (cp >= lo && cp <= hi) return 2
  return 1
}

export interface Pos {
  row: number
  /** 0..cols. A value equal to `cols` means the cursor sits in the "pending wrap" state. */
  col: number
}

/** Where the cursor is after writing `text` starting at column `startCol` of a `cols`-wide terminal. */
export function layout(startCol: number, text: string, cols: number): Pos {
  let row = 0
  let col = startCol
  for (const ch of text) {
    const w = cellWidth(ch)
    if (w === 0) continue
    if (col + w > cols) {
      // a character that does not fit moves to the next row (a wide one leaves a blank cell behind)
      row++
      col = 0
    }
    col += w
  }
  return { row, col }
}

/** The position the user sees: a pending wrap counts as the start of the next row. */
export function visible(p: Pos, cols: number): Pos {
  return p.col >= cols ? { row: p.row + 1, col: 0 } : p
}
