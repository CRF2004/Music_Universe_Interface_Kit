import * as T from 'three'

// Two painted backdrops, made once, also sampled through the curved glass.
export function valley(sunset: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 1920
  canvas.height = 1120
  const ctx = canvas.getContext('2d')!
  let seed = 7123
  const rand = () => (seed = seed * 16807 % 2147483647)/2147483647
  function dab(x: number, y: number, r: number, color: string, h=r) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x,y,r,h,0,0,2*Math.PI)
    ctx.fill()
  }
  function glow(x: number, y: number, r: number, color: string) {
    const gradient = ctx.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,color)
    gradient.addColorStop(1,color.slice(0,7)+'00')
    ctx.fillStyle = gradient
    ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  const sky = ctx.createLinearGradient(0,0,0,850)
  sky.addColorStop(0,sunset?'#9995ae':'#091333')
  sky.addColorStop(.59,sunset?'#ffbc77':'#284880')
  sky.addColorStop(1,sunset?'#fffcc6':'#6b91ad')
  ctx.fillStyle = sky
  ctx.fillRect(0,0,1920,1120)
  if (sunset) {
    for(let i=0;i<200;i++) dab(rand()*1920,rand()*670,20+rand()*190,'#fff0aa18',rand()*16)
    glow(842,690,580,'#ffec93ee')
    dab(842,690,65,'#fffbd8')
  } else {
    for(let i=0;i<740;i++) {
      const y=rand()*800, x=570-y*.89+(rand()+rand()-1)*390
      glow(x,y,rand()*105,i%3?'#70c4ff0a':'#e59dff11')
    }
    for(let i=0;i<4800;i++) {
      const y=rand()*730, x=i%2?rand()*1920:570-y*.89+(rand()+rand()-1)*360
      const r=.34+rand()**6*2.1
      if(r>2.27) glow(x,y,14,'#86daff92')
      dab(x,y,r,i%5?'#c9edffb8':'#fffbc2')
      if(i%69===0){
        dab(x,y,1, '#fffbd2',8)
        dab(x,y,6, '#ffffff',1)
      }
    }
  }
  const hills = sunset?['#df936a','#ad7056','#846349','#574638']:['#304c72','#223d62','#183650','#102a3d']
  for (const [i,color] of hills.entries()) {
    for(let x=0;x<1920;x+=2) {
      const y=(sunset?840:650)+45*i+43*Math.sin(x*.009+i*2)+25*Math.sin(x*.017-i)-Math.abs(x-460)*.17
      ctx.fillStyle=color
      ctx.fillRect(x,y-rand()*6,2,1100)
    }
  }
  if(!sunset) {
    for(let y=742;y<1120;y++) {
      const t=(y-742)/378, center=460-260*t+Math.sin(t*11)*145*Math.sqrt(t)
      const w=6+122*t*t
      ctx.fillStyle='#4e80a1'
      ctx.fillRect(center-w,y,2*w,1)
      for(let i=0;i<6;i++) dab(center+(rand()*2-1)*w,y,1+rand()*w*.37,i%2?'#e6f8ff88':'#193c6099',.74)
      for(const side of [-1,1]) {
        const x=center+side*(w+rand()*510)
        dab(x,y,2+rand()*13,bankColor(y)+'99',1+rand()*4)
      }
    }
  }
  function bankColor(i:number) {
    return ['#376158','#294c50','#487368','#1a3b46'][i%4]
  }
  for(const side of [-1,1]) {
    for(let i=0;i<120;i++){
      const x=side===1?1920-rand()*680:rand()*(sunset?640:200)
      const y=1080-rand()*(sunset?845:458)+Math.min(x,1920-x)*.52
      const colors=sunset?['#544638','#825637','#c17e41','#eab454']:['#0d2338','#15354a','#25505a','#467575']
      dab(x,y,50,colors[0])
      for(let k=0;k<120;k++){
        const a=rand()*Math.PI*2,r=rand()*68
        dab(x+r*Math.cos(a),y+r*Math.sin(a),3+rand()*13,colors[Math.floor((1-Math.sin(a)+rand()*2)*.99)],rand()*11)
      }
    }
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}
