import { Component, Suspense, useState, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Effects, useGLTF, useTexture } from '@react-three/drei'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import * as T from 'three'
import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import { arch as crossingArch, clamp, ease, launch, outlet, type Flow } from './flow'
import { Boat, Desk } from './Props'
import { usePaintedModel } from './Paint'
import { Creek } from './Creek'
import { cue, sunlight } from './score'

async function sources(){
  const manifest=await loadRuntimeAssetManifest()
  return ['map','crouch','portrait','release','olive','amber','rust','masonry','planks','bridge','gate','boat','hearth','orchard','split-rail'].map((name,i)=>resolveRuntimeAssetUrl(
    findRuntimeAsset(manifest,'slice-'+name,i>=9?'model':'texture').url,import.meta.env.BASE_URL))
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
  const [olive,amber,rust,stone,wood]=useTexture(urls.slice(4,9))
  const [arch,gate,{scene:boat}]=useGLTF(urls.slice(9,12))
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
  const girl=useRef<T.Group>(null!), smile=useRef<T.MeshStandardMaterial>(null!), low=useRef<T.MeshStandardMaterial>(null!), high=useRef<T.MeshStandardMaterial>(null!)
  const key=useRef<T.DirectionalLight>(null!), fill=useRef<T.HemisphereLight>(null!)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const bloom=useMemo(()=>new UnrealBloomPass(new T.Vector2(512,300),.32,.7,.87),[])
  const output=useMemo(()=>new OutputPass(),[])
  useLayoutEffect(()=>{
    for(const tex of [map,crouch,portrait,release,olive,amber,rust,stone,wood]){
      tex.colorSpace=T.SRGBColorSpace
      tex.anisotropy=8
      tex.needsUpdate=true
    }
    for(const tex of [stone,wood])tex.wrapS=tex.wrapT=T.RepeatWrapping
    ready()
    return ()=>{bloom.dispose();output.dispose()}
  },[map,crouch,portrait,release,olive,amber,rust,stone,wood,ready,bloom,output])
  useFrame(({camera,scene})=>{
    const f=clock.current
    const score=f.scoreTime
    const home=score<cue.dream || score>=cue.home
    room.current.visible=home
    creek.current.visible=!home
    const t=reduced?0:f.time
    // Keep the foreground out of the arch through the golden beat, then turn back.
    const close=ease((score-cue.sunlight)/(cue.look-cue.sunlight))
    const gold=sunlight(score)
    if(fade.current)fade.current.style.opacity=String(Math.max(
      1-ease(Math.abs(score-cue.dream)/1.15),1-ease(Math.abs(score-cue.home)/1.42)))
    fill.current.color.set(home?'#c9ddff':'#fff2e5')
    fill.current.intensity=home?1.75:1.23
    key.current.color.set(home?'#c2d6ef':'#ffbf64')
    key.current.intensity=home?1.54:4.75+gold*1.85
    key.current.position.x=-3
    bloom.strength=home?.08:.24+gold*.13
    if(scene.fog instanceof T.FogExp2)scene.fog.density=home?.016:.039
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
    const placing=reduced?0:1-ease((t-cue.dream-.55)/.8)
    const liftHands=f.released?ease((f.time-f.releaseTime)/.38):0
    ship.current.position.set(hull.x,.015+.11*placing+.012*Math.sin(t*3),hull.z)
    ship.current.rotation.set(.04*Math.sin(t*2),hull.yaw,.035*Math.cos(t*2),'YXZ')
    girl.current.scale.y=1+.005*Math.sin(t*2)
    // Keep the feet planted as Xiaoman leans down to the gunwale.
    girl.current.position.y=.048+(reduced?0:.025*Math.sin(liftHands*Math.PI))
    girl.current.rotation.z=(1-liftHands)*(.19-.21*placing)
    girl.current.position.x=.99-.02*(1-liftHands)
    const pose=ease((score-cue.look)/.62)
    low.current.opacity=1-liftHands
    smile.current.opacity=liftHands*(1-pose)
    high.current.opacity=pose
    const follow=ease((progress-.13)/.84)*(1-close)*(reduced?.12:1)
    const descent=reduced?0:1-ease((t-cue.dream)/2.4)
    const wide=1-follow-close
    camera.position.set(-.68*follow+.64*close,2.65*wide+.55*follow+1.12*close+3*descent+(reduced?0:.22*gold),
      7.6*wide+1.64*follow+4*close+3*descent)
    camera.lookAt(-.69*follow+.44*close,1.16*wide+.4*follow+.97*close,-1.78*follow)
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
      <directionalLight position={[4,3,2]} intensity={2.1} color="#ffebd1"/>
      <Creek models={urls.slice(12)} wood={wood} masonry={stone} leaves={[olive,amber,rust]} clock={clock} reduced={reduced}/>
      <primitive object={bridge} position-z={crossingArch.z}/>
      <primitive object={channel} position={[outlet.x,0,outlet.z]} rotation-y={outlet.yaw}/>
      <group position={[outlet.x,0,outlet.z]} rotation-y={outlet.yaw}>
        <mesh ref={edge} position-z={.08}>
          <boxGeometry args={[.81,.027,.009]}/>
          <meshBasicMaterial color={[1.32,1.14,.75]}/>
        </mesh>
      </group>
      <group ref={ship} scale={.78}><Boat model={boat}/></group>
      <group ref={girl} position={[.99,.048,.11]}>
        <mesh position-y={.92}>
          <planeGeometry args={[spriteWidth(crouch,1.84),1.84]}/>
          <meshStandardMaterial ref={low} transparent depthWrite={false} map={crouch} alphaTest={.02} side={T.DoubleSide}/>
        </mesh>
        <mesh position={[0,.92,.006]}>
          <planeGeometry args={[spriteWidth(release,1.84),1.84]}/>
          <meshStandardMaterial ref={smile} transparent depthWrite={false} map={release} alphaTest={.02} side={T.DoubleSide}/>
        </mesh>
        <mesh position={[.08,.96,.012]}>
          <planeGeometry args={[spriteWidth(portrait,1.8),1.8]}/>
          <meshStandardMaterial ref={high} transparent depthWrite={false} map={portrait} alphaTest={.02} side={T.DoubleSide}/>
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
  return <Boundary><Canvas shadows="percentage" flat dpr={[1,1.5]} frameloop={props.active?'always':'demand'} camera={{fov:32,near:.04,far:40}}>
    <Suspense fallback={null}><World {...props} urls={urls}/></Suspense>
  </Canvas></Boundary>
}
