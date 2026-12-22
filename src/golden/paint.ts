import { boatAt, dropTime, holdTime, landingTime, liftTime, touchTime, clamp, jumpPose, smooth, step, stone, type Take } from './timeline'
import { cameraAt } from './camera'
import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'

import { reachForBoat, glow, bridge, porch, planet, desk } from './shots'

export async function loadArt() {
  const manifest = await loadRuntimeAssetManifest()
  async function decode(name: string) {
    const img = new Image()
    const file = findRuntimeAsset(manifest, 'golden-' + name, 'texture')
    img.src = resolveRuntimeAssetUrl(file.url, import.meta.env.BASE_URL)
    await img.decode()
    return img
  }
  const [creek, reach, crouch, leap, dip, scoop, boat, planet, bridge, porch, desk, cradle, beckon, tiptoe, wave, gate, falls] = await Promise.all(
    ['creek', 'reach', 'crouch', 'leap', 'dip', 'scoop', 'boat', 'planet', 'bridge', 'porch', 'desk', 'cradle', 'beckon', 'tiptoe', 'wave', 'gate', 'falls'].map(decode))
  return { creek, reach, crouch, leap, dip, scoop, boat, planet, bridge, porch, desk, cradle, beckon, tiptoe, wave, gate, falls }
}
export type Art = Awaited<ReturnType<typeof loadArt>>
type Ctx = CanvasRenderingContext2D
const tau = 2 * Math.PI
const { sin, cos } = Math

// Trace the waterline in painting space. Leave both stone silhouettes dry.
const water = new Path2D('M203 308 L264 303 278 317 344 324 388 355 440 365 577 395 718 426 747 426 820 452 903 484 960 485 960 540 350 540 324 503 295 473 265 440 282 399 210 402 184 371 Z M340 464 Q339 424 426 425 Q506 425 510 473 Q425 510 340 464 Z M497 426 Q512 398 567 402 Q638 409 639 441 Q574 474 497 426 Z')

// On equal 280px-high proofs the crown-to-chin distances are 60, 86,
// 70 and 100px. Pivot over the planted foot pair or the flying pelvis.
const poses = {
  reach: { h: 120, pivot: .61 },
  crouch: { h: 84, pivot: .55 },
  leap: { h: 103, pivot: .49 },
  dip: { h: 72, pivot: .56 },
  scoop: { h: 72, pivot: .53 },
}

export function paint(c: Ctx, art: Art, shot: Take | 'title' | 'end', now: number, reduced: boolean, fade: number, dark: boolean, energy: number) {
  const motion = reduced ? 0 : typeof shot === 'string' ? now : now - shot.start
  const camera = cameraAt(shot, now, reduced)
  const { zoom, x, y } = camera
  c.save()
  c.scale(c.canvas.width / 960, c.canvas.height / 540)
  c.transform(zoom, 0, 0, zoom, x * (1 - zoom), y * (1 - zoom))
  if (shot === 'title') planet(c, art, motion, energy)
  else if (shot === 'end') desk(c, art, motion, energy)
  else if (shot.act === 1) bridge(c, art, shot, now, motion, energy)
  else if (shot.act === 2) bay(c, art, shot, now, reduced, motion, energy)
  else porch(c, art, shot, now, motion, reduced, energy)
  c.restore()
  if (fade > 0) {
    c.save()
    c.globalAlpha = fade
    c.fillStyle = dark ? '#100e16' : '#17141e'
    c.fillRect(0, 0, c.canvas.width, c.canvas.height)
    c.restore()
  }
  return camera
}

