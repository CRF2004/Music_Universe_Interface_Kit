import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, DirectionalLight, HemisphereLight, Object3D, Vector3 } from 'three';
import { getAuthoritativeAudioTime } from '../music/player/useAudioPlayerStore';
import { useAfternoonStoryStore } from '../state/useAfternoonStoryStore';
import { useWorldStore } from '../state/useWorldStore';
import { AFTERNOON_RADIUS } from '../project/afternoonWhitebox';
import { presentDay } from '../project/afternoonEchoes';
import { afternoonHalo, afternoonLightCue } from './afternoonLightCue';

// Noon, stream, confession, kite and the final light at the house.
const autumn = ['#486086','#ffca90','#f2a379','#886c75','#e8c6bf','#ffcd88'].map(hex=>new Color(hex));
const washes = [
  ['#329ab0','#ffe9ab','#ffb16e','#468885','#ffdda5','#fff6dc'],
  ['#418ebe','#ffefc9','#ffc89a','#397486','#def3ff','#fff0cb'],
  ['#786499','#ffc3aa','#ff9468','#645982','#e9d9ff','#ffdbc1'],
  ['#c07583','#ffcf83','#ff8253','#8d5260','#ffdec6','#ffcc90'],
  ['#834976','#ffad66','#ff6643','#603d65','#ffbdad','#ffac62'],
].map(row => row.map(hex => new Color(hex)));

const vertexShader = `
varying vec3 ray;
void main() {
  gl_Position = vec4(position.xy, 1., 1.);
  ray = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.) * mat3(viewMatrix);
}`;

const fragmentShader = `
varying vec3 ray;
uniform vec3 zenith, rim, peach, hill, up;
uniform float cue, drift, halo;
float ink(float d) { return 1. - smoothstep(-.0013,.0013,d); }
float puff(vec2 p, vec2 center, vec2 size) {
  return length((p-center)/size)-1.;
}
float cloud(vec2 p) {
  float d = min(puff(p,vec2(-.095,.012),vec2(.074,.031)),
                puff(p,vec2(.005,.012),vec2(.093,.069)));
  d = min(d,puff(p,vec2(.095,.01),vec2(.055,.035)));
  d = min(d,puff(p,vec2(-.01,-.006),vec2(.207,.015)));
  return max(d*.04,-p.y-.015);
}
float ridge(float x, float k) {
  return .041*sin(6.*x+k)+.028*sin(13.*x-k)+.012*cos(24.*x+k);
}
void main() {
  vec3 dir = normalize(ray);
  vec3 forward = cross(vec3(-1.,0.,0.), up);
  float a = atan(dir.x,dot(dir,forward));
  float h = dot(dir,up);
  vec2 p = vec2(a,h);
  vec3 col = mix(rim,zenith,smoothstep(-.345,-.183,h));
  vec2 sun = vec2(.286,-.276-.014*cue);
  float r = length(p-sun);
  col = mix(col,peach,.48*exp(-5.*r));
  col = mix(col,rim,.24*ink(r-.092-.023*halo));
  col = mix(col,vec3(1.,.935,.63),ink(r-.058));
  // Two staggered strips of cut paper, with a narrow lit edge.
  for (int i=0; i<2; i++) {
    float layer = float(i);
    float u = (a+drift*(1.+layer)+.39*layer)*8./6.2831853;
    u += .20;
    vec2 q = vec2((fract(u)-.5)*.7854,h+.213+.074*layer-.027*sin(floor(u)*2.35619449));
    float shape = cloud(q*(1.+.42*layer));
    col = mix(col,mix(rim,peach,.28),ink(shape)*.88);
    col = mix(col,vec3(1.,.945,.75),ink(cloud(q*(1.+.42*layer)-vec2(.008,.012)))*.93);
  }
  for (int i=0; i<3; i++) {
    float layer = float(i);
    float y = -.362-layer*.052+ridge(a+.33*up.z+.12*(1.-up.y),layer*2.3+.9);
    vec3 band = mix(rim,hill,.27+.255*layer);
    col = mix(col,band,ink(h-y));
  }
  // Three swallows cut from the same dark paper as the near ridge.
  for (int i=0; i<3; i++) {
    float j = float(i);
    vec2 b = (p-vec2(.104+.048*j-drift*.33,-.245+.016*sin(j*4.)))*(1.+.22*j);
    float wing = abs(b.x);
    float y = b.y - .008*sin(wing*88.) - .18*b.x;
    col = mix(col,hill,ink(abs(y)-.0023+wing*.097)*ink(wing-.021));
  }
  float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  gl_FragColor = vec4(col*(.969+.062*grain),1.);
  #include <colorspace_fragment>
}`;

