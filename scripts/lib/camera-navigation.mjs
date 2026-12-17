// Convert a planet waypoint into camera-relative WASD input.
export function cameraNavigation({ position, up, quaternion, target }) {
  const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
  const normalize = vector => {
    const length = Math.hypot(...vector) || 1;
    return vector.map(value => value / length);
  };
  const tangent = vector => vector.map((value, i) => value - up[i] * dot(vector, up));
  const [x, y, z, w] = quaternion;
  const forward = normalize(tangent([-2 * (x*z + y*w), -2 * (y*z - x*w), -1 + 2 * (x*x + y*y)]));
  const right = [
    forward[1]*up[2] - forward[2]*up[1],
    forward[2]*up[0] - forward[0]*up[2],
    forward[0]*up[1] - forward[1]*up[0],
  ];
  const offset = target.map((value, i) => value - position[i]);
  const direction = normalize(tangent(offset));
  const longitudinal = dot(direction, forward);
  const lateral = dot(direction, right);
  const keys = [];
  if (Math.abs(longitudinal) > .38) keys.push(longitudinal > 0 ? 'w' : 's');
  if (Math.abs(lateral) > .38) keys.push(lateral > 0 ? 'd' : 'a');
  return { distance: Math.hypot(...offset), keys };
}

export async function driveTowardAfternoonWaypoint(page, angle, lateral = 0, radius = 60) {
  const snapshot = await page.evaluate(() => {
    const world = window.__MUSIC_UNIVERSE_E2E__;
    return { position: world.getPlayerPosition(), up: world.groundUp, quaternion: world.cameraQuaternion };
  });
  const radians = angle * Math.PI / 180;
  const latitude = lateral / 60;
  const target = [
    radius * Math.sin(latitude),
    radius * Math.cos(latitude) * Math.cos(radians) - 60,
    -radius * Math.cos(latitude) * Math.sin(radians),
  ];
  return cameraNavigation({ ...snapshot, target });
}
