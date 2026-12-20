/** Word-wrap to a fixed number of characters (Press Start 2P is monospaced). */
export function wrap(text: string, max: number): string[] {
  const lines: string[] = []
  // The pixel font only has plain ASCII quotes.
  const plain = text.replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
  for (const paragraph of plain.split('\n')) {
    let line = ''
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      let w = word
      while (w.length > max) {
        if (line) {
          lines.push(line)
          line = ''
        }
        lines.push(w.slice(0, max))
        w = w.slice(max)
      }
      if (!line) line = w
      else if (line.length + 1 + w.length <= max) line += ' ' + w
      else {
        lines.push(line)
        line = w
      }
    }
    lines.push(line)
  }
  return lines
}

/** Wrap, then group lines into dialogue-box pages. */
export function paginate(text: string, max: number, perPage: number): string[][] {
  const lines = wrap(text, max)
  const pages: string[][] = []
  for (let i = 0; i < lines.length; i += perPage) pages.push(lines.slice(i, i + perPage))
  return pages
}
