import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Effects, useTexture } from '@react-three/drei'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import * as T from 'three'
import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import { Boundary } from './Stage'
import { Creek } from './Creek'
import { SteppingStones } from './SteppingStones'
import { beat, stones, type Crossing } from './crossing'
import { ease, newFlow } from './flow'

type Props = {clock:{current:Crossing}; ready:()=>void}

function Crossing({clock, ready, urls}: Props & {urls:string[]}) {
  const [hop,reach,pause] = useTexture(urls.slice(0,3))
  const [olive,amber,rust,stone,wood] = useTexture(urls.slice(3,8))
  const girl = useRef<T.Group>(null!)
  const shadow = useRef<T.Mesh>(null!)
  const flow = useRef(newFlow())
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const night = useMemo(() => ({value:.45}), [])
  const skirt = useMemo(() => ({value:0}), [])
  const bend = useMemo(() => ({value:0}), [])
  const bloom = useMemo(() => new UnrealBloomPass(new T.Vector2(512,300),.39,.64,.87),[])
  const output = useMemo(() => new OutputPass(),[])
  useLayoutEffect(() => {
    for (const tex of [hop,reach,pause,olive,amber,rust,stone,wood]) {
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = 8
      tex.needsUpdate = true
    }
    for (const tex of [stone,wood]) tex.wrapS = tex.wrapT = T.RepeatWrapping
    ready()
    return () => { bloom.dispose(); output.dispose() }
  }, [hop,reach,pause,olive,amber,rust,stone,wood,bloom,output,ready])
  useFrame(({camera}) => {
    const c = clock.current
    const b = beat(c)
    flow.current.time = c.time
    const still = ease(b.pause / 2.8)
    night.value = .56 + .44 * still
    const from = stones[Math.min(c.step,stones.length-1)], to = stones[b.lead]
    const hop = ease(b.leap), arc = reduced ? 0 : 4*b.leap*(1-b.leap)
    const lerp = T.MathUtils.lerp
    const x = lerp(from.x,to.x,hop), z = lerp(from.z,to.z,hop)
    const y = lerp(from.y,to.y,hop)
    girl.current.position.set(x,y+(from === to ? 0 : .31*arc)-.003,z)
    girl.current.scale.x = !b.catching && to.x < from.x ? -1 : 1
    bend.value = reduced ? 0 : b.prepare
    girl.current.rotation.z = -.07*bend.value*girl.current.scale.x
    skirt.value = reduced ? 0 : .006*Math.sin(c.time*4)+arc*.027
    const pose = b.pause >= 0 ? 2 : b.catching ? 1 : 0
    girl.current.children.forEach((child,i) => { child.visible = pose === i })
    shadow.current.position.set(x,y+.004,z)
    shadow.current.visible = hop === 0 || hop === 1 || from === to
    const gentle = c.consecutiveMisses >= 2
    const pull = reduced ? 0 : (gentle ? .18 : 1)*ease(b.stumble/.29)*(1-ease((b.stumble-.79)/.58))
    const close = Math.max(pull,still)
    const shake = reduced || gentle ? 0 : b.catching ? .052*Math.sin(b.stumble*36)*Math.exp(-b.stumble*6)
      : b.landed >= 0 && b.landed < .22 ? .019*Math.sin(b.landed*65)*Math.exp(-b.landed*17) : 0
    const jump = ease(b.jump), bob = reduced ? 0 : .21*Math.min(1,c.flight/.52)*4*b.jump*(1-b.jump)
    const back = stones[Math.max(0,c.step-1)]
    const center = c.step === stones.length ? from.x : lerp((back.x+from.x)/2,(from.x+to.x)/2,jump)
    const aim = lerp(center,to.x,close)
    // Share the final approach across both hops while Xiaoman waits on stone eight.
    const last = c.step === stones.length
    const approach = last ? 1-jump : c.step === stones.length-1 ? jump : 0
    const cameraZ = lerp(back.z,from.z,jump)+3.35+.67*approach
    camera.position.set(aim+shake,1.59+bob-.45*close,cameraZ-1.54*close+1.35*still)
    camera.lookAt(aim,.79+.12*close,camera.position.z-4.7+1.54*close)
  },-1)
  return <>
    <hemisphereLight intensity={1.6} color="#fff1e2" groundColor="#deb6a2"/>
    <directionalLight position={[-3,5,-3.5]} intensity={4.5} color="#ffbf64"/>
    <directionalLight position={[4,3,2]} intensity={2.1} color="#ffebd1"/>
    <group scale={[2.6,1,1.2]}>
      <Creek models={urls.slice(8)} wood={wood} masonry={stone} leaves={[olive,amber,rust]} clock={flow} reduced={reduced} night={night}/>
    </group>
    <SteppingStones clock={clock} reduced={reduced}/>
    <mesh ref={shadow} rotation-x={-Math.PI/2} scale={[.33,.13,1]}>
      <circleGeometry args={[1,36]}/><meshBasicMaterial transparent depthWrite={false} opacity={.43} color="#391e1d"/>
    </mesh>
    <group ref={girl}>
      {[hop,reach,pause].map((map,i) => {
        if (!(map.image instanceof HTMLImageElement)) throw Error('Missing pose dimensions')
        const h = [1.54,1.59,1.68][i]
        return <mesh key={i} position-y={h/2} renderOrder={2}>
          <planeGeometry args={[h*map.image.width/map.image.height,h,1,32]}/>
          <meshBasicMaterial map={map} transparent depthWrite={false} alphaTest={.025}
            onBeforeCompile={shader=>{
              shader.uniforms.flutter=skirt
              shader.uniforms.bend=bend
              shader.vertexShader = 'uniform float flutter, bend;\n'+shader.vertexShader.replace('#include <begin_vertex>',
                `#include <begin_vertex>
                 // Lower the hips over planted feet, keeping the face and torso in proportion.
                 transformed.y -= .15 * bend * smoothstep(.02,.5,uv.y);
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
      ['hop','reach','pause','olive','amber','rust','masonry','planks','hearth','orchard','split-rail'].map((name,i) =>
        resolveRuntimeAssetUrl(findRuntimeAsset(manifest,'slice-'+name,i>=8?'model':'texture').url,import.meta.env.BASE_URL))
    )).catch(()=>{setUrls([]); onFailure?.()})
  },[onFailure])
  if (!urls) return null
  if (!urls.length) return <button className="absolute inset-0 z-10" onClick={()=>location.reload()}>素材清单加载失败 · 重试</button>
  return <Boundary onFailure={onFailure}><Canvas flat dpr={[1,1.5]} frameloop={active?'always':'demand'} camera={{fov:36,near:.04,far:42}}>
    <Suspense fallback={null}><Crossing {...props} urls={urls}/></Suspense>
  </Canvas></Boundary>
}
