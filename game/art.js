// Landscape pixels are drawn at their native scale before the camera is applied.
const W = 512, H = 344;
const X = x => Math.round(8 + x * 4.96);
const Y = y => Math.round(8 + y * 3.28);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const palettes = {
  spruce: ['#273e33','#34523b','#496944','#62824d','#819154'],
  birch: ['#405736','#58703e','#758d48','#93a858','#b1ba6a'],
  oak: ['#394f35','#536940','#72834a','#93a35a','#b0ad60'],
};
function noise(seed) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (Math.imul(1664525,state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function surface(w,h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function rect(g,x,y,w,h,color) {
  g.fillStyle = color;
  g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function poly(g,pts,color) {
  // Sampling pixel centres makes crisp contours at every zoom level.
  const ys = pts.map(v => v[1]);
  g.fillStyle = color;
  for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++) {
    const edges = [];
    for(let i=0,j=pts.length-1;i<pts.length;j=i++) {
      const a=pts[i], b=pts[j], line=y+.5;
      if((a[1]>line)!==(b[1]>line)) edges.push(a[0]+(line-a[1])*(b[0]-a[0])/(b[1]-a[1]));
    }
    edges.sort((a,b)=>a-b);
    for(let i=1;i<edges.length;i+=2) {
      const left=Math.ceil(edges[i-1]-.5);
      g.fillRect(left,y,Math.ceil(edges[i]-.5)-left,1);
    }
  }
}
function oval(g,x,y,rx,ry,c) {
  g.fillStyle=c;
  for(let j=-ry;j<=ry;j++) {
    const dx=Math.round(rx*Math.sqrt(Math.max(0,1-j*j/(ry*ry))));
    g.fillRect(Math.round(x)-dx,Math.round(y)+j,2*dx+1,1);
  }
}
function stroke(g,x,y,ex,ey,color,width=1) {
  const n=Math.ceil(Math.max(Math.abs(ex-x),Math.abs(ey-y),1));
  g.fillStyle=color;
  for(let i=0;i<=n;i++)g.fillRect(Math.round(x+(ex-x)*i/n),Math.round(y+(ey-y)*i/n),width,width);
}
function treeSprite(type,variant) {
  const c=surface(50,62), g=c.getContext('2d'), random=noise(774+variant*327+type.length);
  const pal=palettes[type];
  g.translate(24,58);
  if(type==='spruce') {
    const size=.75+random()*.25, tall=Math.round(49*size);
    rect(g,-2,-14,4,14,'#695636');rect(g,-1,-7,1,7,'#98764a');
    for(let k=0;k<4;k++) {
      const y=-7-k*8*size, r=(16-k*3)*size, peak=-tall+k*0.5;
      poly(g,[[0,peak],[-r*.48,y-10],[-r*.34,y-10],[-r,y-2],[-r*.83,y-2],[-r,y],[0,y+3],[r,y-1],[r*.63,y-5],[r*.73,y-5]],pal[0]);
      poly(g,[[0,peak],[-r*.59,y-7],[-r*.46,y-7],[-r+1,y-1],[-r*.45,y-2],[-r*.5,y],[0,y-2],[r*.69,y-2],[r*.48,y-6]],pal[1]);
      poly(g,[[0,peak],[-r*.53,y-8],[-r*.38,y-8],[-r*.78,y-3],[-r*.39,y-4],[-r*.4,y-3],[-1,y-6],[2,y-5]],pal[2]);
      for(let i=0;i<5;i++) {
        const x=-r*.55+random()*r*.7, by=y-3-random()*6;
        rect(g,x,by,1+random()*3,1,pal[3]);
      }
    }
  } else {
    const tall=type==='birch'?40:32;
    rect(g,-2,-tall,4,tall,type==='birch'?'#d7cda8':'#6d5738');
    rect(g,1,-tall,1,tall,type==='birch'?'#979979':'#443e2e');
    for(let i=0;i<8;i++)rect(g,Math.round(random()*2)-2,-3-i*4,1+random()*2,1,type==='birch'?'#555e4e':'#a78a57');
    stroke(g,-1,-12,-8,-25,type==='birch'?'#c5bf9c':'#715b3c',2);
    stroke(g,1,-16,9,-29,type==='birch'?'#d4c9a4':'#715b3c',2);
    const lobes=type==='birch'?[[-6,-22,6],[6,-25,7],[-8,-30,7],[4,-33,9],[-4,-39,8],[1,-44,5]]:[[-11,-19,9],[9,-20,10],[0,-24,15],[-8,-29,9],[4,-32,10]];
    for(const [a,b,r] of lobes) {
      const xx=a+Math.round(random()*3)-1;
      oval(g,xx,b,r,r-1,pal[0]);oval(g,xx-1,b-1,r-1,r-2,pal[1]);
      oval(g,xx-2,b-3,r-3,r-3,pal[2]);
      for(let i=0;i<r+2;i++)rect(g,xx-r*.7+random()*r,b-r*.75+random()*r*.6,2+random()*2,1+random()*2,pal[3+(random()>.65?1:0)]);
    }
  }
  return c;
}
function logHouse(type,variant) {
  const c=surface(70,65),g=c.getContext('2d'), r=noise(variant+302);
  g.translate(35,58);
  const roof = type==='Кузница'?['#565c53','#747969','#939581','#414942']:
    variant%3===0?['#ae783d','#ce9b55','#e6b769','#76522f']:['#96643c','#b68049','#dba45e','#684a33'];
  // Stone footings, sunlit gable, then the darker long wall.
  poly(g,[[-19,-17],[-1,-10],[20,-19],[20,-6],[0,2],[-19,-6]],'#4e513e');
  poly(g,[[-19,-20],[-8,-34],[1,-12],[1,0],[-19,-7]],'#ae8152');
  poly(g,[[1,-12],[20,-20],[20,-6],[1,1]],'#856342');
  for(let k=0;k<5;k++) {
    stroke(g,-19,-8-k*3,0,-1-k*3,'#795637');
    stroke(g,1,-1-k*3,19,-8-k*3,'#604e36');
    rect(g,-19,-8-k*3,3,1,'#d3ac76');rect(g,-1,-2-k*3,3,2,'#c09762');
  }
  poly(g,[[-23,-18],[-9,-38],[12,-46],[24,-24],[0,-14]],roof[3]);
  poly(g,[[-9,-38],[12,-46],[24,-25],[1,-16]],roof[0]);
  for(let i=0;i<65;i++) {
    const a=r(), b=r();
    const x=-9+21*a+11*b,y=-38-8*a+21*b;
    stroke(g,x,y,x+1,y+2,roof[r()>.6?2:1]);
  }
  stroke(g,-9,-38,12,-46,roof[2],2);
  stroke(g,-23,-18,-9,-38,'#5c4833',2);stroke(g,-22,-19,-9,-37,'#e0b478');
  stroke(g,-9,-38,1,-16,'#e2b67d',2);stroke(g,2,-16,24,-25,'#e1b57b');
  poly(g,[[-15,-18],[-10,-16],[-10,-4],[-15,-6]],'#4a4632');
  stroke(g,-14,-16,-14,-7,'#86663f');
  rect(g,-12,-10,1,1,'#e7bd72');
  for(const x of [5,14]) {
    const y=x===5?-12:-16;
    rect(g,x-1,y-1,6,7,'#534c37');rect(g,x,y,4,4,'#dfb969');
    rect(g,x+2,y,1,4,'#7a643e');rect(g,x-1,y+4,6,1,'#c99c65');
  }
  rect(g,-9,-26,3,4,'#544d35');rect(g,-8,-26,1,3,'#dfb26f');
  if(variant%3!==1){
    rect(g,10,-47,4,10,'#6b6655');rect(g,10,-47,2,8,'#a69370');rect(g,9,-48,6,2,'#4e5144');
  }
  if(type==='Квасоварня'||type==='Кузница'){
    oval(g,22,-5,5,2,'#4d4831');rect(g,18,-11,8,6,'#a47b4b');oval(g,22,-11,4,2,'#c29d65');rect(g,18,-8,8,1,'#645a47');
  }
  return c;
}
function shrine(g,x,y,advanced=false) {
  g.save();g.translate(x,y);
  const scale=advanced?1.25:1;g.scale(scale,scale);
  poly(g,[[-16,-6],[2,0],[18,-7],[0,-12]],'#7d8068');
  poly(g,[[-16,-6],[2,0],[2,3],[-16,-3]],'#585f51');
  poly(g,[[2,0],[18,-7],[18,-4],[2,3]],'#626c5b');
  for(const [a,b,h] of [[-11,-5,13],[10,-5,15],[0,-6,28]]) {
    poly(g,[[a-3,b],[a-4,b-h+5],[a,b-h],[a+4,b-h+4],[a+3,b+1]],'#686e5d');
    poly(g,[[a-2,b],[a-3,b-h+4],[a,b-h+1],[a+1,b-h+3],[a,b]],'#acad89');
    stroke(g,a-2,b-h+8,a,b-h+10,'#eed488');stroke(g,a,b-h+10,a+2,b-h+8,'#c6a46a');
    stroke(g,a,b-h+7,a,b-h+14,'#e0c080');
    rect(g,a-2,b-2,5,2,'#79845e');
  }
  g.restore();
}
function bonfire(g,x,y,t) {
  oval(g,x,y,7,3,'#736446');
  for(let i=0;i<8;i++)rect(g,x+Math.cos(i*Math.PI/4)*6,y+Math.sin(i*Math.PI/4)*2,2,2,i%2?'#aba38b':'#777c69');
  stroke(g,x-4,y-1,x+4,y+1,'#634932',2);
  const h=Math.floor(2+2*Math.sin(t*7));
  poly(g,[[x-4,y],[x-3,y-7],[x-1,y-4],[x+1,y-10-h],[x+3,y-4],[x+4,y-5],[x+3,y]],'#ce663c');
  poly(g,[[x-2,y],[x-1,y-5],[x,y-3],[x+2,y-6-h],[x+2,y]],'#f3ac52');
  rect(g,x,y-3,2,3,'#ffe09a');
}
function tower(g,x,y) {
  rect(g,x-5,y-25,3,25,'#795d3a');rect(g,x+3,y-25,3,25,'#674f35');
  stroke(g,x-4,y-18,x+5,y-3,'#ad8955',2);stroke(g,x+5,y-18,x-4,y-3,'#856b44',2);
  rect(g,x-8,y-28,16,11,'#8b6b43');rect(g,x-8,y-28,16,2,'#bca272');
  rect(g,x-4,y-26,8,5,'#383e2f');
  poly(g,[[x-12,y-27],[x,y-41],[x+12,y-27]],'#9f784a');
  stroke(g,x-12,y-27,x,y-41,'#d2aa6d',2);
}
function rock(g,x,y,r) {
  poly(g,[[x-r,y],[x-r+1,y-r*.7],[x,y-r],[x+r*.65,y-r*.75],[x+r,y-1],[x+1,y+1]],'#707b68');
  poly(g,[[x-r+1,y-r*.4],[x-r+2,y-r*.65],[x,y-r+1],[x+r*.5,y-r*.7],[x+1,y-r*.36]],'#b5b7a0');
}
function fence(g,x,y,ex,ey) {
  const n=Math.ceil(Math.hypot(ex-x,ey-y)/8);
  stroke(g,x,y-4,ex,ey-4,'#9d8050',2);stroke(g,x,y-1,ex,ey-1,'#927449');
  for(let k=0;k<=n;k++) {
    const dx=x+(ex-x)*k/n,dy=y+(ey-y)*k/n;
    rect(g,dx,dy-7,2,8,'#806842');rect(g,dx,dy-7,1,6,'#c29e66');
  }
}
function plot(g,x,y,rng) {
  const w=34,h=15;
  poly(g,[[x-w,y],[x+1,y-h],[x+w,y],[x,y+h]],'#907841');
  for(let i=0;i<8;i++) {
    const ox=x-w+i*4.25,oy=y+i*1.875;
    stroke(g,ox,oy,ox+w,oy-h,'#b29a4e',2);
    for(let j=0;j<12;j++) {
      const a=ox+j*2.8+rng(),b=oy-j*1.25;
      stroke(g,a,b,a,b-2-rng()*3,'#d1ae59');rect(g,a-1,b-4,2,2,'#e5c677');
    }
  }
  fence(g,x-w-2,y-2,x,y-h-2);fence(g,x+1,y+h+2,x+w+2,y);
}
function movePath(g,x,y,ex,ey,rng) {
  const n=Math.ceil(Math.hypot(ex-x,ey-y)/2);
  for(let i=0;i<=n;i++){
    const f=i/Math.max(n,1),ax=x+(ex-x)*f,ay=y+(ey-y)*f;
    oval(g,ax,ay,5,3,'#a59762');
    rect(g,ax-3+rng()*7,ay-2+rng()*4,1+rng()*2,1,'#c0ae7c');
  }
}
function landscape(w) {
  const seed=w.seed>>>0,rng=noise(seed), c=surface(W,H), g=c.getContext('2d');
  const phase=rng()*2,river=y=>W*(.85+.065*Math.sin(y/58+phase)+.031*Math.sin(y/26+phase));
  const village=w.buildings||[], fg=[], ripples=[];
  g.fillStyle='#829256';g.fillRect(0,0,W,H);
  for(let i=0;i<1700;i++) {
    const x=rng()*W,y=rng()*H,rx=3+Math.floor(rng()*17),ry=1+Math.floor(rng()*5);
    oval(g,x,y,rx,ry,['#7c8e53','#87965a','#89975a','#839157','#798951'][i%5]);
  }
  // Overlapping meadow strokes, clover, daisies, loose stones.
  for(let i=0;i<9400;i++) {
    const x=rng()*W,y=rng()*H;
    rect(g,x,y,1+rng()*3,1,['#74864e','#909e62','#95a366','#7a8b51'][i%4]);
    if(i%16===0) {
      stroke(g,x,y,x-1,y-2,'#657c49');stroke(g,x+1,y,x+2,y-2,'#98a968');
      if(i%5===0)rect(g,x+2,y-3,1,1,i%3?'#d7d19a':'#d4ac7c');
    }
  }
  // Reed-lined embankment with a cut bank and two depths of water.
  for(let y=0;y<H;y++){
    const x=Math.round(river(y)),width=20+Math.round(4*Math.cos(y/32));
    rect(g,x-width-4,y,width*2+8,1,'#a2a374');
    rect(g,x-width-1,y,width*2+4,1,'#b1aa7d');
    rect(g,x-width,y,width*2,1,'#66968a');
    rect(g,x-width+3,y,width*2-7,1,'#548b81');
    rect(g,x-width+8,y,width*2-16,1,'#497e78');
  }
  for(let i=0;i<540;i++){
    const y=rng()*H,x=river(y)+(rng()-.5)*30;
    rect(g,x,y,2+rng()*8,1,i%3?'#6c9b8b':'#5d9185');
    if(i%12===0)ripples.push([x,y,i*.38]);
  }
  for(let i=0;i<160;i++) {
    const y=rng()*H,x=river(y)+(rng()>.5?1:-1)*(22+rng()*5+4*Math.cos(y/32));
    if(i%8===0)rock(g,x,y,2+rng()*4);
    else {stroke(g,x,y,x-1,y-3,'#76874f');rect(g,x+1,y-5,1,5,'#687f4e');}
  }
  const bx=Math.round(river(H*.57)),by=Math.round(H*.57);
  movePath(g,W*.51,H*.51,bx+42,by,rng);
  // Repaint bridge over the crossing path.
  for(let i=-29;i<=29;i+=3){
    const h=Math.round(Math.sin((i+30)/60*Math.PI)*3);
    rect(g,bx+i,by-h-4,3,9,i%2?'#a37d4e':'#ba945d');
    rect(g,bx+i,by-h-4,1,9,'#816843');
  }
  fence(g,bx-30,by-4,bx+30,by-4);fence(g,bx-30,by+5,bx+30,by+5);
  const fields=[[W*.27,H*.57],[W*.36,H*.65]].filter(([x,y])=>village.every(b=>Math.hypot((X(b.x)-x)/34,(Y(b.y)-y)/18)>1));
  for(const [x,y] of fields)plot(g,x,y,rng);
  for(const b of village) movePath(g,W*.50,H*.51,X(b.x),Y(b.y)+3,rng);
  const sprites=new Map(), blocked=[];
  for(let i=0;i<1850;i++){
    const x=rng()*W,y=rng()*H;
    const outer=Math.hypot((x-W*.48)/(W*.35),(y-H*.49)/(H*.34));
    const density=Math.sin(x*.06+phase)*.12+Math.sin(y*.048+phase)*.12;
    if(outer<1+density||Math.abs(x-river(y))<24||village.some(b=>Math.hypot((X(b.x)-x)/28,(Y(b.y)-y)/34)<1)||fields.some(([fx,fy])=>Math.hypot((fx-x)/49,(fy-y)/27)<1))continue;
    if(blocked.some(a=>(a.x-x)**2*.65+(a.y-y)**2<57))continue;
    const type=rng()>.4?'spruce':rng()>.3?'birch':'oak',v=Math.floor(rng()*8),key=type+v;
    if(!sprites.has(key))sprites.set(key,treeSprite(type,v));
    blocked.push({x,y});
    const sprite=sprites.get(key);
    fg.push({x,y,sprite,dx:24,dy:58});
    oval(g,x+3,y,13,4,'#647a49');
  }
  for(let i=0;i<70;i++) {
    const x=rng()*W,y=rng()*H;
    if(Math.abs(x-river(y))<30||village.some(b=>Math.hypot(X(b.x)-x,Y(b.y)-y)<25))continue;
    if(i%4===0){rock(g,x,y,4+rng()*4);rock(g,x+6,y+1,2+rng()*2);}
  }
  return {ground:c,trees:fg,river,ripples,house:new Map()};
}
function villager(g,x,y,p,t,idx,enemy=false,battle=false,staticPose=false) {
  const activity=String(p.action||''), dead=p.hp<=0, n=idx%6;
  const working=p.task?.phase==='work'&&/работ|добы|стро|руб|куёт|соби|паш|лов|жат|варит/i.test(activity);
  const sleeping=/сон|спит|отдых|спать/i.test(activity);
  const praying=/капи|веда|обряд|молит/i.test(activity);
  const phase=staticPose?0:t*(battle?6:4)+idx*1.7;
  const sneak=/отступ/i.test(activity);
  const motion=sleeping||praying?0:Math.sin(phase);
  const lizard=p.special==='lizard'||enemy&&/ящер|чешуя/i.test(p.kind||'');
  const team=p.special?.startsWith('bear')?'#865d3a':enemy?(lizard?'#647e48':'#975f45'):['#b06249','#587985','#bf9851','#7b647b','#5e7951','#9d8053'][n];
  if(dead){
    rect(g,x-4,y-1,7,2,'#5b5740');rect(g,x-3,y-2,3,2,team);rect(g,x+3,y-2,2,2,lizard?'#9ca263':'#c3986d');return;
  }
  oval(g,x+1,y,3,1,'#626f48');
  if(sleeping){rect(g,x-3,y-2,4,2,team);rect(g,x+1,y-3,2,2,'#c7a67d');return;}
  const lift=Math.abs(motion)>.8?1:0,yy=y-lift;
  rect(g,x-2,y-2,2,2+(motion<0?1:0),'#514431');rect(g,x+1,y-2,2,2+(motion>0?1:0),'#514431');
  rect(g,x-2,yy-7,5,5,team);rect(g,x-2,yy-4,5,1,'#775639');
  rect(g,x-2,yy-10,4,3,lizard?'#9faa69':'#d5ac7a');
  rect(g,x-2,yy-11,4,2,lizard?'#516c44':n%2?'#88613b':'#6c4e32');
  if(lizard){
    poly(g,[[x+2,yy-6],[x+6,yy-3],[x+8,yy-4],[x+6,yy-1],[x+2,yy-3]],'#708954');rect(g,x-4,yy-8,3,2,'#a4ae6e');
  }else if(p.job==='Дружинник'||battle){
    rect(g,x-2,yy-11,4,2,'#b7b5a0');rect(g,x-3,yy-9,6,1,'#828b81');
  }else if(p.sex==='Ж'||p.sex==='ж'){
    rect(g,x-3,yy-10,2,4,team);rect(g,x+1,yy-10,2,2,team);
  }
  const arm=praying?-8:working?Math.round(-6+motion*2):-6;
  rect(g,x-3,yy+arm,1,2,'#d9ae7a');rect(g,x+3,yy-6,1,2,'#c3986f');
  if(battle||p.job==='Дружинник'){
    const reach=battle&&p.swing>.15;
    if(/лучник/i.test(p.kind||'')||p.range>=25){
      stroke(g,x-4,yy-10,x-6,yy-7,'#c59c65');stroke(g,x-6,yy-7,x-4,yy-3,'#c59c65');
      stroke(g,x-4,yy-9,x-4,yy-4,'#c4c2a1');
    }else if(/ведун/i.test(p.kind||'')){
      stroke(g,x-4,yy-3,x-5,yy-13,'#b6925c');rect(g,x-6,yy-14,3,2,'#a0dad9');
    }else{
      stroke(g,x-3,yy-4,x-(reach?9:4),yy-(reach?6:12),'#c3c4ad');
      rect(g,x+2,yy-7,3,4,'#866446');rect(g,x+3,yy-6,1,1,'#ccaa74');
    }
    if(/тяжёл|богатыр/i.test(p.kind||'')){
      rect(g,x-2,yy-7,5,3,'#959f97');rect(g,x-2,yy-7,2,2,'#c4c6ad');
      rect(g,x-2,yy-9,1,2,'#adb6ad');
    }
  }else if(working){
    stroke(g,x-4,yy+arm,x-5,yy+arm-3,'#654e35');rect(g,x-6,yy+arm-3,3,1,'#a1a38c');
  }else if(praying){
    rect(g,x+Math.round(Math.sin(phase)*3),yy-15,1,2,'#e7cb80');
  }
  if(p.task?.cargo){
    const c=p.task.cargo;
    const color=c.key==='пища'?'#ddbe6e':c.weapon?'#d0d2be':'#ae8050';
    rect(g,x+3,yy-7,5,4,color);rect(g,x+3,yy-5,5,1,'#624b37');
  }
  if(p.special?.startsWith('bear')){rect(g,x-3,yy-12,2,2,'#865d3a');rect(g,x+1,yy-12,2,2,'#865d3a')}
  if(activity==='Общается'&&Math.sin(t*2+idx)>.2){rect(g,x-3,yy-16,6,3,'#d3c69d');rect(g,x-2,yy-13,2,1,'#d3c69d');for(const dx of [-2,0,2])rect(g,x+dx,yy-15,1,1,'#705b48')}
  if(working&&/куёт|рубит|строит/i.test(activity)&&motion>.2){
    rect(g,x-6,yy-6,1,2,'#ecc574');rect(g,x-9,yy-9,1,1,'#e6a649');
  }
  if(sneak)rect(g,x+3,y,2,1,'#bba976');
}
function drawBuilding(g,b,cache,t,i) {
  const x=X(b.x),y=Y(b.y),type=b.type||'Изба';
  oval(g,x+3,y, type==='Костёр'?7:18,type==='Костёр'?3:5,'#68794c');
  if(/Капище|капище|Академия/.test(type))shrine(g,x,y,type!=='Капище');
  else if(type==='Костёр')bonfire(g,x,y,t);
  else if(/башня|башн|Башня/i.test(type))tower(g,x,y);
  else if(/частокол|укреплен/i.test(type)) {fence(g,x-13,y+2,x+13,y-6);fence(g,x-13,y+1,x-17,y-4);}
  else if(/поле|нива/i.test(type))plot(g,x,y,noise(i+87));
  else{
    const key=type+(i%4);
    if(!cache.has(key))cache.set(key,logHouse(type,i%4));
    g.drawImage(cache.get(key),x-35,y-58);
    if(i%3!==1) {
      for(let j=0;j<4;j++){
        const age=(t*.38+j/4+i*.31)%1;
        g.globalAlpha=(1-age)*.35;
        rect(g,x+10+age*8+Math.sin(age*8)*1.7,y-49-age*13,2+age*3,2,'#d2cbb1');
      }g.globalAlpha=1;
    }
  }
}
function fieldOfBattle(w) {
  const c=surface(W,H),g=c.getContext('2d'),r=noise(w.seed+983);
  g.fillStyle='#85905c';g.fillRect(0,0,W,H);
  for(let i=0;i<2800;i++){
    const x=r()*W,y=r()*H;
    oval(g,x,y,2+Math.floor(r()*7),1,i%3?'#89945e':'#758652');
    if(i%4===0)rect(g,x,y-1,1,2,'#a5a874');
  }
  for(let i=0;i<90;i++){
    const x=r()*W,y=r()*30,sp=treeSprite(i%3?'spruce':'birch',i%8);
    g.drawImage(sp,x-24,y-40);
  }
  for(let i=0;i<42;i++)rock(g,r()*W,30+r()*(H-42),2+Math.floor(r()*4));
  return c;
}
export function mountMap(canvas,getWorld,onPick) {
  const g=canvas.getContext('2d',{alpha:false});
  let frame=0,previous=-1,terrain,signature='',bground,backgroundSeed,token=0;
  let zoom=1,cx=W*.49,cy=H*.48,scale=1,left=0,top=0,points=[],gestures=new Map(),drag=false,lastTap=0;
  const saplings=['birch','oak','spruce'].map((type,i)=>treeSprite(type,i));
  let prevTime=null,clock=0,lastBattle=false,tracked=new Map();
  const battleMode=w=>Boolean(w.battle&&Array.isArray(w.battle.units));
  function camera(width,height,battle){
    const overview=Math.max(width/W,height/H);
    scale=(battle?Math.min(width/W,height/H):overview)*zoom;
    const halfX=width/(2*scale),halfY=height/(2*scale);
    cx=clamp(cx,Math.min(halfX,W/2),Math.max(W-halfX,W/2));
    cy=clamp(cy,Math.min(halfY,H/2),Math.max(H-halfY,H/2));
    left=Math.round(width/2-cx*scale);top=Math.round(height/2-cy*scale);
  }
  function draw(stamp) {
    frame=requestAnimationFrame(draw);
    // The artwork is animated at 24 fps, with a separate simulation clock.
    if(stamp-previous<(getWorld()?.settings.quality==='low'?63:40)||!canvas.isConnected)return;
    previous=stamp;
    const w=getWorld();
    if(!w)return;
    const bounds=canvas.getBoundingClientRect();
    if(bounds.width<1||bounds.height<1)return;
    const dpr=Math.min(w.settings.quality==='low'?1:2,window.devicePixelRatio||1),width=Math.round(bounds.width*dpr),height=Math.round(bounds.height*dpr);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const battle=battleMode(w);
    if(lastBattle!==battle){zoom=1;cx=W*.5;cy=H*.48;lastBattle=battle;}
    camera(width,height,battle);
    g.setTransform(1,0,0,1,0,0);g.fillStyle='#495e42';g.fillRect(0,0,width,height);
    g.setTransform(scale,0,0,scale,left,top);g.imageSmoothingEnabled=false;
    const time=Number(w.time)||0;
    if(prevTime===null)clock=time;
    if(w.speed!==0)clock+=(time>prevTime?Math.min(.15,time-prevTime):.04);
    prevTime=time;
    const t=clock;
    const actors=[];points=[];
    if(battle){
      if(!bground||backgroundSeed!==w.seed){bground=fieldOfBattle(w);backgroundSeed=w.seed;}
      g.drawImage(bground,0,0);
      for(const [i,p] of w.battle.units.entries()){
        const x=X(p.x),y=Y(p.y);
        if(p.fled&&(p.x<2||p.x>98))continue;
        actors.push({x,y,draw:()=>{
          g.save();g.translate(x,y);if(!p.side)g.scale(-1,1);g.scale(1.65,1.65);
          villager(g,0,0,p,t,i,p.side===1,true,w.battle.speed===0);g.restore();
          if(p.hit>.3&&p.hp>0){
            const spread=1+Math.round((1-p.hit)*4);
            for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]])
              rect(g,x+a*spread,y-7+b*spread,2,1,'#f8dfa1');
          }
          if(p.range>=25&&p.cool>p.delay*.52&&p.hp>0){
            const targets=w.battle.units.filter(q=>q.side!==p.side&&q.hp>0&&!q.fled);
            let target,dist=Infinity;
            for(const q of targets){const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<dist){dist=d;target=q;}}
            if(target&&dist<=p.range+1){
              const f=clamp((p.delay-p.cool)/(p.delay*.48),0,1),tx=X(target.x),ty=Y(target.y)-6;
              const ax=x+(tx-x)*f,ay=y-7+(ty-y+7)*f-6*Math.sin(f*Math.PI);
              stroke(g,ax,ay,ax-Math.sign(tx-x)*4,ay,'#e7cf91');
            }
          }
          if(p.hp>0){
            const max=p.maxHp||p.maxHP||p.max||100;
            rect(g,x-9,y-22,18,3,'#464b3a');rect(g,x-9,y-22,clamp(p.hp/max,0,1)*18,2,p.side===1?'#d28464':'#a9c27e');if(p.buff)rect(g,x-2,y-26,4,2,'#f8d47c');
          }
        }});
      }
    }else{
      const key=w.seed+'|'+(w.buildings||[]).map(b=>b.id+','+b.x+','+b.y+','+b.type).join('|');
      if(key!==signature){terrain=landscape(w);signature=key;}
      g.drawImage(terrain.ground,0,0);
      for(const [x,y,a] of terrain.ripples){
        const light=.18+.18*Math.sin(t*1.7+a);
        g.globalAlpha=light;rect(g,x+Math.sin(t*.9+a)*2,y,5,1,'#d1d9b6');
      }g.globalAlpha=1;
      const land=w.land;
      if(land){
        for(const f of land.fields){
          const x=X(f.x),y=Y(f.y),color=['#775b40','#9c8653','#81974e','#dfbc65'][f.stage];
          poly(g,[[x-7,y],[x,y-4],[x+7,y],[x,y+4]],color);
          if(f.stage>0)for(let i=-4;i<=4;i+=2)rect(g,x+i,y-2,1,2+f.stage,color=== '#dfbc65'?'#f1d58d':'#b5b06e');
        }
        for(const [i,tree] of land.trees.entries()){
          const x=X(tree.x),y=Y(tree.y);
          actors.push({x,y,draw:()=>{if(tree.cutUntil>time){rect(g,x-3,y-4,6,4,'#765735');rect(g,x-2,y-4,4,1,'#c7a479')}
          else g.drawImage(saplings[i%3],x-12,y-29,25,31)}});
        }
        const store=land.store;
        actors.push({x:X(store.x),y:Y(store.y),draw:()=>{const x=X(store.x),y=Y(store.y);rect(g,x-9,y-11,18,12,'#695039');rect(g,x-10,y-13,20,3,'#af8960');for(let i=-8;i<=6;i+=4)rect(g,x+i,y-9,2,8,'#a47b4b')}});
        if(land.site){
          const s=land.site,x=X(s.x),y=Y(s.y);
          actors.push({x,y,draw:()=>{rect(g,x-14,y-4,28,7,'#8c6f4e');for(let i=-12;i<=12;i+=8)rect(g,x+i,y-8-14*s.progress,2,9+14*s.progress,'#d6ac70');rect(g,x-12,y-5-11*s.progress,25,3,'#b88a5b')}});
        }
      }
      const clipL=-left/scale-24,clipR=(width-left)/scale+24,clipT=-top/scale,clipB=(height-top)/scale+60;
      for(const tr of terrain.trees){
        if(tr.x<clipL||tr.x>clipR||tr.y<clipT||tr.y>clipB)continue;
        actors.push({...tr,draw:()=>g.drawImage(tr.sprite,Math.round(tr.x)-tr.dx,Math.round(tr.y)-tr.dy)});
      }
      for(const [i,b] of (w.buildings||[]).entries()){
        const x=X(b.x),y=Y(b.y);
        actors.push({x,y,draw:()=>{if(b.damage){rect(g,x-9,y-4,18,6,'#483b31');stroke(g,x-9,y-3,x+6,y-12,'#886342',3);stroke(g,x+9,y-3,x-2,y-8,'#a37a4c',3)}else if(b.type==='Памятник'){rect(g,x-6,y-3,12,4,'#8e8270');rect(g,x-4,y-17,8,14,'#bbaa8b');rect(g,x-2,y-14,4,6,'#eed590')}else drawBuilding(g,b,terrain.house,t,i)},pick:['building',b.id,x,y,b.type==='Костёр'?8:15,b.type==='Костёр'?10:30]});
      }
      token++;
      for(const [i,p] of (w.people||[]).entries()){
        const tx=X(p.x),ty=Y(p.y);
        if(!Number.isFinite(tx+ty))continue;
        let pos=tracked.get(p.id);
        if(!pos){pos={x:tx,y:ty};tracked.set(p.id,pos);}
        const smoothing=w.speed===0?1:.22;
        pos.x+=(tx-pos.x)*smoothing;pos.y+=(ty-pos.y)*smoothing;pos.token=token;
        const x=Math.round(pos.x),y=Math.round(pos.y);
        actors.push({x,y,draw:()=>villager(g,x,y,p,t,i,false,false,w.speed===0),pick:['person',p.id,x,y,4,12]});
      }
      for(const [id,pos] of tracked)if(pos.token!==token)tracked.delete(id);
    }
    actors.sort((a,b)=>a.y-b.y);
    for(const a of actors){a.draw();if(a.pick)points.push(a.pick);}
    const progress=(time%60)/60,night=Math.max(0,Math.cos((progress-.78)*Math.PI*2));
    if(night>0){
      g.globalAlpha=night*.39;rect(g,0,0,W,H,'#172c49');g.globalAlpha=1;
      if(!battle)for(const b of w.buildings||[])if(b.type==='Изба'&&!b.damage&&night>.45){rect(g,X(b.x)+3,Y(b.y)-14,2,2,'#e6b76c')}else if(b.type==='Костёр'){
        const x=X(b.x),y=Y(b.y);
        const glow=g.createRadialGradient(x,y,1,x,y,17);
        glow.addColorStop(0,'rgba(255,176,71,.33)');glow.addColorStop(1,'rgba(255,176,71,0)');
        g.fillStyle=glow;g.fillRect(x-17,y-17,34,34);bonfire(g,x,y,t);
      }
    }
    if(!battle){
      const season=Math.floor(time/720)%4;
      if(season===1||season===3){g.globalAlpha=.075;rect(g,0,0,W,H,season===3?'#e2edf1':'#d7a258');g.globalAlpha=1}
      if(!w.settings.short&&w.settings.quality!=='low'){
        const storm=Math.floor(time/85)%7===4;
        for(let i=0;i<(storm||season===3?38:8);i++){
          const x=(i*73+t*(storm?34:9))%W,y=(i*31+t*(storm?82:12))%H;
          if(storm)stroke(g,x,y,x-3,y+5,'#8eabac');
          else rect(g,x,y,2,1,season===3?'#d4e4df':season===2?'#d4a14f':'#b1aa65');
        }
      }
      if(w.raidIntel){const x=X(84),y=Y(52);villager(g,x,y,{hp:100,kind:'ящер',action:'Осматривает дорогу'},t,1,true);rect(g,x-2,y-18,4,2,'#ed9574')}
    }
    const effects=battle?(w.battle.fx||[]).slice(-10):(w.signals||[]).filter(s=>Date.now()-(s.real||0)<2600).slice(-4);
    g.font='bold 8px system-ui';g.textAlign='center';
    for(const fx of effects){
      const life=battle?w.battle.elapsed-fx.at:(Date.now()-fx.real)/2300;
      const x=X(fx.x),y=Y(fx.y)-17-life*9;
      g.lineWidth=2;g.strokeStyle='#283229';g.strokeText(fx.text,x,y);
      g.fillStyle=fx.kind==='crit'?'#ffd18a':fx.kind==='block'?'#b8dcef':'#f3e1ad';g.fillText(fx.text,x,y);
    }
    const divine=w.divineFx,age=(Date.now()-(divine?.at||0))/1500;
    if(divine&&age>=0&&age<1){
      const {god}=divine,x=X(divine.x),y=Y(divine.y);
      const tone=({'Перун':'#e1f1ff','Чернобог':'#b885ce','Мокошь':'#91edac','Велес':'#f6d16b','Даждьбог':'#ffdb7a','Сварог':'#ff9f53','Род':'#f6c296','Стрибог':'#b7dfd3','Ярило':'#ffcf6d'})[god];
      if(god==='Перун'||god==='Чернобог'){g.globalAlpha=.27*(1-age);rect(g,0,0,W,H,'#191b3f');g.globalAlpha=1}
      g.globalAlpha=1-age;
      if(god==='Перун')for(let i=0;i<(divine.legend?3:1);i++){
        const dx=i*18;stroke(g,x-24+dx,0,x-9+dx,y*.51,tone,2);stroke(g,x-9+dx,y*.51,x+10+dx,y*.65,tone,2);stroke(g,x+10+dx,y*.65,x+dx,y,tone,2);
      }
      if(!w.settings.short)for(let i=0;i<(w.settings.quality==='low'?8:22);i++){
        const r=10+age*48;rect(g,x+Math.cos(i*2.4)*r,y+Math.sin(i*2.4)*r*.46,2,2,tone);
      }
      if(god==='Мокошь'||god==='Ярило'||god==='Сварог'){
        const allies=battle?w.battle.units.filter(u=>!u.side&&u.hp>0):w.people.slice(0,16);
        for(const u of allies){g.strokeStyle=tone;g.beginPath();g.ellipse(X(u.x),Y(u.y)-2,9,4,0,0,Math.PI*2);g.stroke()}
      }
      g.globalAlpha=1;
    }
  }
  function location(e){const b=canvas.getBoundingClientRect();return {x:(e.clientX-b.left)*canvas.width/b.width,y:(e.clientY-b.top)*canvas.height/b.height};}
  function setZoom(f,p) {
    const old=zoom;zoom=f===0?1:clamp(zoom*f,1,3.5);
    if(!f){cx=W*.49;cy=H*.48;return;}
    if(p){cx+=(p.x-canvas.width/2)*(1-old/zoom)/scale;cy+=(p.y-canvas.height/2)*(1-old/zoom)/scale;}
  }
  function down(e){const p=location(e);if(!gestures.size)drag=false;gestures.set(e.pointerId,{...p,start:p});canvas.setPointerCapture(e.pointerId);if(gestures.size>1)drag=true;}
  function move(e){
    const prev=gestures.get(e.pointerId);if(!prev)return;
    const cur=location(e);
    const other=[...gestures].find(([id])=>id!==e.pointerId)?.[1];
    if(other){
      const a=Math.hypot(prev.x-other.x,prev.y-other.y),b=Math.hypot(cur.x-other.x,cur.y-other.y);
      if(a>3)setZoom(b/a,{x:(cur.x+other.x)/2,y:(cur.y+other.y)/2});
    }else{
      if(Math.hypot(cur.x-prev.start.x,cur.y-prev.start.y)>6)drag=true;
      if(drag){cx-=(cur.x-prev.x)/scale;cy-=(cur.y-prev.y)/scale;}
    }
    gestures.set(e.pointerId,{...cur,start:prev.start});
  }
  function up(e){
    if(!gestures.has(e.pointerId))return;
    gestures.delete(e.pointerId);
    if(!drag&&e.type!=='pointercancel'){
      const p=location(e),x=(p.x-left)/scale,y=(p.y-top)/scale;
      if(getWorld()?.aiming&&battleMode(getWorld())){onPick?.('ground',{x:(x-8)/4.96,y:(y-8)/3.28});return}
      const picked=[...points].reverse().find(([, ,ax,ay,rx,h])=>Math.abs(x-ax)<rx+2&&y>=ay-h-2&&y<=ay+3);
      if(picked)onPick?.(picked[0],picked[1]);else if(performance.now()-lastTap<320)setZoom(zoom>2?0:1.7,p);
      lastTap=performance.now();
    }
  }
  const wheel=e=>{e.preventDefault();setZoom(e.deltaY<0?1.16:1/1.16,location(e));};
  const external=e=>setZoom(Number(e.detail));
  canvas.style.touchAction='none';
  const listeners=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['wheel',wheel],['mapzoom',external]];
  for(const [name,fn] of listeners)canvas.addEventListener(name,fn,{passive:false});
  frame=requestAnimationFrame(draw);
  return ()=>{cancelAnimationFrame(frame);for(const [name,fn] of listeners)canvas.removeEventListener(name,fn);};
}