function bay(c: Ctx, art: Art, take: Take, now: number, reduced: boolean, motion: number, energy: number) {
  const t = now - take.start
  const jump = take.jump === undefined ? -1 : now - take.jump
  const scoop = take.scoop === undefined ? -1 : now - take.scoop
  const warmth = smooth((scoop - holdTime) / 3.9)
  c.drawImage(art.creek, 0, 0, 960, 540)
  creek(c, motion, energy)
  if (scoop < 1) surface(c, art.boat, t, motion, scoop, reduced)

  const pose = jumpPose(jump)
  const cel = scoop < 0 ? pose.cel : scoop < holdTime ? 'dip' : 'scoop'
  const { h, pivot } = poses[cel]
  const img = art[cel]
  const w = h * img.width / img.height
  // A low flying shadow follows the local water level across the gap.
  c.save()
  c.globalAlpha = 1 - .79 * pose.lift
  glow(c, pose.x, pose.ground + pose.lift * 20, (cel === 'scoop' ? 28 : 21) * (1 - .55 * pose.lift), 5, '#653e2980')
  if (cel !== 'leap') {
    glow(c, pose.x - 5, pose.y, 8, 2.1, '#58372178')
    glow(c, pose.x + 5, pose.y - 3, 8, 2.1, '#58372178')
  }
  c.restore()

  c.save()
  const breath = reduced ? 0 : sin(motion * 2.7)
  const settle = sin(Math.PI * clamp((scoop - holdTime) / .16))
  c.translate(pose.x, pose.y)
  if (cel === 'leap') {
    c.translate(0, -h / 2)
    c.rotate(.19 * (pose.u - .5))
    c.translate(0, h / 2)
  } else if (cel === 'dip') {
    const { x, y, lift } = grip(t, scoop)
    const lean = (.42 + .58 * smooth(scoop / touchTime)) * (1 - lift)
    reachForBoat(c, img, x, y - 13 * (1 - smooth(scoop / touchTime)), lift, lean)
  } else {
    if (jump >= .68 && cel === 'reach') {
      c.scale(-1, 1)
      c.transform(1, 0, -.06 * smooth((jump - .68) / .17), 1, 0, 0)
    }
    c.transform(1, 0, .009 * breath + .015 * settle, 1 - .095 * pose.load + .006 * breath - .023 * settle, 0, 0)
  }
  if (cel !== 'dip') c.drawImage(img, -pivot * w, -h, w, h)
  c.restore()
  if (cel === 'dip') liftedBoat(c, art.boat, t, scoop)
  if (!reduced) {
    spray(c, stone.x + 28, stone.y - 16, jump - .14)
    spray(c, step.x, step.y, jump - landingTime, .32)
  }
  c.globalCompositeOperation = 'screen'
  c.globalAlpha = .17 + .26 * warmth + .026 * sin(motion * 2) + .15 * energy
  glow(c, 612, 169, 89, 95, '#ffa03a')
  if (cel === 'scoop') {
    c.globalAlpha = .36 * smooth((scoop - holdTime) / .24)
    glow(c, step.x - 24, step.y - 41, 14, 9, '#ffba44')
  }
  c.globalAlpha = .17 * warmth
  glow(c, 687, 286, 515, 380, '#ff9935')
}

function creek(c: Ctx, t: number, energy: number) {
  c.save()
  c.clip(water, 'evenodd')
  c.globalCompositeOperation = 'screen'
  c.globalAlpha = .32 + .14 * sin(2 * t) + .16 * energy
  glow(c, 614, 493, 42, 54, '#ffab38')
  glow(c, 735, 483, 100, 82, '#f79b43')
  for (let i = 0; i < 138; i++) {
    const lantern = i < 15
    const phase = i * 2.39 + t * (1.3 + i % 3 * .24)
    const x = (lantern ? 612 + 6 * sin(i * 5) : 172 + (i * 127) % 714) + 4 * sin(phase)
    const y = (lantern ? 471 + i * 3.1 : 322 + (i * 71) % 215) + cos(phase)
    c.globalAlpha = (.5 + .5 * sin(phase)) ** 3 * (lantern ? .55 : .29) * (.8 + .5 * energy)
    c.fillStyle = lantern || x < 261 ? '#ffe2a4' : '#d3eafa'
    c.beginPath()
    c.ellipse(x, y, 2 + i % 9, .35 + i % 4 * .16, 0, 0, tau)
    c.fill()
  }
  c.restore()

  for (let i = 1; i <= 21; i++) {
    const x = 81 + i * 113 % 809 + 13 * sin(t * .61 + i)
    const y = 201 + i * 79 % 154 + 8 * cos(t * .85 + i * 7)
    c.globalAlpha = (.5 + .5 * sin(t * 1.8 + i * 1.33)) ** 2 * (.68 + .32 * energy)
    glow(c, x, y, 6, 6, '#e2f26a99')
    glow(c, x, y, 1.7, 1.7, '#ffffbd')
  }
  c.globalAlpha = 1
}

