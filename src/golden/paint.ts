import { boatAt, clamp, jumpPose, smooth, step, stone, type Take } from './timeline'
import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'

export async function loadArt() {
  const manifest = await loadRuntimeAssetManifest()
  async function decode(name: string) {
    const img = new Image()
    const file = findRuntimeAsset(manifest, 'golden-' + name, 'texture')
    img.src = resolveRuntimeAssetUrl(file.url, import.meta.env.BASE_URL)
    await img.decode()
    return img
  }
  const [creek, reach, crouch, leap, scoop, boat] = await Promise.all(
    ['creek', 'reach', 'crouch', 'leap', 'scoop', 'boat'].map(decode))
  return { creek, reach, crouch, leap, scoop, boat }
}
type Art = Awaited<ReturnType<typeof loadArt>>
type Ctx = CanvasRenderingContext2D
const tau = 2 * Math.PI
const { sin, cos } = Math

// Trace the waterline in painting space. Leave both stone silhouettes dry.
const water = new Path2D('M203 308 L264 303 278 317 344 324 388 355 440 365 577 395 718 426 747 426 820 452 903 484 960 485 960 540 350 540 324 503 295 473 265 440 282 399 210 402 184 371 Z M340 464 Q339 424 426 425 Q506 425 510 473 Q425 510 340 464 Z M497 426 Q512 398 567 402 Q638 409 639 441 Q574 474 497 426 Z')

