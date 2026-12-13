import type { AfternoonPerson } from '../project/afternoonStaging';

// Small paper cutouts keep the face legible even in a wide camera shot.
export function AfternoonPortrait({ kind }: { kind: AfternoonPerson }) {
  const old = kind === 'grandfather', child = kind === 'xiaoman';
  const ink = '#382932', cream = '#fff3cf';
  return <svg className="afternoon-portrait" viewBox="0 0 80 88" aria-hidden="true">
    <path fill={old ? cream : child ? '#ffbf48' : '#f48443'} d="M7 91Q9 62 40 62T73 91Z" />
    <path fill={child ? '#de4429' : old ? '#247871' : '#9d4930'} d="M23 66L28 65L31 81H49L52 65L57 66L55 91H25Z" />
    {!old && <path fill={child ? '#247871' : '#d63b26'} d="M22 63L40 68L58 63L46 73L52 82L41 76L35 82L34 74Z" />}
    {child && [14,66].map(x=><g key={x}>
      <circle cx={x} cy="22" r="13" fill={ink} />
      <path transform={`translate(${x} 30)`} fill="#e5422c" d="M-8 -5L0 -1L8 -5V5L0 1L-8 5Z" />
      <circle cx={x} cy="30" r="2.5" fill="#ffbd38" />
    </g>)}
    <path fill={old ? '#c7c0b2' : ink} d="M11 48V33Q12 9 40 10T69 33V48Z" />
    <path fill="#ffc095" d="M16 41Q16 17 40 17T64 41C76 34 73 55 64 54Q58 67 40 67T16 54C7 55 4 34 16 41Z" />
    {old ? <path fill={cream} d="M13 34Q8 16 27 15Q34 5 43 12L54 7L53 13Q73 14 67 35L59 25L48 23L42 26L31 22L21 26Z" />
      : <path fill={ink} d="M13 46Q6 12 40 13T67 46L60 31Q56 35 50 30Q43 37 37 31Q30 36 22 30L18 45Z" />}
    {kind === 'player' && <>
      <path fill="#efb65c" d="M5 27L16 22L22 9Q40 3 58 9L64 22L75 27Q40 34 5 27" />
      <path fill="#247871" d="M17 20L19 15Q40 19 61 15L63 20Q40 25 17 20M61 19Q62 8 73 9Q72 17 61 19" />
    </>}
    {child && <g fill={cream}>{[0,72,144,216,288].map(a=>
      <ellipse key={a} cx="22" cy="21" rx="2.3" ry="3.6" transform={`rotate(${a} 22 25)`} />)}
      <circle cx="22" cy="25" r="2.8" fill="#ffb329" /></g>}
    {[-1,1].map(s=><g key={s} transform={`translate(40 45) scale(${s} 1)`}>
      <ellipse cx="16" cy="6" rx="5.3" ry="2.7" fill="#ee8365" />
      <ellipse cx="10" cy="0" rx="2.3" ry="3.5" fill={ink} />
      <circle cx="10.5" cy="-1.2" r=".9" fill="white" />
      <path d="M6 -8Q11 -11 15 -9" fill="none" stroke={old ? cream : ink} strokeWidth="2.3" strokeLinecap="round" />
      {old && <><circle cx="11" cy="0" r="9.2" fill="none" stroke={ink} strokeWidth="2.1" />
        <path d="M0 0H2M20 -1L26 -4" stroke={ink} strokeWidth="2" />
        <path fill={cream} d="M0 8Q5 7 12 13Q3 15 0 11Z" /></>}
    </g>)}
    <path fill="none" stroke="#934336" strokeWidth="1.8" strokeLinecap="round" d={old ? 'M36 59Q40 62 44 59' : 'M35 56Q40 60 45 56'} />
  </svg>;
}
