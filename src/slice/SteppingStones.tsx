import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { beat, stones, type Crossing } from './crossing'
import { paint } from './Paint'

function pebble() {
  // A level cap, with the bulging rim continuing below the waterline.
  const profile = [[.001, -.36], [.8, -.31], [1, -.16], [.96, -.09], [.79, -.016], [.68, 0], [0, 0]]
  const geometry = new T.LatheGeometry(profile.map(([x,y]) => new T.Vector2(x,y)), 44)
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const wash = 1 + .05 * Math.sin(x * 4 + z * 2) + .034 * Math.sin(z * 6 - x * 5)
    p.setXYZ(i, x * wash, p.getY(i), z * wash)
  }
  geometry.computeVertexNormals()
  return geometry
}

const waterRing = `
  varying vec2 v;
  uniform float radius, light, t;
  void main(){
    vec2 p = v * 2. - 1.;
    float r = length(p);
    float a = atan(p.y,p.x);
    float d = abs(r - .82 + .018*sin(a*4.+t) + .01*sin(9.*a));
    float wake = (1.-smoothstep(.006,.022,min(d,abs(d-.08))))*smoothstep(-.2,.65,sin(a*5.+t));
    gl_FragColor = vec4(.62,.88,.87,wake*.68);
  }`

const starlight = `
  varying vec2 v;
  uniform float radius, light, t;
  void main(){
    vec2 p = v * 2. - 1.;
    float r = length(p);
    float a = atan(p.y,p.x);
    float ring = abs(r-radius+.009*sin(a*5.+t*4.));
    float ripple = abs(r-radius*.61+.012*sin(3.*a-t*2.));
    #ifdef GUIDE
      const int stars = 5;
      const vec3 tint = vec3(1.,.72,.36);
      float gold = exp(-ring*106.)*2.8+exp(-ring*24.)*.43;
    #else
      const int stars = 11;
      const vec3 tint = vec3(1.,.57,.12);
      float gold = exp(-ring*85.)*3.6+exp(-ring*17.)*.75+exp(-ripple*90.)*.8;
    #endif
    // Stationary inner target. The moving ring meets it at the attack.
    gold += exp(-abs(r-.1)*105.)*1.8;
    gold += .38*exp(-r*3.) + 2.*exp(-r*23.);
    for(int i=0;i<stars;i++){
      float s=float(i)*2.4+t*.34;
      vec2 q=p-vec2(cos(s),sin(s))*radius*(.72+.35*sin(s*4.));
      gold += 1.7*exp(-length(q)*49.) + 2.4*exp(-min(abs(q.x),abs(q.y))*166.-length(q)*21.);
    }
    gl_FragColor=vec4(tint*gold,light);
  }`

const vertex = `
  varying vec2 v;
  void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`

export function SteppingStones({ clock, reduced }: {clock:{current:Crossing}; reduced:boolean}) {
  const stone = useMemo(pebble, [])
  const ink = useMemo(() => paint('rock','#b39f8a'), [])
  const params = useMemo(() => ({uniforms:{radius:{value:0},light:{value:0},t:{value:0}}}),[])
  const burst = useMemo(() => ({uniforms:{radius:{value:0},light:{value:0},t:{value:0}}}),[])
  const bloom = useRef<T.Mesh>(null!)
  const ring = useRef<T.Group>(null!)
  const drops = useRef<T.Group>(null!)
  useFrame(() => {
    const c = clock.current
    const b = beat(c)
    const target = stones[Math.min(c.step,stones.length-1)]
    ring.current.position.set(target.x, target.y + .006, target.z)
    ring.current.visible = b.ring > 0
    params.uniforms.radius.value = .1 + b.radius * .69
    params.uniforms.light.value = b.ring * (reduced ? .55 : .35 + .18*b.pulse + .21*(1-b.radius))
    params.uniforms.t.value = reduced ? 0 : c.time
    const miss = b.stumble < b.since
    const age = miss ? b.stumble : b.landed
    bloom.current.visible = !miss && age >= 0 && age < .85
    if (bloom.current.visible) {
      const {x,y,z} = stones[c.step - 1]
      bloom.current.position.set(x,y+.009,z)
      burst.uniforms.radius.value = reduced ? .55 : .12 + .72 * Math.sqrt(age/.85)
      burst.uniforms.light.value = (1-age/.85) * (c.perfect ? 1.45 : .94)
      burst.uniforms.t.value = reduced ? 0 : age
    }
    drops.current.visible = !reduced && age >= 0 && age < .8
    if (!drops.current.visible) return
    const spot = stones[miss ? c.step : c.step - 1]
    drops.current.position.set(spot.x, spot.y, spot.z)
    drops.current.children.forEach((drop, i) => {
      const life = Math.min(1, age / (.47 + .33 * (i % 5) / 4))
      const size = Math.sin(Math.PI * Math.sqrt(life)) * (miss ? .7 : c.perfect ? 1.6 : 1)
      const r = miss ? .41 + life * .32 : .04 + life * (.78 + .2 * Math.sin(i))
      drop.position.set(r * Math.cos(i*2.4), (.31 + .2*Math.cos(i*3)) * size, r * Math.sin(i*2.4))
      drop.scale.set(.017*size,.043*size,.017*size)
      drop.rotation.z = Math.sin(i) * life
    })
  })
  return <>
    {stones.map(({x,y,z}, i) => <group key={i} position={[x,0,z]}>
      <mesh position-y={y} rotation-y={Math.sin(i)*.34} geometry={stone} material={ink} scale={[.76,1,.6]}/>
      <mesh position-y={y-.008} rotation-y={Math.sin(i)*.34} geometry={stone} scale={[.77,1,.61]}>
        <meshBasicMaterial color="#49322d" side={T.BackSide}/>
      </mesh>
      <mesh rotation-x={-Math.PI/2} position-y={.014}>
        <planeGeometry args={[1.99,1.54]}/>
        <shaderMaterial args={[params]} vertexShader={vertex} fragmentShader={waterRing} transparent depthWrite={false}/>
      </mesh>
    </group>)}
    <mesh ref={bloom} rotation-x={-Math.PI/2}>
      <planeGeometry args={[1.6,1.27]}/>
      <shaderMaterial args={[burst]} vertexShader={vertex} fragmentShader={starlight} transparent depthWrite={false} blending={T.AdditiveBlending}/>
    </mesh>
    <group ref={ring}>
      <mesh rotation-x={-Math.PI/2}>
        <planeGeometry args={[1.29,1.02]}/>
        <shaderMaterial args={[params]} defines={{GUIDE:1}} vertexShader={vertex} fragmentShader={starlight} transparent depthWrite={false} blending={T.AdditiveBlending}/>
      </mesh>
    </group>
    <group ref={drops}>{Array.from({length:32},(_,i)=><mesh key={i}>
      <octahedronGeometry/>
      <meshBasicMaterial color={i%3?[1.4,2.1,2.4]:[4,2.2,.4]}/>
    </mesh>)}</group>
  </>
}
