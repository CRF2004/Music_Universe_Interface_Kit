import { CanvasTexture, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer } from 'three'
import { layer, paint, random } from './paint'
import { desk } from './map'
import { girl } from './xiaoman'
import { gate, landscape } from './valley'
import { ease, releaseAt, reverseAt, crossing, type Flow } from './flow'

export function stage(canvas: HTMLCanvasElement, reduced: boolean) {
  const c = layer(), room = layer(), near = layer(), far = layer()
  desk(room); landscape(near, false); landscape(far, true)
  const { path, dot, wash, glow } = paint(c)
  const renderer = new WebGLRenderer({ canvas })
  renderer.setSize(1680, 980, false)
  const plate = new CanvasTexture(c.canvas)
  plate.minFilter = LinearFilter; plate.generateMipmaps = false
  const uniforms = { paper: { value: plate }, time: { value: 0 }, flow: { value: 0 } }
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
 varying vec2 v;
 uniform sampler2D paper;
 uniform float time,flow;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
 vec3 aces(vec3 a){return clamp(a*(2.51*a+.03)/(a*(2.43*a+.59)+.14),0.,1.);}
 vec3 creek(){
 float d=max(.13,.62-v.y);
 vec2 p=vec2((v.x-.39)*15.,24.)/d;
 p.y-=time*3.;
 p.y+=.38*sin(p.y*2.3+p.x*4.)+.13*cos(p.x*11.+p.y*5.);
 float b=sin(p.x*1.4+cos(p.y*.7))+sin(.73*p.y+cos(p.x*2.+time*.5))+cos(p.x*.51+p.y*1.6);
 float glint=pow(max(0.,1.-abs(b)*.87),7.);
 float sun=exp(-abs(v.x-.36+b*.031)*10.);
 vec3 water=mix(vec3(.09,.12,.14),vec3(.42,.58,.56),.51+.13*b);
 water+=vec3(.62,.47,.25)*sun+glint*(.12+.56*sun+flow*.11);
 return water;
 }
 void main(){
 vec4 a=texture2D(paper,v);
 vec3 color=mix(creek(),a.rgb,a.a);
 vec3 bloom=vec3(0.);
 for(int i=0;i<8;i++){
 float r=float(i)*.7854;
 vec4 q=texture2D(paper,v+vec2(cos(r),sin(r))*vec2(.009,.016));
 bloom+=max(q.rgb-.74,0.)*q.a;
 }
 color+=bloom*.076;
 float grain=hash(gl_FragCoord.xy)+.46*hash(floor(gl_FragCoord.xy/3.))-.73;
 color=sqrt(aces(color*color*.84))+.074*grain;
 gl_FragColor=vec4(color*(1.04-.45*dot(v-.5,v-.5)),1.);
 }`})
  const scene = new Scene(), cam = new OrthographicCamera(), geo = new PlaneGeometry(2, 2)
  const quad = new Mesh(geo, material); quad.frustumCulled = false; scene.add(quad)
  function boat(x: number, y: number, scale: number, a: number) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(scale, scale)
    dot(0, 1, 105, 14, '#142632a3')
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.ellipse(0, 1, 105 + i * 26, 14 + i * 7, 0, 0, Math.PI * 2); c.lineWidth = 2; c.strokeStyle = '#fff1ba99'; c.stroke()
    }
    path('M-125 -90L-45 -62L5 -120L45 -67L125 -98L65 -5L-63 0Z', wash(-66, -92, 70, -16, '#fffbea', '#c1a695', '#fff0c6'), '#584234', 2.5)
    path('M5 -120L13 -42L-48 -60Z', '#fff9e6', '#91775f')
    path('M-125 -90L8 -40L-63 0Z', '#fff7de', '#9d8677')
    path('M8 -40L65 -5L125 -98Z', '#e5d4bd', '#968171')
    path('M8 -40L65 -5L-63 0Z', '#ae9687', '#806b5c')
    c.restore()
  }
  function draw(f: Flow) {
    const t = reduced ? 0 : f.time, s = f.after, back = ease((s - 16) / 2), enter = ease((f.time - 9) / 3)
    c.clearRect(0, 0, 1200, 700)
    if (enter > 0 && back < 1) {
      const reverse = f.steady > reverseAt
      const up = ease(s / 5), released = ease((f.steady - releaseAt) / 2)
      c.save()
      if (reverse && !reduced) { c.translate(420, 380 + up * 33); c.scale(1 + up * .09, 1 + up * .09); c.translate(-420, -380) }
      c.drawImage((reverse ? far : near).canvas, 0, 0, 1200, 700)
      if (!reverse) {
        gate(c, f.gate)
        for (let i = 0; i < 65; i++) {
          const z = (i * .618 + t * (.4 + f.gate)) % 1
          dot(486 + Math.sin(i * 213) * 68, 413 + z * 80, 2 + z * 9, 1, 'rgba(255,246,199,' + f.gate * (1 - z) + ')')
        }
      }
      c.save()
      if (reverse) {
        const scale = 1.35 + up * .33
        c.translate(859, 234 + up * 21); c.scale(scale, scale); c.translate(-823, -206)
      }
      const nudge = Math.sin(t * 2)
      girl(c, ease((s - 3) / 3), -released * .83 + f.drift * (.18 + .13 * nudge), t)
      c.restore()
      if (reverse) {
        const run = ease((f.steady - reverseAt) / (crossing - reverseAt))
        boat(440 + Math.sin(t) * 11, 670 - 264 * run - 2 * Math.min(11, s), 1 - .52 * run - .012 * Math.min(11, s), .04 * Math.sin(t * 2))
      } else {
        const swirl = Math.max(0, -f.drift), hit = Math.max(0, f.drift)
        // The near pier stops the bow. On contact the stern swings back towards the current.
        const bow = 595 - 66 * released + swirl * (Math.cos(t * 2) * 24 - 18) + hit * (37 + 30 * nudge)
        const contact = Math.max(0, bow - 624)
        boat(bow - contact, 585 + swirl * 16 * nudge + ease((f.steady - releaseAt) / 4) * 237 + Math.sin(t * 3) * 3, 1 + .2 * released, .03 * nudge + f.drift * .15 + contact * .005)
      }
      glow(607, 163, 227, '#ffd08549')
      const r = random()
      for (let i = 0; i < 85; i++)dot(r() * 1200, (r() * 700 + t * 6) % 700, 1 + r() * 2, 2, '#fff2b89c')
      c.save(); c.filter = 'blur(5px)'
      for (let i = 0; i < 58; i++) {
        c.save(); c.translate(i % 2 ? r() * 156 : 1200 - r() * 134, 712); c.rotate(r() * 1.8 - .9)
        path('M0 0Q-14 -119 55 -' + (96 + r() * 180) + 'Q10 -121 11 0', i % 3 ? '#3e4925' : '#898335')
        c.restore()
      }
      c.restore(); c.restore()
    }
    if (enter < 1 || back > 0) {
      c.save(); c.globalAlpha = back || 1 - enter
      const zoom = reduced ? 1 : 1 + ease((f.time - 4) / 8) * (back ? .23 : 2.5)
      c.translate(675, 411); c.scale(zoom, zoom); c.translate(-675, -411)
      c.drawImage(room.canvas, 0, 0, 1200, 700)
      if (back) path('M752 476L765 479L771 464L781 475L792 468L782 486L764 488Z M765 479L781 475L764 488M771 464L774 477', '', '#453733', 3)
      c.restore()
    }
    uniforms.time.value = reduced ? 0 : f.travel + s
    uniforms.flow.value = f.gate
    plate.needsUpdate = true; renderer.render(scene, cam)
  }
  return { draw, dispose() { geo.dispose(); plate.dispose(); material.dispose(); renderer.dispose() } }
}