function glow(c: Ctx, x: number, y: number, rx: number, ry: number, color: string) {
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

// On equal 280px-high proofs the crown-to-chin distances are 60, 86,
// 70 and 100px. Pivot over the planted foot pair or the flying pelvis.
const poses = {
  reach: { h: 120, pivot: .61 },
  crouch: { h: 84, pivot: .55 },
  leap: { h: 103, pivot: .49 },
  scoop: { h: 72, pivot: .52 },
}

export function paint(c: Ctx, art: Art, take: Take | undefined, now: number, reduced: boolean) {
  const t = take ? now - take.start : 0
  const jump = take?.jump === undefined ? -1 : now - take.jump
  const scoop = take?.scoop === undefined ? -1 : now - take.scoop
  const motion = reduced ? 0 : take ? t : now
  const warmth = smooth((scoop - 1.2) / 6.6)
  const zoom = reduced ? 1 : 1 + warmth * .03
  c.save()
  c.scale(c.canvas.width / 960, c.canvas.height / 540)
  c.translate(640 * (1 - zoom), 332 * (1 - zoom))
  c.scale(zoom, zoom)
  c.drawImage(art.creek, 0, 0, 960, 540)
  creek(c, motion)
  if (scoop < 1) paper(c, art.boat, t, motion, scoop)

  const pose = jumpPose(jump)
  const cel = scoop >= 0 ? 'scoop' : pose.cel
  const { h, pivot } = poses[cel]
  const img = art[cel]
  const w = h * img.width / img.height
  // A low flying shadow follows the local water level across the gap.
  c.save()
  c.globalAlpha = 1 - .79 * pose.lift
  glow(c, pose.x, pose.ground + pose.lift * 20, (cel === 'scoop' ? 28 : 21) * (1 - .55 * pose.lift), 5, '#1c1727f5')
  if (cel !== 'leap') {
    glow(c, pose.x - 5, pose.y, 8, 2.1, '#201723')
    glow(c, pose.x + 5, pose.y - 3, 8, 2.1, '#201723')
  }
  c.restore()

  c.save()
  const breath = reduced ? 0 : sin(motion * 2.7)
  const dip = scoop < 0 ? 0 : sin(Math.PI * clamp(scoop / .64))
  c.translate(pose.x, pose.y)
  if (cel === 'leap') {
    c.translate(0, -h / 2)
    c.rotate(.19 * (pose.u - .5))
    c.translate(0, h / 2)
  } else {
    c.transform(1, 0, .009 * breath + .056 * dip, 1 - .074 * pose.load + .006 * breath - .058 * dip, 0, 0)
  }
  c.drawImage(img, -pivot * w, -h, w, h)
  c.restore()
  if (!reduced) {
    spray(c, stone.x - 4, stone.y + 1, jump - .1)
    spray(c, step.x - 13, 424, scoop)
  }
  c.globalCompositeOperation = 'screen'
  c.globalAlpha = .2 + .26 * warmth + .026 * sin(motion * 2)
  glow(c, 612, 169, 89, 95, '#ffa03a')
  c.globalAlpha = .17 * warmth
  glow(c, 687, 286, 515, 380, '#ff9935')
  c.restore()
}

function creek(c: Ctx, t: number) {
  c.save()
  c.clip(water, 'evenodd')
  c.globalCompositeOperation = 'screen'
  c.globalAlpha = .36 + .14 * sin(2 * t)
  glow(c, 614, 493, 42, 54, '#ffab38')
  glow(c, 735, 483, 100, 82, '#f79b43')
  for (let i = 0; i < 138; i++) {
    const lantern = i < 15
    const phase = i * 2.39 + t * (1.3 + i % 3 * .24)
    const x = (lantern ? 612 + 6 * sin(i * 5) : 172 + (i * 127) % 714) + 4 * sin(phase)
    const y = (lantern ? 471 + i * 3.1 : 322 + (i * 71) % 215) + cos(phase)
    c.globalAlpha = (.5 + .5 * sin(phase)) ** 3 * (lantern ? .55 : .29)
    c.fillStyle = lantern || x < 261 ? '#ffe2a4' : '#d3eafa'
    c.beginPath()
    c.ellipse(x, y, 2 + i % 9, .35 + i % 4 * .16, 0, 0, tau)
    c.fill()
  }
  c.restore()

  for (let i = 1; i <= 21; i++) {
    const x = 81 + i * 113 % 809 + 13 * sin(t * .61 + i)
    const y = 201 + i * 79 % 154 + 8 * cos(t * .85 + i * 7)
    c.globalAlpha = (.5 + .5 * sin(t * 1.8 + i * 1.33)) ** 2
    glow(c, x, y, 6, 6, '#e2f26a99')
    glow(c, x, y, 1.7, 1.7, '#ffffbd')
  }
  c.globalAlpha = 1
}

function paper(c: Ctx, boat: HTMLImageElement, t: number, motion: number, lifted: number) {
  const { x, y } = boatAt(t)
  c.save()
  c.translate(x, y)
  if (lifted < 0) {
    glow(c, 0, 0, 13, 2.5, '#182638bb')
    c.save()
    c.globalAlpha = .22
    c.scale(-1, -.58)
    c.drawImage(boat, -9.5, -10, 19, 11)
    c.restore()
    c.save()
    c.rotate(.042 * sin(3.7 * motion) - .08)
    c.scale(-1, 1)
    c.drawImage(boat, -9.5, -11, 19, 11)
    c.restore()
  }
  for (let i = 0; i < 3; i++) {
    const age = lifted < 0 ? (motion * .67 + i / 3) % 1 : clamp(lifted + i / 3)
    c.strokeStyle = 'rgba(255,242,204,' + (.58 * (1 - age)) + ')'
    c.lineWidth = .7
    c.beginPath()
    c.ellipse(-3 * age, 0, 9 + 15 * age, 1 + 4 * age, 0, .16, 3.07)
    c.stroke()
  }
  c.restore()
}

function spray(c: Ctx, x: number, y: number, age: number) {
  if (age < 0 || age > .64) return
  c.save()
  c.translate(x, y)
  c.fillStyle = '#fffbe1'
  for (let i = 0; i < 22; i++) {
    const u = age / (.35 + .28 * sin(i * 5) ** 2)
    if (u > 1) continue
    c.globalAlpha = .85 * (1 - u * u)
    c.beginPath()
    c.ellipse((7 + u * 21) * cos(i * 4), -4 * u * (1 - u) * (3 + i % 12) + 3 * sin(i),
      .5 + i % 3 * .22, 1.5 - u, cos(i) * (1 - 2 * u), 0, tau)
    c.fill()
  }
  c.restore()
}
