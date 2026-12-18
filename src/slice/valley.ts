import { paint, random, type Brush } from './paint'
export function landscape(c: Brush, far: boolean) {
  const { path, dot, wash, glow } = paint(c), r = random()
  c.fillStyle = wash(0, 0, 0, 410, '#ffc46b', '#fff4c1', '#edd38a'); c.fillRect(0, 0, 1200, far ? 315 : 360)
  for (let i = 0; i < 85; i++) {
    const x = r() * 1200, y = 310 - r() * 180
    dot(x, y, 80, 90, '#9d904a40')
  }
  for (let i = 0; i < 20; i++) {
    const x = r() * 1200, y = r() * 173 - 42
    if (Math.abs(x - 434) < 115) continue
    c.save(); c.translate(x, y); c.rotate((x - 600) * -.00034)
    path('M-9 352L-2 169L-68 64L0 145L22 21L15 124L89 56L14 145L13 352', i % 2 ? '#655234' : '#8e6d3a')
    for (let j = 0; j < 290; j++) {
      const u = r() * 260 - 130, v = r() * 173 - 87
      dot(u, v, 4 + r() * 20, 3 + r() * 13, ['#46462adc', '#777132af', '#b7a138a8', '#ffda626b'][Math.floor(r() * 4)], r() * 4)
    }
    c.restore()
  }
  for (const sign of [-1, 1]) {
    c.save(); c.translate(458, 0); c.scale(sign, 1)
    path('M74 357Q300 208 870 150V710H540Q166 509 74 357', wash(150, 292, 283, 518, '#f6da71', '#9c993d', '#484b2a', '#212820'))
    for (let i = 0; i < 1800; i++) {
      const x = r() * 726 + 86, y = 350 - x * .24 + r() * x * .61
      c.save(); c.translate(x, y); c.rotate(r() * 1.8 - .9)
      path('M0 0q-3 -18 8 -' + (r() * 55 + 12) + 'Q3 -16 5 0', r() > .38 ? '#ffeb8160' : '#474e2870')
      if (i % 9 === 0) dot(8, -32, 3, 5, '#fff8ca')
      c.restore()
    }
    c.restore()
  }
  glow(420, 136, 389, '#fff3a9fa'); dot(416, 135, 49, 49, '#fffad8')
  const stone = wash(0, 0, 0, 110, '#898367', '#4e473b', '#302e2a')
  if (far) {
    path('M-30 350V194Q354 47 1030 202V382L678 405C625 163 251 149 215 407L0 425Z', '#66513e')
    c.save()
    c.clip(new Path2D('M0 350V194Q354 47 1030 202V382L678 405C625 163 251 149 215 407L0 425Z'))
    for (let i = 0; i < 8; i++)for (let j = 0; j < 16; j++) {
      c.save(); c.translate(j * 74 - i % 2 * 36, 117 + 40 * i)
      path('M0 2L69 0L72 35L4 39Z', i % 2 ? '#998260' : '#897458', '#624e3f')
      c.restore()
    }
    c.restore()
  } else {
    path('M-1 -1H1201V480H1110C1066 -78 126 -62 102 447H-1Z', '#312a27')
  }
  c.save(); c.translate(far ? 440 : 605, far ? 406 : 455); c.scale(far ? .46 : 1, far ? .49 : 1)
  for (let i = 0; i < 29; i++) {
    const a = Math.PI * (i + .5) / 29
    c.save(); c.translate(522 * Math.cos(a), -401 * Math.sin(a)); c.rotate(Math.atan2(Math.cos(a) * 401, Math.sin(a) * 522))
    path('M-33 -92L31 -93L26 22L-24 24Z', stone, '#26231f', 4)
    path('M-30 -88L30 -91L25 -8L-25 -5Z', r() > .5 ? '#9f937c53' : '#36333866')
    path('M-23 22L25 20', '', '#ffc37283', 4)
    c.restore()
  }
  c.restore()
  for (let i = 0; i < 32; i++) {
    const x = i < 14 ? r() * 219 : 744 + r() * 490, y = i < 14 ? 405 + x * .21 : 486 + (x - 744) * .17 + r() * 80
    dot(x, y, 71, 34, '#292523')
    dot(x, y - 14, 67, 28, wash(x, y - 50, x, y + 16, '#e2bd79', '#787146', '#403d31'))
  }
  if (!far) {
    for (const x of [306, 354, 603, 645, 684]) {
      for (let i = 0; i < 2; i++) {
        const y = 401 - i * 29
        c.save(); c.translate(x, y)
        path('M-22 17L-26 -7L-19 -16L18 -18L26 -6L24 15Z', wash(-8, -19, 6, 12, '#bfa653', '#726b3d', '#383327'), '#3f3726', 3)
        c.restore()
      }
    }
    path('M728 518L820 464L1111 529L1110 576L818 579L737 554Z', wash(0, 499, 0, 576, '#b5a363', '#928157', '#423a32'), '#49382a')
  }
  for (let i = 0; i < 55; i++) {
    const z = r(), x = (far ? 263 : 315) - z * 306 + r() * 45, y = 397 + z * 230 + r() * 18
    dot(x, y, 12 + z * 43, 5 + z * 16, '#302d24')
    dot(x, y - 7, 11 + z * 42, 5 + z * 14, wash(x, y - 22, x, y, '#ac955d', '#544d35', '#36342a'))
  }
  for (let i = 0; i < 500; i++) {
    const x = r() * 1200, y = r() * 300
    if (Math.abs(x - 420) < 205 || (!far && y < 92)) continue
    dot(x, y, 1 + r() * 7, r() * 4, '#fff49c47', r() * 5)
  }
  glow(407, 174, 323, '#ffdb8599')
}
export function gate(c: Brush, open: number) {
  const { path, wash } = paint(c)
  c.save(); c.translate(493, 413)
  const wood = wash(-20, 0, 2, 0, '#ffc574', '#9b6337', '#4b3025')
  for (const x of [-86, 86]) {
    c.save(); c.translate(x, 0)
    path('M-20 4V-183H6V7Z', wood, '#37271e', 4)
    path('M-16 -176L-11 -60L-8 -145M0 -143L-4 -6', '', '#583626')
    path('M-19 -61H4V-31H-19Z', '#b25b3b', '#f5d291', 2)
    c.restore()
  }
  c.save(); c.translate(0, -open * 86)
  for (let i = 0; i < 3; i++) {
    c.save(); c.translate(-80, -31 * i)
    path('M0 0V-31H146V0Z', wash(0, -31, 0, 0, '#bf834b', '#865331', '#573426'), '#382720', 3)
    path('M5 -12Q36 -18 137 -9M21 -23L109 -20', '', '#52311f', 1)
    c.restore()
  }
  path('M-10 -88V-192H0V-88M-45 -192V-203H34V-192Z', '#8f653b', '#382720', 4)
  c.restore()
  path('M-119 -157V-184L102 -187V-158Z', wash(0, -187, 0, -157, '#ffde8c', '#a16c39', '#633d27'), '#442d21', 3)
  path('M-111 -174L61 -176M-67 -163L89 -168', '', '#66472d')
  c.restore()
}
