export const clamp = (v: number) => Math.min(1, Math.max(0, v))
export function ease(v: number) {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}

export const creekAt = 12
export const releaseAt = .6
export const gateMin = .36
export const gateMax = .72
export const balancedGate = .54
export const outlet = { x: -1.7, z: -.48, yaw: .76 }
export const waveTime = .92
export const fallTime = .36
// World dimensions in metres. Both feet use the stone top as their datum.
export const xiaoman = { crouched: .82, standing: 1.35, x: .58 }
export const boatLength = .28
export const groundY = .098
export const launch = { x: -.045, z: .33 }
export const arch = { x: -.8, z: -7.4, exitZ: -8.1 }

type Vector = { x: number; z: number }
const riverX = arch.x - launch.x, riverZ = arch.z - launch.z
const riverLength = Math.hypot(riverX, riverZ)

export function flowStrength(gate: number) {
  return {
    river: .018 + .814 * ease(gate / gateMin),
    jet: .96 * gate,
    // Build lateral pressure just below the upper mark so the spill already
    // pushes right as the gate leaves the safe band.
    overflow: .25 * ease((gate - (gateMax - .04)) / .04)
      + 1.55 * ease((gate - gateMax) / (1 - gateMax)),
  }
}

// The jet follows the gate's +Z axis in model space, then bends into the river.
// These coefficients also supply the surface shader's static velocity texture.
export function flowBasis(x: number, z: number) {
  const distance = Math.max(0, x - outlet.x)
  const bend = Math.min(distance, 1.45)
  const slope = Math.cos(outlet.yaw) / Math.sin(outlet.yaw)
  const tangent = slope - .8 * bend
  const centre = outlet.z + bend * (slope - .4 * bend) + (distance - bend) * tangent
  const jetX = 1 / Math.hypot(1, tangent)
  const jetZ = tangent * jetX
  const opening = ease((x - outlet.x + .15) / .25)
  const jet = opening * Math.exp(-(((z - centre) / .32) ** 2)) * (1 - ease((x + 1.4) / 1.15))
  const overflow = opening * Math.exp(-(((z - centre) / .58) ** 2)) * (1 - ease((x - .47) / .56))
  return { jetX: jetX * jet, jetZ: jetZ * jet, overflowX: jetX * overflow, overflowZ: jetZ * overflow }
}

export const riverDirection = { x: riverX / riverLength, z: riverZ / riverLength }
export const riverStart = { x: outlet.x, length: .84 }
export const riverEnd = { start: -12.5, length: 3.8 }
type Strength = ReturnType<typeof flowStrength>

export function currentAt(x: number, z: number, strength: Strength): Vector {
  const basis = flowBasis(x, z)
  const river = strength.river * ease((x - riverStart.x) / riverStart.length)
    * (1 - ease((riverEnd.start - z) / riverEnd.length))
  return {
    x: riverDirection.x * river + basis.jetX * strength.jet + basis.overflowX * strength.overflow,
    z: riverDirection.z * river + basis.jetZ * strength.jet + basis.overflowZ * strength.overflow,
  }
}

// Three.js yaw rotates the model's +X paper tip towards world -Z.
export const yawForVelocity = ({ x, z }: Vector) => Math.atan2(-z, x)

export function newFlow() {
  return {
    time: 0, travel: 0, gate: 0, steady: 0, releaseTime: 0, latched: false, latchTime: 0, released: false, passed: false, scoreTime: 0,
    boat: { ...launch, vx: 0, vz: 0, yaw: yawForVelocity(riverDirection) },
  }
}
export type Flow = ReturnType<typeof newFlow>

// The keyed boat is 196 px across in a 962 px tall sprite. Match its projection
// with yaw, keeping the 28 cm hull rigid all the way from palm to open water.
export function releasePose(f: Flow) {
  if (!f.released) return null
  const age = f.time - f.releaseTime
  const fall = clamp(age / fallTime)
  const reach = 1 - (1 - fall) ** 1.65
  const palmX = xiaoman.x - .174
  const turn = ease((age - fallTime) / 1.48)
  return {
    x: f.boat.x + (palmX - launch.x) * (1 - reach),
    // Hand lowers first, then gravity takes over outside the stone silhouette.
    y: .005 + .225 * (1 - reach) + .277 * (1 - fall * fall),
    z: f.boat.z,
    yaw: .7 + .105 * reach + (f.boat.yaw - .805) * turn,
  }
}

function moveBoat(f: Flow, dt: number) {
  const { boat, gate } = f
  const water = currentAt(boat.x, boat.z, flowStrength(gate))
  const drag = 1 - Math.exp(-dt * 4.5)
  boat.vx += (water.x - boat.vx) * drag
  boat.vz += (water.z - boat.vz) * drag
  boat.x += boat.vx * dt
  boat.z += boat.vz * dt
  if (Math.hypot(boat.vx, boat.vz) > .008) {
    const turn = yawForVelocity({ x: boat.vx, z: boat.vz }) - boat.yaw
    boat.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 10))
  }
}

// Emit the cue on the frame the hull clears the far side of the bridge.
export function step(f: Flow, held: boolean, dt: number) {
  f.time += dt
  if (f.time < creekAt) return false
  f.gate = f.latched ? balancedGate : Math.min(balancedGate, clamp(f.gate + dt * (held ? .24 : -.16)))
  f.travel += dt * flowStrength(f.gate).jet
  if (!f.latched) {
    f.steady = held && f.gate >= gateMin ? f.steady + dt : 0
    if (f.steady >= releaseAt) {
      f.gate = balancedGate
      f.latched = true
      f.latchTime = f.time
    }
  }
  if (f.latched && !f.released && f.time - f.latchTime >= waveTime) {
    f.released = true
    f.releaseTime = f.time
  }
  if (f.released && f.time - f.releaseTime >= fallTime) moveBoat(f, dt)
  if (f.passed || !f.released || f.boat.z > arch.exitZ) return false
  f.passed = true
  return true
}
