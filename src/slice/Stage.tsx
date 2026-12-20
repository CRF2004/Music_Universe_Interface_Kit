import { Component, Suspense, useState, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Effects, useGLTF, useTexture } from '@react-three/drei'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import * as T from 'three'
import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import { arch as crossingArch, boatLength, clamp, ease, fallTime, groundY, launch, outlet, xiaoman, type Flow } from './flow'
import { Boat, Desk } from './Props'
import { usePaintedModel } from './Paint'
import { Brook } from './Brook'
import { cue, sunlight } from './score'

async function sources(){
  const manifest=await loadRuntimeAssetManifest()
  return ['map','hold','portrait','release','masonry','planks','bridge','gate','boat','lodge','alder'].map((name,i)=>resolveRuntimeAssetUrl(
    findRuntimeAsset(manifest,'slice-'+name,i>=6?'model':'texture').url,import.meta.env.BASE_URL))
}
type SceneProps = {
  clock:{current:Flow}
  ready:()=>void
  fade:{current:HTMLDivElement|null}
}

function spriteWidth(texture:T.Texture,height:number){
  const image=texture.image
  if(!(image instanceof HTMLImageElement))throw new Error('Missing sprite dimensions')
  return height*image.naturalWidth/image.naturalHeight
}

function World({clock,ready,fade,urls}: SceneProps & {urls:string[]}) {
  const [map,crouch,portrait,release]=useTexture(urls.slice(0,4))
  const [stone,wood]=useTexture(urls.slice(4,6))
  const [arch,gate,{scene:boat}]=useGLTF(urls.slice(6,9))
  const bridge=usePaintedModel({model:arch.scene,stone})
  const channel=usePaintedModel({model:gate.scene,stone,wood})
  const lift=channel.getObjectByName('Lift')!
  const closed=useRef(lift.position.y)
  const room=useRef<T.Group>(null!), creek=useRef<T.Group>(null!)
  const ship=useRef<T.Group>(null!), mark=useRef<T.Group>(null!)
  const edge=useRef<T.Mesh>(null!), dust=useRef<T.Points>(null!)
  const motes=useMemo(()=>Float32Array.from({length:48*3},(_,i)=>{
    const seed=(Math.sin(i*137.3)+1)*.5
    return i%3===0 ? -.3+2.5*seed : i%3===1 ? .1+.72*seed : -.85+1.62*seed
  }),[])
  const smile=useRef<T.MeshBasicMaterial>(null!), low=useRef<T.MeshBasicMaterial>(null!), high=useRef<T.MeshBasicMaterial>(null!)
  const key=useRef<T.DirectionalLight>(null!), fill=useRef<T.HemisphereLight>(null!)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const bloom=useMemo(()=>new UnrealBloomPass(new T.Vector2(512,300),.32,.7,.87),[])
  const output=useMemo(()=>new OutputPass(),[])
  useLayoutEffect(()=>{
    for(const tex of [map,crouch,portrait,release,stone,wood]){
      tex.colorSpace=T.SRGBColorSpace
      tex.anisotropy=8
      tex.needsUpdate=true
    }
    for(const tex of [stone,wood])tex.wrapS=tex.wrapT=T.RepeatWrapping
    ready()
    return ()=>{bloom.dispose();output.dispose()}
  },[map,crouch,portrait,release,stone,wood,ready,bloom,output])
  useFrame(({camera,scene})=>{
    const f=clock.current
    const score=f.scoreTime
    const home=score<cue.dream || score>=cue.home
    room.current.visible=home
    creek.current.visible=!home
    const t=reduced?0:f.time
    const gold=sunlight(score)
    if(fade.current)fade.current.style.opacity=String(Math.max(
      1-ease(Math.abs(score-cue.dream)/1.15),1-ease(Math.abs(score-cue.home)/1.42), 1-ease(Math.abs(score-176.34)/.68)))
    fill.current.color.set(home?'#c9ddff':'#fff2e5')
    fill.current.intensity=home?1.75:1.23
    key.current.color.set(home?'#c2d6ef':'#ffbf64')
    key.current.intensity=home?1.54:2.02+gold*.74
    key.current.position.x=-3
    bloom.strength=home?.08:.19+gold*.092
    if(scene.fog instanceof T.FogExp2)scene.fog.density=home?.016:.027
    if(home){
      const elapsed=Math.max(0,score-cue.home)
      dust.current.visible=f.passed && !reduced
      if(f.passed && !reduced){
        key.current.position.x+=.27*Math.sin(elapsed*.36)
        key.current.intensity+=.13*Math.sin(elapsed*.68)
        dust.current.position.set(.12*Math.sin(elapsed*.42),.05*Math.cos(elapsed*.54),.023*elapsed)
      }
      const push=f.passed?1:ease(t/11)
      camera.position.set(-.3+push*1.32,4.14-push*2.06,3.96-push*2.59)
      camera.lookAt(.86*push,0,-.18+.21*push)
      mark.current.visible=f.passed
      mark.current.scale.setScalar(.24*ease((score-cue.ink)/(cue.crest-cue.ink)))
      return
    }
    const {boat: hull}=f
    const progress=f.released?clamp((launch.z-hull.z)/(launch.z-crossingArch.exitZ)):0
    lift.position.y=closed.current+f.gate
    edge.current.position.y=f.gate+.023
    const age=f.released?f.time-f.releaseTime:0
    const fall=clamp(age/fallTime)
    ship.current.visible=f.released
    ship.current.position.set(hull.x-.046*(1-fall),.005+.37*(1-fall*fall)+.004*Math.sin(t*3),hull.z+.046*(1-fall))
    ship.current.rotation.set(.035*Math.sin(t*2),hull.yaw*ease((age-.28)/1.04),.033*Math.cos(t*2),'YXZ')
    const pose=ease((score-cue.look)/.62)
    low.current.visible=!f.released
    smile.current.visible=f.released && pose<1
    smile.current.opacity=1-pose
    high.current.visible=pose>0
    high.current.opacity=pose

    // Establish the two hands and the entire gate, widen for scale, then
    // descend to the bow. Cut back through a dip to black for the question.
    const wide=reduced?0:ease((age-.8)/3.6)
    const follow=reduced?0:ease((progress-.43)/.42)
    const descent=reduced?0:1-ease((t-cue.dream)/2.52)
    const mix=T.MathUtils.lerp
    const back=score>=176.34
    const bankView=reduced?0:ease((score-171.25)/3.6)
    if(back){
      camera.position.set(.38,.72,2.43)
      camera.lookAt(.36,.526,.24)
    }else{
      camera.position.set(mix(-.48,hull.x+.49,follow)+.46*bankView,
        mix(1.04+2.46*wide,.41+.13*gold,follow)+.3*bankView+descent*1.7,
        mix(3.85+6.64*wide,hull.z+1.58,follow)+1.57*bankView+descent*3)
      camera.lookAt(mix(-.47,hull.x-.14,follow)-1.14*bankView,
        mix(.68+1.28*wide,.135+.052*gold,follow)+.51*bankView,mix(-.16-1.63*wide,hull.z-.91,follow)-1.62*bankView)
    }
  })
  return <>
    <color attach="background" args={['#ffd59a']}/>
    <fogExp2 attach="fog" args={['#ffca85',.12]}/>
    <hemisphereLight ref={fill} groundColor="#deb6a2"/>
    <directionalLight ref={key} position={[-3,5,-3.5]} castShadow shadow-mapSize={[2048,2048]}
      shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4}
      shadow-normalBias={.012} />
    <group ref={room}>
      <Desk map={map} wood={wood}/>
      <points ref={dust}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[motes,3]}/></bufferGeometry>
        <pointsMaterial size={.009} color="#fff4bd" transparent opacity={.48} depthWrite={false} blending={T.AdditiveBlending}/>
      </points>
      <group ref={mark} position={[1.19,.067,-.08]} rotation-x={-.92}><Boat model={boat} ink/></group>
    </group>
    <group ref={creek}>
      <directionalLight position={[4,3,2]} intensity={.85} color="#ffebd1"/>
      <Brook models={urls.slice(9)} wood={wood} stone={stone} clock={clock} reduced={reduced}/>
      <primitive object={bridge} position-z={crossingArch.z}/>
      <primitive object={channel} position={[outlet.x,0,outlet.z]} rotation-y={outlet.yaw}/>
      <group position={[outlet.x,0,outlet.z]} rotation-y={outlet.yaw}>
        <mesh ref={edge} position-z={.08}>
          <boxGeometry args={[.81,.027,.009]}/>
          <meshBasicMaterial color={[1.08,.82,.44]}/>
        </mesh>
      </group>
      <group ref={ship} visible={false} scale={boatLength/1.18}><Boat model={boat}/></group>
      <group position={[xiaoman.x,groundY,launch.z]}>
        <mesh position={[0,xiaoman.crouched/2,0]} renderOrder={4}>
          <planeGeometry args={[spriteWidth(crouch,xiaoman.crouched),xiaoman.crouched]}/>
          <meshBasicMaterial ref={low} transparent depthWrite={false} map={crouch} alphaTest={.03}/>
        </mesh>
        <mesh position={[-.115,xiaoman.crouched/2,0]} renderOrder={4}>
          <planeGeometry args={[spriteWidth(release,xiaoman.crouched),xiaoman.crouched]}/>
          <meshBasicMaterial ref={smile} transparent depthWrite={false} map={release} alphaTest={.03}/>
        </mesh>
        <mesh position={[-.005,xiaoman.crouched/2,0]} renderOrder={5}>
          <planeGeometry args={[spriteWidth(portrait,xiaoman.crouched),xiaoman.crouched]}/>
          <meshBasicMaterial ref={high} transparent depthWrite={false} map={portrait} alphaTest={.03}/>
        </mesh>
      </group>
    </group>
    <Effects disableGamma multisamping={2}>
      <primitive object={bloom}/><primitive object={output}/>
    </Effects>
  </>
}

export class Boundary extends Component<{children:ReactNode; onFailure?:()=>void},{failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){this.props.onFailure?.()}
  render(){
    return this.state.failed?<button className="absolute inset-0 z-10" onClick={()=>location.reload()}>画面加载失败 · 重新打开</button>:this.props.children
  }
}

export function Stage(props:SceneProps & {active:boolean}){
  const [urls,setUrls]=useState<string[]>()
  useEffect(()=>{
    sources().then(setUrls).catch(()=>setUrls([]))
  },[])
  if(!urls)return null
  if(!urls.length)return <button className="absolute inset-0 z-10" onClick={()=>location.reload()}>素材清单加载失败 · 重试</button>
  return <Boundary><Canvas shadows="percentage" flat dpr={[1,1.5]} frameloop={props.active?'always':'demand'} camera={{fov:32,near:.04,far:76}}>
    <Suspense fallback={null}><World {...props} urls={urls}/></Suspense>
  </Canvas></Boundary>
}
