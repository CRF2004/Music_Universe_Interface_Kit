import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import * as T from 'three'
import { findRuntimeAsset, loadRuntimeAssetManifest, resolveRuntimeAssetUrl } from '../assets/runtimeAssetManifest'
import type { Act3SceneProps } from './act3Registration'
import { Desk } from './Props'
import { Boundary } from './Stage'
import { loadPhrase } from './sound'
import { finalePose, finaleSound, dissolve } from './finale'
import { finaleModels, inkMark } from './finaleModels'
import { valley } from './valley'
import { ease } from './flow'

async function sources() {
  const [manifest,score]=await Promise.all([loadRuntimeAssetManifest(),loadPhrase()])
  const urls=['tiptoe','wave','map','planks','porch','windchime'].map((name,i)=>
    resolveRuntimeAssetUrl(findRuntimeAsset(manifest,'slice-'+name,i<4?'texture':'model').url,import.meta.env.BASE_URL))
  return {urls,score}
}

type Assets = Awaited<ReturnType<typeof sources>>
type Overlay = { veil:{current:HTMLDivElement|null}, caption:{current:HTMLParagraphElement|null} }

function World({urls,score,ready,failed,dispatch,state,veil,caption}: Act3SceneProps & Assets & Overlay) {
  const [tiptoe,wave,map,wood]=useTexture(urls.slice(0,4))
  const [house,chime]=useGLTF(urls.slice(4))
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
    for(const texture of [tiptoe,wave,map,wood]){
      texture.colorSpace=T.SRGBColorSpace
      texture.anisotropy=8
      texture.needsUpdate=true
    }
    wood.wrapS=wood.wrapT=T.RepeatWrapping
    function visibility() {
      const ctx=audio.current?.ctx
      if(ctx && ctx.state!=='closed') void (document.hidden?ctx.suspend():ctx.resume()).catch(failed)
    }
    document.addEventListener('visibilitychange',visibility)
    ready(()=>{
      try {
        const ctx=new AudioContext()
        audio.current=finaleSound(ctx,score)
        void ctx.resume().catch(failed)
      } catch { failed() }
    })
    return ()=>{
      document.removeEventListener('visibilitychange',visibility)
      const ctx=audio.current?.ctx
      if(ctx && ctx.state!=='closed') void ctx.close()
    }
  },[ready,failed,score,tiptoe,wave,map,wood])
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

  useFrame(({camera,scene})=>{
    const mix=audio.current
    const {time,sinceLatch,music,ended}=mix?.sample()??{time:0,sinceLatch:-Infinity,music:-Infinity,ended:false}
    const p=finalePose(time,sinceLatch,music,reduced)
    if(state.phase==='porch-enter' && time>.8)dispatch({type:'porch-arrived'})
    if(state.phase==='ring-chime' && music>=dissolve)dispatch({type:'farewell-complete'})
    if(state.phase==='return-desk' && ended && mix && mix.ctx.state!=='closed'){
      dispatch({type:'desk-returned'})
      void mix.ctx.close()
    }
    if(caption.current) {
      const line=state.phase==='hang-chime'?'点一下或按空格，帮小满挂上风铃':
        sinceLatch>=0 && music<0?'再轻拨一下风铃 · 点按或空格':
        music>1.48 && music<5.68?'下个夏天，风铃响的时候再见。':''
      if(caption.current.textContent!==line)caption.current.textContent=line
    }
    if(veil.current)veil.current.style.opacity=String(p.veil)
    scene.background=p.desk?sunset:night
    desk.current.visible=p.desk
    girl.current.visible=!p.desk
    model.bell.rotation.z=p.shell
    model.tongue.rotation.z=p.tongue
    model.paper.rotation.set(.14*p.paper,.6*p.paper,p.paper)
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
    model.bell.position.set(.061*(1-p.raise),2.05+.11*p.raise,.12)
    first.current.opacity=1-p.wave
    second.current.opacity=p.wave
    const close=p.close, push=p.push
    camera.position.set(-.38+close*.59-push*.2,1.29+close*.28+push*.27,4.43-close*2.55-push*1.31)
    camera.lookAt(-.28+close*.59-push*.31,1.09+close*.49+push*.27,0)
  })

  return <>
    <hemisphereLight color="#ffeed3" groundColor="#c7988d" intensity={1.22}/>
    <group ref={girl}>
      <hemisphereLight color="#ffd3a4" groundColor="#b7b7ff" intensity={.52}/>
      <primitive object={model.porch}/>
      <pointLight position={[-1.05,1.91,.41]} intensity={3.6} color="#ffb857" distance={4}/>
      <pointLight position={[1.55,1.23,-.8]} intensity={3.4} color="#ffaf5d" distance={4}/>
      <mesh position={[.53,.93,0]}>
        <planeGeometry args={[.739,1.86]}/>
        <meshBasicMaterial ref={first} map={tiptoe} transparent depthWrite={false}/>
      </mesh>
      <mesh position={[.58,.9,0]}>
        <planeGeometry args={[.753,1.8]}/>
        <meshBasicMaterial ref={second} map={wave} transparent depthWrite={false}/>
      </mesh>
      <mesh position={[.57,.005,.02]} rotation-x={-Math.PI/2} scale={[.32,.11,1]}>
        <circleGeometry/><meshBasicMaterial color="#341611" transparent opacity={.47}/>
      </mesh>
      <points ref={burst} position={[0,2.16,.15]}>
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
      frameloop={props.active && props.state.phase!=='finale-card'?'always':'demand'}>
      <Suspense fallback={null}><World {...props} {...assets} veil={veil} caption={caption}/></Suspense>
    </Canvas>
    <div ref={veil} className="pointer-events-none absolute inset-0 bg-[#fff0c9] opacity-0"/>
    <p ref={caption} aria-live="polite" className="pointer-events-none absolute left-1/2 bottom-[3%] w-max max-w-[98%] -translate-x-1/2 rounded-full bg-[#121833]/75 px-4 py-1.5 text-center text-sm tracking-wider empty:hidden sm:text-base"/>
  </Boundary>
}
