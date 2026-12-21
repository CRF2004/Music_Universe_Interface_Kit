import type { Art } from './paint'
import { chaseTime, clamp, hangTime, launchTime, latchTime, smooth, type Take } from './timeline'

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

function dust(c: Ctx, t: number, sky: boolean) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < (sky ? 92 : 26); i++) {
    const a = i * 7 + t * .55
    const x = (sky ? 30 + i * 167 % 900 : 50 + i * 103 % 420) + 20 * sin(a)
    const y = (sky ? 40 + i * 71 % 460 : 240 + i * 49 % 135) + 10 * cos(a * 1.35)
    c.globalAlpha = (.5 + .5 * sin(i + t * 1.4)) ** 2
    glow(c, x, y, 7, 7, sky ? '#ffb95277' : '#c3ef6888')
    glow(c, x, y, 1.7, 1.7, '#fff8aa')
  }
  c.restore()
}

export function planet(c: Ctx, art: Art, t: number) {
  c.drawImage(art.planet, -5, -3 + 3 * sin(t), 970, 546)
  dust(c, t, true)
}

function cel(c: Ctx, img: HTMLImageElement, x: number, floor: number, h: number, pivot: number, t: number) {
  const w = h * img.width / img.height
  glow(c, x, floor - 5, w * .55, 9, '#2518279c')
  glow(c, x, floor - 4, w * .31, 4, '#2a1b22ab')
  const height = h * (1 + .004 * sin(2.3 * t))
  c.drawImage(img, x - pivot * w, floor - height, w, height)
}

