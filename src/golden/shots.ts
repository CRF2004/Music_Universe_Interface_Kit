import type { Art } from './paint'
import { beckonTime, clamp, gateHeight, hangTime, launchTime, smooth, type Take } from './timeline'

type Ctx = CanvasRenderingContext2D
const { sin, cos, PI } = Math

export function glow(c: Ctx, x: number, y: number, rx: number, ry: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, color)
  g.addColorStop(1, 'transparent')
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

function stroke(c: Ctx, path: string, ink: string, width = 1) {
  c.lineWidth = width
  c.strokeStyle = ink
  c.stroke(new Path2D(path))
}

function dust(c: Ctx, t: number, sky: boolean, energy: number) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < (sky ? 92 : 26); i++) {
    const a = i * 7 + t * .55
    const x = (sky ? 30 + i * 167 % 900 : 50 + i * 103 % 420) + 20 * sin(a)
    const y = (sky ? 40 + i * 71 % 460 : 240 + i * 49 % 135) + 10 * cos(a * 1.35)
    c.globalAlpha = (.68 + .32 * energy) * (.5 + .5 * sin(i + t * 1.4)) ** 2
    glow(c, x, y, 7, 7, sky ? '#ffb95277' : '#c3ef6888')
    glow(c, x, y, 1.7, 1.7, '#fff8aa')
  }
  c.restore()
}

export function planet(c: Ctx, art: Art, t: number, energy: number) {
  c.drawImage(art.planet, 0, 0, 960, 540)
  dust(c, t, true, energy)
}

function cel(c: Ctx, img: HTMLImageElement, x: number, floor: number, h: number, pivot: number, t: number) {
  const w = h * img.width / img.height
  glow(c, x, floor - 5, w * .55, 9, '#2518279c')
  glow(c, x, floor - 4, w * .31, 4, '#2a1b22ab')
  const height = h * (1 + .004 * sin(2.3 * t))
  c.drawImage(img, x - pivot * w, floor - height, w, height)
}

// Soft broken reflections shared by the falling water and the wake.
function wash(c: Ctx, x: number, y: number, radius: number, t: number, strength: number) {
  c.save()
  c.globalCompositeOperation = 'screen'
  for (let i = 0; i < 3; i++) {
    const u = (t * .55 + i / 3) % 1
    c.globalAlpha = strength * (1 - u) * smooth(u * 6)
    for (let j = 0; j < 6; j++) {
      const a = j * 1.05 + i
      const r = radius * (.4 + u)
      glow(c, x + r * (.45 * u + cos(a)), y + r * .19 * sin(a),
        r * .52, 1 + r * .06, j % 2 ? '#ffe7b097' : '#b1e2dbad')
    }
  }
  c.restore()
}

const slot = new Path2D('M176 232 L254 236 V422 L199 413 L186 346 L176 344Z')
const spill = new Path2D('M176 310 H254 V392 C251 416 263 412 272 402 L323 391 V485 H203 L186 346 H176Z')

// The painted bottom slopes more steeply than the top. Shorten each column
// toward the thick edge once, before the camera scales the whole board.
const boards = new WeakMap<HTMLImageElement, HTMLCanvasElement>()
function fittedBoard(image: HTMLImageElement) {
  const cached = boards.get(image)
  if (cached) return cached
  const board = document.createElement('canvas')
  board.width = image.width
  board.height = image.height
  const ctx = board.getContext('2d')
  if (!ctx) throw new Error('Cannot draw sluice board')
  for (let x = 0; x < board.width; x++) {
    const height = board.height * (1 - .052 * x / board.width)
    ctx.drawImage(image, x, 0, 1, board.height, x, 0, 1, height)
  }
  boards.set(image, board)
  return board
}

function sluice(c: Ctx, art: Art, progress: number, t: number, locked: boolean, energy: number) {
  const rise = 79 * progress
  if (progress > 0) {
    c.save()
    c.clip(spill)
    // Hide the head of the sheet behind the moving board. Keep the foam planted.
    for (let i = 0; i < 2; i++) {
      const u = (t * .85 + i * .5) % 1
      const weight = .12 + .76 * sin(PI * u) ** 2
      const h = 60 + rise
      c.globalAlpha = progress * weight * (.74 + .04 * sin(t * 2.1) + .09 * energy)
      c.drawImage(art.falls, 157 + 2 * i, 469 - h + 6 * u, 157, h)
    }
    c.restore()
    wash(c, 249, 453, 66, t, progress * (.65 + .22 * energy))
  }
  c.save()
  c.clip(slot)
  // Mirror the thick edge to the left and align the planks with the beam.
  c.save()
  c.transform(-1, -.16, 0, 1, 255, 319 - rise)
  c.drawImage(fittedBoard(art.gate), 0, 0, 80, 108)
  c.restore()
  glow(c, 176, 361 - rise, 24, 93, '#291c1bac')
  glow(c, 255, 363 - rise, 19, 95, '#291c1bac')
  c.restore()
  if (!locked) {
    c.save()
    c.translate(217, 364 - rise + 2 * sin(4 * t))
    glow(c, 0, 0, 31, 38, '#452915a0')
    stroke(c, 'M-7 1 L0 -6 L7 1 M-7 8 L0 1 L7 8', '#fff4bf', 1.8)
    c.restore()
  }
}

