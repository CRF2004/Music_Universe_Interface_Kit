import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import * as T from 'three'
import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import type { Act3SceneProps } from './act3Registration'
import { Brook } from './Brook'
import { FoldedNote } from './FoldedNote'
import { Contact, Desk, Landing } from './Props'
import { Boundary } from './Stage'
import { finalePose, finaleSound, dissolve, goodbye } from './finale'
import { finaleModels, inkMark } from './finaleModels'
import { valley } from './valley'
import { ease, xiaoman } from './flow'

async function sources() {
  const manifest=await loadRuntimeAssetManifest()
  const urls=['tiptoe','wave','map','planks','masonry','porch','windchime','boat','lodge','alder'].map((name,i)=>
    resolveRuntimeAssetUrl(findRuntimeAsset(manifest,'slice-'+name,i<5?'texture':'model').url,import.meta.env.BASE_URL))
  return {urls}
}

type Assets = Awaited<ReturnType<typeof sources>>
type Overlay = { veil:{current:HTMLDivElement|null}, caption:{current:HTMLParagraphElement|null} }

function World({urls,ready,failed,dispatch,state,veil,caption}: Act3SceneProps & Assets & Overlay) {
  const [tiptoe,wave,map,wood,stone]=useTexture(urls.slice(0,5))
  const [house,chime,hull]=useGLTF(urls.slice(5,8))
  const lift=useRef(0), clock=useRef(0)
  const drift=useRef(0)
  const tipHeight=xiaoman.standing/.965
  const [night,sunset,boat,bellMark]=useMemo(()=>[valley(false),valley(true),inkMark('boat'),inkMark('bell')],[])
  const model=useMemo(()=>finaleModels(house.scene,chime.scene,wood,night),[house,chime,wood,night])
  const audio=useRef<ReturnType<typeof finaleSound>|null>(null)
  const desk=useRef<T.Group>(null!), girl=useRef<T.Group>(null!)
  const first=useRef<T.MeshBasicMaterial>(null!), second=useRef<T.MeshBasicMaterial>(null!)
  const ship=useRef<T.Mesh>(null!), mark=useRef<T.Mesh>(null!)
  const stars=useRef<T.Points>(null!), burst=useRef<T.Points>(null!)
  const spark=useRef<T.PointsMaterial>(null!)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const motes=useMemo(()=>Float32Array.from({length:300},(_,i)=>Math.sin(i*17.43)*[2.7,1.3,1.05][i%3]),[])
  useLayoutEffect(()=>{
    for(const texture of [tiptoe,wave,map,wood,stone]){
      texture.colorSpace=T.SRGBColorSpace
      texture.anisotropy=8
      texture.needsUpdate=true
    }
    wood.wrapS=wood.wrapT=stone.wrapS=stone.wrapT=T.RepeatWrapping
    function visibility() {
      const ctx=audio.current?.ctx
      if(ctx && ctx.state!=='closed') void (document.hidden?ctx.suspend():ctx.resume()).catch(failed)
    }
    document.addEventListener('visibilitychange',visibility)
    ready(()=>{
      try {
        const ctx=new AudioContext()
        drift.current=0
        audio.current=finaleSound(ctx)
        void ctx.resume().catch(failed)
      } catch { failed() }
    })
    return ()=>{
      document.removeEventListener('visibilitychange',visibility)
      const ctx=audio.current?.ctx
      if(ctx && ctx.state!=='closed') void ctx.close()
    }
  },[ready,failed,tiptoe,wave,map,wood,stone])
  useEffect(()=>()=> {
    model.dispose()
    for(const tex of [night,sunset,boat,bellMark])tex.dispose()
  },[model,night,sunset,boat,bellMark])

  useLayoutEffect(()=>{
    const mix=audio.current
    if(!mix || state.phase!=='ring-chime')return
    if(!Number.isFinite(mix.sample().sinceLatch))mix.hang()
    if(state.rung)mix.ring()
  },[state])

  useFrame(({camera,scene},delta)=>{
    const mix=audio.current
    const {time,sinceLatch,music,ended}=mix?.sample()??{time:0,sinceLatch:-Infinity,music:-Infinity,ended:false}
    if(state.phase==='finale-card')drift.current+=Math.min(delta,.1)
    const p=finalePose(time+drift.current,sinceLatch,music,reduced)
    lift.current=p.raise
    clock.current=time
    if(state.phase==='porch-enter' && time>.8)dispatch({type:'porch-arrived'})
    if(state.phase==='ring-chime' && music>=dissolve)dispatch({type:'farewell-complete'})
    if(state.phase==='return-desk' && ended && mix && mix.ctx.state!=='closed'){
      dispatch({type:'desk-returned'})
      void mix.ctx.close()
    }
    if(caption.current) {
      const line=state.phase==='hang-chime'?'点一下或按空格，帮小满挂上风铃':
        sinceLatch>=0 && music<0?'再轻拨一下风铃 · 点按或空格':
        music>goodbye && music<dissolve-1.28?'下次夏天来的时候，听见风铃响，我就知道你来啦':''
      mix?.speak(line)
      if(caption.current.textContent!==line)caption.current.textContent=line
    }
    if(veil.current)veil.current.style.opacity=String(p.veil)
    scene.background=p.desk?sunset:night
    desk.current.visible=p.desk
    girl.current.visible=!p.desk
    const free=music>=0?1:0
    model.bell.rotation.z=free*p.shell
    model.tongue.rotation.z=free*p.tongue
    model.paper.rotation.set(.14*p.paper,1.85*p.paper,free*p.paper-.36*(1-free))
    model.glass.uniforms.sky.value=scene.background
    stars.current.visible=!reduced
    stars.current.position.set(.28*Math.sin(.4*time),1+.16*Math.sin(.65*time),-.32)
    burst.current.visible=!reduced && sinceLatch>=0 && sinceLatch<.88
    if(burst.current.visible){
      burst.current.scale.setScalar(.32*ease(sinceLatch/.88))
      spark.current.opacity=1-ease(sinceLatch/.88)
    }
    if(p.desk){
      const go=reduced?1:ease((music-dissolve)/5)
      model.bell.position.set(-.25,1.51,-1.86)
      model.bell.scale.setScalar(1.44)
      ship.current.scale.setScalar(p.boat)
      mark.current.scale.setScalar(p.chime)
      camera.position.set(.36+go*.34,1.7+go*.46,3.6)
      camera.lookAt(.18+go*.15,.68-go*.13,-.33)
      return
    }
    model.bell.scale.setScalar(1)
    model.bell.position.set(0,1.92,.12)
    first.current.opacity=1-p.wave
    second.current.opacity=p.wave
    const close=p.close, push=p.push
    camera.position.set(-.42+close*.57-push*.14,1.05+close*.22+push*.14,4.68-close*2.06-push*.47)
    camera.lookAt(-.29+close*.47-push*.08,.79+close*.26+push*.11,0)
  })

  return <>
    <hemisphereLight color="#ffeed3" groundColor="#c7988d" intensity={1.22}/>
    <group ref={girl}>
      <hemisphereLight color="#ffd3a4" groundColor="#b7b7ff" intensity={.52}/>
      <primitive object={model.porch}/>
      <pointLight position={[-1.05,1.91,.41]} intensity={3.6} color="#ffb857" distance={4}/>
      <pointLight position={[1.55,1.23,-.8]} intensity={3.4} color="#ffaf5d" distance={4}/>
      <group position={[-2.04,-.29,0]}>
        <Brook models={urls.slice(8)} wood={wood} stone={stone} reduced={reduced}
          stream={{night:true,sample:()=>({time:clock.current,x:1.13,z:.62,wake:0})}}/>
        <group position={[1.09,0,.34]}><Landing/></group>
      </group>
      {/* Grip at (10%, 97%) of the cropped pose. The rope ends at y=1.36. */}
      <mesh position={[.222,tipHeight/2,.12]} renderOrder={4}>
        <planeGeometry args={[tipHeight*.397,tipHeight]}/>
        <meshBasicMaterial ref={first} map={tiptoe} transparent depthWrite={false}/>
      </mesh>
      <mesh position={[.271,xiaoman.standing/2,.12]} renderOrder={4}>
        <planeGeometry args={[.565,xiaoman.standing]}/>
        <meshBasicMaterial ref={second} map={wave} transparent depthWrite={false}/>
      </mesh>
      <group position={[.26,0,.12]}><Contact/></group>
      <points ref={burst} position={[0,1.36,.15]}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[motes,3]}/></bufferGeometry>
        <pointsMaterial ref={spark} size={.012} color="#fffcb6" transparent depthWrite={false}/>
      </points>
    </group>
    <group ref={desk}>
      <directionalLight position={[-4,4,-2]} intensity={1.94} color="#ffcb78"/>
      <Desk map={map} wood={wood} sunset={sunset}/>
      <mesh position={[-.25,1.87,-1.86]}>
        <cylinderGeometry args={[.006,.006,.75,8]}/>
        <meshBasicMaterial color="#63392c"/>
      </mesh>
      <mesh ref={ship} position={[1.16,.065,-.097]} rotation-x={-Math.PI/2}>
        <planeGeometry args={[.29,.29]}/><meshBasicMaterial map={boat} transparent/>
      </mesh>
      <mesh ref={mark} position={[1.4,.069,-.19]} rotation-x={-Math.PI/2}>
        <planeGeometry args={[.28,.32]}/><meshBasicMaterial map={bellMark} transparent/>
      </mesh>
    </group>
    <primitive object={model.bell}/>
    <FoldedNote boat={hull.scene} pivot={model.paper} progress={lift}/>
    <points ref={stars}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[motes,3]}/></bufferGeometry>
      <pointsMaterial size={.009} color="#fff4ad" transparent opacity={.76} depthWrite={false}/>
    </points>
  </>
}

export function FinaleStage(props:Act3SceneProps) {
  const [assets,setAssets]=useState<Assets>()
  const veil=useRef<HTMLDivElement>(null),caption=useRef<HTMLParagraphElement>(null)
  const {failed}=props
  useEffect(()=>{
    let live=true
    sources().then(result=>{if(live)setAssets(result)},()=>{if(live)failed()})
    return ()=>{live=false}
  },[failed])
  if(!assets)return null
  return <Boundary onFailure={failed}>
    <Canvas flat dpr={[1,1.5]} camera={{fov:32,near:.025,far:35}}
      frameloop={props.active?'always':'demand'}>
      <Suspense fallback={null}><World {...props} {...assets} veil={veil} caption={caption}/></Suspense>
    </Canvas>
    <div ref={veil} className="pointer-events-none absolute inset-0 bg-[#fff0c9] opacity-0"/>
    <p ref={caption} aria-live="polite" className="pointer-events-none absolute left-1/2 bottom-[3%] w-max max-w-[98%] -translate-x-1/2 rounded-full bg-[#121833]/75 px-4 py-1.5 text-center text-sm tracking-wider empty:hidden sm:text-base"/>
  </Boundary>
}