function sluice(c: Ctx, progress: number, t: number, locked: boolean) {
  c.save()
  // Occlude the left edge with the existing masonry, and the top with the lintel.
  c.clip(new Path2D('M176 230 L254 235 V421 L196 407 L186 346 L176 344Z'))
  c.transform(1, .12, 0, 1, 175, 312 - 79 * progress)
  const stain = c.createLinearGradient(0, 0, 79, 0)
  stain.addColorStop(0, '#423024')
  stain.addColorStop(.33, '#97643b')
  stain.addColorStop(.8, '#765034')
  stain.addColorStop(1, '#39281e')
  for (let i = 0; i < 5; i++) {
    const y = i * 19
    c.fillStyle = stain
    c.fillRect(0, y, 80, 19)
    stroke(c, 'M0 ' + y + 'h80', '#302323', 2)
    stroke(c, 'M0 ' + (y + 1) + 'h80', '#ffd69699')
    for (let j = 0; j < 6; j++) {
      const x = (i * 9 + j * 23) % 65
      stroke(c, 'M' + x + ' ' + (y + 3 + j * 2.4) + 'q14 -2 35 1', j % 2 ? '#351f1890' : '#ffc9815c', .65)
    }
  }
  for (const x of [15, 63]) {
    c.fillStyle = '#3c3330'
    c.fillRect(x, 3, 6, 90)
    for (let i = 0; i < 5; i++) {
      c.fillStyle = '#bc956b'
      c.fillRect(x + 2, 8 + i * 19, 2, 2)
    }
  }
  c.restore()
  if (!locked) {
    glow(c, 217, 358 - 79 * progress, 68, 72, '#ffbf4da1')
    c.save()
    c.translate(217, 364 - 79 * progress + 2 * sin(4 * t))
    stroke(c, 'M-7 1 L0 -6 L7 1 M-7 8 L0 1 L7 8', '#fff4bf', 1.8)
    c.restore()
  }
  if (!progress) return
  c.save()
  c.globalAlpha = progress
  const water = c.createLinearGradient(220, 410 - 79 * progress, 215, 446)
  water.addColorStop(0, '#304150ce')
  water.addColorStop(.68, '#a4e5e88c')
  water.addColorStop(1, '#ffefd180')
  c.fillStyle = water
  c.fill(new Path2D('M196 ' + (407 - 79 * progress) + 'l57 9 Q251 422 288 439 L212 457 Q197 414 196 407Z'))
  for (let i = 0; i < 38; i++) {
    const u = i / 38, v = (t * 2 + i * .41) % 1
    const x = 198 + 54 * u + (12 + 20 * u) * v ** 4
    const y = 409 + 9 * u - progress * 79 * (1 - v) + (32 - 20 * u) * v
    stroke(c, 'M' + x + ' ' + y + 'q0 5 ' + (v ** 3 * 7) + ' 9', '#fff9e960', .65)
    glow(c, 210 + 77 * u, 453 - 15 * u + 4 * sin(5 * i + t * 6), 6, 3, '#fffee699')
  }
  for (let i = 0; i < 5; i++) {
    const u = (t * .43 + i * .2) % 1
    c.globalAlpha = progress * (1 - u) * .7
    c.strokeStyle = '#ffefce'
    c.beginPath()
    c.ellipse(251 + 143 * u, 446 + 18 * u, 35 + 100 * u, 8 + 27 * u, -.1, -1.6, 2.3)
    c.stroke()
  }
  c.restore()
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

export function bridge(c: Ctx, art: Art, take: Take, now: number, t: number) {
  c.drawImage(art.bridge, 0, 0, 960, 540)
  const age = take.latch === undefined ? -1 : now - take.latch
  const progress = take.press === undefined ? 0 : clamp((now - take.press) / latchTime)
  sluice(c, progress, t, age >= 0)
  glow(c, 834, 136, 69, 77, '#ffc14d50')
  if (age < launchTime - .8) {
    cel(c, art.cradle, 644, 448, 176, .53, t)
    return
  }
  const away = age - launchTime
  const u = clamp(away / (chaseTime - launchTime))
  const launch = smooth((away + .8) / .8)
  const x = trace(u, 0) + 43 * (1 - launch)
  const y = trace(u, 1) - 94 * (1 - launch) + sin(t * 3) * .7
  const size = 1 - .78 * u
  function child() {
    if (age >= chaseTime) {
      cel(c, art.beckon, 679, 448, 275, .48, t)
    } else if (away < .8) {
      glow(c, 644, 444, 59, 10, '#291e1a9c')
      c.save()
      c.translate(644, 448)
      c.scale(2.35, 2.35)
      const back = smooth(away / .8)
      reachForBoat(c, art.dip, (x - 644) / 2.35 + 15 * back, (y - 448) / 2.35 - 8 * back,
        1 - launch, launch * (1 - back))
      c.restore()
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
    for (let i = 0; i < 3; i++) {
      const v = (i / 3 + t * .82) % 1
      c.globalAlpha = .85 * (1 - v)
      c.strokeStyle = '#fff0c6'
      c.beginPath()
      c.ellipse(v * 12 * cos(2 * PI * u), 1 + 9 * v, 16 + 13 * v, 2 + 4 * v, 0, 0, PI)
      c.stroke()
    }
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
function bell(c: Ctx, angle: number, tail: number, drop = 1) {
  c.save()
  c.rotate(angle)
  c.save()
  c.scale(1, drop)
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
  c.restore()
  c.translate(0, 53 * drop)
  c.rotate(tail)
  c.translate(0, 24 * drop)
  paper(c, 1)
  c.restore()
}

export function porch(c: Ctx, art: Art, take: Take, now: number, t: number, reduced: boolean) {
  c.drawImage(art.porch, 0, 0, 960, 540)
  dust(c, t, false)
  glow(c, 875, 167, 98 + 10 * sin(t), 105, '#ffaa4659')
  for (let i = 0; i < 45; i++) {
    const x = 100 + i * 67 % 300
    glow(c, x, 415 - x * .17 + 8 * sin(i) + sin(t + i), 11, .9, '#9ae4fb55')
  }
  const age = take.hang === undefined ? -1 : now - take.hang
  const ring = take.ring === undefined ? -1 : now - take.ring
  if (age < 0) {
    cel(c, art.scoop, 464, 524, 223, .53, t)
    glow(c, 365, 133, 47 + 5 * sin(t * 3), 48, '#ffe287bd')
    return
  }
  if (ring >= 2) cel(c, art.wave, 461, 526, 338, .5, t)
  else cel(c, art.tiptoe, 437, 533, 401, .57, 0)

  const join = smooth((age - 3) / (hangTime - 3))
  const swing = ring < 0 || reduced ? 0 : .34 * Math.exp(-.6 * ring) * sin(6 * ring)
  c.save()
  c.translate(364, 135)
  glow(c, 0, 44, 58, 65, ring < 0 ? '#ffdf8c69' : '#ffe18740')
  if (age < .75) {
    const fold = smooth(age / .75)
    c.drawImage(art.boat, -22 + 5 * fold, -6 + 6 * fold, 44 - 10 * fold, 24 - 9 * fold)
  } else if (age < 3) {
    const spread = smooth((age - .75) / 2.25)
    c.rotate(-.18 * sin(PI * spread))
    paper(c, spread)
  } else {
    bell(c, swing + .035 * sin(t * 2), .08 * sin(t * 3) - swing * 1.4, Math.max(.001, join))
  }
  c.restore()
}

export function desk(c: Ctx, art: Art, t: number) {
  c.drawImage(art.desk, 0, 0, 960, 540)
  c.translate(480, -4)
  c.scale(1.43, 1.43)
  bell(c, .09 * sin(t * 2.25) + .032 * sin(t * 3), .14 * sin(t * 3.5 - .8))
}
