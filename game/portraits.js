export function portrait(person){
 const id=Number(person.id)||0;
 const coat=['#587d66','#ac653c','#a98b4d','#647398','#936b75'][id%5];
 const skin=person.special==='lizard'?'#94aa61':person.special?.startsWith('bear')?'#84603f':'#e3ac75';
 const hair=['#3b2a20','#693d26','#a47340','#55453a'][id%4];
 return `<svg aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges"><rect width="24" height="24" fill="#394d39"/><path fill="#28362d" d="M1 13h3v7h16v-7h3v11H1z"/><path fill="${coat}" d="M4 24v-6h3v-2h10v2h3v6z"/><path fill="${skin}" d="M7 5h10v3h2v7h-3v3H8v-3H5V8h2z"/><path fill="${hair}" d="M6 5h2V3h8v1h2v2h1v4h-2V7h-4V6H9v3H6z"/><path fill="#2b2724" d="M8 10h2v2H8zm6 0h2v2h-2z"/><path fill="${person.sex==='Ж'?'#9b4b38':hair}" d="M10 14h4v2h-4z"/><path fill="#e1b56a" d="M11 19h2v2h-2z"/></svg>`;
}
export function tableau(theme){
 const figures={
 bear:'<path fill="#6d493a" d="M35 50V30h9V19h8v8h17v-8h8v14h11v21H76v9H45V50z"/><path fill="#d0a87a" d="M53 40h17v12H53z"/><path fill="#291e1b" d="M50 34h4v4h-4zm18 0h4v4h-4zm-9 9h6v4h-6z"/>',
 kvass:'<path fill="#ab663a" d="M43 27h33l8 10v24H38V37z"/><path fill="#edd19a" d="M38 39h46v5H38zm0 14h46v4H38zm21-23h5v34h-5z"/>',
 lizard:'<path fill="#789b5b" d="M43 29h22v6h18v12H68v16H43z"/><path fill="#e0c26e" d="M60 35h6v5h-6zm9 17h7v5h-7z"/>',
 ruins:'<path fill="#827e70" d="M31 58V37h10V24h42v13h8v21z"/><path fill="#4d534c" d="M48 33h28v22H48z"/><path fill="#e7b777" d="M57 44l8-11 7 11-7 11z"/>',
 forge:'<path fill="#483f39" d="M42 51h37v6h-7v5H53v-5H42z"/><path fill="#f4a65a" d="M47 39h5v5h-5zm18-16h5v8h-5zm8 17h4v4h-4z"/>',
 river:'<path fill="#4c847e" d="M0 48h35l18-10h23l20 11h24v15H0z"/><path fill="#c4c899" d="M45 50h35v3H45z"/>',
 field:'<path fill="#a78d53" d="M22 58l18-25h43l17 25z"/><path fill="#d2b767" d="M22 56h75v2H22zm11-8h59v2H33zm5-7h48v2H38z"/>',
 forest:'<path fill="#75945e" d="M60 15 34 51h17v13h18V51h17z"/><path fill="#e7ca8d" d="m61 27 8 12-8 12-8-12z"/>'
 };
 return `<svg class="tableau" aria-hidden="true" viewBox="0 0 120 64" shape-rendering="crispEdges"><path fill="#253b35" d="M0 0h120v64H0z"/><path fill="#648064" d="M0 47 20 28l17 17 24-15 17 12 18-19 24 22v19H0z"/><path fill="#395642" d="M0 47h120v17H0z"/><path fill="#e4b775" d="M92 9h11v11H92z"/>${figures[theme]||'<path fill="#e6c67f" d="m60 18 12 14-12 17-12-17z"/>'}</svg>`;
}