// Keep the legs planted. Separate the arms along the dress and knee contours
// in the 382 × 480 keyed proof, then bend both elbows towards the same grip.
const body = new Path2D('M0 0 H382 V480 H126 L126 356 L110 337 Q93 299 131 274 L177 274 L192 247 L173 212 L158 177 L120 169 H0 Z')
const hands = new Path2D('M0 355 L40 336 L64 354 L83 351 L104 372 L80 421 H0 Z')
export function reachForBoat(c: Ctx, img: HTMLImageElement, x: number, handY: number, lift: number, lean: number) {
  c.save()
  c.rotate(-.23 * lean)
  c.scale(.15, .15)
  c.translate(-214, -480)
  c.clip(body)
  c.drawImage(img, 0, 0, 382, 480)
  // Restore the small patch of knee hidden under the original forearm.
  c.fillStyle = '#f1bf96'
  c.beginPath()
  c.moveTo(104, 337)
  c.quadraticCurveTo(134, 242, 187, 290)
  c.lineTo(210, 302)
  c.quadraticCurveTo(161, 297, 158, 348)
  c.lineTo(127, 362)
  c.fill()
  c.restore()
  const wristX = x + 5, wristY = handY - 5
  for (const front of [false, true]) {
    const shoulder = (front ? 7 : -9) - 10 * lean
    const elbowX = (shoulder + wristX) / 2 + lift * 10
    const elbowY = (-43 + wristY) / 2 + lift * 11 + lean * 2
    c.lineJoin = 'round'
    c.lineCap = 'round'
    for (const [width, color] of [[.65, '#80503b'], [0, '#e8b290'], [-1.55, front ? '#ffdfbe' : '#f3c09a']] as const) {
      c.strokeStyle = color
      c.lineWidth = (front ? 6 : 5) + width
      c.beginPath()
      c.moveTo(shoulder, -43 + (front ? 0 : 3) * lean)
      c.lineTo(elbowX, elbowY)
      c.lineTo(wristX + (front ? 2 : -3), wristY)
      c.stroke()
    }
  }
  c.translate(x, handY)
  c.scale(.15, .15)
  c.translate(-34, -405)
  c.clip(hands)
  c.drawImage(img, 0, 0, 382, 480)
}

// A spline sampled along the ripples, including the two bends beyond the arch.
const channel = [[555,452], [507,429], [527,409], [573,389], [600,368],
  [605,350], [581,337], [565,326], [583,319], [611,310]]
function trace(u: number, axis: number) {
  const pos = u * (channel.length - 1)
  const i = Math.floor(pos), t = pos - i
  const point = (j: number) => channel[Math.max(0, Math.min(channel.length - 1, i + j))][axis]
  const a = point(-1), b = point(0), d = point(1), e = point(2)
  return b + .5 * t * (d - a + t * (2*a - 5*b + 4*d - e + t * (3*b - a - 3*d + e)))
}

export function bridge(c: Ctx, art: Art, take: Take, now: number, t: number, energy: number) {
  c.drawImage(art.bridge, 0, 0, 960, 540)
  const age = take.latch === undefined ? -1 : now - take.latch
  sluice(c, art, gateHeight(take, now), t, age >= 0, energy)
  c.save()
  c.globalAlpha = .6 + .4 * energy
  glow(c, 834, 136, 69, 77, '#ffc14d80')
  for (let i = 0; i < 22; i++) {
    glow(c, 495 + i * 37 % 121, 380 + i * 13 % 38 + sin(t + i), 10, 1.4, '#ffe0a96b')
  }
  c.restore()
  if (age < launchTime - .8) {
    cel(c, art.cradle, 644, 448, 176, .53, t)
    return
  }
  const away = age - launchTime
  const u = clamp(away / (beckonTime - launchTime))
  const launch = smooth((away + .8) / .8)
  const x = trace(u, 0) + 31 * (1 - launch)
  const y = trace(u, 1) - 30 * (1 - launch) + sin(t * 3) * .7
  const size = 1 - .78 * u
  function child() {
    if (age >= beckonTime) {
      cel(c, art.beckon, 679, 448, 275, .48, t)
    } else {
      cel(c, art.dip, 650, 448, 169, .56, t)
    }
  }
  if (away < .8) child()
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  if (away >= 0) {
    glow(c, 0, 0, 23, 4, '#2d2333ce')
    c.save()
    c.scale(1, -.58)
    c.globalAlpha = .34
    c.drawImage(art.boat, -18, -18, 36, 20)
    c.restore()
    wash(c, 0, 2, 19, t, .84)
  }
  c.globalAlpha = 1
  c.rotate(.045 * sin(3 * t))
  c.drawImage(art.boat, -18, -19, 36, 20)
  c.restore()
  if (away >= .8) child()
}

