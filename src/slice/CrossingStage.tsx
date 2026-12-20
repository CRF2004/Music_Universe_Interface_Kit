import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Effects, useGLTF, useTexture } from '@react-three/drei'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import * as T from 'three'
import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import { Boundary } from './Stage'
import { Brook } from './Brook'
import { Boat, Contact, Landing } from './Props'
import { SteppingStones } from './SteppingStones'
import { beat, chase, stones, type Crossing } from './crossing'
import { ease, boatLength, xiaoman } from './flow'

type Props = {clock:{current:Crossing}; ready:()=>void}

function Crossing({clock, ready, urls}: Props & {urls:string[]}) {
  const [hop,reach,pause] = useTexture(urls.slice(0,3))
  const [stone,wood] = useTexture(urls.slice(3,5))
  const {scene:boat}=useGLTF(urls[5])
  const ship=useRef<T.Group>(null!)
  const girl = useRef<T.Group>(null!)
  const shadow = useRef<T.Group>(null!)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const skirt = useMemo(() => ({value:0}), [])
  const bend = useMemo(() => ({value:0}), [])
  const bloom = useMemo(() => new UnrealBloomPass(new T.Vector2(512,300),.2,.64,.93),[])
  const output = useMemo(() => new OutputPass(),[])
  useLayoutEffect(() => {
    for (const tex of [hop,reach,pause,stone,wood]) {
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = 8
      tex.needsUpdate = true
    }
    for (const tex of [stone,wood]) tex.wrapS = tex.wrapT = T.RepeatWrapping
    ready()
    return () => { bloom.dispose(); output.dispose() }
  }, [hop,reach,pause,stone,wood,bloom,output,ready])
  useFrame(({camera}) => {
    const c = clock.current
    const b = beat(c)
    const hull=chase(c)
    ship.current.position.set(hull.x,.007+(reduced?0:.005*hull.wake*Math.sin(3*c.time)),hull.z)
    ship.current.rotation.y=.52+.15*hull.wake*Math.sin(c.time*.82)
    const still = ease(b.pause / 2.8)
    const from = stones[Math.min(c.step,stones.length-1)], to = stones[b.lead]
    const hop = ease(b.leap), arc = reduced ? 0 : 4*b.leap*(1-b.leap)
    const lerp = T.MathUtils.lerp
    const x = lerp(from.x,to.x,hop), z = lerp(from.z,to.z,hop)
    const y = lerp(from.y,to.y,hop)
    girl.current.position.set(x,y+(from === to ? 0 : .31*arc),z)
    girl.current.scale.x = !b.catching && to.x < from.x ? -1 : 1
    bend.value = reduced ? 0 : b.catching ? Math.sin(Math.PI*b.stumble/1.04) : b.prepare
    girl.current.rotation.z = 0
    skirt.value = reduced ? 0 : .006*Math.sin(c.time*4)+arc*.027
    const pose = b.catching ? 1 : from!==to && hop<1 ? 0 : 2
    girl.current.children.forEach((child,i) => { child.visible = pose === i })
    shadow.current.position.set(x,y,z)
    shadow.current.visible = hop === 0 || hop === 1 || from === to
    const gentle = c.consecutiveMisses >= 2
    const pull = reduced ? 0 : (gentle ? .18 : 1)*ease(b.stumble/.29)*(1-ease((b.stumble-.79)/.58))
    const close = Math.max(pull,still)
    const jump = ease(b.jump), bob = reduced ? 0 : .21*Math.min(1,c.flight/.52)*4*b.jump*(1-b.jump)
    const back = stones[Math.max(0,c.step-1)]
    const center = c.step === stones.length ? from.x : lerp((back.x+from.x)/2,(from.x+to.x)/2,jump)
    const aim = lerp(center*.52+.31,to.x,close*.52)
    const cameraZ = lerp(back.z,from.z,jump)+4.07
    camera.position.set(aim,1.69+bob-.43*close,cameraZ-.62*close)
    camera.lookAt(aim,.96+.04*close,camera.position.z-4.18)
  },-1)
  return <>
    <hemisphereLight intensity={1.6} color="#fff1e2" groundColor="#deb6a2"/>
    <directionalLight position={[-3,5,-3.5]} intensity={4.5} color="#ffbf64"/>
    <directionalLight position={[4,3,2]} intensity={2.1} color="#ffebd1"/>
    <color attach="background" args={['#ffa984']}/>
    <fogExp2 attach="fog" args={['#d79788',.048]}/>
    <Brook models={urls.slice(6)} wood={wood} stone={stone} reduced={reduced}
      stream={{night:false,sample:()=>chase(clock.current)}}/>
    <group ref={ship} scale={boatLength/1.18}><Boat model={boat}/></group>
    <group position={[1.45,0,-5.66]}><Landing/></group>
    <SteppingStones clock={clock} reduced={reduced}/>
    <group ref={shadow}><Contact/></group>
    <group ref={girl}>
      {[hop,reach,pause].map((map,i) => {
        if (!(map.image instanceof HTMLImageElement)) throw Error('Missing pose dimensions')
        const h = xiaoman.standing
        return <mesh key={i} position-y={h/2} renderOrder={2}>
          <planeGeometry args={[h*map.image.width/map.image.height,h,1,32]}/>
          <meshBasicMaterial map={map} transparent depthWrite={false} alphaTest={.025}
            onBeforeCompile={shader=>{
              shader.uniforms.flutter=skirt
              shader.uniforms.bend=bend
              shader.vertexShader = 'uniform float flutter, bend;\n'+shader.vertexShader.replace('#include <begin_vertex>',
                `#include <begin_vertex>
                 // Lower the hips over planted feet, keeping the face and torso in proportion.
                 transformed.x += .08 * bend * smoothstep(.12,.86,uv.y);
                 transformed.y -= .12 * bend * smoothstep(.02,.5,uv.y);
                 transformed.x += flutter * (1. - smoothstep(.03,.19,abs(uv.y-.39)));`)
            }}/>
        </mesh>
      })}
    </group>
    <Effects disableGamma multisamping={2}>
      <primitive object={bloom}/><primitive object={output}/>
    </Effects>
  </>
}

export function CrossingStage({active,onFailure,...props}: Props & {active:boolean;onFailure?:()=>void}) {
  const [urls,setUrls] = useState<string[]>()
  useEffect(()=>{
    loadRuntimeAssetManifest().then(manifest => setUrls(
      ['hop','reach','pause','masonry','planks','boat','lodge','alder'].map((name,i) =>
        resolveRuntimeAssetUrl(findRuntimeAsset(manifest,'slice-'+name,i>=5?'model':'texture').url,import.meta.env.BASE_URL))
    )).catch(()=>{setUrls([]); onFailure?.()})
  },[onFailure])
  if (!urls) return null
  if (!urls.length) return <button className="absolute inset-0 z-10" onClick={()=>location.reload()}>素材清单加载失败 · 重试</button>
  return <Boundary onFailure={onFailure}><Canvas flat dpr={[1,1.5]} frameloop={active?'always':'demand'} camera={{fov:36,near:.04,far:42}}>
    <Suspense fallback={null}><Crossing {...props} urls={urls}/></Suspense>
  </Canvas></Boundary>
}