// Coordinates relative to the planted feet. The fourth cel's hull ends at (-21,-38).
function grip(t: number, elapsed: number) {
  const lift = smooth((elapsed - liftTime) / (holdTime - liftTime))
  const dock = boatAt(t - Math.max(0, elapsed - liftTime))
  const nudge = smooth((elapsed - touchTime) / .1)
  return {
    x: (dock.x - step.x - 1.5 * nudge) * (1 - lift) - 21 * lift,
    y: (dock.y - step.y) * (1 - lift) - 38 * lift,
    lift, nudge,
  }
}

function liftedBoat(c: Ctx, boat: HTMLImageElement, t: number, elapsed: number) {
  const { x, y, lift, nudge } = grip(t, elapsed)
  c.save()
  c.translate(step.x + x, step.y + y)
  c.rotate(-.08 - .17 * nudge * (1 - lift) + .18 * lift)
  c.scale(-1 + .15 * lift, 1 - .2 * lift)
  c.drawImage(boat, -9.5, -11, 19, 11)
  c.restore()
}

function surface(c: Ctx, boat: HTMLImageElement, t: number, motion: number, elapsed: number, reduced: boolean) {
  const { x, y } = boatAt(t - Math.max(0, elapsed - liftTime))
  const shade = smooth((x - 320) / 163)
  c.save()
  c.translate(x, y)
  if (elapsed < liftTime) {
    glow(c, 0, 0, 13, 2.5, '#182638bb')
    c.save()
    c.globalAlpha = .2
    c.scale(-1, -.58)
    c.drawImage(boat, -9.5, -10, 19, 11)
    c.restore()
    c.save()
    c.globalAlpha = (1 - smooth((x - 517) / 52)) * .4
    c.strokeStyle = '#f8edd5'
    c.lineWidth = .65
    c.beginPath()
    c.moveTo(-34, -4)
    c.quadraticCurveTo(12, -2, 6, 1)
    c.quadraticCurveTo(-3, 4, -31, 5)
    c.stroke()
    c.restore()
  }
  if (elapsed < 0) {
    c.save()
    c.rotate(.055 * sin(3.7 * motion) - .08)
    c.scale(-1, 1)
    c.filter = 'brightness(' + (1.07 - .18 * shade) + ') sepia(' + (.18 - .16 * shade) + ')'
    c.drawImage(boat, -9.5, -11, 19, 11)
    c.restore()
  }
  for (let i = 0; i < 3; i++) {
    const age = elapsed < touchTime ? (motion * .67 + i / 3) % 1 : clamp(elapsed - touchTime + i / 3)
    c.strokeStyle = 'rgba(255,242,204,' + (.58 * (1 - age)) + ')'
    c.lineWidth = .7
    c.beginPath()
    c.ellipse(-3 * age, 0, 9 + 15 * age, 1 + 4 * age, 0, elapsed >= touchTime ? 0 : .16, elapsed >= touchTime ? tau : 3.07)
    c.stroke()
  }
  if (!reduced) {
    for (let i = 0; i < 3; i++) {
      const release = dropTime + i * .063
      const u = (elapsed - release) / (.16 + i * .04)
      if (u < 0 || u > 1) continue
      const drop = grip(t - elapsed + release, release)
      c.fillStyle = '#fff6cf'
      c.beginPath()
      c.ellipse(step.x + drop.x - x + (i - 1) * 4, (step.y + drop.y - y) * (1 - u * u), .72, 1.35, 0, 0, tau)
      c.fill()
    }
  }
  c.restore()
}

function spray(c: Ctx, x: number, y: number, age: number, size = 1) {
  if (age < 0 || age > .64) return
  c.save()
  c.translate(x, y)
  c.scale(size, size)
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