function paper(c: Ctx, spread: number) {
  c.save()
  c.scale(1.65 - .65 * spread, .27 + .73 * spread)
  const sheet = new Path2D('M-10 0 L10 0 L9 25 L11 55 L-8 57 L-10 22 Z')
  c.fillStyle = '#fff7de'
  c.fill(sheet)
  c.strokeStyle = '#816656'
  c.lineWidth = .8
  c.stroke(sheet)
  stroke(c, 'M-10 21 L9 25 M1 0 L-1 23 L9 46 M-8 56 L1 39', '#d5b797')
  stroke(c, 'M-6 34 L6 30 L-3 42 L-2 26 L6 39 Z', '#ce8924', 1.6)
  stroke(c, 'M-7 2 L6 2', '#e0ac6a')
  c.restore()
}

// Both scenes use this same glass, cord and folded paper. Only the suspension point changes.
function bell(c: Ctx, angle: number, tail: number, paperSpread?: number) {
  c.save()
  c.rotate(angle)
  stroke(c, 'M-3 4 Q0 -7 3 4 L0 27 V72', '#512f2d', 2.1)
  stroke(c, 'M0 3 V70', '#e0a462', .9)
  const glass = new Path2D('M-19 56 C-22 15 22 15 19 56 Q0 63 -19 56Z')
  const wash = c.createLinearGradient(-20, 0, 20, 0)
  wash.addColorStop(0, '#74d4efd9')
  wash.addColorStop(.26, '#fffeecb5')
  wash.addColorStop(.55, '#bceeff4a')
  wash.addColorStop(1, '#5ca7bec4')
  c.fillStyle = wash
  c.fill(glass)
  c.lineWidth = 1.1
  c.strokeStyle = '#ffebbf'
  c.stroke(glass)
  stroke(c, 'M-19 56 Q-2 50 19 56 M7 31 Q13 35 14 44', '#e4fbff')
  stroke(c, 'M-13 41 Q-12 36 -8 34', 'white', 2.6)
  stroke(c, 'M-17 48 Q-10 45 -5 50 T8 49 T19 47', '#356490', 1.6)
  glow(c, 0, 23, 7, 7, '#ffdc7a')
  c.translate(0, 53)
  c.rotate(tail)
  stroke(c, 'M0 0 V25', '#a14e36', 1.7)
  glow(c, 0, 6, 6, 8, '#ffd769')
  if (paperSpread !== undefined) {
    c.translate(0, 24)
    paper(c, paperSpread)
  }
  c.restore()
}

export function porch(c: Ctx, art: Art, take: Take, now: number, t: number, reduced: boolean, energy: number) {
  c.drawImage(art.porch, 0, 0, 960, 540)
  dust(c, t, false, energy)
  c.save()
  c.globalAlpha = .57 + .43 * energy
  glow(c, 875, 167, 98 + 10 * sin(t), 105, '#ffaa4685')
  for (let i = 0; i < 45; i++) {
    const x = 100 + i * 67 % 300
    glow(c, x, 415 - x * .17 + 8 * sin(i) + sin(t + i), 11, .9, '#9ae4fb55')
  }
  c.restore()
  const age = take.hang === undefined ? -1 : now - take.hang
  const ring = take.ring === undefined ? -1 : now - take.ring
  if (age < 0) cel(c, art.scoop, 464, 524, 223, .53, t)
  else if (age < hangTime) cel(c, art.tiptoe, 437, 533, 401, .57, 0)
  else if (ring >= 2) cel(c, art.wave, 461, 526, 338, .5, t)
  else cel(c, art.reach, 461, 526, 338, .61, t)

  const attach = age < 0 ? 0 : smooth(age / hangTime)
  const nudge = age >= 0 && age < hangTime && !reduced ? .055 * sin(PI * attach) : 0
  const swing = ring < 0 || reduced ? 0 : .34 * Math.exp(-.6 * ring) * sin(6 * ring)
  c.save()
  c.translate(364, 135)
  glow(c, 0, 44, 58 + (age < 0 ? 5 * sin(t * 3) : 0), 65, age < 0 ? '#ffe28799' : ring < 0 ? '#ffdf8c69' : '#ffe18740')
  bell(
    c,
    swing + nudge + .035 * sin(t * 2),
    .08 * sin(t * 3) - swing * 1.4 - nudge * 1.2,
    age < 0 ? undefined : attach,
  )
  c.restore()
}

export function desk(c: Ctx, art: Art, t: number, energy: number) {
  c.drawImage(art.desk, 0, 0, 960, 540)
  c.save()
  c.globalAlpha = .45 + .55 * energy
  glow(c, 480, 90, 110, 134, '#ffdb8777')
  for (let i = 0; i < 16; i++) {
    glow(c, 321 + i * 67 % 323 + 5 * sin(t + i), 50 + i * 37 % 161 + 7 * cos(t + i), 2, 2, '#fff8c4')
  }
  c.restore()
  c.translate(480, -4)
  c.scale(1.43, 1.43)
  bell(c, .09 * sin(t * 2.25) + .032 * sin(t * 3), .14 * sin(t * 3.5 - .8), 1)
}
