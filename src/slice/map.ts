import { paint, random, type Brush } from './paint'
export function desk(c: Brush) {
  const { path, dot, wash, glow } = paint(c), rand = random()
  c.fillStyle = wash(0, 0, 400, 700, '#293749', '#67737a', '#393339'); c.fillRect(0, 0, 1200, 700)
  path('M0 0H630V128L0 272Z', '#534942', '#282631', 7)
  path('M0 0H594V99L0 230Z', wash(0, 0, 0, 220, '#879fac', '#dae4e5'))
  for (let i = 0; i < 250; i++)dot(rand() * 580, rand() * 78, rand() * 45, rand() * 32, '#51708312')
  path('M171 0L186 193L220 185L205 0M435 0V134L467 130V0', '#605750', '#343037', 5)
  path('M0 240L642 99L688 136L0 301Z', wash(0, 200, 16, 266, '#bfaa92', '#766455'), '#362f2c', 4)
  path('M0 301L688 136V168L0 337', '#433939')
  path('M0 397L1200 90V700H0', wash(0, 350, 150, 720, '#4b4445', '#936e55', '#47383a'))
  c.save(); c.translate(0, 395); c.rotate(-.25)
  for (let i = 0; i < 910; i++) {
    const y = rand() * 610, x = rand() * 1300
    c.fillStyle = i % 2 ? '#ffdeb014' : '#261d2526'; c.fillRect(x, y, rand() * 280, rand() * 3)
  }
  for (let i = 0; i < 6; i++)path('M0 ' + i * 104 + 'h1300', '', '#2a212590', 4)
  c.restore()
  glow(176, 118, 470, '#e7f6ff77')
  c.save(); c.translate(91, 409); c.transform(1, -.25, .59, .81, 0, 0)
  c.shadowColor = '#1b1821'; c.shadowBlur = 19; c.shadowOffsetY = 12
  path('M0 0L217 3L223 9L229 2L489 -3L701 0L704 169L696 177L703 177L698 397L456 401L451 394L445 402L0 397L-3 193L9 186L0 186Z', wash(0, 0, 700, 320, '#ada292', '#ede3c9', '#f5e8cc', '#b9a894'), '#705e51')
  c.shadowColor = 'transparent'
  for (let i = 0; i < 2500; i++)dot(rand() * 698, rand() * 395, rand() * 4, rand() * 2, '#7e553313')
  for (const x of [215, 457]) {
    c.fillStyle = wash(x - 44, 0, x + 32, 0, '#38222100', '#6b433329', '#ffffff4a', '#fff0'); c.fillRect(x - 44, 5, 76, 389)
    path('M' + x + ' 4l4 393', '', '#85694965')
  }
  path('M0 186L700 176L450 196L211 188Z', '#87644738')
  const river = 'M12 70C127 167 171 73 236 164S388 292 502 162S626 149 691 96'
  path(river, '', '#615f5d', 30); path(river, '', '#a4b9bc', 27); path(river, '', '#6b7e8966')
  const trail = 'M29 372C100 286 193 347 226 176S335 123 419 12M310 84Q431 61 510 151T673 289'
  path(trail, '', '#7b6553', 8); path(trail, '', '#e2d4b8', 5)
  for (const [x, y, a] of [[236, 162, -.66], [505, 156, .68]]) {
    c.save(); c.translate(x, y); c.rotate(a)
    path('M-55 13Q-4 -63 55 13V31H37Q0 -16 -37 31H-55Z', '#c0a689', '#584337', 3)
    for (let j = -4; j < 5; j++)path('M' + j * 10 + ' ' + (j * j * 1.6 - 22) + 'l0 22', '', '#705442', 1)
    c.restore()
  }
  for (const [x, y] of [[75, 215], [100, 246], [333, 279], [362, 265], [116, 54], [581, 46], [615, 54]]) {
    c.save(); c.translate(x, y); path('M0 14V-6M0 0Q-22 0 -13 -15Q-16 -33 -5 -30Q6 -48 10 -25Q26 -14 13 -10Q18 4 0 0', '', '#705d4b'); c.restore()
  }
  c.setLineDash([10, 9]); path('M230 351C310 366 310 307 427 316S552 273 521 247', '', '#856853'); c.setLineDash([])
  path('M501 202L524 244L477 222L530 216L489 252Z', '', '#593c30', 3)
  c.restore()
  path('M88 342L138 325L529 700H430Z', '#46526923')
  // Resting hands, with contact shadows beneath the fingers.
  for (const [x, y, a] of [[431, 628, .48], [820, 459, -.08]]) {
    c.save(); c.translate(x, y); c.rotate(a)
    c.shadowColor = '#39221c88'; c.shadowOffsetY = 9; c.shadowBlur = 8
    path('M244 121Q144 41 90 4Q62 -24 10 -24Q-9 -18 10 -12L41 -3L-8 -6Q-30 -5 -13 5L27 16L-18 11Q-38 16 -18 24L26 38L-6 32Q-23 39 -5 46L62 70Q92 78 113 79L192 168', wash(0, -30, 0, 96, '#e8c6a4', '#c99579', '#815d54'), '#523a36')
    c.restore()
  }
  path('M740 725Q843 473 1020 428L1014 296L1199 249L1210 720', wash(902, 471, 1112, 630, '#edc7a7', '#987060', '#473438'), '#312729', 4)
  path('M825 718Q938 490 862 523Q965 390 1041 458L1129 563L1200 509V720', wash(962, 463, 1060, 597, '#d6cfb1', '#8d897e', '#5b6268'), '#443935', 4)
  path('M797 60L826 216L809 267L838 280Q851 356 940 356L1076 191', '#bc9079', '#473330', 3)
  path('M776 174Q738 11 836 -50H1234V385L1190 351L1202 399Q1073 385 1032 329L1054 399Q965 348 935 211Q953 315 876 386Q906 210 814 114L831 189Z', wash(769, 85, 1180, 310, '#796357', '#322e32', '#182331', '#101825'), '#211c23', 4)
  for (let i = 0; i < 18; i++)path('M' + (836 + i * 20) + ' 0q-54 121 49 318', '', '#b4a59818', 3)
}
