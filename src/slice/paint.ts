export type Brush = CanvasRenderingContext2D
export function paint(c: Brush) {
  function path(d: string, fill: string | CanvasGradient = '', line = '', width = 2) {
    const p = new Path2D(d)
    if (fill) { c.fillStyle = fill; c.fill(p) }
    if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(p) }
  }
  function dot(x: number, y: number, w: number, h: number, color: string | CanvasGradient, a = 0) {
    c.beginPath(); c.ellipse(x, y, w, h, a, 0, Math.PI * 2); c.fillStyle = color; c.fill()
  }
  function wash(x: number, y: number, u: number, v: number, ...colors: string[]) {
    const g = c.createLinearGradient(x, y, u, v)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  function glow(x: number, y: number, r: number, color: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color); g.addColorStop(1, '#ffca6400')
    dot(x, y, r, r, g)
  }
  return { path, dot, wash, glow }
}
export function random() {
  let n = 113
  return () => (n = n * 16807 % 2147483647) / 2147483647
}
export function layer() {
  const canvas = document.createElement('canvas')
  canvas.width = 1680; canvas.height = 980
  const c = canvas.getContext('2d')!
  c.scale(1.4, 1.4); c.lineCap = 'round'; c.lineJoin = 'round'
  return c
}