export default function AfternoonSky() {
  const key = useRef<DirectionalLight>(null);
  const fill = useRef<HemisphereLight>(null);
  const target = useMemo(() => new Object3D(), []);
  const uniforms = useMemo(() => ({
    zenith: { value: new Color() }, rim: { value: new Color() },
    peach: { value: new Color() }, hill: { value: new Color() },
    up: { value: new Vector3() }, cue: { value: 0 }, drift: { value: 0 }, halo: { value: 0 },
  }), []);
  const season = useRef(1);
  useFrame(({ camera },dt) => {
    const request = useAfternoonStoryStore.getState().story.musicRequest;
    const time = request ? getAuthoritativeAudioTime() : 0;
    const story = useAfternoonStoryStore.getState().story;
    const cue = request?.id==='M5' ? 4 : request?.id==='M4' ? Math.max(3,afternoonLightCue(time)) : afternoonLightCue(time);
    const reduced = useWorldStore.getState().reducedEffects;
    uniforms.halo.value = reduced ? 0 : afternoonHalo(time);
    const index = Math.min(3, Math.floor(cue));
    uniforms.cue.value = cue;
    uniforms.drift.value = reduced ? 0 : cue*.085;
    const up = uniforms.up.value.set(0,camera.position.y+AFTERNOON_RADIUS,camera.position.z).normalize();
    if (!key.current || !fill.current) return;
    const from = washes[index], to = washes[index+1], t = cue-index;
    uniforms.zenith.value.lerpColors(from[0],to[0],t);
    uniforms.rim.value.lerpColors(from[1],to[1],t);
    uniforms.peach.value.lerpColors(from[2],to[2],t);
    uniforms.hill.value.lerpColors(from[3],to[3],t);
    fill.current.color.lerpColors(from[4],to[4],t);
    key.current.color.lerpColors(from[5],to[5],t);
    // M0 loops while the player explores. Only an actual time change
    // should restore the cool present-day palette.
    season.current += ((presentDay(story)?1:0)-season.current)*(1-Math.exp(-5*dt));
    const distance = season.current;
    uniforms.zenith.value.lerp(autumn[0],distance);
    uniforms.rim.value.lerp(autumn[1],distance);
    uniforms.peach.value.lerp(autumn[2],distance);
    uniforms.hill.value.lerp(autumn[3],distance);
    fill.current.color.lerp(autumn[4],distance);
    key.current.color.lerp(autumn[5],distance);
    // Track local vertical so the underside of the planet also gets sunlight.
    fill.current.position.copy(up);
    target.position.copy(up).multiplyScalar(AFTERNOON_RADIUS);
    target.position.y -= AFTERNOON_RADIUS;
    key.current.position.copy(target.position).addScaledVector(up,22-3*cue-distance*6);
    key.current.position.x += 14;
    key.current.position.y += 10*up.z;
    key.current.position.z -= 10*up.y;
  });
  return <>
    <mesh frustumCulled={false} renderOrder={1000} userData={{ cameraOccluder: false }} raycast={() => null}>
      <planeGeometry args={[2,2]} />
      <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader}
        depthWrite={false} toneMapped={false} />
    </mesh>
    <ambientLight intensity={.62} color="#fff1e0" />
    <hemisphereLight ref={fill} args={['#fff5d7','#c5a6ae',1.48]} />
    <primitive object={target} />
    <directionalLight ref={key} target={target} intensity={2.05} castShadow
      shadow-mapSize={[2048,2048]} shadow-camera-left={-24} shadow-camera-right={24}
      shadow-camera-top={24} shadow-camera-bottom={-24} shadow-normalBias={.045} shadow-bias={-.0001} />
  </>;
}
