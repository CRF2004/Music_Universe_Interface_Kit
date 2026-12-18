export const clamp = (v: number) => Math.min(1, Math.max(0, v))
export function ease(v: number) {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}

export const creekAt = 12
export const releaseAt = 12
export const phraseStart = 124.5
export const gateMin = .36
export const gateMax = .72
export const balancedGate = .54
export const outlet = { x: -2.12, z: .04, yaw: .81 }
export const launch = { x: .33, z: .33 }
export const arch = { x: -.8, z: -2.6, exitZ: -3.25 }

type Vector = { x: number; z: number }
const riverX = arch.x - launch.x, riverZ = arch.z - launch.z
const riverLength = Math.hypot(riverX, riverZ)

export function flowStrength(gate: number) {
  return {
    river: .018 + .326 * ease(gate / gateMin),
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
export const riverStart = { x: -1.95, length: 1 }
export const riverEnd = { start: arch.exitZ, length: .85 }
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
    time: 0, travel: 0, gate: 0, steady: 0, releaseTime: 0, released: false, swept: false, passed: false, after: 0,
    boat: { ...launch, vx: 0, vz: 0, yaw: yawForVelocity(riverDirection) },
  }
}
export type Flow = ReturnType<typeof newFlow>

function moveBoat(f: Flow, dt: number) {
  const { boat, gate, released } = f
  const water = currentAt(boat.x, boat.z, flowStrength(gate))
  const overflow = gate > gateMax
  const spring = released ? 0 : f.swept && !overflow ? 2.5 : 1.9
  // Xiaoman keeps the boat near her hand while waiting. An overflowing jet
  // slips sideways out of her reach. Lowering the gate lets her draw it back.
  const dx = boat.x - launch.x, dz = boat.z - launch.z
  const lateralX = -riverDirection.z, lateralZ = riverDirection.x
  const alignment = !released && !overflow && !f.swept ? 5 * (dx * lateralX + dz * lateralZ) : 0
  const targetX = water.x - (overflow ? 0 : spring) * dx - alignment * lateralX
  const targetZ = water.z - spring * dz - alignment * lateralZ
  const drag = 1 - Math.exp(-dt * 4.5)
  boat.vx += (targetX - boat.vx) * drag
  boat.vz += (targetZ - boat.vz) * drag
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
  f.gate = f.released ? balancedGate : clamp(f.gate + dt * (held ? .24 : -.16))
  f.travel += dt * flowStrength(f.gate).jet
  if (f.gate > gateMax) f.swept = true
  moveBoat(f, dt)
  if (!f.released) {
    if (f.gate <= gateMax && Math.abs(f.boat.x - launch.x) < .11 && Math.abs(f.boat.vx) < .15) f.swept = false
    const balanced = !f.swept && f.gate >= gateMin && f.gate <= gateMax
    f.steady = Math.max(0, f.steady + dt * (balanced ? 1 : -2))
    f.released = f.steady >= releaseAt
    if (f.released) f.releaseTime = f.time
  }
  if (f.passed || !f.released || f.boat.z > arch.exitZ) return false
  f.passed = true
  return true
}
