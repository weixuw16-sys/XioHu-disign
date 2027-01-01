'use strict';
const db=Object.fromEntries(models.map(m=>[m.id,m])),copy=x=>JSON.parse(JSON.stringify(x)),rgb=x=>[(x>>16)/255,((x>>8)&255)/255,(x&255)/255],rad=Math.PI/180;
const {sin,cos,abs,PI,round,floor,max,min}=Math,clamp=(n,l,h)=>min(h,max(l,n)),mod=(a,n)=>((a%n)+n)%n;
const SEAS=['春','夏','秋','冬'],FEST=['花瓣野餐会','流萤之夜','金穗丰收宴','雪灯会'],names=['蜜萝卜','泡泡番茄','奶油玉米','绵绵南瓜','星莓','雪绒花','银鳞鱼','莓果布丁','田园浓汤'],prices=[12,26,34,53,32,40,24,75,99],costs=[4,9,12,17,13,15],days=[1,2,2,3,2,2],cSeason=[0,1,2,2,0,3];
const palette=[0x52c9f6,0xff86a5,0xffbc36,0xb496f3,0x5cdcb2,0xff774a,0x69a1fb,0xf9efbd,0x508c70,0xcd6851,0xf6d447,0xfefaf2,0x3b4a63,0x975f43];
const season=d=>floor((d-1)/7)%4;
const types=['爱冒险','小花匠','美食家','爱做梦','爱撒娇','好奇心'],friends=['沫沫','桃桃','布丁','芋圆','青柚','可可','奶昔','棉棉','蓝莓','团团'];
const hats=['','bud','hat','bow','ears','crown','beret'],eyes=['','specs','shades'],collars=['','scarf','tie'],houses=['mushroom','home','bakery','tent'],furn=['table','bench','chair','hammock','crate','barrel','flowers','lamp','bush','daisy','caps','fire'];
const inside=(x,z)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=-16&&x<16&&z>=-16&&z<16;
const idx=(x,z)=>(z+16)*32+x+16,at=(s,x,z)=>inside(x,z)?s.land[idx(x,z)]:0,ripe=o=>o.c>=0&&o.age>=days[o.c];
const homeOf=(s,n)=>s.items.find(o=>o.owner===n),byId=(s,n)=>s.items.find(o=>o.uid===n),color=n=>Number.isInteger(n)&&n>0&&n<=16777215;
const dims={home:[3,3,.78],bakery:[3,3,.78],mill:[2,2,.84],market:[2,2,.75],well:[2,2,.91],pond:[3,2,.75],wish:[2,2,.87],mushroom:[2,2,.86],tent:[2,2,.89],apple:[2,2,.81],oak:[2,2,.79],cherry:[2,2,.79],fountain:[2,2,.72],arch:[2,1,.8],bridge:[2,3,1],pine:[1,1,.69],bench:[2,1,1],flags:[2,1,.93],blanket:[2,2,.96],table:[1,1,.72],umbrella:[2,2,.88],hammock:[2,1,.92],deck:[1,1,1],soil:[1,1,1],fence:[1,1,1],rail:[1,1,1]};
function size(o){let [w,h,s]=dims[o.k]||[1,1,.86];return o.r%2?[h,w,s]:[w,h,s]}
function center(o){let [w,h]=size(o);return [o.x+w/2,o.z+h/2]}
function covers(o,x,z){let [w,h]=size(o);return x>=o.x&&x<o.x+w&&z>=o.z&&z<o.z+h}
function occupied(s,x,z,skip=-1){return s.items.find(q=>q.uid!==skip&&covers(q,x,z))}
function canFit(s,o,skip=-1){
 if(!o||typeof o.k!=='string'||!Object.hasOwn(db,o.k)||!(db[o.k].cat>0||o.k==='soil')||!inside(o.x,o.z)||!int(o.r,0,3)||!int(o.tint,0,16777215))return '请选择岛内的格子';
 if(!int(o.owner,-1,s.pets.length-1)||o.owner>=0&&!houses.includes(o.k))return '请选择小屋和屋主';
 if(o.owner>=0&&s.items.some(q=>q.owner===o.owner&&q.uid!==skip))return '它已经有家了，点小屋可以搬家';
 let [w,h]=size(o);
 for(let x=o.x;x<o.x+w;x++)for(let z=o.z;z<o.z+h;z++){
  if(!inside(x,z))return '这里超出了岛屿边界';
  if(!at(s,x,z)&&o.k!=='bridge')return '先在海面填出足够的陆地';
  if(occupied(s,x,z,skip))return '这片位置已有物品'
 }
 return ''
}
const int=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h;
function must(v,n='操作无效'){if(!v)throw Error(n)}
function cleanName(n){must(typeof n==='string'&&n.trim().length>0&&n.trim().length<=10&&!/[<>\x00-\x1f]/.test(n),'名字需要 1 到 10 个字');return n.trim()}
// First shared memory of each activity stays with this resident across days.
const memoryKinds=['pet','kiss','tickle','spin','cuddle','duet','echo','pop'];
const signature=['spin','pop','tickle','echo','cuddle','kiss'];
const memoryTitles=['掌心暖暖','啵一个','笑到打滚','旋转跳跃','抱紧一点','最佳拍档','合拍小调','泡泡猎手'];
function remember(p,kind,day){
 const k=memoryKinds.indexOf(kind);
 if(k<0||p.stamps?.[k])return '';
 p.stamps??=Array(memoryKinds.length).fill(0);p.stamps[k]=day;
 if(p.stamps.every(Boolean)){p.garland=true;return ' · 集齐啦，获得星花冠！'}
 return ' · 新贴纸「'+memoryTitles[k]+'」'
}
const petLines=[
 ['掌心里有一座小山，我爬到顶啦！','趴一会儿，出发前抱紧我。'],
 ['你的手心有花香！','再轻一点，芽芽刚睡着。'],
 ['唔，闻起来像刚烤好的面包。','你的手比布丁还要软！'],
 ['刚才梦见你在给月亮梳头。','再摸一下，梦就接上了。'],
 ['再摸摸我，好舒服呀！','把另一边也摸一摸嘛。'],
 ['咦，你的指纹像小小的迷宫！','这次我猜是左手！']
];
function pet(i,name,trait=0,body=palette[i%6]){
 return {name,trait,body,hat:i%2?3:1,face:0,neck:i%2?2:1,dye:palette[(i+4)%6],wall:palette[(i+4)%6],bed:palette[i%6],furn:i%3,rug:0,food:64,joy:72,love:0,age:0,x:i%2?1:-2,z:i<2?0:2,marks:[],talk:-1,friend:-1}
}
function piece(k,x,z,r=0,owner=-1,tint=0){return {k,x,z,r,owner,tint,c:-1,age:0,wet:false}}
function fresh(){
 const s={format:3,day:1,rev:0,next:1,land:Array(1024).fill(0),items:[],pets:[pet(0,'沫沫',0),pet(1,'桃桃',1)],seeds:[12,6,4,4,4,3],bag:[2,2,1,0,1,0,0,0,0],gold:100,logs:['两只小团子在海边等你。先给它们找块地，盖自己的小家吧。'],players:['小芽','小麦'],moves:[[-3,1],[2,1]],work:[0,0],clock:newClock(Date.now()),bonus:false,harvest:0,festival:false,dew:false,story:false,pair:false};
 for(let z=-4;z<=3;z++)for(let x=-4;x<=3;x++){
  if((z===-4&&(x===-4||x>1))||(z===3&&(x< -2||x===3))||(x===3&&z===-3))continue;
  s.land[idx(x,z)]=z===-1?2:1
 }
 function add(o){o.uid=s.next++;s.items.push(o);return o}
 add(piece('apple',-4,-3));add(piece('well',1,-3));add(piece('daisy',-4,1));add(piece('flowers',2,2));
 for(let j=0;j<6;j++){let o=add(piece('soil',j%3-2,1+floor(j/3)));if(j<3){o.c=[0,1,2][j];o.age=[1,1,0][j];o.wet=j===1}}
 return s
}
function check(s){
 try{
 must(s.format===3&&int(s.rev,0,1e8)&&int(s.day,1,1e7)&&int(s.gold,0,1e10)&&int(s.next,1,1e8)&&int(s.harvest,0,1e9));
 const arr=(a,n,fn)=>Array.isArray(a)&&a.length===n&&a.every(fn);
 must(arr(s.land,1024,n=>int(n,0,7))&&s.land.some(Boolean));
 must(arr(s.bag,9,n=>int(n,0,1e8))&&arr(s.seeds,6,n=>int(n,0,1e8))&&arr(s.work,2,n=>int(n,0,1e8))&&arr(s.players,2,cleanName)&&arr(s.moves,2,a=>Array.isArray(a)&&inside(...a)));
 must(Array.isArray(s.logs)&&s.logs.length<=32&&s.logs.every(x=>typeof x==='string'&&x.length<=180));
 must(['bonus','festival','dew','pair','story'].every(k=>typeof s[k]==='boolean'));checkClock(s);
 must(Array.isArray(s.pets)&&int(s.pets.length,1,10));checkFriends(s);
 for(let p of s.pets){
  must((p.stamps==null||arr(p.stamps,8,v=>int(v,0,s.day)))&&(p.garland==null||typeof p.garland==='boolean'&&(!p.garland||p.stamps?.every(Boolean))));
  must((p.napUntil==null||int(p.napUntil,0,1e14))&&(p.visitSeed==null||int(p.visitSeed,0,4294967295))&&cleanName(p.name)&&inside(p.x,p.z)&&int(p.trait,0,5)&&[p.body,p.wall,p.dye,p.bed].every(color)&&int(p.hat,0,6)&&int(p.face,0,2)&&int(p.neck,0,2)&&int(p.furn,0,furn.length-1)&&int(p.rug,0,2));
  must(int(p.food,0,100)&&int(p.joy,0,100)&&int(p.love,0,1e8)&&int(p.age,0,1e7)&&Array.isArray(p.marks)&&p.marks.length<128&&p.marks.every(n=>typeof n==='string')&&int(p.friend,-1,s.pets.length-1)&&int(p.talk,-1,1))
 }
 let test={...s,items:[]};must(Array.isArray(s.items)&&s.items.length<=450);
 for(let o of s.items){
  must(int(o.uid,1,s.next-1)&&!byId(test,o.uid)&&!canFit(test,o)&&int(o.c,-1,5)&&int(o.age,0,3)&&typeof o.wet==='boolean'&&(o.started===undefined||int(o.started,0,1e14)));test.items.push(o)
 }
 return true
 }catch{return false}
}
const dialogue=[
 ['海浪把一颗星星推到岸上了！','去找找看','在这里等它','真的亮晶晶的！分你一半。','我把它画在沙滩上了，明天再来看吧。'],
 ['我种的花睡着了，怎么办呀？','一起唱首歌','给花盖叶子','唱到第三句，它竟然开了一朵！','它现在一定在做绿色的梦。'],
 ['如果晚餐能变出两道菜……','烤玉米','莓果布丁','嘿，我会把最甜的一粒留给你。','要用两把小勺子一起挖！'],
 ['昨晚我梦见自己变成一片云。','带我飞一圈','下场小雨吧','好啊，先来学学怎样变得轻飘飘。','田里的小芽都朝我挥手了！'],
 ['你出门的时候，会想起我吗？','当然会呀','一起去吧','我也有偷偷想你。','好！我只带一片小叶子。'],
 ['你觉得海的另一头是什么？','另一座岛','明天的太阳','那边也一定有人在等朋友。','我想和你一起等天亮。']
];
const chats=[
 dialogue,[
 ['我发现一枚带洞的小贝壳。','做风铃','做项链','叮铃！这样你回来时，我在屋里就听得见了。','戴好啦。轮到我帮你挑一个。'],
 ['细雨过后，花坛里来了只蜗牛。','给它撑伞','陪它散步','我摘一片小叶子，大小刚好。','绕了两朵花就天黑了。它走得真认真呀。'],
 ['我学会了捏饭团，要哪一种？','圆圆的','三角形','哎，怎么长得像我呀？','这里塞进了一颗甜玉米，快找找。'],
 ['梦里那艘船今晚又靠岸了。','一起上船','送它一盏灯','走吧，我在船头给你留了位置。','看，它变成天上最亮的那颗星了。'],
 ['要是我躲在草丛里，你怎么找我？','听笑声','拿点心','嘿嘿……糟了，我藏不住笑。','只要闻到香味，我就自己跳出来啦。'],
 ['海水为什么是咸咸的？','一起查书','猜个故事','我翻页，你来念，好不好？','我猜是月亮掉了一勺盐。该你讲啦！']
 ],[
 ['来跟我一起画藏宝图吧。','画上小屋','画上海岸','宝藏就在门口！是你上次来看我的脚印。','退潮时一起去，记得带小桶。'],
 ['有颗种子迟迟不发芽。','给它时间','讲个笑话','我每天来看一眼，长出来就叫你。','土好像动了一下，它也在笑吗？'],
 ['我想开一天小食堂。','我来招待','我来做饭','第一个客人到啦！两碗热汤马上好。','那我来尝味道。再来一勺，就一勺。'],
 ['如果能把一种声音装进枕头……','海浪','你的晚安','呼啦，呼啦，我的床变成小船了。','那我每天都能听到两声晚安了。'],
 ['今天可以一起看落日吗？','靠我坐','去叫大家','我靠一小会儿，就一小会儿。','我来铺毯子，把中间最暖的地方留给你。'],
 ['我发现我的影子变长了！','和它赛跑','摆个姿势','我们同时冲线了！再比一次吧。','看，地上有一只长耳兔。']
 ]
];
const conversation=p=>chats[p.age%chats.length][p.trait];
const wishActions=['pet','bath','feed','talk','play','dress'];
const wishLines=['能轻轻摸摸我的头吗？','我想洗个泡泡澡！','想和你一起吃点东西。','今天有件事想和你商量。','陪我玩一局接球吧！','帮我挑一身今天的装扮吧。'];
const wishIndex=p=>(p.trait+p.age)%wishActions.length;
function note(s,msg){s.logs.unshift(msg);s.logs.length=min(32,s.logs.length)}
function dayEnd(s,n){
 delete s.meeting;s.day+=n;
 s.pets.forEach((p,i)=>{
  let house=homeOf(s,i);
  p.age+=n;if(house)p.love+=2*min(n,max(0,floor((p.food-26)/19)));
  p.food=max(0,p.food-19*n);p.joy=clamp(p.joy+(house?5:-8)*n,0,100);
  p.marks=[];p.talk=-1;p.friend=-1;delete p.visitSeed;delete p.napUntil
 });
 s.seeds[0]+=4*n;s.work=[0,0];s.bonus=s.dew=s.festival=s.story=s.pair=false
}
function apply(s,a,who,paired){
 must(a&&typeof a.op==='string'&&int(who,0,1));must(a.day===s.day,'已进入新的一天，请再试一次');
 let p=int(a.i,0,s.pets.length-1)?s.pets[a.i]:null,o=byId(s,a.uid),j=a.j,msg='',effect='',work=false,structure=false,changed=true;
 const mark=(key,n)=>{if(!p.marks.includes(key)){p.marks.push(key);p.love+=n;work=true;return true}return false};
 switch(a.op){
 case 'move':must(at(s,a.x,a.z),'这里还是海面');s.moves[who]=[a.x,a.z];break;
 case 'name':s.players[who]=cleanName(a.name);msg='欢迎 '+s.players[who];break;
 case 'adopt':must(s.pets.length<10,'岛上最多住十只团子');must(int(a.trait,0,5)&&color(a.body));
  must(int(a.hat,0,6)&&int(a.face,0,2)&&int(a.neck,0,2)&&color(a.dye));
  let little=pet(s.pets.length,cleanName(a.name),a.trait,a.body);
  Object.assign(little,{hat:a.hat,face:a.face,neck:a.neck,dye:a.dye});
  s.pets.push(little);msg=little.name+' 破壳了，快给它盖个家吧！';work=true;break;
 case 'dress':
  must(p&&int(a.hat,0,6)&&int(a.face,0,2)&&int(a.neck,0,2)&&color(a.body)&&color(a.dye));
  if(a.garland===false)p.garland=false;
  Object.assign(p,{name:cleanName(a.name),hat:a.hat,face:a.face,neck:a.neck,body:a.body,dye:a.dye});mark('dress',2);msg=p.name+' 换好衣服了！';effect='heart';break;
 case 'decor':
  must(p&&homeOf(s,a.i)&&color(a.wall)&&color(a.bed)&&int(a.furn,0,furn.length-1)&&int(a.rug,0,2));
  Object.assign(p,{wall:a.wall,bed:a.bed,furn:a.furn,rug:a.rug});mark('decor',2);msg=p.name+' 的小家布置好了';break;
 case 'together':[msg,work]=goTogether(s,a.i,j);{
  const first=remember(p,'duet',s.day),second=remember(s.pets[j],'duet',s.day);
  if(first||second)msg+=first||second
 }break;
 case 'garland':must(p?.stamps?.every(Boolean));p.garland=!p.garland;msg=p.garland?'戴好星花冠啦！':'收好星花冠啦。';break;
 case 'spot':must(p&&at(s,a.x,a.z),'请选陆地');p.x=a.x;p.z=a.z;delete s.meeting;msg=p.name+' 会在这里玩';break;
 case 'care':
  must(p);effect='heart';
  if(a.kind!=='nap'&&p.marks.includes('nap')){p.marks=p.marks.filter(x=>x!=='nap');delete p.napUntil}
  if(a.kind==='feed'){
   must(int(j,0,8)&&s.bag[j]>0,'背包里没有这种食物');must(p.food<100,'已经吃饱了，留到明天吧');
   s.bag[j]--;let fav=j===p.trait||j===7;p.food=min(100,p.food+(j>6?48:27));p.joy=min(100,p.joy+(fav?20:7));p.love+=fav?6:3;work=true;
   msg=fav?'哇！是我最爱的'+names[j]+'，分你一口！':'咕噜，肚子暖暖的。'
  }else if(a.kind==='pet'){p.joy=min(100,p.joy+8);let fresh=mark('pet'+who,3);msg=petLines[p.trait][fresh?0:1]+(fresh?' 亲密 +3':'')}
  else if(['kiss','spin','tickle','cuddle','echo','pop'].includes(a.kind)){
   let k=a.kind,extra=k===signature[p.trait],n=(k==='echo'||k==='pop'?4:2)+(extra?1:0);
   const words={
    kiss:['啵！还给你一颗小爱心。','我的脸颊热乎乎的。'],
    spin:['落地成功！看我转得快不快？','哎呀，小星星也跟着转起来了！'],
    tickle:['哈哈哈！肚皮好痒呀。','嘘……噗哈哈，忍不住啦！'],
    cuddle:['让我再靠一会儿，好吗？','听到了，扑通、扑通，是你的心跳！'],
    echo:['这首歌只有我们会唱！','下次换你唱第一句吧。'],
    pop:['五颗泡泡全接住啦！','最后那颗里面藏着一片彩虹。']
   };
   const first=mark(k+who,n);
   p.joy=min(100,p.joy+(extra?14:8));
   msg=(extra&&first?'最喜欢啦！':words[k][first?0:1])+(first?' 亲密 +'+n:'')
  }
  else if(a.kind==='bath'){p.joy=min(100,p.joy+10);mark('bath',3);msg='香喷喷！泡泡飞到鼻尖上啦。';effect='water'}
  else if(a.kind==='play'){p.joy=min(100,p.joy+18);mark('play'+who,4);msg='接到啦！下次换我丢给你。'}
  else if(a.kind==='talk'){must(int(j,0,1));p.talk=j;mark('talk'+who,3);msg=conversation(p)[3+j];p.joy=min(100,p.joy+4)}
  else if(a.kind==='visit'){must(int(j,0,s.pets.length-1)&&j!==a.i&&homeOf(s,a.i),'先给它盖个家吧');p.friend=j;p.visitSeed=floor(Math.random()*4294967296);mark('visit',3);if(!s.pets[j].marks.includes('guest')){s.pets[j].love+=2;s.pets[j].marks.push('guest')}msg=s.pets[j].name+' 来串门了！'}
  else if(a.kind==='nap'){must(homeOf(s,a.i),'需要先有自己的小屋');p.joy=min(100,p.joy+10);mark('nap',2);if(!p.marks.includes('nap'))p.marks.push('nap');p.napUntil=Date.now()+120000;msg='在小床上眯两分钟。'}
  else throw Error('请选择互动');
  msg+=remember(p,a.kind,s.day);
  break;
 case 'build':{
  must(s.items.length<450||o,'岛上物件已满');if(a.uid)must(o&&o.x===a.ox&&o.z===a.oz,'物品刚被移动，请重新选择');
  let obj=o?{...o,x:a.x,z:a.z,r:a.r,tint:a.tint}:piece(a.k,a.x,a.z,a.r,a.owner,a.tint);
  let why=canFit(s,obj,o?o.uid:-1);must(!why,why);
  if(o)Object.assign(o,obj);else{obj.uid=s.next++;s.items.push(obj)}
  msg=obj.owner>=0?s.pets[obj.owner].name+' 的家安置好啦':(o?'已搬动':'已放置')+(db[obj.k].name||'菜田');work=structure=true;break
 }
 case 'remove':must(o,'这件物品已经移走');must(o.c===-1,'先收获田里的作物');s.items.splice(s.items.indexOf(o),1);msg='已收起，随时可重新搭建';structure=true;break;
 case 'unite':{
  const links=landLinks(s.land,[],true);
  must(links.length>0,'所有陆地已经连在一起了');
  links.forEach(n=>s.land[n]=1);structure=work=true;msg='补了 '+links.length+' 格草地，连通所有陆地';break
 }
 case 'land':{
  must(int(j,0,7)&&Array.isArray(a.cells)&&a.cells.length&&a.cells.length<=128);
  must(a.cells.every(n=>int(n,0,1023)));
  let links=j&&a.link===true?landLinks(s.land,a.cells):[];
  for(let n of links)s.land[n]=1;
  let used=0;for(let n of new Set(a.cells)){
   must(int(n,0,1023));if(s.land[n]===j)continue;
   let x=n%32-16,z=floor(n/32)-16;
   if(!j&&occupied(s,x,z))continue;
   s.land[n]=j;used++
  }
  must(used>0,'没有可更改的格子，请先移走物件');must(s.land.some(Boolean),'至少留下一块陆地');
  msg=(j?'铺好 ':'挖去 ')+used+' 格'+(links.length?'，自动连接 '+links.length+' 格':'');structure=work=true;break
 }
 case 'farm':{
  must(o&&o.k==='soil','请把农具拖到菜田里');
  if(a.kind==='cut'){must(ripe(o),o.c===-1?'这里还没有作物':o.wet?'还有约 '+matureIn(o)+' 分钟成熟':'记得先浇水');let n=season(s.day)===cSeason[o.c]?2:1;s.bag[o.c]+=n;msg=names[o.c]+' +'+n;o.c=-1;o.age=0;delete o.started;o.wet=weather(s,floor(Date.now()/HALF_HOUR))>=3;s.harvest+=n;effect='cut'}
  else if(a.kind==='seed'){must(o.c===-1,'这里已经种好啦');must(int(j,0,5)&&s.seeds[j]>0,'种子用完了，到集市补充');s.seeds[j]--;o.c=j;o.age=0;delete o.started;o.wet=o.wet||weather(s,floor(Date.now()/HALF_HOUR))>=3;msg='种下'+names[j]+(o.wet?'，已浇水':'，记得浇水');effect='seed'}
  else if(a.kind==='water'){must(o.c!==-1,'请先播种');must(!ripe(o),'已经成熟，拿镰刀收获吧');must(!o.wet,'这块地已经浇过了');o.wet=true;msg='浇好啦，约 '+matureIn(o)+' 分钟后成熟';effect='water'}
  else throw Error('请选择农具');
  work=true;break
 }
 case 'dew':{must(!s.dew,'今天已经用过露珠井了');let q=s.items.filter(v=>v.k==='soil'&&v.c>=0&&!v.wet&&!ripe(v)).slice(0,4);must(q.length,'暂时没有缺水的作物');q.forEach(v=>v.wet=true);s.dew=true;msg='浇灌了 '+q.length+' 块菜田';work=true;break}
 case 'pair':must(!s.pair&&s.pets.some(q=>q.marks.length),'今天先照顾团子，每天可合力一次');s.items.filter(v=>v.k==='soil'&&v.c>=0&&!ripe(v)).slice(0,3).forEach(v=>{v.wet=true;v.age++});s.pair=true;s.gold+=10;msg='团子合力！催熟最多三株，金币 +10';work=true;break;
 case 'buy':must(int(j,0,5)&&s.gold>=costs[j],'金币不足');s.gold-=costs[j];s.seeds[j]++;msg=names[j]+'种子 +1';break;
 case 'sell':must(int(j,0,8)&&s.bag[j]>0,'已经卖完了');s.bag[j]--;let gain=round(prices[j]*(s.day%7?1:1.5));s.gold+=gain;msg='金币 +'+gain;break;
 case 'cook':must(j===7||j===8);let needs=j===7?[0,4]:[1,2,3];must(needs.every(n=>s.bag[n]),'缺少食材');needs.forEach(n=>s.bag[n]--);s.bag[j]++;work=true;msg=names[j]+' +1';break;
 case 'fest':must(s.day%7===0&&!s.festival);s.festival=true;s.pets.forEach(q=>q.love+=5);s.gold+=65;msg=FEST[season(s.day)]+'，全员亲密 +5，金币 +65';break;
 case 'story':must(!s.story&&int(j,0,1));s.story=true;s.pets.forEach(q=>q.joy=min(100,q.joy+5));if(j)s.seeds[4]+=2;else s.gold+=15;msg=j?'收到两包星莓种子！':'小摊赚到了 15 金币！';break;
 default:throw Error('未知操作')
 }
 if(p&&(a.op==='care'?a.kind:a.op)===wishActions[wishIndex(p)]&&mark('wish',3)){
  s.gold+=5;msg+=' · 心愿达成，亲密 +3，金币 +5'
 }
 if(work){s.work[who]++;if(!s.bonus&&s.work.every(n=>n>=2)){s.bonus=true;s.gold+=40;s.bag[7]++;msg+=' · 双人奖励 +40 金币、布丁 +1'}}
 setGrowth(s,Date.now());s.rev++;if(msg&&a.op!=='move')note(s,'第'+s.day+'天 · '+s.players[who]+' · '+msg);
 return {msg,effect,structure,who,op:a.op,i:a.op==='adopt'?s.pets.length-1:a.i,uid:a.uid,kind:a.kind,j}
}

// Simulation uses civil dates on the host, absolute timestamps for crop progress.
const DAY=86400000,HALF_HOUR=1800000,STAGE=600000;
const localDay=(ms,zone)=>floor((ms-zone*60000)/DAY);
const pad=n=>String(n).padStart(2,'0');
const hhmm=(ms,zone)=>pad(mod(floor(ms/3600000-zone/60),24))+':'+pad(mod(floor(ms/60000)-zone,60));
function randomSeries(n){
 let v=n|0;
 return ()=>{v=(v+0x6D2B79F5)|0;let t=Math.imul(v^(v>>>15),v|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}
}
const newClock=ms=>{let zone=new Date(ms).getTimezoneOffset();return {zone,day:localDay(ms,zone),slot:floor(ms/HALF_HOUR),seed:floor(Math.random()*4294967296)}};
const weatherNames=['晴朗','花雨','微风','阵雨','飘雪'];
function weather(s,slot){
 const r=randomSeries((s.clock?.seed||0)^Math.imul(slot,1738477))();
 let d=s.day+localDay(slot*HALF_HOUR,s.clock?.zone||0)-(s.clock?.day||0);
 return r<.42?0:r<.63?1:r<.81?2:season(max(1,d))===3?4:3
}
function climate(s,ms){
 const zone=s.clock?.zone??new Date(ms).getTimezoneOffset();
 const h=mod(ms/3600000-zone/60,24),slot=floor(ms/HALF_HOUR),kind=weather(s,slot);
 const curve=n=>{let x=clamp(n,0,1);return x*x*(3-2*x)};
 let sun=curve((h-5.5)/2)*curve((19.75-h)/2.25);
 let amber=max(curve(1-abs(h-6.55)/1.25),curve(1-abs(h-18.5)/1.55));
 const label=h<5.5?'深夜':h<7.5?'清晨':h<17.5?'白天':h<19.75?'傍晚':'夜晚';
 return {kind,slot,zone,h,sun,amber,label,dark:sun<.35,wet:kind>=3,clock:hhmm(ms,zone),date:new Date(ms-zone*60000).toISOString().slice(5,10).replace('-',' 月 ')+' 日'}
}
function daylight(v,interior=false){
 const over=[0,.018,.033,.198,.079][v.kind];
 let a=v.amber,d=v.sun;
 let c=[.449+.551*d+.332*a-over*.72,.546+.454*d-.081*a-over*.42,.857+.143*d-.181*a-over*.12];
 if(interior)c=c.map((q,i)=>q*.26+[1,.941,.892][i]*.74);
 return c
}
function checkClock(s){
 const c=s.clock;
 if(c!=null)must(int(c.day,0,1000000)&&int(c.zone,-840,840)&&int(c.seed,0,4294967295)&&int(c.slot,0,50000000));
 if(s.catchDay!=null)must(int(s.catchDay,0,1e7))
}
function matureIn(o,ms=islandNow()){
 return max(0,Math.ceil(((days[o.c]-o.age)*STAGE-(o.started?max(0,ms-o.started):0))/60000))
}
function setGrowth(s,ms){
 for(let o of s.items)if(o.k==='soil'){
  if(o.c<0||!o.wet||ripe(o))delete o.started;
  else if(!o.started)o.started=ms
 }
}
function advance(s,ms){
 let changed=!s.clock;
 if(!s.clock)s.clock=newClock(ms);
 const c=s.clock,zone=new Date(ms).getTimezoneOffset(),today=localDay(ms,zone),delta=max(0,today-c.day),slot=floor(ms/HALF_HOUR);
 if('vote' in s||'fish' in s){delete s.vote;delete s.fish;changed=true}
 if(zone!==c.zone){changed=true;c.zone=zone}
 const start=min(slot,max(c.slot,slot-48*7));
 let firstWet=Infinity;
 for(let t=start;t<=slot;t++)if(weather(s,t)>=3){firstWet=t===c.slot?ms:t*HALF_HOUR;break}
 if(delta){
  dayEnd(s,delta);c.day=today;changed=true;
  note(s,'第'+s.day+'天 · 新的一天，团子们又长大了。蜜萝卜种子 +'+4*delta)
 }
 if(slot!==c.slot){c.slot=slot;changed=true}
 for(let p of s.pets)if(p.marks.includes('nap')){
  if(!p.napUntil){p.napUntil=ms+120000;changed=true}
  if(p.napUntil<=ms){p.marks=p.marks.filter(k=>k!=='nap');delete p.napUntil;changed=true}
 }
 const mill=delta&&s.items.some(o=>o.k==='mill');let n=0;
 for(let o of s.items)if(o.k==='soil'){
  if(delta&&o.c<0&&o.wet)o.wet=false;
  let waterAt=firstWet;
  if(mill&&o.c>=0&&n++<6)waterAt=min(waterAt,(today-delta+1)*DAY+zone*60000);
  if(waterAt<=ms&&!o.wet){o.wet=true;changed=true}
  if(o.c<0||!o.wet||ripe(o)){delete o.started;continue}
  if(!o.started){o.started=min(ms,waterAt);changed=true}
  const steps=clamp(floor((ms-o.started)/STAGE),0,days[o.c]-o.age);
  if(steps){o.age+=steps;o.started+=steps*STAGE;changed=true;if(ripe(o))delete o.started}
 }
 return changed
}
function hostPulse(){
 if(guest)return;
 const ms=Date.now();
 let changed=advance(S,ms),gift='';
 if(S.catchDay!==S.day&&!document.hidden){
  const found=actorsAt(S,ms).poses.findIndex(p=>p.activity==='angling'&&p.elapsed>5.7);
  if(found>=0){
   S.bag[6]++;S.catchDay=S.day;changed=true;
   gift=S.pets[found].name+'钓到一条银鳞鱼，放进了背包。';note(S,gift)
  }
 }
 if(!changed)return;
 gardenCache=null;S.rev++;sky=climate(S,ms);store();snapshot({op:'clock',msg:gift});
 if(gift&&!screen)toast(gift);
 if(screen==='outing'&&!S.meeting)screen='pet';
 if(dragged||gesture||snack){needsRefresh=true;return}
 if(!screen||['almanac','journal','bag','shop','pets','team','outing','pet'].includes(screen))renderUI()
}
let sky;
function updateClock(){
 const ms=islandNow();
 sky=climate(S,ms);
 let widget=$('timeFace'),stamp=sky.clock+'|'+sky.kind;
 if(widget&&widget.dataset.stamp!==stamp){widget.dataset.stamp=stamp;widget.innerHTML=faceTime(sky)}
 if(screen==='almanac')updateBulletin(ms)
}
function wakeIsland(){
 if(document.hidden)return;
 hostPulse();updateClock()
}

// Perimeter-only banks and one shared, gapless surface. Both rendering and navigation
// refer to the same logical 32x32 grid; coast rounding never affects a cell centre.
const neighbors=Array.from({length:1024},(_,n)=>[n-32,n+1,n+32,n-1].filter(v=>v>=0&&v<1024&&abs(n%32-v%32)<=1));
let joinLand=true,lastSurface='',terrainStats=null;
function landLinks(land,cells,all=false){
 const target=new Set(cells),result=[],joined=new Uint8Array(1024),queue=[];
 if(all){
  const start=land.findIndex(Boolean);
  if(start<0)return [];
  joined[start]=1;queue.push(start);
  land.forEach((v,n)=>{if(v)target.add(n)})
 }else land.forEach((v,n)=>{if(v){joined[n]=1;queue.push(n)}});
 if(!queue.length)return [];
 function flood(start){
  for(let k=start;k<queue.length;k++){
   let n=queue[k];target.delete(n);
   for(let j of neighbors[n])if(!joined[j]&&(land[j]||target.has(j))){joined[j]=1;queue.push(j)}
  }
 }
 flood(0);
 while(target.size){
  let search=queue.slice(),prev=new Int16Array(1024).fill(-1),end=-1;
  for(let i=0;i<search.length&&end<0;i++){
   let n=search[i];
   for(let j of neighbors[n])if(!joined[j]&&prev[j]===-1){
    prev[j]=n;if(target.has(j)){end=j;break}
    search.push(j)
   }
  }
  if(end<0)break;
  const head=queue.length;
  while(!joined[end]){
   joined[end]=1;queue.push(end);
   if(!land[end]&&!target.has(end))result.push(end);
   end=prev[end]
  }
  flood(head)
 }
 return result
}
let paintPreviewKey='',extraPreview=[];
function landPreview(){
 if(!landType||!joinLand||!strokes.size)return [];
 let key=S.rev+'|'+[...strokes].join(',');
 if(key!==paintPreviewKey){extraPreview=landLinks(S.land,strokes);paintPreviewKey=key}
 return extraPreview
}
function makeTerrain(land){
 const colors=[0,0x98ce75,0xf2ca90,0xc9c8bd,0xdc8b71,0xcc925b,0xb7dd7b,0xf5e1af];
 const m={id:'surface',v:[],f:[],c:[],mat:[],tint:colors[1],sh:0};
 let wallCount=0,corners=0,topCount=0;
 function tri(a,b,c,tint,type=0){
  m.f.push(a,b,c);m.c.push(tint);m.mat.push(type)
 }
 const vertex=(pt,y)=>m.v.push(pt[0],y,pt[1])/3-1;
 function wall(p,q,shade){
  const bands=[[-.079,shade],[-.155,0xcea264],[-.283,0xebba79],[-.396,0xffda9a]];
  let a=vertex(p,.009),b=vertex(q,.009);
  for(let [y,color] of bands){
   let x=vertex(p,y),z=vertex(q,y);
   tri(a,x,z,color);tri(a,z,b,color);a=x;b=z
  }
 }
 const has=(x,z)=>inside(x,z)&&land[idx(x,z)];
 for(let n=0;n<1024;n++){
  if(!land[n])continue;
  const x=n%32-16,z=(n>>5)-16,type=land[n],color=colors[type],shade=type===1||type===6?0x81b65b:color;
  let edge=[!has(x-1,z),!has(x,z+1),!has(x+1,z),!has(x,z-1)];
  let pts=[],margins=[],r=.225;
  for(let j=0;j<4;j++){
   let sx=j<2?-1:1,sz=(j===1||j===2)?1:-1;
   let px=x+.5+sx*.5,pz=z+.5+sz*.5;
   if(edge[(j+3)%4]&&edge[j]){
    corners++;
    for(let k=0;k<=4;k++){
     const a=PI*(1-.5*j-.125*(k-4));
     // Directions at NW, SW, SE, NE begin at north, west, south, east.
     let u=px-sx*r+r*cos(a),v=pz-sz*r+r*sin(a);
     pts.push([u,v]);margins.push(k<4||edge[j])
    }
   }else{pts.push([px,pz]);margins.push(edge[j])}
  }
  const indices=pts.map(p=>vertex(p,.009));
  for(let k=1;k<indices.length-1;k++){tri(indices[0],indices[k],indices[k+1],color,type);topCount++}
  for(let k=0;k<pts.length;k++)if(margins[k])wall(pts[k],pts[(k+1)%pts.length],shade);
  wallCount+=edge.filter(Boolean).length
 }
 m.stats={wallCount,corners,topCount};
 return m
}
function drawTerrain(tint){
 const key=S.land.join('');
 if(lastSurface!==key){
  let old=db.surface,mesh=makeTerrain(S.land);
  if(old){gl.deleteVertexArray(old.va);gl.deleteBuffer(old.instance);gl.deleteBuffer(old.geo)}
  build(mesh);db.surface=mesh;lastSurface=key;terrainStats=mesh.stats;
  delete mesh.v;delete mesh.f;delete mesh.c;delete mesh.mat
 }
 put('surface',0,0,0,0,1,tint,0,4)
}

// A shared island clock drives animation. Host time is sampled on normal room syncs.
let islandEpoch=Date.now(),clockCorrection=0,clockSampled=false,outingPartner=-1,outingMode=0;
const islandNow=()=>Date.now()+clockCorrection;
function syncTime(sent,stamp){
 const now=Date.now(),lag=now-sent;if(!stamp||lag>3000||lag<0)return;
 const difference=stamp-(sent+now)/2;
 if(!clockSampled||abs(difference-clockCorrection)>1600)clockCorrection=difference;
 else if(lag<360)clockCorrection+=(difference-clockCorrection)*.18;
 clockSampled=true
}
const games=['说悄悄话','抛接球','双人舞','贴贴','合唱','玩发条鸭','吹泡泡','学对方','互赠星星'];
const bondKey=(i,j)=>min(i,j)*10+max(i,j);
const closeness=(s,i,j)=>s.bonds?.[bondKey(i,j)]||0;
const bondStage=n=>n>=24?'形影不离':n>=12?'好朋友':n>=4?'玩伴':'新朋友';
function checkFriends(s){
 if(s.bonds!==undefined)must(Array.isArray(s.bonds)&&s.bonds.length===100&&s.bonds.every(x=>int(x,0,99)));
 let r=s.meeting;
 if(r!=null)must(int(r.i,0,s.pets.length-1)&&int(r.j,0,s.pets.length-1)&&r.i!==r.j&&int(r.mode,0,games.length-1)&&int(r.start,0,1e14))
}
function goTogether(s,i,j){
 // Only the host draws an outcome. Commands contain the participants, never a chosen move.
 const mode=floor(Math.random()*games.length);
 must(int(i,0,s.pets.length-1)&&int(j,0,s.pets.length-1)&&j!==i&&int(mode,0,games.length-1),'请选择另一只团子');
 let p=s.pets[i],q=s.pets[j],key=bondKey(i,j);
 if(!s.bonds)s.bonds=Array(100).fill(0);
 let mark='pals'+key+'-'+mode,added=!s.pets[min(i,j)].marks.includes(mark)&&s.bonds[key]<99;
 for(let pet of [p,q]){
  pet.marks=pet.marks.filter(n=>n!=='nap');
  if(added)pet.joy=min(100,pet.joy+6)
 }
 let gain=min(2,99-s.bonds[key]);
 if(added){s.bonds[key]+=gain;s.pets[min(i,j)].marks.push(mark)}
 s.meeting={i,j,mode,start:Date.now()};
 return [p.name+'和'+q.name+'一起'+games[mode]+(added?'，友情 +'+gain:'！'),added]
}
const whispers=[
 ['我想沿着海岸去探险。','带上我，我来画地图！','那就从脚边的贝壳出发。'],
 ['花圃里开了一朵双色花。','一半像你，一半像我。','就叫它好朋友花吧！'],
 ['你猜我藏了什么好吃的？','闻到莓果布丁的味道了！','嘿嘿，两把勺子都备好啦。'],
 ['云朵上面也住着团子吗？','嗯，下雨就是它们在洗澡。','那我送一块泡泡肥皂给它们！'],
 ['可以再陪我一小会儿吗？','当然，等第一颗星星出来吧。','那我就靠着你啦。'],
 ['我刚才听见大海在说话。','它说了什么呀？','它说，明天也一起玩吧！']
];
const banter=[[],['看球，接好啦！','接住了，传回去！','哇，比上次还高！'],['一二，往左跳！','三四，换一边！','咦，我们跳得一模一样！'],['可以抱抱吗？','当然啦，靠过来吧。','和你在一起，真暖和。'],['听听我刚编的小曲！','啦啦啦，我来唱高音。','连海浪也在打拍子。'],['小鸭子，向前走！','它绕着我们跑了一圈！','再给它拧一拧发条吧。'],['看，我吹了一颗小月亮！','呼——接住！','啪！落在我鼻尖上啦。'],['来，学我的样子！','左一下，右一下？','你怎么连打哈欠都学会了！'],['我捡到一颗星星。','一起许愿吧。','希望明天也能遇见你。']];
function words(s,i,j,mode,phase){
 const lines=mode?banter[mode]:whispers[s.pets[i].trait];
 let k=floor(mod(phase,7.5)/2.5);
 return [k===1?j:i,lines[k]]
}
function feeling(p,i,t){
 if(p.marks.includes('nap'))return 'doze';
 if(p.food<=20||p.joy<28)return 'cry';
 if(p.food<40||p.joy<48)return 'pout';
 if(mod(t+i*3,18)>16.4)return ['proud','curious','giggle','yawn','kiss','curious'][p.trait];
 let beat=mod(t*.89+i*1.933,5.7);
 if(beat<.185)return 'blink';
 if(beat>4.86)return ['wink','bashful','spark','wow','adore','laugh'][p.trait];
 if(p.joy>=90&&beat>3.5)return 'laugh';
 return 'slime'
}
function responseFace(p,i,t,r){
 if(!r||r.i!==i)return '';
 let age=t-r.start;if(age<0||age>2.9)return '';
 if(r.kind==='tickle')return age<.24?'squint':age<1.9?(sin(age*15)>-.5?'giggle':'laugh'):'wink';
 if(r.kind==='cuddle')return age<.35?'curious':age<2?'bashful':'adore';
 if(r.kind==='kiss')return age<.42?'wow':age<1.82?'kiss':'bashful';
 if(r.kind==='spin')return age<.75?'proud':age<2.14?'dizzy':'giggle';
 if(r.kind==='echo')return age<1.8?(sin(age*9)>0?'tune':'laugh'):'proud';
 if(r.kind==='pop')return age<.48?'wow':age<1.52?'giggle':'proud';
 if(r.kind==='feed')return age<.23?'eager':age<1.36?'munch':loves(p,r.j)?'adore':'laugh';
 if(r.kind==='talk')return age<.65?'curious':r.j?'wink':'proud';
 if(r.kind==='bath')return age<.55?'wow':age<1.32?'squint':'proud';
 if(r.kind==='pet')return age<.43?'blink':age<1.79?'bashful':'adore';
 if(r.kind==='play')return age<.72?'spark':'laugh';
 if(r.kind==='visit')return 'adore';
 if(r.kind==='nap')return 'doze';
 return ''
}
function duetPose(mode,t,index){
 const turn=index?-1:1;
 let f=mod(t,2.2)/2.2,pulse=sin(t*PI*2.15+index*.6);
 let y=.034*(1+pulse),b=.038*pulse,expression='slime',lean=0,twist=0;
 if(mode===0){
  const talking=(floor(mod(t,7.5)/2.5)===1?1:0)===index;
  expression=talking?(sin(t*11)>0?'eager':'laugh'):['spark','wow','bashful'][floor(mod(t,7.5)/2.5)];
  lean=talking?.045:.092;twist=sin(t*4)*.074;
 }else if(mode===1){
  const d=abs(f-.5*index),distance=min(d,1-d);
  y+=.219*max(0,1-distance*7);
  b+=.096*cos(f*PI*4);
  expression=distance<.115?'laugh':distance>.37?'spark':'wow'
 }else if(mode===2){
  let h=hop(t*.713+index*.065,.426,1.14);y+=h.y;b=h.b;
  twist=sin(t*3.3)*1.46;expression=sin(t*4.4)>.26?'wink':'laugh'
 }else if(mode===3){
  lean=.5-.5*cos(t*2.04);b=-.166*lean*motion;
  expression=lean>.62?'adore':lean>.2?'bashful':'blink'
 }
 if(mode===4){
  y+=.117*abs(sin(t*3.49+index*.5));b=.063*sin(t*6.98);twist=.21*sin(t*2.3);
  expression=sin(t*7+index)>.21?'eager':'laugh'
 }else if(mode===5){
  twist=.28*sin(t*3);y+=.138*max(0,cos(t*3+PI*index));expression=sin(t*3+PI*index)>.1?'wow':'spark'
 }
 if(mode===6){
  let phase=mod(t+index*1.5,3);
  expression=phase<.64?'kiss':phase<1.86?'curious':phase<2.26?'squint':'giggle';
  lean=.28*max(0,cos(phase*2.1));b=.108*sin(phase*4.19)*motion
 }else if(mode===7){
  let phase=mod(t-index*.42,6);
  expression=['proud','wink','giggle','curious','yawn','squint'][floor(phase)];
  twist=.54*sin(phase*PI)*motion;let step=hop(phase,.183);b=step.b;y+=step.y
 }else if(mode===8){
  let phase=mod(t+index*2,4);
  expression=phase<.7?'bashful':phase<2?'spark':phase<2.65?'wow':'adore';
  lean=.31*(1+cos(phase*PI));y+=.18*max(0,sin(phase*PI))*motion
 }
 return {y,b,expression,lean,twist:turn*twist}
}
function duetEffect(mode,t,a,b,s,view,i,j){
 let x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=max(a.y,b.y);
 if(mode===6){
  for(let n=0;n<4;n++){
   let u=mod((t+n*.75)/3,1),f=.5+.38*cos(u*PI*2);
   pearl(a.x+(b.x-a.x)*f,y+s*(.47+u*1.1),a.z+(b.z-a.z)*f,.14*s*sin(PI*u),view)
  }
 }else if(mode===8){
  let u=.5-.5*cos(t*PI/2),v=4*u*(1-u);
  put('starFx',a.x+(b.x-a.x)*(.25+.5*u),y+s*(.86+.52*v),a.z+(b.z-a.z)*(.25+.5*u),view,.204*s,0xffcd39,0,0,t*2);
  for(let d of [-1,1])put('heartFx',x+.28*s*d,y+s*(1.26+.18*cos(t*4)),z,view,.1*s*v,0xff7893)
 }else if(mode===4){
  musicNotes(S.pets[i],i,t,a,s,view);musicNotes(S.pets[j],j,t+.241,b,s,view)
 }else if(mode===5){
  let angle=Math.atan2(b.x-a.x,b.z-a.z),off=.328*s*sin(t*3);
  put('duck',x+off*cos(angle),min(a.y,b.y)+.045*s,z-off*sin(angle),angle+t*3,.887*s,0,0,.164*sin(t*6))
 }else if(mode===1){
  let u=mod(t,1.1)/1.1,k=(floor(t/1.1)%2)?1-u:u;
  k=.16+.68*k;
  put('playBall',a.x+(b.x-a.x)*k,y+s*(.635+.779*4*u*(1-u)),a.z+(b.z-a.z)*k,view,.162*s,0,0,0,-t*4.2)
 }else if(mode===2||mode===3||mode===7){
  for(let i=0;i<3;i++){
   let k=mod(t*.732+i*.333,1);
   put(mode===3?'heartFx':'starFx',x+s*(i-1)*.32,y+s*(.86+k*.85),z,view,.131*s*sin(k*PI),i===1?0xff815e:0,0,0,sin(i+t*3)*.27)
  }
 }else{
  let who=floor(mod(t,7.5)/2.5)===1?b:a;
  for(let j=0;j<3;j++)put('blob',who.x+(j-1)*.133*s,who.y+(1.28+.045*sin(t*7+j))*s,who.z,0,.039*s,0xffefb8)
 }
}
function showOuting(t){
 const s=S,r=s.meeting;
 let i=pid,j=outingPartner;
 if(!s.pets[i]||!s.pets[j])return;
 let same=r&&((r.i===i&&r.j===j)||(r.i===j&&r.j===i));
 if(same){i=r.i;j=r.j}
 let mode=same?r.mode:outingMode,phase=same?max(0,(islandNow()-r.start)/1000):0;
 picnicSky(t);littleGarden(t,false);
 let p=s.pets[i],q=s.pets[j],scale=1.53;
 let pair=[p,q].map((pet,k)=>{
  let pose=duetPose(mode,phase,k),d=k?-1:1;
  let x=-d*(1.076-pose.lean*(mode===3?.338:.3)),z=.18,y=.317+scale*pose.y;
  let angle=.824*d+pose.twist+sin(phase*2+k)*.068;
  shadow(x,z,.721-.23*pose.y,.294);look(pet,x,y,z,angle,scale,0,pose.b,pose.expression,pose.twist*.072);
  return {x,z,y}
 });
 duetEffect(mode,phase,pair[0],pair[1],scale,0,i,j);
 const [speaker,line]=words(s,i,j,mode,phase);
 let tag=$('sheet').querySelector('.roomLabel'),text=s.pets[speaker].name+'　'+line;
 if(tag&&tag.textContent!==text)tag.textContent=text
}
function friendsPanel(){
 let p=S.pets[pid];
 if(screen==='buddies'){
  let cards=S.pets.map((q,i)=>i===pid?'':row(esc(q.name)+muted(bondStage(closeness(S,pid,i))+' · 友情 '+closeness(S,pid,i)),btn('together:'+i,'一起玩','primary'),face(q))).join('');
  shell('给'+esc(p.name)+'找伙伴',cards+muted('选个伙伴，让它们自己决定玩什么。每次相遇都有新的可能。'));
 }else{
  let q=S.pets[outingPartner],score=closeness(S,pid,outingPartner);
  const title=esc(p.name)+' 和 '+esc(q.name);
  let ribbon='<div class="palScore">'+face(p)+'<div><b>'+bondStage(score)+'　♥ '+score+'</b><div class="track"><i style="width:'+min(100,score*100/24)+'%"></i></div></div>'+face(q)+'</div>';
  let group='<div class="chance"><strong>'+games[outingMode]+'</strong><span>团子们自己选的</span>'+btn('together:'+outingPartner,'再约一次','warm')+'</div>';
  shell(title,ribbon+group+muted('每天这对伙伴第一次玩到某个项目时，友情 +2，双方心情 +6。'),btn('buddies','换个伙伴')+btn('close','回岛上看','primary'))
 }
}

// Routes are rebuilt for changed maps or a new play period. No camera angle participates.
let gardenCache=null,lastChoreography=null;
const cellPoint=n=>[n%32-15.5,(n>>5)-15.5];
function mapWalks(s){
 if(gardenCache?.s===s)return gardenCache;
 const free=s.land.map(Boolean),reserved=new Set();
 for(let o of s.items){
  let [w,h]=size(o);
  if(o.k==='arch'||o.k==='deck'||o.k==='blanket')continue;
  for(let u=0;u<w;u++)for(let v=0;v<h;v++)free[idx(o.x+u,o.z+v)]=false
 }
 const home=s.pets.map((p,i)=>{
  let h=homeOf(s,i),x=p.x+.5,z=p.z+.5;
  if(h&&p.marks.includes('nap')){[x,z]=center(h);z+=size(h)[1]/2+.5}
  let nearest=-1,best=Infinity;
  for(let n=0;n<1024;n++)if(s.land[n]){
   let [u,v]=cellPoint(n),d=(u-x)**2+(v-z)**2+(free[n]?0:6000)+(reserved.has(n)?12000:0);
   if(d<best){best=d;nearest=n}
  }
  reserved.add(nearest);return nearest
 });
 return gardenCache={s,free,home,reserved}
}
function route(start,finish,map,taken){
 if(!map.free[start]||!map.free[finish]||start===finish)return null;
 let prev=new Int16Array(1024).fill(-1),q=[start];prev[start]=start;
 for(let k=0;k<q.length;k++){
  let n=q[k];
  for(let j of neighbors[n]){
   if(!map.free[j]||prev[j]>=0||taken.has(j)||(j!==finish&&map.reserved.has(j)))continue;
   prev[j]=n;q.push(j);
   if(j===finish){
    let seq=[j];while(seq[0]!==start)seq.unshift(prev[seq[0]]);
    return seq
   }
  }
 }
 return null
}
function schedule(s,seconds,now){
 let map=mapWalks(s),r=s.meeting,ms=r?now-r.start:0;
 const manual=r&&ms>=0&&ms<24000;
 const step=floor(seconds/22),stamp=(manual?'invite'+r.start:'auto'+step);
 if(lastChoreography?.map===map&&lastChoreography.stamp===stamp)return lastChoreography;
 let pairs=[],busy=new Set(),taken=new Set();
 function connect(i,j,k,fixed=false){
  if(busy.has(i)||busy.has(j)||s.pets[i].marks.includes('nap')||s.pets[j].marks.includes('nap'))return false;
  const seq=route(map.home[i],map.home[j],map,taken);
  if(!seq||seq.length>(fixed?27:15))return false;
  busy.add(i);busy.add(j);seq.forEach(n=>taken.add(n));
  pairs.push({i,j,k,seq});return true
 }
 if(manual)connect(r.i,r.j,r.mode,true);
 const count=s.pets.length;
 const rand=randomSeries((s.clock?.seed||0)^Math.imul(manual?floor(r.start):floor(islandEpoch/1000)+step,127773));
 const order=Array.from({length:count},(_,i)=>i);
 for(let i=count-1;i>0;i--){let k=floor(rand()*(i+1));[order[i],order[k]]=[order[k],order[i]]}
 for(let i of order){
  if(busy.has(i)||rand()>.34)continue;
  for(let j of order)if(i!==j&&connect(i,j,floor(rand()*games.length)))break
 }
 const walks=map.home.map((n,i)=>{
  if(busy.has(i)||s.pets[i].marks.includes('nap')||!map.free[n])return null;
  return soloPlan(s,n,i,map,taken,rand)
 });
 return lastChoreography={map,pairs,walks,stamp,manual}
}
function along(seq,distance,reverse=false){
 let d=clamp(distance,0,seq.length-1);
 let k=min(seq.length-2,floor(d)),t=d-k;
 let [x,z]=cellPoint(seq[k]),[u,v]=cellPoint(seq[k+1]),sign=reverse?-1:1;
 return {x:x+(u-x)*t,z:z+(v-z)*t,a:Math.atan2((u-x)*sign,(v-z)*sign)}
}
function actorsAt(s,now){
 let seconds=max(0,(now-islandEpoch)/1000);
 let plan=schedule(s,seconds,now),phase=plan.manual?max(0,(now-s.meeting.start)*.001):mod(seconds,22);
 let poses=plan.map.home.map((n,i)=>{
  let p=s.pets[i],[x,z]=cellPoint(n),path=plan.walks[i];
  let a=.172+sin(seconds*.63+i*2)*1.29+cos(seconds*.374+i*4)*.726;
  let y=.035+.049*max(0,sin(seconds*3.4+i)),b=.023*sin(seconds*3.4+i),face=feeling(p,i,seconds);
  if(p.marks.includes('nap')){y=.011;b=-.171+.016*sin(seconds*2);a=i%2?.89:-.57}
  const pose={x,z,a,y,b,face,activity:p.marks.includes('nap')?'nap':'rest'};
  soloPose(pose,path,phase,i);return pose
 });
 const performing=[];
 for(let pair of plan.pairs){
  const {i,j,k,seq}=pair,length=seq.length-1;
  let begin=plan.manual?.12:2.35,finish=plan.manual?23.8:20.8;
  if(phase<=begin||phase>=finish)continue;
  let travel=clamp(length*.392,.9,5.8);
  const distance=max(0,(length-(k===1?1.87:1.47))*.5);
  const f=clamp(min(phase-begin,finish-phase)/travel,0,1),back=phase>(begin+finish)*.5;
  const dist=distance*f,t=phase-begin-travel;
  let a=poses[i],b=poses[j];
  const left=along(seq,dist,back),right=along(seq,length-dist,!back);
  for(let [v,target] of [[a,left],[b,right]]){
   v.x=target.x;v.z=target.z;v.activity=f<1?'wander':'duo';
   if(f<1&&distance>.02){
    stepAlong(v,seq,dist,back,distance,v===b)
   }
  }
  const dx=b.x-a.x,dz=b.z-a.z,angle=Math.atan2(dx,dz),sep=Math.hypot(dx,dz);
  if(f<1){
   if(distance<=.02){a.a=angle;b.a=angle+PI}
   continue
  }
  for(let [actor,index] of [[a,0],[b,1]]){
   const pose=duetPose(k,t,index),sign=index?-1:1;
   actor.a=angle+PI*index+pose.twist+.095*sin(t*2+index);
   const shift=pose.lean*(k===3?max(0,(sep-.89)*.5):.34);
   actor.x+=sign*shift*dx/sep;actor.z+=sign*shift*dz/sep;
   actor.y=.03+pose.y;actor.b=pose.b;actor.face=pose.expression
  }
  performing.push({...pair,t})
 }
 return {poses,performing}
}
function drawResidents(t,pre){
 const {poses,performing}=actorsAt(S,islandNow());
 const held=gesture?.kind==='pet'&&gesture.moved?gesture.i:-1;
 for(let i=0;i<S.pets.length;i++){
  const p=S.pets[i],v=poses[i];
  const wave=squish(i,t);
  v.y+=wave.y;v.b+=wave.b;v.lean=(v.lean||0)+wave.lean;
  if(gesture?.kind==='pet'&&gesture.i===i&&!gesture.moved)v.b-=.204*motion;
  if(held===i){
   [v.x,v.z]=gesture.pos;v.y=.42;v.face='wow';v.b=motion*(.151+.066*sin(t*11));v.lean=motion*.168*sin(t*9);
   let partner=nearCompanion(i,...(gesture.pointer||[gesture.u,gesture.v]),poses);
   if(partner>=0)ring(poses[partner].x,poses[partner].z,.643)
  }
  const style=motionFor(i,t);
  if(held!==i){
   v.a+=style.a;v.y+=style.y;v.b+=style.b;v.lean+=style.lean;
   if(!pre)replyArt(style,v.x,v.y,v.z,grow(p),t)
  }
  shadow(v.x,v.z,.5*grow(p)*(1-.432*v.y));
  if(held!==i&&!pre)hobbyProps(p,v,i);
  let expression=responseFace(p,i,t,responsePose)||v.face;
  look(p,v.x,v.y,v.z,v.a,grow(p),pickMap.push({pet:i})-1,v.b,expression,v.lean);
  if(!pre){
   const chip=$('petTag'+i);
   if(chip){
    chip.hidden=performing.some(pair=>pair.i===i||pair.j===i);
    let name=p.name+(['rest','wander','duo'].includes(v.activity)?'':' · '+hobbies[v.activity]);
    if(chip.lastChild?.nodeType===3&&chip.lastChild.textContent!==name)chip.lastChild.textContent=name;
    if(!chip.hidden)positionLabel(chip.id,v.x,v.y+grow(p)*(v.activity==='sing'?1.86:sky.wet?1.64:1.14),v.z)
   }
  }
 }
 let bubble=$('palLine'),display=false;
 for(let {i,j,k,t:phase} of performing){
  if(i===held||j===held)continue;
  const a=poses[i],b=poses[j];
  if(!pre)duetEffect(k,phase,a,b,1,cam.a,i,j);
  if(!bubble||display||pre||!visible(a.x,a.z,.42)||tool||chooseSpot>=0)continue;
  let [speaker,line]=words(S,i,j,k,phase);
  let text=k===0?S.pets[speaker].name+'　'+line:S.pets[i].name+' 和 '+S.pets[j].name+' · '+games[k];
  if(text!==bubble.textContent)bubble.textContent=text;
  let [x,y]=point((a.x+b.x)/2,max(a.y,b.y)+(k===1?1.91:1.76),(a.z+b.z)/2);
  if(y<106||y>innerHeight-165)continue;
  let edge=min(innerWidth*.39,125);
  bubble.style.transform='translate('+round(clamp(x,edge,innerWidth-edge))+'px,'+round(y)+'px) translate(-50%,-100%)';
  display=true
 }
 if(!pre&&bubble)bubble.hidden=!display
}
function nearCompanion(i,x,y,poses=actorsAt(S,islandNow()).poses){
 let best=-1,d=max(31,.69*innerWidth/cam.w);
 poses.forEach((p,j)=>{
  if(i===j)return;
  let [u,v]=point(p.x,p.y+.394,p.z),r=Math.hypot(x-u,y-v);
  if(r<d){d=r;best=j}
 });
 return best
}

const hobbies={bubble:'吹彩虹泡泡',fluttering:'追小蝴蝶',stretch:'伸懒腰',sing:'哼着小曲',duck:'追着发条鸭跑',spinner:'玩彩色陀螺',book:'翻看绘本',angling:'在岸边钓鱼',wander:'散步',nap:'打盹',rest:'看风景'};
function bankPath(s,start,map,taken,rand){
 const q=[[start]],seen=new Set([start]);
 let choices=[];
 for(let k=0;k<q.length;k++){
  const path=q[k],n=path[path.length-1],[x,z]=cellPoint(n);
  for(let [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]])if(!at(s,floor(x)+dx,floor(z)+dz))choices.push({path,a:Math.atan2(dx,dz)});
  if(choices.length>=4)break;
  if(path.length>=8)continue;
  for(let v of neighbors[n])if(!seen.has(v)&&map.free[v]&&!map.reserved.has(v)&&!taken.has(v)){
   seen.add(v);q.push(path.concat(v))
  }
 }
 return choices.length?choices[floor(rand()*choices.length)]:null
}
function soloPlan(s,n,i,map,taken,rand){
 // All plans are drawn from the same host seed. A player camera cannot affect a choice.
 const pastimes=['sing','duck','spinner','book','angling','wander','bubble','fluttering','stretch'];
 let activity=pastimes[floor(rand()*pastimes.length)];
 if(activity==='angling'){
  const bank=bankPath(s,n,map,taken,rand);
  if(bank){bank.path.forEach(v=>taken.add(v));return {activity,...bank}}
  activity=rand()<.5?'duck':'sing'
 }
 let path=[n],steps=activity==='wander'?3:floor(rand()*3);
 for(let k=0;k<steps;k++){
  let available=neighbors[path[path.length-1]].filter(v=>map.free[v]&&!map.reserved.has(v)&&!taken.has(v));
  if(!available.length)break;
  let v=available[floor(rand()*available.length)];
  path.push(v);taken.add(v)
 }
 let a=rand()*2*PI;
 if(['spinner','book','duck'].includes(activity)){
  let [x,z]=cellPoint(path[path.length-1]);
  const clear=neighbors[path[path.length-1]].filter(v=>map.free[v]&&!taken.has(v)&&!map.reserved.has(v)&&!path.includes(v));
  if(clear.length){
   const v=clear[floor(rand()*clear.length)],[u,w]=cellPoint(v);
   a=Math.atan2(u-x,w-z);taken.add(v)
  }else activity='sing'
 }
 return {activity,path,a}
}
function soloPose(v,plan,phase,i){
 if(!plan)return;
 const {activity,path,a}=plan;
 let length=path.length-1,travel=length*.81,begin=1.15,finish=20.9;
 let clock=min(phase-begin,finish-phase),d=clamp(clock/.81,0,length);
 if(clock<=0)return;
 if(length>0){
  const move=along(path,d,phase>11);v.x=move.x;v.z=move.z;
  if(d<length){
   stepAlong(v,path,d,phase>11);v.activity='wander';return
  }
 }
 let t=phase-begin-travel;
 v.elapsed=t;v.activity=activity;
 if(activity==='wander')return;
 v.a=a+.123*sin(t*1.56+i);
 if(activity==='angling'){v.a=a;v.face=mod(t,8)>5.2?'spark':'slime';v.b=.033*sin(3*t);v.y=.025+.023*max(0,sin(t*1.87))}
 if(activity==='bubble'){v.face=mod(t,2)<.73?'kiss':'curious';v.b=.08*sin(t*PI);v.lean=.08*sin(t*2)}
 if(activity==='fluttering'){const h=hop(.61*t,.26);v.y+=h.y;v.b+=h.b;v.a+=.85*sin(t*1.7);v.face=h.y>.12?'giggle':'curious'}
 if(activity==='stretch'){let d=sin(t*1.9);v.b=.168*d;v.lean=.206*cos(t*1.9);v.face=d>.25?'yawn':d<-.3?'squint':'proud'}
 if(activity==='sing'){
  v.a+=.38*sin(t*2);v.y+=.106*abs(sin(t*3.49));v.b=.07*sin(t*6.98);
  v.face=sin(t*7.1)>.18?'eager':cos(t*2.19)>0?'laugh':'blink'
 }
 if(activity==='duck'){v.a+=.29*sin(t*3);const h=hop(t*.98,.208,.73);v.y+=h.y;v.b+=h.b;v.face=sin(t*3)>.2?'laugh':'wow'}
 if(activity==='spinner'){v.y+=.051*abs(sin(t*4));v.face=sin(t*2)>.21?'spark':'wink'}
 if(activity==='book'){v.face=sin(t*1.3)>.743?'wow':sin(5*t)>.929?'blink':'slime';v.b=-.04}
}
let lastSung='';
function melody(p,i,t){
 if(!sound||!context||context.state!=='running'||screen&&!['outing','pet'].includes(screen)||document.hidden)return;
 const beat=floor(t/.45),code=i+'-'+beat;
 if(lastSung===code||context.currentTime<(melody.until||0))return;
 lastSung=code;melody.until=context.currentTime+.27;
 const notes=[[0,4,7,9,7,4,2,0],[7,4,2,0,2,4,7,4],[0,2,4,7,9,12,9,7]][p.trait%3];
 const pitch=330*Math.pow(2,(notes[beat%8]+i%3)/12),time=context.currentTime;
 const voice=context.createOscillator(),volume=context.createGain();
 voice.type='sine';voice.frequency.setValueAtTime(pitch*.95,time);voice.frequency.exponentialRampToValueAtTime(pitch,time+.066);
 volume.gain.setValueAtTime(.0001,time);volume.gain.linearRampToValueAtTime(.026,time+.078);volume.gain.exponentialRampToValueAtTime(.0001,time+.414);
 voice.connect(volume);volume.connect(context.destination);voice.start(time);voice.stop(time+.424)
}
function musicNotes(p,i,t,v,scale,view){
 for(let k=0;k<3;k++){
  let u=mod(t*.54+k/3,1);
  put('music',v.x+scale*((k-1)*.392+.112*sin(6*u)),v.y+scale*(.92+u*.812),v.z,view,.56*scale*sin(u*PI),[0xffd556,0xff87af,0x69ebff][k],0,0,.28*sin(t*4+k))
 }
 if(visible(v.x,v.z,1))melody(p,i,t)
}
function hobbyProps(p,v,i){
 const h=v.activity,t=v.elapsed||0,a=v.a,x=v.x,z=v.z,s=grow(p);
 let [dx,dz]=rot(0,1,a);
 if(h==='bubble')for(let k=0;k<3;k++){
  let u=mod(t/3+k/3,1);
  pearl(x+dx*s*(.5+.27*u)+dz*.21*sin(5*u),v.y+s*(.3+1.29*u),z+dz*s*(.5+.27*u)-dx*.21*sin(5*u),s*.137*sin(PI*u),cam.a)
 }
 if(h==='fluttering')put('flutter',x+dx*.71,v.y+1+.17*cos(t*3),z+dz*.71,a+PI,[.65+.27*sin(t*15),.91,.91],0xffb534,0,0,.55*sin(t*17));
 if(h==='sing')musicNotes(p,i,t,v,s,cam.a);
 if(h==='angling'){
  const handleX=x+.349*dz+.074*dx,handleZ=z-.349*dx+.074*dz;
  let u=handleX+1.166*dx,w=handleZ+1.166*dz;
  let phase=mod(t,8),caught=phase>5.35&&phase<6.9;
  let lift=caught?sin((phase-5.35)*PI/1.55):0;
  let fy=-.316+.021*sin(4*t)+.875*lift;
  put('rod',handleX,v.y+.095,handleZ,a,1,0,0);
  let y=v.y+.965;
  put('line',u,(y+fy)/2,w,0,[1,y-fy,1]);
  put('float',u,fy,w,a,1.09);
  if(caught)put('minnow',u,fy-.093,w,t*4,.791,0xff996a,0,0,.31*sin(16*t));
  let size=.094+.298*mod(t*.676,1);
  put('quad',u,-.294,w,0,[size,1,size],0,0,2)
 }
 if(['duck','spinner','book'].includes(h)){
  const dist=h==='duck'?.899+.134*sin(t*3):.795;
  const tx=x+dx*dist,tz=z+dz*dist;
  shadow(tx,tz,.245);
  if(h==='duck')put('duck',tx,.045+.131*abs(sin(t*3)),tz,a+PI+t*.818,.956,0,0,0,.23*sin(t*6));
  if(h==='spinner')put('topToy',tx,.042,tz,t*6,1,0,0,0,.27*sin(t*4));
  if(h==='book')put('storybook',tx,.033,tz,a,1,0,0,0,.039*sin(t*3))
 }
 if(sky.wet&&h!=='nap'&&h!=='sing'&&h!=='angling')put('parasol',x+(.397*dz-.123*dx)*s,v.y+.427*s,z-(.397*dx+.123*dz)*s,a,.967*s,p.dye,0,0,-.21)
}
function statusAt(i,scene){
 let duo=scene.performing.find(p=>p.i===i||p.j===i);
 if(duo)return '和'+S.pets[duo.i===i?duo.j:duo.i].name+'一起'+games[duo.k];
 return hobbies[scene.poses[i]?.activity]||'在草地上休息'
}

// Short damped impulses, evaluated from elapsed time instead of frame counts.
// Positive strain stretches the body. The footprint follows 1/sqrt(stretch).
let squeeze=null,touchZone=null;
const gentle=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const motion=gentle?.45:1;
function hop(u,h,strength=1){
 const f=mod(u,1),t=clamp((f-.135)/.7,0,1);
 const y=4*t*(1-t)*h;
 let b;
 if(f<.135)b=-.218*cos(f/.135*PI);
 else if(f<.835)b=.218*(1-4*t*(1-t))-.049*sin(PI*t);
 else b=.218*cos((f-.835)/.165*PI);
 return {y:y*motion,b:b*strength*motion}
}
function bounce(age,power=1){
 const t=age;
 if(t<0||t>=1.43)return {y:0,b:0,lean:0};
 let b=0,y=0;
 if(t<.096)b=-.31*sin(t/.096*PI*.5);
 else if(t<.19)b=-.31+.59*(.5-.5*cos((t-.096)/.094*PI));
 else if(t<.58){
  const u=(t-.19)/.39;
  y=4*u*(1-u)*.344;b=.28*(1-u)+.141*u-.296*sin(PI*u)
 }else{
  const d=t-.58;
  b=Math.exp(-6.65*d)*(.141*cos(29*d)-.456*sin(29*d));
  if(d>.096&&d<.277){let u=(d-.096)/.181;y=.058*4*u*(1-u)}
 }
 const amp=motion*power;
 return {y:y*amp,b:b*amp,lean:.103*amp*sin(t*18)*Math.exp(-2.95*t)}
}
function ripple(i,t,power=1){
 jump[i]={at:t,power}
}
function squish(i,t){
 let wave=jump[i]?bounce(t-jump[i].at,jump[i].power):{y:0,b:0,lean:0};
 if(squeeze?.i===i){
  let f=1-Math.exp(-19*max(0,t-squeeze.start)),force=clamp(.235+squeeze.dy*.0027,.062,.348);
  return {y:0,b:-force*f*motion,lean:clamp(squeeze.dx*.004,-.32,.32)*f*motion}
 }
 return wave
}
function startPress(e){
 if(screen!=='pet'||!touchZone||squeeze)return;
 const {cx,cy,rx,ry,i}=touchZone;
 if(i!==pid||((e.clientX-cx)/rx)**2+((e.clientY-cy)/ry)**2>1.08)return;
 el.setPointerCapture(e.pointerId);
 squeeze={id:e.pointerId,i,start:tick,ux:(e.clientX-cx)/rx,uy:(e.clientY-cy)/ry,rx,ry,swipes:0,anchor:0,dir:0,x:e.clientX,y:e.clientY,dx:0,dy:0}
}
function endPress(e,cancel=false){
 if(!squeeze||squeeze.id!==e.pointerId)return false;
 const s=squeeze;squeeze=null;
 if(!cancel&&screen==='pet'&&pid===s.i){
  const kind=s.swipes>=2?'tickle':s.dy<-.56*s.ry?'spin':tick-s.start>=.84&&Math.hypot(s.dx,s.dy)<.24*s.rx?'cuddle':abs(s.ux)>.4&&s.uy>-.32&&Math.hypot(s.dx,s.dy)<.23*s.rx?'kiss':'pet';
  care(kind);
  ripple(s.i,tick,1+clamp(s.dy/300,0,.19));
  if(sound)ding(386)
 }
 return true
}
function stepAlong(v,path,d,back=false,span=path.length-1,opposite=false){
 // Keep a short contact patch between jumps so each landing remains planted.
 const steps=max(1,round(span)),u=d*steps/span,f=mod(u,1),rest=clamp((f-.135)/.7,0,1);
 const moved=(floor(u)+rest)*span/steps;
 const pose=along(path,opposite?path.length-1-moved:moved,opposite?!back:back),h=hop(u,.26);
 v.x=pose.x;v.z=pose.z;v.a=pose.a;v.y=.028+h.y;v.b=h.b;v.lean=.105*sin(2*PI*f)*motion
}

const KEY='bobo.duo.3.1',guest=location.protocol==='http:'&&location.pathname==='/'&&!window.Pocket;
let S=fresh(),me=guest?1:0,online=false,localDuo=false,room='',token='',pollTimer,waiting=false,ack=null,pending=null,serial=0,seen='',pairedAt=0,saved=true;
const undoStack=[],redoStack=[];
try{const raw=JSON.parse(localStorage.getItem(KEY));if(!guest&&raw&&check(raw))S=raw}catch{saved=false}
if(!guest)advance(S,Date.now());
function store(){if(guest)return;try{localStorage.setItem(KEY,JSON.stringify(S));saved=true}catch{saved=false;toast('自动保存失败，请到菜单导出存档')}}
function snapshot(e){if(room)bridge.put(JSON.stringify({s:S,e,ack,epoch:islandEpoch}))}
function request(a){
 if(!guest)hostPulse();
 a={...a,day:S.day};
 if(!guest)return run(a,me);
 if(!online||!token){toast('尚未连接到房主');return false}
 if(pending){toast('上一项操作正在同步');return false}
 let seq=Date.now()+'-'+(++serial);pending=seq;
 post('/act',JSON.stringify({seq,a})).catch(()=>{pending=null;toast('操作未确认，请检查房主的网络')});
 setTimeout(()=>{if(pending===seq){pending=null;toast('房主暂未响应，请稍后再试')}},6000);
 return true
}
function historyAction(s,a){
 let from=a.op==='undo'?undoStack:redoStack,to=a.op==='undo'?redoStack:undoStack;
 must(from.length,'没有可以'+(a.op==='undo'?'撤销':'重做')+'的布置');
 let previous=from[from.length-1],old=s.items;
 for(let item of old)if(item.k==='soil'&&item.c>=0&&!previous.items.some(v=>v.uid===item.uid))throw Error('请先收获新增菜田里的作物');
 let items=previous.items.map(v=>{let now=byId(s,v.uid);return now?{...now,x:v.x,z:v.z,r:v.r,tint:v.tint}:copy(v)});
 to.push({items:old,land:s.land});s.items=items;s.land=previous.land;from.pop();s.rev++;
 return {op:a.op,msg:a.op==='undo'?'已撤销上一次布置':'已重做布置'}
}
function run(a,who,seq){
 const old=S,next=copy(S);
 try{
  must(a&&a.day===S.day&&typeof a.op==='string','岛屿已更新，请再试一次');
  let e=['undo','redo'].includes(a.op)?historyAction(next,a):apply(next,a,who,online||localDuo);
  if(e.structure){undoStack.push({land:old.land,items:old.items});if(undoStack.length>40)undoStack.shift();redoStack.length=0}
  setGrowth(next,Date.now());e.who=who;S=next;if(seq)ack={seq,event:e,ok:true};store();snapshot(e);receive(e);return true
 }catch(err){let msg=err.message||'这一步暂时无法完成';if(seq){ack={seq,msg,ok:false};snapshot(null)}else toast(msg);return false}
}
function setOnline(yes){
 if(online===yes)return;online=yes;
 if(!guest){
  if(!yes){store();snapshot(null)}
  toast(yes?'搭档上岛了！一起造岛吧':'搭档已离开，村庄已保存在本机')
 }
 renderUI()
}
async function openRoom(){
 if(!bridge||guest)return;
 let invitation=await bridge.host();
 if(!invitation)return toast('请先连接普通 Wi-Fi，再创建房间');
 room=invitation;me=0;localDuo=false;ack=null;snapshot(null);
 clearInterval(pollTimer);pollTimer=setInterval(()=>{
  if(!room)return;
  setOnline(bridge.online());
  for(let i=0;i<5;i++){
   let line=bridge.poll();if(!line)break;
   try{let {a,seq}=JSON.parse(line);if(typeof seq==='string'&&seq.length<48)run(a,1,seq)}catch{}
  }
 },140);renderUI()
}
function closeRoom(){
 clearInterval(pollTimer);if(bridge)bridge.stop();room='';me=0;online=localDuo=false;store();renderUI()
}
async function post(path,body){
 let opt={method:'POST',cache:'no-store',body,headers:{'X-Room':token,'Content-Type':'text/plain'}};
 let ctl=new AbortController();opt.signal=ctl.signal;let t=setTimeout(()=>ctl.abort(),4300);
 try{
  let sent=Date.now(),r=await fetch(path,opt);
  if(path==='/sync')syncTime(sent,Number(r.headers.get('X-Island-Time')));
  let data=await r.text();
  if(!r.ok)throw Error(data);return data
 }finally{clearTimeout(t)}
}
let lastLink=0;
async function sync(){
 if(waiting||!token)return;waiting=true;
 try{
  let str=await post('/sync',seen);lastLink=Date.now();
  if(!token)return;
  if(str){
   let n=str.indexOf('\n'),json=JSON.parse(str.slice(n+1));
   must(check(json.s),'同步失败');if(Number.isFinite(json.epoch))islandEpoch=json.epoch;seen=str.slice(0,n);let previous=S.rev;S=json.s;
   let was=online;online=true;sky=climate(S,islandNow());
   if(!was){screen='';editing=false;selected=null;resetCam();toast('已加入 '+S.players[0]+' 的岛')}
   let event=json.e;
   if(pending&&pending===json.ack?.seq){
    pending=null;
    if(json.ack.ok)event=json.ack.event;
    else {toast(json.ack.msg);event=null}
   }
   if(previous!==S.rev||!was)receive(was?event:null)
  }
 }catch(e){
  if(e.message==='expired'||Date.now()-lastLink>12000){endGuest(false);toast('连接已断开，重新输入房间码可继续。')}
 }finally{waiting=false}
}
async function join(pin){
 try{
  if(!/^\d{6}$/.test(pin))return toast('请输入房主显示的六位数字');
  token=await post('/join',pin);seen='';lastLink=Date.now();try{sessionStorage.setItem('ticket',token)}catch{}
  clearInterval(pollTimer);await sync();if(token)pollTimer=setInterval(sync,340)
 }catch(e){toast(({busy:'房间已有一位搭档',wrong:'房间码不对',slow:'请稍等 30 秒再试',wait:'房主还在准备'})[e.message]||'房间不可用，请检查同一 Wi-Fi 和房主页面')}
}
function endGuest(tell=true){
 if(tell&&token)post('/leave','').catch(()=>{});
 token='';pending=null;online=false;clockSampled=false;clockCorrection=0;clearInterval(pollTimer);try{sessionStorage.removeItem('ticket')}catch{}
 screen='join';editing=false;renderUI()
}
function loadFile(raw){
 if(room||guest||localDuo)return toast('请先退出双人模式');
 try{must(raw.length<500000);let data=JSON.parse(raw);must(check(data));importing=data;open('import')}catch{toast('存档格式不正确，原来的岛屿未改变')}
}
window.loadFile=loadFile;
function download(){
 let text=JSON.stringify(S);
 if(inUniverse&&bridge){
  bridge.copy(text).then(()=>toast('小岛存档已复制，请妥善保管。')).catch(()=>toast('复制失败，请重试。'))
 }else if(bridge)bridge.save(text);
 else{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download='BoboIsland-'+S.day+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1600)}
}

// The couple app and the standalone APK have different native bridges.
const inUniverse=document.body.hasAttribute('data-universe')&&!guest;
const bridge=window.Pocket||universeRoom();
function universeRoom(){
 const cap=window.Capacitor;
 if(!inUniverse||!cap?.nativePromise||!cap?.isNativePlatform?.())return null;
 const invoke=(name,args={})=>cap.nativePromise('BoboRoom',name,args);
 let live=false,busy=false,queued=[],pendingState='',opened=false,revision=0;
 async function pump(){
  if(!opened||busy)return;
  const v=revision;
  busy=true;
  const state=pendingState;pendingState='';
  try{
   const ack=await invoke('exchange',{state});
   if(v!==revision)return;
   if(!ack.ready){closeRoom();toast('房间已关闭，请重新创建。');return}
   live=ack.online;
   for(const line of ack.commands||[])queued.push(line)
  }catch{
   if(v===revision&&!pendingState)pendingState=state
  }finally{busy=false}
 }
 const stop=()=>{
  live=false;opened=false;revision++;queued=[];pendingState='';
  invoke('stop').catch(()=>{})
 };
 window.addEventListener('pagehide',()=>{if(opened)stop()});
 return {
  async host(){
   try{let data=await invoke('host');opened=true;revision++;return data.invite}
   catch{return ''}
  },
  online(){pump();return live},
  poll:()=>queued.shift()||'',
  put(value){pendingState=value;pump()},
  copy(value){return invoke('copy',{value})},
  stop
 }
}
function backToUniverse(){
 if(!inUniverse)return;
 store();if(room)closeRoom();
 const home=new URL('./couple-space.html',location.href);
 try{
  const from=new URL(document.referrer);
  if(from.origin===home.origin&&['index.html','setup.html','couple-space.html',''].includes(from.pathname.split('/').pop())&&history.length>1){
   history.back();return
  }
 }catch{}
 location.replace(home.href)
}
function universeNavigation(){
 if(!inUniverse)return;
 if('serviceWorker' in navigator&&location.protocol==='https:'&&!window.Capacitor?.isNativePlatform?.()){
  navigator.serviceWorker.register('./service-worker.js').catch(()=>{})
 }
 const app=window.Capacitor?.Plugins?.App;
 if(app?.addListener)app.addListener('backButton',()=>{if(!backAction())backToUniverse()});
 window.addEventListener('pageshow',e=>{if(e.persisted&&room)closeRoom()});
}

const $=id=>document.getElementById(id),el=$('valley'),gl=el.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true});
const round2=n=>round(n*100)/100;
if(!gl){$('notice').hidden=false;throw Error('WebGL 2 unavailable')}
let cam,tick=0,editing=false,screen=guest?'join':'',pid=0,selected=null,draft=null,tool='',seed=0,tab=0,brush=1,landType=1,plan=null,gridPoint=null,strokes=new Set(),previewPose=null,selectOwner=-1;
let dragged=null,gesture=null,pointers=new Map(),pinch=null,overField=0,hands=null,sound=true,fitLook=0,importing=null,atHome=false,reply='',jump={},burst=[],animFrame=0;
let responsePose=null;
const roomMode=()=>roomGame()||['outing','buddies','pet','dress','housing','feed','talk','play','adopt','visit'].includes(screen);
function resetCam(){
 let ratio=innerWidth/innerHeight;
 cam={x:0,z:editing?.51:.32,a:editing?-.12:-.171,b:editing?.813:.808,w:max(editing?10.3:9.87,min(27,ratio*(editing?14:12.5)))}
}
resetCam();
function grow(p){return p.love>=42&&p.age>=4?1.22:p.love>=12&&p.age>=1?1.09:.94}
function stage(p){return grow(p)>1.2?'大团子':grow(p)>1?'少年团':'小团子'}
function look(p,x,y,z,a,s,q=0,bump=0,faceModel='slime',lean=0){
 let stretch=clamp(1+bump,.655,1.365),u=s/Math.sqrt(stretch),dim=[u,s*stretch,u];
 put(faceModel,x,y,z,a,dim,p.body,q,6,lean);
 starCrown(p,x,y,z,a,dim,lean,q);
 if(p.hat&&!p.garland)put(hats[p.hat],x,y,z,a,dim,p.dye,q,8,lean);
 if(p.face)put(eyes[p.face],x,y,z,a,dim,0,q,8,lean);
 if(p.neck)put(collars[p.neck],x,y,z,a,dim,p.dye,q,8,lean)
}
function model(o,q=0,preview=false){
 let [x,z]=center(o),[w,h,s]=size(o),a=o.r*PI/2,k=o.k,y=.032,c=o.tint;
 if(!visible(x,z,4))return;
 if(k==='soil'){
  if(o.wet){
   k='wet';
   if(!editing)put('blob',x+.24,.226,z+.198,0,[.075+.03*sin(tick*2+o.uid),.015,.052],0x92dbeb,q)
  }
  if(o.c>=0){
   let big=ripe(o);
   put(big||o.age?'crop'+o.c:'sprig',x,.081,z,a,o.age&&!big?.71:.96,0,q,0,.046*sin(tick*1.82+o.uid));
   if(big&&!editing){let t=tick*2+o.uid;put('blob',x+.23,.995+.061*sin(t),z,0,[.054,.116,.061],0xfff692,q,0,.24)}
  }
 }else if(k==='mill'){
  let [dx,dz]=rot(0,1.267*s,a);put('sails',x+dx,y+2.435*s,z+dz,a,s,0,q,0,-tick*.6)
 }
 if(!c&&['pine','oak','apple','wish','bush','cherry'].includes(k))c=[0,0,0xf3a344,0xf3fafa][season(S.day)];
 if(sky.dark&&!editing&&['lamp','home','mushroom','bakery','tent','fire','well','mill','market'].includes(k)){
  let h=k==='lamp'?1.647:k==='fire'?.46:.31;
  let g=k==='lamp'?1.42:k==='fire'?1.16:1.94;
  put('quad',x,.056,z,0,g*s,0,0,7);
  if(k==='lamp'||k==='fire')put('quad',x,h*s,z,0,(.658+.064*sin(tick*3+x))*s,0,0,7)
 }
 put(k,x,y,z,a,s,c,q,0,0,preview||o.uid===selected||q&&overField===o.uid);
 shadow(x,z,db[o.k].sh*s);
 if(o.uid===selected||q&&overField===o.uid)ring(x,z,max(.57,min(w,h)*.64))
}
const shake=n=>mod(sin(n*134.752+53.72)*4729.2,1);
function focusCam(){
 let w=innerWidth,h=innerHeight;
 let wide=h<=510&&w>h;
 let span=wide?max(9.7,5.9*w/(h*.85)):max(5.25,5.9*w/(h*.49)),a=-.23,b=.674;
 let garden=roomGame()||!homeOf(S,pid)||['outing','feed','adopt','dress'].includes(screen);
 if(garden){a=0;b=.406;span=wide?max(9,4.95*w/(h*.85)):max(4.97,4.92*w/(h*.5))}
 let [x,z]=rot(wide?.22*span:0,(wide?-.13:garden?.156:.18)*h*span/w/sin(b),a);
 return {x,z,a,b,w:span}
}
function roomDraw(t){
 if(screen==='outing')return showOuting(t);
 picnicCharacter(t,draft||S.pets[pid]||S.pets[0])
}
function petPos(i,t){
 if(t===0)return cellPoint(mapWalks(S).home[i]);
 let p=actorsAt(S,islandNow()).poses[i];return [p.x,p.z]
}
const labelRows=[];
function positionLabel(id,x,y,z){
 const box=$(id);if(!box)return;
 let [a,b]=point(x,y,z),marker=id.startsWith('marker');
 let half=min(83,11+box.textContent.length*(marker?5.2:6.3));
 const onscreen=a>=0&&a<=innerWidth&&b>57&&b<innerHeight-62;
 a=clamp(a,half+6,innerWidth-half-6);
 const overlaps=()=>labelRows.some(q=>abs(q.a-a)<q.half+half+3&&abs(q.b-b)<27);
 if(!marker&&onscreen)for(let j=0;j<3&&overlaps();j++)b-=27;
 box.style.visibility=(!onscreen||b<58||overlaps())?'hidden':'visible';
 if(box.style.visibility==='hidden')return;
 labelRows.push({a,b,half});
 box.style.transform='translate('+round(a)+'px,'+round(b)+'px) translate(-50%,-100%)'
}
function farmDraw(t,pre){
 let ss=season(S.day),groundTone=[0x99d471,0x86c965,0xe6b966,0xe4f4fb][ss];
 put('quad',0,editing?-.055:-.345,0,0,130,0x5acde4,0,3);
 ambientIsland(t,ss);drawTerrain(groundTone);
 for(let n=0;n<1024;n++){
  let type=S.land[n],x=n%32-16,z=(n>>5)-16,u=x+.5,v=z+.5;
  if(!type||!visible(u,v,1.8))continue;
  if(type===1&&shake(n)>.41&&ss!==3)put('grass',u+.23*sin(n),.022,v+.263*cos(n),0,.634,ss===2?0xbe864b:0x62ac52);
  if(!editing){
   if(type===1&&shake(n+671)>.705&&ss!==3)put('sprinkles',u,.009,v,n,.766,ss===2?0xf98749:0xfff8d1);
   shoreBits(x,z,u,v,n,t)
  }
 }
 for(let o of S.items){
  if(editing&&o.uid===selected&&plan)continue;
  model(o,pickMap.push(o)-1)
 }
 if(editing){
  if(plan){
   let [w,h]=size(plan),bad=canFit(S,plan,selected||-1);
   for(let z=0;z<h;z++)for(let x=0;x<w;x++){
    let u=plan.x+x+.5,v=plan.z+z+.5;
    put('cursor',u,.051,v,0,.989,bad?0xff7767:0x48ebac);
    ring(u,v,.485,.068)
   }
   model(plan,0,true)
  }
  if(tab===0)for(let n of landPreview())put('cursor',n%32-15.5,.042,(n>>5)-15.5,0,.96,0xffdc7c);
  if(tab===0)for(let n of strokes)put('cursor',n%32-15.5,.042,(n>>5)-15.5,0,.96,landType?0x62f4bd:0xff786c)
 }else{
  if(!pre)labelRows.length=0;
  drawResidents(t,pre);
  for(let i=0;i<2;i++)if(online||localDuo||i===me){
    let [x,z]=S.moves[i];if(!at(S,x,z))continue;
    let clr=i?0xff8292:0x156990;put('blob',x+.5,.17,z+.5,0,[.134,.151,.132],clr);
    ring(x+.5,z+.5,.237);if(!pre)positionLabel('marker'+i,x+.5,.354,z+.5)
  }
 }
 if(!editing&&!pre)weatherArt(t,ss)
}
function draw(t,prepare=false){
 tick=t;let old=cam;
 const ratio=min(devicePixelRatio||1,2,1536/max(innerHeight,innerWidth)),w=round(innerWidth*ratio),h=round(innerHeight*ratio);
 if(el.width!==w||el.height!==h){el.width=w;el.height=h;gl.viewport(0,0,w,h)}
 batches.clear();pickMap=[null];
 if(roomMode()){cam=focusCam();roomDraw(t);if(!preparingIndoor()&&!prepare)weatherArt(t,season(S.day),true)}else farmDraw(t,prepare);
 if(!prepare)send();cam=old
}
function pickAt(x,y){
 if(roomMode())return {pet:pid};
 return pick(x,y)
}
function loop(time){
 requestAnimationFrame(loop);
 if(document.hidden||time-animFrame<(screen&&!roomMode()?145:34))return;
 animFrame=time;draw(time/1000)
}

function shader(type,src){
 const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh
}
const pg=gl.createProgram();
gl.attachShader(pg,shader(gl.VERTEX_SHADER,`#version 300 es
precision highp float;
layout(location=0)in vec3 p;layout(location=1)in vec3 norm;layout(location=2)in vec4 paint;
layout(location=3)in vec4 off;layout(location=4)in vec4 dim;layout(location=5)in vec4 tint;
uniform vec4 cam;uniform vec4 lens;uniform vec3 light;uniform float amb;uniform highp int mode;
out vec3 color;out vec3 pos;out vec2 uv;flat out float uid; flat out float terrainKind;
vec3 yaw(vec3 v){return vec3(v.x*cos(off.w)+v.z*sin(off.w),v.y,v.z*cos(off.w)-v.x*sin(off.w));}
vec3 spin(vec3 v){float c=cos(dim.w),s=sin(dim.w);return vec3(v.x*c-v.y*s,v.x*s+v.y*c,v.z);}
void main(){
 bool gel=mode==6||mode==8;
 vec3 obj=p*dim.xyz;
 vec3 normal=norm/max(dim.xyz,vec3(.0001));
 if(gel){
   float h=clamp(p.y/.78,0.,1.);
   float strain=pow(dim.y/dim.x,.666667)-1.;
   float bulge=1.+strain*(h-.42)*.58;
   obj.xz*=bulge;
   obj.x+=dim.w*dim.y*h*h*.78;
   normal.y-=dot(normal.xz,p.xz)*strain*.58*dim.x/(.78*dim.y)+2.*dim.w*h*normal.x;
   normal.xz/=bulge;
 }else{obj=spin(obj);normal=spin(normal);}
 vec3 q=yaw(obj)+off.xyz;pos=q;uv=p.xz;uid=tint.w;
 float x=q.x-cam.x,z=q.z-cam.y,w=x*lens.x-z*lens.y,d=x*lens.y+z*lens.x;
 gl_Position=vec4(w*cam.z,(q.y*lens.z-d*lens.w)*cam.w,-(d*lens.z+q.y*lens.w)*.011,1);
 vec3 n=normalize(yaw(normal));
 vec3 eye=vec3(lens.y*lens.z,lens.w,lens.x*lens.z);
 vec3 key=normalize(vec3(-.49,.87,.415));
 float diff=dot(n,key);
 float l=.763+.274*diff+.085*n.y;
 float edge=pow(1.-abs(clamp(dot(n,eye),-1.,1.)),2.);
 terrainKind=max(0.,-paint.w);
 vec3 albedo=mix(paint.rgb,tint.rgb,clamp(paint.w,0.,1.));
 vec3 lit=albedo*l+vec3(.027,.027,.062)*(1.-diff);
 float warm=mode==0&&paint.w<.5?step(.965,albedo.r)*step(.76,albedo.g)*(1.-step(.64,albedo.b)):0.;
 color=mix(lit*light,albedo,warm*.54);
 color+=edge*.062*(vec3(.58,.77,.92)+albedo*.3)*light;
 if(mode==6&&paint.w>.5){
    float shine=pow(max(0.,dot(n,normalize(eye+key))),29.);
    float jelly=pow(max(0.,dot(n,normalize(eye+vec3(.76,.66,-.19)))),39.);
    color=mix(color,albedo*vec3(.99,1.02,1.04),.19);
    color+=vec3(.96,.92,1.)*(shine*.42+jelly*.14+edge*.176);
    color*=.87+.14*smoothstep(.015,.38,p.y);
    color+=vec3(.089,.056,.096)*(1.-smoothstep(.014,.21,p.y));
 }
 if(mode==6)color=mix(color,lit,.33);
 if(light.x<.82&&warm>.5)color=mix(color,vec3(1.,.788,.38),.78);
 if(amb>.5)color=mix(color,vec3(1.,.91,.42),.33);
}`));
gl.attachShader(pg,shader(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec3 color;in vec3 pos;in vec2 uv;flat in float uid; flat in float terrainKind;
uniform highp int mode;uniform bool picking;uniform bool grid;uniform float time;out vec4 pixel;
uniform vec2 viewport;uniform sampler2D tidal;uniform vec3 light;
float wave(vec2 p){
 return .5+.17*sin(p.x*.91+p.y*.71)+.18*cos(p.y*1.43+p.x*.73)+.15*sin(p.x*1.25-p.y*1.48);
}
void main(){
 if(picking){pixel=vec4(mod(uid,256.),floor(uid/256.),0.,255.)/255.;return;}
 vec3 c=color;
 if(mode==1){float r=length(uv);pixel=vec4(.165,.172,.245,(1.-smoothstep(.12,1.,r))*.38);return;}
 if(mode==2){float r=length(uv);if(r<.875||r>1.)discard;pixel=vec4(1.,.98,.61,.93);return;}
 if(mode==3){
   vec2 p=pos.xz;
   float ts=time*.43;
   float wind=wave(p*1.13+vec2(ts,ts*.4));
   float d=texture(tidal,(p+20.)/40.).r;
   float coast=d*3.75+.046*sin(p.x*4.3+p.y*5.+time)+.05*wind;
   float height=gl_FragCoord.y/viewport.y;
   c=mix(vec3(.086,.556,.79),vec3(.176,.779,.833),clamp(.16+height*.66+.4*(wind-.37),0.,1.));
   c=mix(c,vec3(.309,.845,.839),1.-smoothstep(.33,2.78,coast));
   c=mix(c,vec3(.655,.94,.818),1.-smoothstep(.03,.94,coast));
   float foam=.137+.058*sin(time*1.53+wind*6.2);
   c=mix(c,vec3(.99,1.,.893),.91*(1.-smoothstep(foam-.038,foam+.031,coast)));
   c+=.187*(1.-smoothstep(.006,.066,abs(coast-foam-.27-.05*cos(ts*2.))))*(.41+wind);
   vec2 r=p*vec2(1.21,3.28)+.21*vec2(ts,-ts);
   float line=sin(r.x*2.3+sin(r.y*1.5+ts))+sin(r.y*3.2+sin(r.x*1.56-time))+.61*sin(5.4*r.x+1.61*r.y+ts);
   c+=.046*(.53+wind)*(1.-smoothstep(.04,.28,abs(line-.3)));
   c+=vec3(.46,.31,.25)*smoothstep(1.88,2.51,line)*smoothstep(.27,.73,wind);
   c*=light;
   if(light.x>1.021){
    float sunset=pow(max(0.,1.-abs(gl_FragCoord.x/viewport.x-.62)*2.55),2.)*smoothstep(.14,1.,height);
    c=mix(c,vec3(.949,.563,.604),.36*height+.23*sunset);
    c+=vec3(.67,.368,.156)*sunset*(.48+.51*smoothstep(.14,.85,line));
   }
   float night=1.-smoothstep(.51,.91,light.r);
   c=mix(c,vec3(.095,.114,.297),night*.52*smoothstep(.28,2.82,coast));
   float glow=pow(max(0.,1.-abs(gl_FragCoord.x/viewport.x-.648)*3.8),3.2)*smoothstep(.58,.98,height);
   c+=vec3(.71,.847,1.)*glow*night*(.115+.65*smoothstep(1.35,2.34,line));
 }
 if(mode==5){
   vec2 q=gl_FragCoord.xy/viewport;
   c=mix(vec3(1.,.90,.69),vec3(.368,.802,.916),smoothstep(.53,1.,q.y));
   c+=vec3(.1,.045,.018)*smoothstep(.57,.91,q.x)*q.y;
   c+=.028*wave(pos.xz*1.7+vec2(time*.21,0.));
   c*=light;
   vec2 tile=gl_FragCoord.xy/20.;
   float stars=step(.974,fract(sin(dot(floor(tile),vec2(17.9,33.1)))*4852.12))*smoothstep(.5,.8,q.y)*(1.-smoothstep(.028,.088,length(fract(tile)-.5)));
   c=mix(c,mix(vec3(.40,.355,.6),vec3(.093,.145,.35),smoothstep(.48,.98,q.y))+stars*.6,1.-smoothstep(.525,.952,light.x));
   c=mix(c,vec3(.99,.61,.46),smoothstep(.98,1.11,light.x)*.52);
   vec2 orb=(q-vec2(.806,.873))*viewport/min(viewport.x,viewport.y);
   float moon=(1.-smoothstep(.058,.061,length(orb)))*smoothstep(.047,.051,length(orb-vec2(.024,.021)));
   float nightSky=1.-smoothstep(.56,.91,light.x);
   c+=vec3(.27,.24,.119)*nightSky*pow(max(0.,1.-length(orb)*5.),2.);
   c=mix(c,vec3(1.,.933,.645),moon*nightSky);
 }
 if(mode==7){float r=length(uv);pixel=vec4(1.,.721,.264,.39*pow(max(0.,1.-r),1.83));return;}
 if(mode==4){
   if(terrainKind>=2.5&&terrainKind<=5.5){
     vec2 pat=pos.xz;
     bool boards=terrainKind>4.5;
     if(boards){pat*=vec2(.46,3.3);pat.x+=floor(pat.y)*.37;}
     else if(terrainKind>3.5){pat*=vec2(2.,4.);pat.x+=floor(pat.y)*.5;}
     else{pat*=1.66;pat.x+=floor(pat.y)*.5;}
     vec2 d=abs(fract(pat+.5)-.5);
     float mortar=1.-smoothstep(.012,.054,min(d.x,d.y));
     c*=.975+.044*sin(dot(floor(pat),vec2(17.4,19.7)));
     c=mix(c,c*vec3(.73,.66,.64),mortar*.61);
     if(boards)c+=.017*sin(pos.x*7.+sin(pos.z*95.)+pos.z*152.);
   }
   if(terrainKind==2.||terrainKind==7.){
     vec2 p=pos.xz*vec2(5.6,8.);
     vec2 delta=fract(p)-.5;
     if(sin(dot(floor(p),vec2(35.76,17.2)))>.81)c*=.86+.14*smoothstep(.062,.24,length(delta));
   }
   float u=sin(pos.x*1.1+cos(pos.z))*.022+cos(pos.z*1.74+pos.x)*.023;
   c+=vec3(u,u,-u*.5)+.033*(wave(pos.xz*6.)-.45);
   c*=.946+.054*smoothstep(.2,.77,wave(pos.xz*.93+time*.081));
 }
 if(grid&&(mode==4||mode==3&&abs(pos.x)<16.&&abs(pos.z)<16.)){vec2 q=abs(fract(pos.xz+.5)-.5)/max(fwidth(pos.xz),vec2(.0001));c=mix(c,vec3(1.,1.,.86),.5*(1.-smoothstep(.12,1.,min(q.x,q.y))));}
 pixel=vec4(c,1.);
}`));gl.linkProgram(pg);
if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));
gl.useProgram(pg);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
const U=Object.fromEntries(['mode','picking','grid','light','time','cam','lens','amb','viewport','tidal'].map(k=>[k,gl.getUniformLocation(pg,k)]));
// A soft shoreline generated from the current grid. Recalculate only after terrain is edited.
const tide=gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D,tide);
for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
gl.uniform1i(U.tidal,0);
let lastTide='';
function tideMap(){
 const key=S.land.join('');
 if(key===lastTide)return;
 lastTide=key;
 const w=320,field=new Uint8Array(w*w).fill(255);
 for(let n=0;n<1024;n++)if(S.land[n]){
  const start=((n>>5)*8+32)*w+(n%32)*8+32;
  for(let j=start;j<start+8*w;j+=w)field.fill(0,j,j+8)
 }
 for(let j=w+1;j<w*w-w-1;j++)field[j]=min(field[j],field[j-1]+8,field[j-w]+8,field[j-w-1]+11,field[j-w+1]+11);
 for(let j=w*w-w-2;j>w;j--)field[j]=min(field[j],field[j+1]+8,field[j+w]+8,field[j+w-1]+11,field[j+w+1]+11);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,w,0,gl.RED,gl.UNSIGNED_BYTE,field)
}
tideMap();
const square={id:'quad',v:[-1,0,-1,-1,0,1,1,0,1,1,0,-1],f:[0,1,2,0,2,3],c:[1,1],tint:1};
const rot=(x,z,a)=>[x*cos(a)+z*sin(a),z*cos(a)-x*sin(a)];
function smoothNormals(m){
 if(!m.smooth?.length)return null;
 const {v,f}=m,acc=new Float32Array(v.length),mask=new Uint8Array(v.length/3);
 for(let i=0;i<m.smooth.length;i+=2)mask.fill(1,m.smooth[i],m.smooth[i+1]);
 for(let i=0;i<f.length;i+=3){
  if(!mask[f[i]])continue;
  let a=f[i]*3,b=f[i+1]*3,c=f[i+2]*3;
  let x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],l=v[c]-v[a],k=v[c+1]-v[a+1],h=v[c+2]-v[a+2];
  let u=y*h-z*k,w=z*l-x*h,d=x*k-y*l,g=Math.hypot(u,w,d)||1;
  for(let p of [a,b,c]){acc[p]+=u/g;acc[p+1]+=w/g;acc[p+2]+=d/g}
 }
 for(let i=0;i<v.length;i+=3)if(mask[i/3]){
   const r=Math.hypot(acc[i],acc[i+1],acc[i+2])||1;
   acc[i]/=r;acc[i+1]/=r;acc[i+2]/=r
 }
 return {acc,mask}
}
function build(m){
 const sm=smoothNormals(m);
 const {v,f,c}=m,M=[],va=gl.createVertexArray(),instance=gl.createBuffer();
 let top=-50,bottom=50,span=.1;
 for(let i=0;i<v.length;i+=3){top=Math.max(top,v[i+1]);bottom=Math.min(bottom,v[i+1]);span=Math.max(span,Math.hypot(v[i],v[i+2]))}
 m.h=top;m.span=span;
 for(let i=0;i<f.length;i+=3){
  let a=f[i]*3,b=f[i+1]*3,d=f[i+2]*3,x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],l=v[d]-v[a],k=v[d+1]-v[a+1],h=v[d+2]-v[a+2],n=[y*h-z*k,z*l-x*h,x*k-y*l],len=Math.hypot(...n)||1,clr=c[i/3];
  for(let j of [a,b,d])M.push(v[j],v[j+1],v[j+2],...(sm&&sm.mask[j/3]?[sm.acc[j],sm.acc[j+1],sm.acc[j+2]]:n.map(x=>x/len)),...rgb(clr),m.mat&&m.mat[i/3]>1?-m.mat[i/3]:+(clr===m.tint))
 }
 gl.bindVertexArray(va);m.geo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.geo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(M),gl.STATIC_DRAW);
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i==2?4:3,gl.FLOAT,false,40,i*12)}
 gl.bindBuffer(gl.ARRAY_BUFFER,instance);
 for(let i=3;i<6;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,(i-3)*16);gl.vertexAttribDivisor(i,1)}
 Object.assign(m,{va,instance,count:f.length})
}
[...models,square].forEach(build);db.quad=square;
let batches=new Map(),pickMap=[],zoomFactor=1;
function point(x,y,z){
 const [u,d]=rot(x-cam.x,z-cam.z,-cam.a),sc=innerWidth/cam.w;
 return [innerWidth/2+u*sc,innerHeight/2+(d*sin(cam.b)-y*cos(cam.b))*sc]
}
function ground(u,v,y=0){
 let sc=cam.w/innerWidth;
 let [x,z]=rot((u-innerWidth/2)*sc,((v-innerHeight/2)*sc+y*cos(cam.b))/sin(cam.b),cam.a);
 return [x+cam.x,z+cam.z]
}
function put(id,x,y,z,a=0,s=1,c=0,pick=0,kind=0,roll=0,highlight=false){
 let m=db[id],dims=Array.isArray(s)?s:[s,s,s],key=id+'/'+kind+'/'+highlight;
 let group=batches.get(key);if(!group){group={m,kind,highlight,data:[]};batches.set(key,group)}
 group.data.push(x,y,z,a,...dims,roll,...rgb(c||m.tint),pick)
}
function send(picking=false){
 gl.uniform2f(U.viewport,el.width,el.height);
 if(!roomMode())tideMap();
 gl.uniform1i(U.picking,picking);gl.uniform1i(U.grid,editing&&!roomMode());
 gl.uniform4f(U.cam,cam.x,cam.z,2/cam.w,2/cam.w*el.width/el.height);
 gl.uniform4f(U.lens,cos(cam.a),sin(cam.a),cos(cam.b),sin(cam.b));gl.uniform1f(U.time,tick);
 let color=makingIcons||editing?[1,1,1]:daylight(sky,preparingIndoor());
 if(roomMode()&&!preparingIndoor())color=color.map(c=>c*.82+.18);
 gl.uniform3f(U.light,...color);
 gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 let transparent=false;
 for(let {m,kind,highlight,data} of [...batches.values()].sort((a,b)=>+(a.kind===1||a.kind===2||a.kind===7)- +(b.kind===1||b.kind===2||b.kind===7))){
  if(kind===1||kind===2||kind===7){
   if(picking)continue;
   if(!transparent){transparent=true;gl.enable(gl.BLEND);gl.depthMask(false)}
  }
  const bright=['music','heartFx','starFx','flake'].includes(m.id);
  gl.uniform3f(U.light,...(bright?[1.18,1.13,1.06]:kind===5?daylight(sky):['dress','adopt'].includes(screen)?[1,1,1]:color));
  gl.uniform1i(U.mode,kind);gl.uniform1f(U.amb,+highlight);gl.bindVertexArray(m.va);
  gl.bindBuffer(gl.ARRAY_BUFFER,m.instance);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
  gl.drawArraysInstanced(gl.TRIANGLES,0,m.count,data.length/12)
 }
 gl.depthMask(true);gl.disable(gl.BLEND)
}
function pick(x,y){
 draw(tick,true);if(!batches.size)return;
 let a=round(x*el.width/innerWidth),b=el.height-1-floor(y*el.height/innerHeight),v=new Uint8Array(4);
 gl.enable(gl.SCISSOR_TEST);gl.scissor(a,b,1,1);send(true);gl.readPixels(a,b,1,1,gl.RGBA,gl.UNSIGNED_BYTE,v);
 gl.disable(gl.SCISSOR_TEST);return pickMap[v[0]+256*v[1]]
}
let makingIcons=false;
const art={},tmp=document.createElement('canvas');tmp.width=tmp.height=144;
function iconCamera(m){
 const a=-.385,b=.495;
 let l=Infinity,r=-Infinity,top=Infinity,base=-Infinity;
 function include(v,dy,dz){
  for(let i=0;i<v.length;i+=3){
   const [u,d]=rot(v[i],v[i+2]+dz,-a),h=d*sin(b)-(v[i+1]+dy)*cos(b);
   l=min(l,u);r=max(r,u);top=min(top,h);base=max(base,h)
  }
 }
 include(m.v,0,0);
 if(m.id==='mill')include(db.sails.v,2.435,1.26);
 let [x,z]=rot(.5*(l+r),.5*(top+base)/sin(b),a);
 return {a,b,x,z,w:max(r-l,base-top)*1.066}
}
function photoIcons(){
 makingIcons=true;
 el.width=el.height=tmp.width;gl.viewport(0,0,tmp.width,tmp.height);
 for(let m of models.filter(m=>m.cat||m.id==="soil")){
  batches.clear();cam=iconCamera(m);
  put(m.id,0,0,0);if(m.id==='mill')put('sails',0,2.435,1.26);
  send();let ctx=tmp.getContext('2d');ctx.drawImage(el,0,0);
  let img=ctx.getImageData(0,0,tmp.width,tmp.height);for(let i=0;i<img.data.length;i+=4)if(!img.data[i]&&!img.data[i+1]&&!img.data[i+2])img.data[i+3]=0;
  ctx.putImageData(img,0,0);art[m.id]=tmp.toDataURL()
 }
 batches.clear();makingIcons=false;resetCam()
}
function shadow(x,z,r,h=0){
 if(r)put('quad',x+.132*r,.047+h,z-.084*r,0,[r*1.51,1,r*1.22],0,0,1)
}
function ring(x,z,r,h=0){put('quad',x,h+.079,z,0,[r,1,r],0,0,2)}
function visible(x,z,r){
 let [a,b]=point(x,0,z),pad=innerWidth/cam.w*r;
 return a>-pad&&a<innerWidth+pad&&b>-pad&&b<innerHeight+pad*2
}

// Small coloured ellipsoids and strokes, attached to the same deforming mesh as the jelly.
function buildFaces(){
 const src=db.slime,ink=0x42273e,peach=0xff7892,milk=0xfff9ed;
 for(const id of ['giggle','kiss','dizzy','curious','yawn','tune','proud','squint']){
  const m={id,tint:src.tint,smooth:src.smooth.slice(),v:src.v.slice(),f:[],c:[]};
  src.c.forEach((c,k)=>{
   let i=3*k,v=src.f[i]*3;
   if(c===src.tint||src.v[v+1]>.553||c===0xe8faff){
    m.f.push(src.f[i],src.f[i+1],src.f[i+2]);m.c.push(c)
   }
  });
  function dot(x,y,z,w,h,d,color=ink,theta=0){
   const n=10,r=6,a=m.v.length/3,ct=cos(theta),st=sin(theta);
   for(let j=0;j<=r;j++)for(let k=0;k<n;k++){
    let b=PI*(j/r-.5),u=2*PI*k/n,X=w*cos(b)*cos(u),Y=h*sin(b);
    m.v.push(x+X*ct-Y*st,y+X*st+Y*ct,z+d*cos(b)*sin(u))
   }
   m.smooth.push(a,m.v.length/3);
   for(let j=0;j<r;j++)for(let k=0;k<n;k++){
    let v=a+j*n+k,t=a+j*n+(k+1)%n;
    m.f.push(v,v+n,t,t,v+n,t+n);m.c.push(color,color)
   }
  }
  function stroke(x,y,z,X,Y,c=ink,h=.014){
   dot((X+x)*.5,(Y+y)*.5,z,.009+Math.hypot(X-x,Y-y)/2,h,.015,c,Math.atan2(Y-y,X-x))
  }
  for(let d of [-1,1]){
   const x=.173*d,h=.399,z=.427;
   dot(.296*d,.321,.377,id==='kiss'?.106:.079,.048,.039,peach);
   for(let k of [-1,1])dot(.285*d+.017*k,.323,.418,.005,.013,.005,0xffccbd,-.45);
   if(id==='dizzy'){
    for(let k=0;k<13;k++){
     let a=k*.7,b=a+.76,r=.008+.0055*k;
     stroke(x+cos(a)*r,h+sin(a)*r,.445,x+cos(b)*(r+.006),h+sin(b)*(r+.006),ink,.011)
    }
   }else if(id==='giggle'||id==='squint'){
    for(let side of [-1,1])stroke(x-.055*d,h,.44,x+.057*d,h+.05*side,ink,.017);
    if(id==='giggle')dot(.266*d,.362,.419,.02,.029,.015,0x93f6ff)
   }else if(id==='curious'||id==='proud'){
    const big=id==='curious'&&d<0;
    dot(x,h,z,big?.069:.047,big?.085:.054,.041);
    dot(x-.018,h+.022,.465,big?.025:.016,big?.025:.016,.01,milk);
    dot(x+.013,h-.025,.467,.009,.009,.006,0xffc97d);
    stroke(x-.045*d,big?.502:.47,.402,x+.048*d,big?.534:.501)
   }else{
    const m=id==='tune'?-.036:.028;
    for(let side of [-1,1])stroke(x,h,.439,x+.067*side,h+m);
    if(id==='kiss')dot(x,.463,.396,.024,.009,.011,ink,d*.26)
   }
  }
  if(id==='kiss'){
   for(let d of [-1,1])dot(0,.311+d*.019,.478,.038,.017,.012,ink,-d*.45)
  }else if(id==='giggle'||id==='yawn'||id==='tune'){
   const w=id==='giggle'?.119:id==='tune'?.052:.069,h=id==='yawn'?.085:.055;
   dot(0,.296,.47,w,h,.024);
   dot(0,.296-h*.5,.493,w*.683,h*.43,.009,peach);
   if(id==='giggle')dot(0,.329,.496,.066,.014,.007,milk)
  }else if(id==='curious')dot(.027,.31,.476,.029,.027,.018);
  else if(id==='proud')for(let d of [-1,1]){
   stroke(0,.317,.48,d*.045,.291);stroke(d*.045,.291,.478,d*.091,.319)
  }else for(let i=0;i<4;i++)stroke((i-2)*.039,.293+i%2*.031,.48,(i-1)*.039,.293+(1-i%2)*.031);
  db[id]=m;build(m)
 }
}
buildFaces();

// Touch games run locally. Only the successful care action is committed by the host.
const keepsakeHints=['轻摸头顶','轻点脸颊两侧','在身上左右来回揉','按住向上拨','按住不动一秒','邀请伙伴一起玩','唱完一段小调','点破五颗泡泡'];
const sealFaces=['bashful','kiss','giggle','dizzy','adore','wink','tune','proud'];
const sealIcons=['✿','♥','✧','↻','♡','∞','♫','◉'];
const likes=['翻跟头','追泡泡','挠痒痒','对唱','抱抱','脸颊亲亲'];
const tunes=[[0,1,2],[1,0,2],[2,2,0],[2,1,0],[0,2,1],[1,2,1]];
const syllables=['哆','咪','嗦'],chimes=[392,494,587.33];
let mini=null,tryFace=null;
const collected=p=>p.stamps?.filter(Boolean).length||0;
const roomGame=()=>['echo','pop','album'].includes(screen);
function pearl(x,y,z,r,a){
 if(r<.003)return;
 put('blob',x,y,z,0,r,0x94daff);
 put('blob',x+sin(a)*r*.83-cos(a)*r*.35,y+r*.39,z+cos(a)*r*.83+sin(a)*r*.35,0,r*.229,0xfffbfb);
 put('blob',x+sin(a)*r*.87+cos(a)*r*.34,y-r*.32,z+cos(a)*r*.87-sin(a)*r*.34,0,[r*.3,r*.111,r*.18],0xffc7e0)
}
function starCrown(p,x,y,z,turn,dim,lean,q){
 if(!p.garland)return;
 const [u,h]=dim;
 for(let n=0;n<10;n++){
  let a=n*.2*PI,r=.34*u,c=n%2?0xffeca0:0xff94ba;
  const X=x+sin(a+turn)*r+cos(turn)*lean*h*.56,Z=z+cos(a+turn)*r-sin(turn)*lean*h*.56;
  put('starFx',X,y+h*(.653+.021*cos(2*a)),Z,a+turn,.087*u,c,q,0,n*.38);
  put('blob',X+.044*u*sin(a+turn),y+h*(.66+.021*cos(2*a)),Z+.044*u*cos(a+turn),0,.027*u,0xfffcf3,q)
 }
}
function motionFor(i,t){
 let b=0,y=0,a=0,lean=0,emit='',r=responsePose;
 if(!r||r.i!==i)return {b,y,a,lean,emit};
 let f=t-r.start;
 if(f<0||f>2.9)return {b,y,a,lean,emit};
 let u=clamp(f/2.9,0,1),w=sin(PI*u),k=r.kind;
 if(k==='tickle'){lean=.26*sin(f*19)*w;b=.135*cos(f*26)*w;y=.088*abs(sin(f*11))*w;emit='starFx'}
 if(k==='kiss'||k==='cuddle'){
  b=-w*.125;lean=.163*sin(3*f)*w;emit='heartFx'
 }
 if(k==='spin'){
  const h=clamp((f-.09)/.72,0,1);
  a=gentle?.24*sin(h*2*PI):2*PI*h*h*(3-2*h);
  lean=.227*sin(f*10)*w;emit='starFx'
 }
 if(k==='bath'){lean=w*.167*sin(f*29);b=-.138*w*abs(sin(f*11))}
 if(k==='echo'||k==='pop'){y=.138*w*abs(sin(f*6));lean=.169*w*sin(f*6);emit=k==='echo'?'music':'starFx'}
 if(k==='talk')lean=.204*w*sin(f*3);
 return {b:b*motion,y:y*motion,a,lean:lean*motion,emit}
}
function replyArt(style,x,y,z,s,t){
 if(!style.emit)return;
 let f=t-responsePose.start;
 for(let j=0;j<4;j++){
  let u=(f-j*.27)/1.85;
  if(u<=0||u>=1)continue;
  const d=j%2?1:-1;
  put(style.emit,x+s*d*(.48+.13*sin(6*u)),y+s*(.36+.83*u),z+.17*s,cam.a,.113*s*sin(u*PI),style.emit==='music'?0x53ced6:0,0,0,d*u)
 }
}
function playPanel(p){
 if(screen==='album'){
  const n=collected(p);
  let body='<div class="stampGrid">'+memoryKinds.map((k,i)=>{
   const day=p.stamps?.[i];
   return '<button class="seal '+(day?'earned':'')+'" data-c="seal:'+i+'"><b>'+sealIcons[i]+'</b>'+memoryTitles[i]+'<small>'+(day?'第 '+day+' 天':'未收集')+'</small></button>'
  }).join('')+'</div>';
  shell(esc(p.name)+'的贴纸册　'+n+'/8',body+muted('点亮的贴纸可以回看表情，点灰色贴纸查看玩法。集齐后得到专属星花冠。'),n===8?btn('garland',p.garland?'收起星花冠':'戴上星花冠','primary'):btn('back','继续陪伴','primary'),'最喜欢'+likes[p.trait]+' · 每只团子都有自己的收藏');return
 }
 if(!mini||mini.i!==pid||mini.kind!==screen)return;
 let m=mini,done=m.done;
 if(screen==='echo'){
  let score='<div class="phrase">'+m.seq.map((v,k)=>'<i id="note'+k+'" class="n'+v+(k<m.hit?' yes':'')+'">'+syllables[v]+'</i>').join('')+'</div>';
  let keys='<div class="keys">'+syllables.map((v,k)=>'<button data-c="note:'+k+'" class="n'+k+'">'+v+'<small>'+['低','中','高'][k]+'</small></button>').join('')+'</div>';
  shell('一起唱小调',score+(done?noteBox('小小合唱团，今天也配合得刚好！'):keys),done?btn('echo','再来一段','primary')+btn('back','回去抱抱'):btn('listen','再听一遍','warm')+btn('freeSong','换首小调'),'听团子唱，再按上方的顺序点琴键。')
 }else{
  let score='<div class="drops">'+Array.from({length:5},(_,j)=>'<i class="'+(j<m.hit?'burst':'')+'">'+(j<m.hit?'✦':'')+'</i>').join('')+'</div>';
  shell('追泡泡　'+m.hit+' / 5',score+noteBox(done?'最后一颗变成了闪闪的小星星。':'点画面里的彩色泡泡，团子会跟着你的手指转头。慢慢来，不限时间。'),done?btn('pop','再玩一次','primary')+btn('back','回去抱抱'):btn('back','回到陪伴'));
  if(!done){
   let deck=document.createElement('div');deck.id='popDeck';
   for(let j=0;j<5;j++)if(!m.gone[j]){
    let b=document.createElement('button');
    b.setAttribute('aria-label','泡泡 '+(j+1));b.dataset.c='bubble:'+j;
    b.className='pearl color'+j;
    b.style.cssText='left:'+m.points[j][0]+'%;top:'+m.points[j][1]+'%;animation-delay:-'+(j*.56)+'s';deck.append(b)
   }
   $('sheet').append(deck)
  }
 }
}
function newActivity(k){
 let p=S.pets[pid],seq=tunes[p.trait].slice();
 if(p.stamps?.[6])seq.push(floor(Math.random()*3));
 if(mini?.i===pid&&mini.kind===k&&k==='echo')seq=seq.map((n,i)=>mod(1+(mini.seq[i]??n),3));
 mini={kind:k,i:pid,seq,gone:[],hit:0,done:false,play:0,note:-1,until:0,look:0,
 points:[[13,39],[31,18],[51,74],[72,18],[87,43]].map(([x,y])=>[x,y+8*Math.random()])};
 open(k);
 if(k==='echo')demo()
}
function singKey(m,v,index){
 m.note=v;m.until=performance.now()+425;
 ding(chimes[v]);ripple(pid,tick,.5);
 const n=$('note'+index);if(n)n.animate?.([{transform:'translateY(-7px) scale(1.17)'},{transform:'none'}],{duration:414})
}
function demo(){
 let m=mini;if(!m||screen!=='echo'||m.done)return;
 let generation=++m.play;
 m.hit=0;reply='听我唱一遍，也可以直接跟着弹。';renderUI();
 m.seq.forEach((v,i)=>setTimeout(()=>{
  if(mini!==m||m.play!==generation||screen!=='echo')return;
  singKey(m,v,i);
  if(i===m.seq.length-1){const tag=document.querySelector('.roomLabel');if(tag)tag.textContent='轮到你啦！'}
 },i*630+120))
}
function miniInput(k,i){
 let m=mini;
 if(!m||m.done||m.i!==pid||m.kind!==screen)return;
 if(k==='note'&&screen==='echo'&&int(i,0,2)){
  m.play++;singKey(m,i,m.hit);
  if(i!==m.seq[m.hit]){reply='再试一下「'+syllables[m.seq[m.hit]]+'」，前面的音都算数。';m.miss=true;renderUI();return}
  m.miss=false;m.hit++;reply='对啦！再来一个。'
 }else if(k==='bubble'&&screen==='pop'&&int(i,0,4)&&!m.gone[i]){
  m.gone[i]=true;m.hit++;m.look=(m.points[i][0]-50)/55;m.until=performance.now()+640;
  ripple(pid,tick,.65);ding(500+m.hit*66);reply=['啪！','好快呀！','左边还是右边？','还剩一颗！','全接住啦！'][m.hit-1];
  const b=document.querySelector('[data-c="bubble:'+i+'"]');if(b){
   const bounds=b.getBoundingClientRect();
   for(let j=0;j<7;j++){
    let spark=document.createElement('i');spark.className='dropSpark';spark.textContent=j%2?'✦':'·';
    spark.style.left=bounds.left+bounds.width/2+'px';spark.style.top=bounds.top+bounds.height/2+'px';
    $('fx').append(spark);
    const a=2*j*PI/7;
    spark.animate?.([{transform:'translate(0,0)'},{transform:'translate('+cos(a)*48+'px,'+sin(a)*48+'px)',opacity:0}],450);
    setTimeout(()=>spark.remove(),470)
   }
  }
 }else return;
 if(m.hit===(k==='bubble'?5:m.seq.length)){
  m.done=true;reply='太棒啦！';care(screen)
 }
 renderUI()
}
function readSeal(i){
 let p=S.pets[pid];if(!int(i,0,7)||screen!=='album')return;
 if(p.stamps?.[i]){
  tryFace={i:pid,face:sealFaces[i],until:tick+3.25};
  reply=memoryTitles[i]+' · 第 '+p.stamps[i]+' 天，和你一起解锁';ding();ripple(pid,tick,.45)
 }else reply=keepsakeHints[i];
 renderUI()
}
function playFace(t){
 if(screen==='album'&&tryFace?.i===pid&&t<tryFace.until)return tryFace.face;
 if(!mini||mini.kind!==screen||mini.done)return '';
 if(screen==='pop')return performance.now()<mini.until?'giggle':'curious';
 if(screen==='echo')return performance.now()<mini.until?(mini.miss?'squint':'tune'):'proud';
 return ''
}

const iconPaths={
 menu:'M5 8h22M5 16h22M5 24h22',center:'M4 11V4h7M21 4h7v7M28 21v7h-7M11 28H4v-7 M22 16a6 6 0 11-12 0 6 6 0 0112 0',
 rotate:'M5 13a11 11 0 11.5 8M5 5v8h8',
 undo:'M10 6l-7 7 7 7M3 13h16a8 8 0 010 16',redo:'M22 6l7 7-7 7M29 13H13a8 8 0 000 16',
 pair:'M12 10a4 4 0 11-8 0 4 4 0 018 0 M2 24q0-7 6-7t6 7M28 10a4 4 0 11-8 0 4 4 0 018 0M18 24q0-7 6-7t6 7',
 plus:'M5 16h22M16 5v22',minus:'M5 16h22',check:'M4 17l8 8L28 7',camera:'M4 9h6l2-4h8l2 4h6v18H4z M22 17a6 6 0 11-12 0 6 6 0 0112 0',
 back:'M21 5L10 16l11 11',end:'M7 7l18 18M25 7L7 25',
 grid:'M4 4h24v24H4zM12 4v24M20 4v24M4 12h24M4 20h24'
};
const illustrations={
 petals:'<g stroke="#b95168" fill="#ff9fb4"><path d="M15 26C-6 18 6 6 10 9 7-2 23-2 22 10 32 4 35 22 22 21 21 29 14 32 15 26Z"/><circle cx="16" cy="16" r="5" fill="#ffda7c"/></g>',
 orbit:'<g stroke="#734269"><circle cx="16" cy="16" r="10" fill="#f79dba"/><ellipse cx="16" cy="16" rx="15" ry="4" transform="rotate(-29 16 16)" fill="none"/><path d="m5 2 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#ffe489"/></g>',
 pair:'<g stroke="#805264"><path d="M2 20Q2 9 10 9T18 20Q18 26 10 26T2 20" fill="#95e3c5"/><path d="M13 19Q13 5 22 5T31 19Q31 25 22 25T13 19" fill="#fff7ef"/><path d="M6 18v1m5-1v1m8-4v1m6-1v1m-5 3q2 2 4 0"/></g>',
 wind:'<g stroke="#388797" stroke-width="2.4"><path d="M3 12h13a4 4 0 1 0-4-4M5 17h19a4 4 0 1 0-3-6M3 22h12a4 4 0 1 1-4 4"/></g>',
 snow:'<path d="M16 2v28M4 9l24 14M4 23 28 9M12 5l4 4 4-4M12 27l4-4 4 4M5 14l5-1-1-6m15 0-1 6 5 1M4 18l6 1-1 6m15 0-1-6 5-1" stroke="#58a8ca" stroke-width="2.2"/>',
 now:'<circle cx="16" cy="17" r="12.6" fill="#8bdaca"/><circle cx="16" cy="17" r="9.4" fill="#fff7dd"/><path d="M16 10v7l5 3M12 3h8M16 3v2"/><circle cx="16" cy="17" r="1.6" fill="#f98c60"/>',
 sun:'<g stroke="#e58d27"><circle cx="16" cy="16" r="8.5" fill="#ffca48"/><path d="M16 2v2M16 28v2M2 16h2M28 16h2M6 6l2 2M24 24l2 2M6 26l2-2M24 8l2-2"/><path stroke="#fff4b4" d="M11 15q1-4 5-4"/></g>',
 rain:'<path d="M16 2Q5 15 5 20a11 10 0 0 0 22 0Q27 14 16 2" fill="#88d9fc"/><path d="M10 17l2-4" stroke="#fff" stroke-width="3"/><path d="M12 21v1m8-1v1m-6 2q2 2 4 0"/>',
 coin:'<g stroke="#cf7922"><circle cx="16" cy="17" r="13" fill="#ef9e29"/><circle cx="16" cy="15" r="12" fill="#ffdb56"/><circle cx="16" cy="15" r="8.3" fill="#ffc335" stroke="#f3a223"/><path d="M16 9l4 6-4 6-4-6z" fill="#fff3aa" stroke="#f1aa39"/></g>',
 cut:'<path d="M4 27L15 13" stroke="#774736" stroke-width="6"/><path d="M4 26l11-13" stroke="#dfa35a" stroke-width="3.7"/><path d="M12 15l3-4 4 3-3 4z" fill="#ffcc66"/><path fill="#9fcdc9" d="M12 11Q21-3 30 7Q28 20 16 22Q25 15 22 10Q20 7 15 14Z"/><path stroke="white" stroke-width="1.8" d="M16 8q6-6 12-1"/><path stroke="#80523d" d="M6 21l3 2M9 18l3 2"/>',
 seed:'<g transform="rotate(-12 16 16)"><rect x="6" y="3" width="20" height="26" rx="3" fill="#ffcf76"/><path d="M6 9h20M6 24h20" stroke="#aa6537"/><path d="M10 6h11" stroke="#fff3b4"/><path fill="#f5823c" stroke="#ac5429" d="M12 15q2-3 7-1 4 2 0 5l-8 3z"/><path d="M18 14q-1-6 2-4l1 2q5-2 2 2l-3 1" fill="#73c360"/></g>',
 water:'<path fill="none" stroke="#2c697b" stroke-width="3.3" d="M20 13q11-9 10 3t-9 7M12 15Q12 3 20 5q5 2 4 9"/><path d="M12 24L3 13l3-2 9 6" fill="#77d4de"/><path d="M2 14l5-5 2 2-5 5z" fill="#ffc868"/><path fill="#4fb9d3" d="M10 12q7-2 15 0v13q-7 5-15 0z"/><path d="M10 14q7 3 15 0" stroke="#d2feff"/><path d="M17 17q-5 7 0 7t0-7" fill="#c5fdff" stroke="none"/>',
 build:'<path d="M5 17v11h22V17L16 7Z" fill="#ffdc92"/><path fill="#ef795d" d="M2 15L15 3h2l13 12-3 4-11-10L5 19z"/><path d="M13 28v-8q3-4 6 0v8" fill="#9d6549"/><path d="M22 5V2h4v7" fill="#ffa66a"/>',
 bag:'<path d="M11 10V6q1-5 10 0v4" fill="none" stroke-width="3"/><rect x="5" y="7" width="22" height="22" rx="7" fill="#efa257"/><path d="M6 13q9 7 20 0" stroke="#b76e43"/><rect x="9" y="18" width="14" height="8" rx="3" fill="#fff0a6"/><path d="M15 12h2v5h-2" stroke="#8b5135"/>',
 pets:'<g stroke="#705167"><path d="M3 22C4 10 10 7 16 7S28 10 29 22C30 31 2 31 3 22" fill="#94e4c2"/><path d="M16 8Q7 9 7 2q8-1 9 6Q17 1 25 2 23 8 16 8" fill="#b2d976"/><path d="M10 18v2m12-2v2m-8 1q2 3 4 0"/><path d="M6 22h3m14 0h3" stroke="#ff8396" stroke-width="2.7"/><path d="M9 14l3-2" stroke="white" stroke-width="2.5"/></g>',
 moon:'<path fill="#ffce53" d="M18 3C-3 1-2 30 16 29q11 0 13-13C19 23 10 11 18 3z"/><path fill="#ffe88a" d="M24 3l1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>',
 wish:'<g stroke="#9d4b55"><path d="M3 16C3 5 30 4 29 16Q27 27 16 30 5 28 3 16" fill="#ff8899"/><path d="M15 10Q7 14 4 8l6-1-3-4 7 1 3-3 3 4 6-1-3 4 5 2Q22 15 15 10" fill="#8bd3a3"/><path d="M10 17v1m12-1v1m-8 1q2 3 4 0"/><path d="M7 14h1m6 10h1m5-1h1" stroke="#ffedb3" stroke-width="2.6"/></g>',
 shop:'<rect x="5" y="12" width="22" height="16" rx="2" fill="#ffcb76"/><path d="M3 13L7 5h18l4 8q-4 6-8 0-5 6-10 0-4 6-8 0z" fill="#fb856e"/><path d="M12 6l-2 6m10-6 2 6" stroke="white" stroke-width="3"/><path d="M9 21h14M9 24h14" stroke="#a7603c"/>'
};
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="'+(illustrations[k]?'#3f5851':'currentColor')+'" stroke-width="'+(illustrations[k]?1.64:2.6)+'" stroke-linecap="round" stroke-linejoin="round">'+(illustrations[k]||'<path d="'+iconPaths[k]+'"/>')+'</svg>'}
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const hex=c=>'#'+c.toString(16).padStart(6,'0');
function face(p){return tinyFace(p)}
function btn(cmd,text,cls='',dis=false,title=''){return '<button data-c="'+cmd+'" class="'+cls+'" '+(dis?'disabled':'')+(title?' aria-label="'+title+'" title="'+title+'"':'')+'>'+text+'</button>'}
const ib=(cmd,k,title,cls='round',dis=false)=>btn(cmd,icon(k),cls,dis,title);
const pic=id=>'<img draggable="false" src="'+art[id]+'" alt="">',tag=x=>'<span class="badge">'+x+'</span>',title=x=>'<h3>'+x+'</h3>',muted=x=>'<small>'+x+'</small>',noteBox=x=>'<div class="note">'+x+'</div>',row=(content,control='',image='')=>'<div class="row">'+image+'<div class="grow">'+content+'</div>'+control+'</div>',opts=(...b)=>'<div class="opts">'+b.join('')+'</div>';

/* Fruit, catches and kitchen dishes share one palette across the tray, bag and shops. */
const morsels=[
 '<path d="M12 52C7 49 18 24 26 19Q39 11 46 24C55 39 15 57 12 52Z" fill="#ff8b39"/><path d="M17 38l6 4m2-17 6 5M34 36l3 3" stroke="#c45d34"/><path d="M34 18Q26-1 38 5L41 15Q50-2 54 8L46 17Q64 17 57 25L44 24Z" fill="#71ba58"/><path d="M22 32l4-6" stroke="#ffe6a1"/>',
 '<path d="M10 32C11 14 28 13 33 17C55 9 61 34 51 46C37 63 7 55 10 32Z" fill="#f9624a"/><path d="M30 18L20 9L31 12L37 5L37 14L50 12L40 20L43 26L33 21L24 26Z" fill="#64ac50"/><path d="M16 32q0-4 4-6" stroke="#ffcf98" stroke-width="4"/>',
 '<g transform="rotate(30 32 32)"><rect x="19" y="4" width="25" height="49" rx="13" fill="#ffd552"/><path d="M27 9v31M36 9v31M21 16h21M21 24h21M21 32h21" stroke="#eb9a39"/><path d="M34 59Q6 56 11 26Q29 32 34 59Z" fill="#a4d968"/><path d="M28 58Q31 37 53 22Q54 57 28 58Z" fill="#60b263"/></g>',
 '<path d="M30 20q-5-10 7-15l4 6-7 9" fill="#97ad4b"/><ellipse cx="20" cy="36" rx="15" ry="17" fill="#ee8530"/><ellipse cx="44" cy="36" rx="15" ry="17" fill="#ee8530"/><ellipse cx="32" cy="36" rx="13" ry="20" fill="#ffa639"/><path d="M28 24l-2 7" stroke="#ffe391" stroke-width="4"/>',
 '<path d="M32 57C23 56 3 32 12 20C20 10 48 10 53 23C58 33 39 57 32 57Z" fill="#f55175"/><path d="M31 14Q14 1 16 14L26 16L20 23L32 19L44 23L41 16Q60 3 36 11L32 6Z" fill="#78bd53"/><path d="M22 28v2m10-3v2m10-1v2M27 38v2m11-2v2m-6 5v1" stroke="#ffe8ac"/>',
 '<path d="M30 35L28 58Q48 57 49 41Q38 40 30 51" fill="#64ba69"/><g fill="#fffdf3"><circle cx="31" cy="13" r="10"/><circle cx="44" cy="22" r="10"/><circle cx="39" cy="35" r="10"/><circle cx="24" cy="35" r="10"/><circle cx="18" cy="21" r="10"/></g><circle cx="31" cy="24" r="9" fill="#ffce59"/>',
 '<path d="M21 17q11-16 17 0M21 46q13 14 17-2" fill="#489aba"/><path d="M46 28L59 17L56 32L60 46L46 38Q22 57 5 33Q18 7 46 28Z" fill="#76cbdf"/><path d="M9 38q16 13 33 1" stroke="#dbffed" stroke-width="3"/><circle cx="17" cy="30" r="2.5" fill="#35495a"/><path d="M26 21q6 10 0 21M32 30l6 6" fill="none"/>',
 '<ellipse cx="32" cy="46" rx="27" ry="10" fill="#fff8e9"/><path d="M17 21Q32 12 47 21L52 44Q32 54 12 44Z" fill="#ffcf6a"/><path d="M15 29L17 20Q29 9 47 20L49 28Q41 27 37 34T29 28Z" fill="#e87f46"/><ellipse cx="32" cy="20" rx="15" ry="5" fill="#fffdf2"/><circle cx="32" cy="13" r="8" fill="#f35164"/><path d="M33 8Q34 3 39 3" fill="none" stroke="#468753"/>',
 '<path d="M6 29Q10 57 31 55Q52 57 58 29Z" fill="#f6fff4"/><ellipse cx="32" cy="29" rx="26" ry="11" fill="#ffa448"/><path d="M14 43q19 11 36-1" stroke="#469fa6" fill="none"/><path d="M19 30l3-5M30 30l6 2M44 25l-2 4" stroke="#7dba54" stroke-width="5"/><path d="M18 18q-6-5 0-10M32 15q6-4 0-10M44 17q-5-3 0-8" stroke="#ca8c60" fill="none"/>'
];
const foodPic=j=>'<svg viewBox="0 0 64 64" class="foodPic" aria-hidden="true" stroke="#66412e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+morsels[j]+'</svg>';
const loves=(p,j)=>p.trait===j||j===7;
let snack=null,mouthTarget=null,chewingTo=0;
function tray(p){
 let full=p.food>=100,empty=!S.bag.some(n=>n>0);
 let status=full?'已经吃饱啦，明天再来吧':empty?'餐盘空了，先去菜田收获吧':'按住食物，拖到团子身上松手';
 let cards=S.bag.map((n,j)=>{
  let liked=loves(p,j);
  return '<button type="button" data-food="'+j+'" class="bite'+(liked?' fave':'')+(n?' stocked':' bare')+'" aria-label="'+names[j]+'，剩余 '+n+' 份'+(liked?'，喜欢':'')+'" '+(!n||full?'disabled':'')+'>'+
   '<span class="plate">'+foodPic(j)+'</span><span class="quantity">×'+n+'</span><span class="biteName">'+names[j]+'</span>'+(liked?'<span class="likes">♥</span>':'')+'</button>'
 }).join('');
 return '<div class="mealInfo"><div><strong>饱食 '+p.food+'</strong><div class="track"><i style="width:'+p.food+'%"></i></div></div><b>♥</b> 最爱'+names[p.trait]+'和布丁</div>'+
 '<div class="foodTray">'+cards+'</div><div id="mealTip" class="mealTip">'+status+'</div>'
}
function pointOnPet(x,y){
 let m=mouthTarget;
 if(!m||screen!=='feed'||m.i!==pid)return false;
 return ((x-m.x)/m.rx)**2+((y-m.cy)/m.ry)**2<=1.04
}
function guideSnack(x,y){
 if(!snack)return;
 snack.x=x;snack.y=y;
 let active=pointOnPet(x,y),m=mouthTarget;
 let g=$('morsel'),ring=$('feedGuide');
 let px=active?x*.27+m.x*.73:x,py=active?y*.23+m.y*.77:y-21;
 g.style.transform='translate('+px+'px,'+py+'px) translate(-50%,-50%) rotate('+(active?-9:8)+'deg) scale('+(active?.86:1.12)+')';
 g.hidden=false;
 if(m){
  ring.hidden=false;ring.classList.toggle('inRange',active);
  ring.style.cssText='left:'+m.x+'px;top:'+m.cy+'px;width:'+(2*m.rx)+'px;height:'+(2*m.ry)+'px';
 }
 if($('mealTip'))$('mealTip').textContent=active?'松手投喂 · '+names[snack.j]:'移到圈里，松手就能喂给它';
 if(active&&!snack.near)ding(739);
 snack.near=active
}
function resetSnack(){
 const s=snack;
 snack=null;$('feedGuide').hidden=true;$('morsel').hidden=true;
 if(s){
  if(document.body.hasPointerCapture(s.id))document.body.releasePointerCapture(s.id);
  if(screen==='feed')renderUI()
 }
}
function eatMotion(e){
 if(screen!=='feed'||!mouthTarget||e.i!==pid)return;
 chewingTo=performance.now()+740;
 const m=mouthTarget;
 let motion=document.createElement('span');motion.className='yum';motion.innerHTML=foodPic(e.j);
 motion.style.cssText='left:'+m.x+'px;top:'+m.y+'px';$('fx').appendChild(motion);setTimeout(()=>motion.remove(),750);
 for(let i=0;i<8;i++){
  const c=document.createElement('i');c.className='crumb';
  c.style.cssText='left:'+m.x+'px;top:'+m.y+'px;--tx:'+((i%2?1:-1)*(21+i*5))+'px;--ty:'+((i%3)*12-17)+'px;background:'+['#fff7c1','#ffbb47','#ff8b72'][i%3]+';animation-delay:'+(180+i*23)+'ms';
  $('fx').appendChild(c);setTimeout(()=>c.remove(),1140)
 }
 ding(392);setTimeout(()=>ding(loves(S.pets[e.i],e.j)?988:659),230)
}
$('sheet').addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-food]');
 if(!b||b.disabled||screen!=='feed'||snack||e.button!==0||!e.isPrimary)return;
 e.preventDefault();
 if(performance.now()<chewingTo||pending){toast('等我嚼完这一口！');return}
 let j=+b.dataset.food;
 snack={id:e.pointerId,j,i:pid,ox:e.clientX,oy:e.clientY,day:S.day,near:false};
 document.body.setPointerCapture(e.pointerId);b.classList.add('taken');
 $('morsel').innerHTML=foodPic(j);
 guideSnack(e.clientX,e.clientY)
});
window.addEventListener('pointermove',e=>{
 if(snack?.id===e.pointerId){e.preventDefault();guideSnack(e.clientX,e.clientY)}
},{passive:false});
window.addEventListener('pointerup',e=>{
 let s=snack;if(!s||s.id!==e.pointerId)return;
 const moved=Math.hypot(e.clientX-s.ox,e.clientY-s.oy)>8;
 let hit=moved&&s.i===pid&&pointOnPet(e.clientX,e.clientY);
 resetSnack();
 if(!hit){if(screen==='feed'){reply=moved?'刚才没接到，再试一次吧！':'按住食物，拖到我身边吧！';renderUI()};return}
 if(s.day!==S.day||!S.bag[s.j]||S.pets[s.i].food>=100){toast('餐盘已更新，重新选一份吧');return}
 request({op:'care',kind:'feed',i:s.i,j:s.j})
});
for(let type of ['pointercancel','lostpointercapture','blur','resize','pagehide'])window.addEventListener(type,e=>{
 if(snack&&(e.pointerId==null||snack.id===e.pointerId))resetSnack()
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&snack)resetSnack()});

function tinyFace(p){
 const c=hex(p.dye),b=hex(p.body),out='#563738';
 const head=['','<path d="M32 22Q13 20 16 6Q31 6 32 22" fill="#51ac54"/><path d="M32 22Q32 6 48 7Q47 20 32 22" fill="#a9d342"/>',
 '<path d="M14 23L19 10Q32 4 45 10L50 23Z" fill="#f6bc4e"/><path d="M17 16H47L48 21H16Z" fill="#ec6b61"/><rect x="6" y="20" width="52" height="6" rx="3" fill="#ffdc6c"/>',
 '<path d="M43 17Q29 5 32 23L43 19Q57 27 55 12Q52 8 43 17Z" fill="'+c+'"/><circle cx="43" cy="18" r="3" fill="#ffce56"/>',
 '<path d="M11 29L12 8L26 19M53 29L52 8L38 19" fill="'+c+'"/><path d="M15 22L15 14L21 20M49 22L49 14L43 20" fill="#f9828d" stroke="none"/>',
 '<path d="M19 21L15 6L25 13L32 2L39 13L49 6L45 21Z" fill="'+c+'"/><circle cx="32" cy="15" r="3" fill="#ed6764"/>',
 '<g transform="rotate(-12 32 17)"><circle cx="32" cy="8" r="4" fill="#ffd858"/><ellipse cx="32" cy="15" rx="21" ry="8" fill="'+c+'"/></g>'][p.hat];
 return '<svg class="portrait" viewBox="0 0 64 64" stroke="'+out+'" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="33" cy="58" rx="24" ry="4" fill="#5e5f411a" stroke="none"/><path d="M4 44Q7 17 30 16Q53 14 60 42Q65 59 33 59Q1 59 4 44" fill="'+b+'"/><path d="M7 45Q26 61 57 44Q57 57 32 57Q10 57 7 45" fill="#443a681e" stroke="none"/>'+
 '<g fill="'+out+'"><ellipse cx="21" cy="36" rx="2.3" ry="3.4"/><ellipse cx="43" cy="36" rx="2.3" ry="3.4"/><path d="M29 41q3 3 6 0" fill="none" stroke-width="2.2"/></g>'+
 '<g stroke="none"><ellipse cx="14" cy="41" rx="4.4" ry="2.5" fill="#ff8899"/><ellipse cx="50" cy="41" rx="4.4" ry="2.5" fill="#ff8899"/><ellipse cx="20" cy="25" rx="4" ry="2.5" fill="#fff" transform="rotate(-24 20 25)"/></g>'+
 (p.face?'<g fill="'+(p.face===2?'#36415e':'none')+'" stroke-width="2.5"><circle cx="21" cy="36" r="8"/><circle cx="43" cy="36" r="8"/><path d="M29 36h6"/></g>':'')+head+
 (p.neck===1?'<path d="M9 47Q32 55 55 47L55 51Q32 61 9 51Z" fill="'+c+'"/><circle cx="32" cy="55" r="3" fill="#ffcc49"/>':p.neck===2?'<path d="M32 51Q17 42 22 57L32 53Q47 62 42 47L32 51" fill="'+c+'"/><circle cx="32" cy="52" r="2" fill="#fff4ca"/>':'')+'</svg>'
}
function panelScene(){
 const set={
  pets:['cherry','mushroom','daisy'],owners:['oak','home','fence'],bag:['crate','market','barrel'],
  shop:['apple','market','crate'],seeds:['flowers','mill','apple'],journal:['cherry','mail','lamp'],
  team:['pine','tent','fire'],join:['pine','tent','fire'],menu:['apple','home','mill'],
  kitchen:['crate','bakery','apple'],
  help:['mail','well','flags'],rename:['pine','sign','flowers'],import:['oak','home','mail']
 }[screen];
 if(!set)return '';
 const first=S.pets[0],second=S.pets[1]||first;
 return '<div aria-hidden="true" class="frieze"><i>✦</i><i>✧</i>'+pic(set[0])+pic(set[1])+pic(set[2])+tinyFace(first)+tinyFace(second)+'</div>'
}
function seasonAir(t,ss){
 if(editing||sky.wet)return;
 for(let n=0;n<23;n++){
  const x=mod(4.91*n+t*(sky.kind===2?.638:.106),12)-6,z=mod(7.2*n+t*.073,11)-5.5,y=mod(n*5.62-t*.37,4);
  if(!visible(x,z,1.1))continue;
  if(sky.dark||ss===1&&sky.kind!==2){
   let light=.033+.018*sin(t*2+n);
   put('blob',x,.627+.4*sin(t*.65+n),z,0,light,0xffea88)
  }else put('blob',x+sin(t+n)*.291,y,z,n+t,[.047,.014,.082],[0xffccb9,0xffffaf,0xffaa53,0xf4fcff][ss],0,0,t*2+n)
 }
}

function butterfly(x,y,z,k,t,c=0xffc03b){
 const a=t*1.76+k;
 put('flutter',x+.29*sin(a),y+.132*sin(2*a),z+.164*cos(a),a,[.56+.34*abs(sin(12*t+k)),1,.85],c,0,0,.37*sin(t*9+k))
}
function picnicSky(t){
 put('quad',0,-4.7,0,0,125,0,0,5);
 for(let i=0;i<8;i++){
  const x=mod(3.37*i+t*.054,10)-5;
  put(i%3?'starFx':'heartFx',x,1.244+.38*sin(5*i+t*.4),-3.65,0,.061+.024*cos(t*1.4+i),i%3?0xffde81:0xff9dba,0,0,.325*sin(t+i))
 }
 for(let i=-5;i<=5;i++){
  let x=i*1.166;
  put('blob',x,-.88,-3.95+.19*cos(i),0,[1.4,1.21+.6*shake(i+41),1.12],i%2?0x95d3a3:0x77c5a0)
 }
 for(let i=0;i<14;i++){
  let x=mod(i*5.02+t*.15,10)-5;
  put('blob',x,1.06+.28*sin(t*.81+i)+1.52*cos(17*i),-2+.52*cos(i),t+i,[.045,.023,.081],i%3?0xfff1bc:0xffab96)
 }
}
function littleGarden(t,meal){
 const seasonColors=[0x9ad56d,0x88d674,0xf0bf64,0xeafafa];
 put('blob',0,-.58,0,0,[3.47,.712,2.76],0xe8ab6a);
 put('blob',0,-.4,0,0,[3.49,.715,2.83],seasonColors[season(S.day)]);
 let stand=meal?1:.87;
 put('festoon',0,.55,-1.775,0,1.05);
 for(let i=0;i<14;i++){
  let a=i*.47;
  put('grass',2.31*cos(a),.072,1.63*sin(a),a,1.1);
  if(i%2===0)put('sprinkles',2.49*cos(a),.081,1.73*sin(a),a,.945,i%3?0xffdd65:0xff967c)
 }
 for(let i of [-1,1]){
  put('bush',i*2.09,.067,-1.04,.1*i,1.25);
  put(i>0?'flowers':'daisy',i*2.19,.134,-.247,0,1.24);
  put('caps',i*2.22,.118,.81,.643,.716)
 }
 if(!sky.dark&&!sky.wet)butterfly(1.903,1.045,-.402,.33,t);
 if(meal){
  put('gingham',0,.316,.141,0,stand);
  put('basket',-1.534,.343,.58,.14,.994);
  put('jam',1.547,.349,.879,-.163,1.24);
  put('crop4',1.22,.34,.742,0,.66);
  put('daisy',1.54,.212,-.729,0,.824);
  shadow(-1.5,.58,.375,.29);shadow(1.55,.88,.223,.29)
 }else{
  put('daisy',-1.38,.193,-.539,0,1.11);
  put('flowers',1.128,.236,-.83,0,1.116);
  put('sprinkles',.928,.246,.938,0,.96,0xff9788);
  put('sprinkles',-.857,.234,1.047,0,.91,0xffeb45);
  if(['adopt','dress'].includes(screen)){
   put('blob',0,.232,.094,0,[1.422,.152,1.235],0xfabf61);
   put('blob',0,.267,.094,0,[1.356,.145,1.169],0xfff3c6)
  }
 }
}
function picnicCharacter(t,p){
 const meal=screen==='feed',live=!roomGame()&&!!homeOf(S,pid)&&!['dress','feed','adopt'].includes(screen);
 const visit=live&&screen==='pet'&&p.friend>=0&&S.pets[p.friend]&&!p.marks.includes('nap');
 const stamp=islandNow()/1000,elapsed=mod(stamp,20);
 const act=visit?floor(randomSeries((p.visitSeed||0)^floor(stamp/20))()*games.length):0;
 const duet=visit?duetPose(act,elapsed,0):null;
 picnicSky(t);
 if(live){
  put('room',0,0,0,0,1,p.wall);put('homely',0,0,0);
  put('bed',1.335,.048,-.46,0,.918,p.bed);put('quilt',1.335,.048,-.46,0,.918);
  put(furn[p.furn],-1.371,.049,-.738,.19,.676);
  if(p.rug===1)put('blanket',-.347,.062,.652,0,1);
  else if(p.rug===2)put('blob',-.321,.088,.68,0,[1,.029,.746],p.dye);
  shadow(-1.371,-.738,.414,.041);shadow(1.335,-.46,.848,.045);
  if(visit){
   const pose=duetPose(act,elapsed,1),x=1.176-pose.lean*.26,y=.112+pose.y,z=.924;
   shadow(x,z,.421,.06);
   look(S.pets[p.friend],x,y,z,-1.052+pose.twist,1.025,0,pose.b,pose.expression);
   duetEffect(act,elapsed,{x:-.428,y:.145+duet.y,z:.576},{x,y,z},1.13,cam.a,pid,p.friend)
  }
 }else littleGarden(t,meal);
 let r=responsePose,f=r&&r.i===pid?(t-r.start)/1.72:2;
 const bite=f<.79&&r?.kind==='feed';
 const eager=meal&&snack?.i===pid;
 const wave=squish(pid,t);let lift=.013*(1+sin(t*2.994));
 if(bite)lift=.128*abs(sin(f*PI*3));
 let x=live?-.428:0,z=live?.576:.17,y=live?.12:meal?.347:['adopt','dress'].includes(screen)?.405:.302;
 let scale=live?1.4:meal?2.34:2.04;
 const motionBeat=motionFor(pid,t);
 let turn=cam.a+(eager?clamp((snack.x/innerWidth-.5)*1.054,-.4,.4):sin(t*.83)*.093);
 if(visit&&f>1){turn=.914+duet.twist;lift=duet.y;x+=.24*duet.lean}
 if(!meal&&['pet','talk','play','visit'].includes(screen)&&(!live||p.friend<0)&&f>1)turn=sin(t*.81+pid)*.664;
 let sway=.03*sin(t*4);
 if(bite)sway+=.108*sin(f*PI*9)*(1-f);
 if(eager){sway=.032*sin(t*7);lift=snack.near?.128:.052}
 lift+=wave.y*scale;sway+=wave.b;
 let leaning=wave.lean;
 if(!meal&&['pet','play','talk','pop','echo','album'].includes(screen)){
  if(!visit&&screen==='pet'&&f>1.65){turn=cam.a+.26*sin(t*.76+pid);leaning+=motion*.057*sin(t*2.4+pid)}
  if(roomGame())turn=cam.a+.075*sin(t*2);
  if(screen==='pop'&&mini)turn+=mini.look*.69*clamp((mini.until-performance.now()+490)/560,0,1);
  if(screen==='echo'&&mini&&performance.now()<mini.until){
   let d=mini.note-1;leaning+=motion*d*.166;
   put('music',x+d*.95,y+scale*1.01,z,0,.21,[0xff7499,0x4ec490,0xffb632][mini.note])
  }
  if(!tryFace||screen!=='album'){
   turn+=motionBeat.a;lift+=motionBeat.y*scale;sway+=motionBeat.b;leaning+=motionBeat.lean;
   replyArt(motionBeat,x,y+lift,z,scale,t)
  }
 }
 const state=playFace(t)||(squeeze?.i===pid?(squeeze.swipes?'giggle':t-squeeze.start>.74?'bashful':'squint'):eager&&snack.near?'eager':eager?'spark':responseFace(p,pid,t,r)||
  (visit?duet.expression:screen==='play'?'spark':screen==='talk'&&f>=1?'wow':feeling(p,pid,t)));
 shadow(x,z,scale*.472*(1-min(.255,lift*.369)),y-.018);
 look(p,x,y+lift,z,turn,scale,pickMap.push({pet:pid})-1,sway,state,leaning);
 if(screen==='pet'){let [cx,cy]=point(x,y+lift+.38*scale,z+.11*scale),u=scale*innerWidth/cam.w;touchZone={i:pid,cx,cy,rx:.58*u,ry:.54*u}}
 if(meal){
  let [mx,my]=point(x,y+lift+.31*scale*(1+sway),z+.47*scale);
  const [cx,cy]=point(x,y+.35*scale,z+.16*scale);
  const unit=scale*innerWidth/cam.w;
  mouthTarget={x:mx,y:my,i:pid,cx,cy,rx:max(46,.629*unit),ry:max(44,.533*unit)};
 }
 if(f>=0&&f<1&&['pet','feed'].includes(screen)){
  if(r.kind==='bath')for(let j=0;j<17;j++){
   let phase=mod(f+j*.37,1),a=j*2.4+f;
   put('blob',x+cos(a)*.92,y+.3+phase*1.74,z+sin(a)*.9,0,.115*sin(phase*PI),j%3?0xc4f5ff:0xffffff)
  }
  if(r.kind==='play')put('blob',x-1.1+2.3*f,y+.57+abs(sin(f*PI*3)),z+.77,0,.174,0xff874b)
 }
 if(screen==='play')put('blob',1.605,.747+.32*abs(sin(t*3)),.85,0,.184,0xff874b)
}
function ambientIsland(t,ss){
 if(editing)return;
 for(let i=0;i<13;i++){
  let a=i*4.447+t*(i%2?.068:-.049);
  let x=(5.08+1.26*shake(i))*cos(a),z=(6.15+1.26*sin(i))*sin(a);
  if(!visible(x,z,1.12))continue;
  for(let j=0;j<3;j++){
   let u=x+.41*j,v=z+sin(i*6+j*2.25)*.317;
   if(at(S,floor(u),floor(v)))continue;
   let dir=Math.atan2(-cos(a),-sin(a))+(i%2?0:PI)+sin(t*4+i+j)*.181;
   put('minnow',u,-.332,v,dir,[.53+j*.096,.061,.62],i%3?0x278eaa:0x299db1)
  }
 }
 for(let j=0;j<34;j++){
  let x=mod(j*6.78+t*.065,16)-8,z=mod(j*11.88,19)-9.5;
  if(!at(S,floor(x),floor(z))&&visible(x,z,.64)){
   let size=.086*(.5+.5*sin(t*2.26+j*3.6))**3;
   if(size>.009){
    put('blob',x,-.33,z,0,[size*2.1,.009,size*.32],0xf8fff8);
    put('blob',x,-.328,z,0,[size*.47,.009,size*2.3],0xf8fff8)
   }
  }
 }
 seasonAir(t,ss);
 if(!sky.wet&&ss!==3&&!sky.dark){
  for(let i=0;i<4;i++){
   let a=i*1.644+t*.186,x=2.91*cos(a),z=2.87*sin(a);
   if(at(S,floor(x),floor(z)))butterfly(x,.812+sin(i+t)*.24,z,i,t,i%2?0xff8cac:0xffdf69)
  }
 }
}
function shoreBits(x,z,u,v,n,t){
 for(let [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(!at(S,x+dx,z+dz)){
  let seed=shake(n*7+dx+2*dz),w=.079+.066*sin(t*1.441+n);
  if(seed>.765){
   put('blob',u+.589*dx,-.313,v+.594*dz,0,dx?[w,.025,.14]:[.15,.026,w],0xfff9d9);
   put('blob',u+.734*dx+.164*dz,-.327,v+.721*dz+.167*dx,0,[.04,.014,.053],0xfff9dc)
  }
  if(seed<.125){
   put('blob',u+.47*dx,-.298,v+.47*dz,.31,[.472,.135,.497],0xffde9e);
   if(seed<.051)put('seastar',u+.706*dx,-.194,v+.71*dz,n,.637);
   else for(let i=0;i<2;i++)put('blob',u+.676*dx+dz*i*.207,-.191,v+.69*dz+dx*i*.18,0,[.111+i*.054,.089,.122],i?0xf2b168:0xf9f1c8)
  }
 }
}

function preparingIndoor(){
 return roomMode()&&!!homeOf(S,pid)&&!['outing','dress','feed','adopt'].includes(screen)
}
function weatherArt(t,ss,closeup=false){
 let kind=sky.kind,span=cam.w*(closeup?.71:1.19),cx=closeup?0:cam.x,cz=closeup?0:cam.z;

 if(kind===1){
  for(let i=0;i<(closeup?16:52);i++){
   const x=cx+mod(i*4.912+t*.34,span)-span/2+.184*sin(t*1.3+i);
   const y=mod(i*1.619-.46*t,4.96),z=closeup?mod(i*6.725,3)-3:cz+mod(i*5.247,span*2)-span;
   if(visible(x,z,3))put('blob',x,y,z,t+i,[.065,.016,.103],i%3?0xffafc3:0xfff2d3,0,0,t*1.9+i)
  }
 }
 if(kind<2)return;
 const snow=kind===4,breeze=kind===2;
 const count=closeup?36:snow?79:breeze?47:116;
 for(let j=0;j<count;j++){
  const scatter=shake(j+78);
  let x=mod(j*6.313+t*(breeze?1.85+scatter*.765:snow?.257:-.88),span)-span*.5+cx;
  let z=mod(j*4.732,span*2.25)-span*1.125+cz;
  let y=mod(j*13.546-t*(breeze?.43:snow?.69:5.9+scatter),5.94);
  if(closeup)z=mod(j*3.635,4)-3.31;
  if(breeze||snow)x+=.27*cos(j+t*2.22);
  if(!visible(x,z,3.6))continue;
  if(snow)put('flake',x,y,z,cam.a,.249+scatter*.103,0,0,0,t+j);
  else if(breeze)put('blob',x,y,z,t+j,[.034,.016,.105],[0xfca0a4,0xf6ed8b,0xb9d879,0xf69956][j%4],0,0,t*3);
  else{
   put('blob',x,y,z,cam.a,[.013,.138,.014],0xe8ffff,0,0,-.149);
   if(!closeup&&y<.74)put('quad',x-.132,at(S,floor(x),floor(z))?.054:-.322,z,0,.068+.153*(1-y/.74),0,0,2)
  }
 }
}
function climateIcon(v){
 return icon(v.kind===0?v.dark?'moon':'sun':['sun','petals','wind','rain','snow'][v.kind])
}
function faceTime(v){
 return climateIcon(v)+'<span><b>'+v.clock+'</b><small>'+v.label+' · '+weatherNames[v.kind]+'</small></span>'
}
function bulletin(){
 const roster=S.pets.map((p,i)=>row(esc(p.name)+'<small id="activity'+i+'"></small>',btn('observe:'+i,'去看看','primary'),face(p))).join('');
 shell('小岛此刻','<div id="overview"></div><div id="forecast"></div>'+title('团子们在做什么')+roster+title('菜田进度')+'<div id="gardenTime"></div>'+muted('天气由小岛模拟，每半小时更新。雨雪会浇灌菜田。午夜更新心愿、劳动奖励和相伴天数，离线也会计算作物生长。'),btn('journal','小岛手记')+btn('close','回岛上','primary'));
 updateBulletin(islandNow())
}
function updateBulletin(ms){
 if(!$('overview'))return;
 const v=sky;
 $('overview').className='overview'+(v.dark?' midnight':v.amber>.36?' dusk':'');
 $('overview').innerHTML='<div><b>'+v.clock+'</b><small>'+v.date+' · '+(guest?'房主时间':'当地时间')+'</small></div>'+climateIcon(v)+'<div><strong>'+v.label+' · '+weatherNames[v.kind]+'</strong><small>'+SEAS[season(S.day)]+'季第 '+(mod(S.day-1,7)+1)+' 日</small></div>';
 $('forecast').innerHTML=[1,2,3,4].map(k=>{
   const time=(v.slot+k)*HALF_HOUR,w=climate(S,time);
   return '<div><b>'+w.clock+'</b>'+climateIcon(w)+'<span>'+weatherNames[w.kind]+'</span></div>'
 }).join('');
 let scene=actorsAt(S,ms);
 S.pets.forEach((p,i)=>{if($('activity'+i))$('activity'+i).textContent=statusAt(i,scene)});
 let fields=S.items.filter(o=>o.k==='soil'&&o.c>=0);
 $('gardenTime').innerHTML=fields.map(o=>row(names[o.c],tag(ripe(o)?'可收获':o.wet?'约 '+matureIn(o,ms)+' 分钟':'等待浇水'),foodPic(o.c))).join('')||muted('还没有播种，试试把种子袋拖到菜田里。')
}

function pMealGreeting(){
 if(screen!=='feed')return '';
 const p=S.pets[pid];
 if(!p)return '一起吃点心吧！';
 return p.food===100?'肚子圆滚滚的，吃饱啦！':p.food<45?'肚子咕咕叫啦，想吃'+names[p.trait]+'！':'好香呀！今天吃点什么呢？'
}
let toastId,screenStamp='',toolHint='',lastUserTouch=0,roomDraft=0,roomTabs=0,newName='',lastScroll=0,editingPalette=false,watch=false;
const landNames=['海水','草地','土径','石板','红砖','木板','嫩草','浅沙'],landColors=['55c9e1','92cd66','efc996','bfb4a8','db8c6c','ac7348','b2d76e','f0dc99'];
function toast(str){if(!str)return;let t=$('toast');t.textContent=str;t.className='show';clearTimeout(toastId);toastId=setTimeout(()=>t.className='',2350)}
window.toast=toast;
function open(key){
 if(mini&&key!==mini.kind)mini=null;
 screen=key;reply='';dragged=null;$('drag').hidden=true;
 if(roomMode()){$('toast').className='';clearTimeout(toastId)}
 if(key==='adopt'){pid=S.pets.length;draft=pet(pid,friends[pid],pid%6);newName=draft.name}
 else if(['dress','housing'].includes(key)){draft=copy(S.pets[pid]);newName=draft.name}
 else draft=null;
 renderUI()
}
function close(){mini=null;tryFace=null;draft=null;screen='';reply='';editingPalette=false;renderUI()}
function showPet(i){if(!S.pets[i])return;pid=i;open('pet')}
function backAction(){
 if(guest&&!online)return false;
 if(screen==='outing'){open('buddies');return true}
 if(roomGame()||['buddies','dress','housing','play','talk','feed','visit'].includes(screen)){open('pet');return true}
 if(screen){close();return true}
 if(watch){watch=false;renderUI();return true}
 if(editing){if(plan||selected||gridPoint){clearPlan();renderUI()}else setEdit(false);return true}
 if(tool){tool='';renderUI();return true}
 return false
}
window.backAction=backAction;
function shell(name,content,footer='',sub=''){
 let is=roomMode(),panel=$('sheet'),old=panel.querySelector('.scroll'),offset=old&&screenStamp===screen?old.scrollTop:0;
 panel.className='dim'+(is?' room':'')+(screen==='feed'?' serving':'');
 let nested=roomGame()||['buddies','outing','dress','housing','feed','talk','visit','play'].includes(screen);
 panel.innerHTML=(is?'<div class="roomLabel">'+esc(reply||({buddies:'想邀谁一起玩？',outing:'来一起玩吧！',album:'点一点贴纸，看看那时的表情',echo:'跟我一起唱吧！',pop:'小心泡泡飞走啦！',pet:'点脸颊 · 左右挠痒 · 长按抱抱 · 上拨转圈',adopt:'我的第一颗小小愿望',housing:'布置自己的房间',dress:'换装预览 · 保存后同步',play:'一起接球吧',visit:'邀请小伙伴',feed:pMealGreeting(),talk:'听听它怎么说'})[screen])+'</div>':'')+
 '<section class="modal">'+(is?'':panelScene())+'<div class="bar">'+(nested?ib('back','back','返回'):'')+'<div class="grow"><h2>'+name+'</h2>'+muted(sub)+'</div>'+(screen==='join'?'':ib('close','end','关闭'))+'</div><div class="scroll">'+content+'</div>'+(footer?'<div class="sticky">'+footer+'</div>':'')+'</section>';
 screenStamp=screen;panel.querySelector('.scroll').scrollTop=offset
}
function hint(){
 if(editing){
  if(plan)return canFit(S,plan,selected||-1)||'轻点地面调整位置，再按「确认」';
  if(tab===0)return !landType?'涂抹挖水道 · 已放物件的格子会保留':joinLand?'绿色是新地形 · 金色是自动连接的草地':'自由铺设 · 可隔水新建小岛';
  return tab===1?'先选屋主，再选房型':'点已有物品可移动 · 从下方选择新物件'
 }
 return tool?({cut:'镰刀 · 点成熟作物收割',seed:'播种 · 点空田种下'+names[seed],water:'水壶 · 点已播种的田浇水'})[tool]:'拖动农具到田里  ·  点团子和它玩'
}
function chooseGoal(){
 const no=S.pets.findIndex((p,i)=>!homeOf(S,i));
 if(S.day%7===0&&!S.festival)return ['journal','季末活动',FEST[season(S.day)]];
 if(online||localDuo)return ['journal','双人约定',S.bonus?'奖励已领取':'一起劳动 '+min(2,S.work[0])+'/2  ·  '+min(2,S.work[1])+'/2'];
 if(no>=0)return ['home:'+no,'安家计划','给'+esc(S.pets[no].name)+'盖个家'];
 return ['journal','小岛手记',S.story?'看看今天的足迹':'今天有件小事']
}
function hud(){
 let d=S.day,ss=season(d),stage=$('hud'),labels=$('labels');
 if(screen){stage.innerHTML='';labels.innerHTML='';return}
 if(watch){stage.innerHTML='<div class="top"><div class="spacer"></div>'+ib('watch','end','退出观景')+'</div>';labels.innerHTML='';return}
 let ct='<div class="float">'+ib('resetCam','center','镜头回正')+ib('spin','rotate','转动镜头')+ib('zoomIn','plus','放大','round tiny')+ib('zoomOut','minus','缩小','round tiny')+'</div>';
 if(editing){
  let old=$('catalog')?.scrollLeft||0;
  labels.innerHTML='';
  let menu=['地形','家园','建筑','花木','围栏','庭院'];
  let shelf='';
  if(tab===0)shelf=landNames.map((n,i)=>btn('land:'+i,'<i style="background:#'+landColors[i]+'"></i>'+n,landType===i?'on':'')).join('');
  else if(tab===1){
   shelf=btn('owners',selectOwner<0?'选择屋主':face(S.pets[selectOwner])+esc(S.pets[selectOwner].name),'big')+houses.map(k=>btn('new:'+k,pic(k)+db[k].name,plan?.k===k?'on':'')).join('')
  }else{
   let list=models.filter(m=>m.cat===tab-1);
   if(tab===2)list.unshift(db.soil);
   shelf=list.map(m=>btn('new:'+m.id,pic(m.id)+(m.name||'菜田'),plan?.k===m.id?'on':'')).join('')
  }
  let prop=plan||byId(S,selected),info=tab===0?'<div class="linkRow">'+btn('autoLink',joinLand?'自动连地　开':'自动连地　关',joinLand?'primary':'')+btn('unite','连接全岛','warm')+'</div>':'';
  if(prop){
   let w=size(prop),name=prop.owner>=0?esc(S.pets[prop.owner].name)+'的家':db[prop.k].name||'菜田';
   info='<div class="editActions"><div class="grow">'+name+muted(w[0]+' × '+w[1]+' 格')+'</div>'+ib('rot','rotate','转动 90 度','')+(db[prop.k].tint?btn('tint','染色'):'')+(selected?btn('del','收起','negative'):'')+ib('cancel','end','取消','')+btn('place',selected?'保存':'确认','primary',!!canFit(S,plan,selected||-1))+'</div>'
  }
  stage.innerHTML='<div class="top">'+btn('done',icon('check')+'完成','roomBtn')+ib('undo','undo','撤销')+ib('redo','redo','重做')+'<div class="spacer"></div>'+(tab===0?btn('brush',brush+'×'+brush+' 笔刷'):btn('select','选择'))+'</div>'+ct+'<div class="foot"><div class="cap">'+esc(hint())+'</div>'+info+'<div class="build"><div class="tabs">'+menu.map((n,i)=>btn('tab:'+i,n,tab===i?'on':'')).join('')+'</div><div id="catalog" class="strip catalog">'+shelf+'</div></div></div>';
  $('catalog').scrollLeft=old;return
 }
 let goal=chooseGoal(),coop=online||localDuo;
 let top='<div class="top">'+btn('almanac','<span id="timeFace">'+faceTime(sky)+'</span>','date')+btn('shop',icon('coin')+S.gold)+'<div class="spacer"></div>'+btn('team',icon('pair')+(coop?'双人中':room?'等搭档':'双人'),'roomBtn'+(coop?' live':''))+ib('menu','menu','更多')+'</div>';
 let lower='<div class="tools">'+['cut','seed','water'].map((k,i)=>'<button class="'+(tool===k?'on':'')+'" data-tool="'+k+'" title="'+['镰刀','种子','水壶'][i]+'">'+icon(k)+(i===1?'<span class="count">×'+S.seeds[seed]+'</span><b class="down">⌄</b>'+names[seed]:i===0?'镰刀':'水壶')+'</button>').join('')+'</div>';
 const nav=[['pets','伙伴','pets'],['edit','造岛','build'],['shop','集市','shop'],['bag','背包','bag'],['almanac','岛况','now']].map(([k,n,i])=>btn(k,icon(i)+n,k==='edit'?'island':'')).join('');
 stage.innerHTML=top+(inUniverse?btn('universe',icon('orbit')+'回小宇宙','backSpace'):'')+btn(goal[0],icon('wish')+'<div><b>'+goal[1]+'</b>'+goal[2]+'</div><em>›</em>','goal')+ct+'<div class="foot">'+(localDuo?btn('switch','轮到 '+esc(S.players[me])+' · 换手','primary'):'')+'<div class="cap">'+esc(hint())+'</div>'+lower+'<div class="dock">'+nav+'</div></div>';
 labels.innerHTML='<div id="palLine" hidden></div>'+S.pets.map((p,i)=>'<button id="petTag'+i+'" data-c="pet:'+i+'">'+(p.food<40?'<i></i>':'')+esc(p.name)+'</button>').join('')+S.players.map((n,i)=>(coop||i===me)&&at(S,...S.moves[i])?'<span class="'+(i?'second':'')+'" id="marker'+i+'">'+(i===me?'我':esc(n))+'</span>':'').join('')
}
function meters(p){
 return '<div class="meters">'+['饱食','心情','亲密'].map((s,i)=>{let v=[p.food,p.joy,p.love][i];return '<div>'+s+' '+v+'<div class="track"><i style="width:'+min(100,v)+'%;background:'+['#e9ad54','#5cbb91','#ed8190'][i]+'"></i></div></div>'}).join('')+'</div>'
}
const swatches=(field,col)=>'<div class="swatches">'+palette.map(n=>'<button aria-label="选色 '+hex(n)+'" data-c="color:'+field+':'+n+'" class="'+(col===n?'on':'')+'" style="background:'+hex(n)+'"></button>').join('')+'<input type="color" aria-label="任意颜色" data-tint="'+field+'" value="'+hex(col)+'"></div>';
const choices=(field,labels)=>opts(...labels.map((n,i)=>btn('opt:'+field+':'+i,n,draft[field]===i?'on':'')));
function petPanel(){
 if(screen==='buddies'||screen==='outing')return friendsPanel();
 let p=S.pets[pid],name=p&&esc(p.name),h=homeOf(S,pid);
 switch(screen){
 case 'album':case 'pop':case 'echo':return playPanel(p);
 case 'pet':
  let ask=!p.marks.includes('wish')?'今日心愿　'+wishLines[wishIndex(p)]:p.food<45?'肚子在咕咕叫，想吃'+names[p.trait]+'。':!h?'想在岛上有间自己的小屋，你会选哪里呀？':p.joy<60?'今天一起玩接球吧。':p.love>=12?'我认得你的脚步声！':'你记得我的心愿，谢谢你！';
  shell(name+'　'+tag(stage(p)),meters(p)+'<div class="quote">'+esc(reply||ask)+'</div>'+
   '<div class="memoryRow">'+btn('echo','<b>♫</b> 唱小调')+btn('pop','<b>◌</b> 追泡泡')+btn('album','<b>✿</b> 贴纸 '+collected(p)+'/8')+'</div>'+
   opts(btn('petting','摸摸'),btn('talk','聊天'),btn('feed',foodPic(p.trait)+'喂食','warm mealButton'),btn('wash','洗澡'),btn('play','接球'))+
   opts(btn('buddies',icon('pair')+'找伙伴','pals'),btn('dress','自由换装','primary'),btn('home:'+pid,h?'搬家':'为它盖家','warm'),h?btn('housing','布置房间'):'',h?btn('visit','邀请串门'):'',h?btn('nap','小睡两分钟'):'',btn('spot','选玩耍地点'))+
   muted('长大条件为亲密 12 且满 1 天，再到亲密 42 且满 4 天。它最爱吃'+names[p.trait]+'。'),'',types[p.trait]+' · 喜欢'+likes[p.trait]+' · 相伴 '+p.age+' 天　·　'+(h?db[h.k].name:'还没有家'));break;
 case 'talk':{let q=conversation(p);shell('和'+name+'说话','<div class="quote">'+esc(reply||q[0])+'</div>'+opts(btn('say:0',q[1],'primary'),btn('say:1',q[2]))+muted('今天的陪伴会记进小岛手记。'));break}
 case 'feed':shell(name+'的野餐盘',tray(p));break;
 case 'visit':shell('邀请朋友来家里',S.pets.map((q,i)=>i===pid?'':row(esc(q.name),btn('invite:'+i,p.friend===i?'已到访':'来串门','primary',p.friend===i),face(q))).join(''));break;
 case 'play':{
  shell('和'+name+'接球',noteBox('球滚到黄色区域时，点一下接住它。')+'<div id="match"><i></i><button data-c="catch" aria-label="接住"><b></b></button></div>'+btn('catch','接球！','primary block'));break}
 case 'adopt':case 'dress':{
  let adopt=screen==='adopt';
  shell(adopt?'迎接新团子':'给'+name+'换装','<input id="petName" maxlength="10" placeholder="输入名字" value="'+esc(newName)+'">'+(adopt?title('性格')+choices('trait',types):'')+title('身体颜色')+swatches('body',draft.body)+title('头饰')+choices('hat',['不戴','嫩芽','草帽','蝴蝶结','猫耳','王冠','贝雷帽'])+title('眼镜')+choices('face',['不戴','圆框','墨镜'])+title('衣饰')+choices('neck',['不戴','围巾','领结'])+title('配饰主色')+swatches('dye',draft.dye)+muted('草帽、嫩芽和墨镜使用原色。'),btn('keepLook',adopt?'接回岛上':'保存装扮','primary'));break}
 case 'housing':
  shell(name+'的小家',title('墙面')+swatches('wall',draft.wall)+title('被子')+swatches('bed',draft.bed)+title('地毯')+choices('rug',['木地板','野餐格','圆绒毯'])+title('床边摆件')+choices('furn',furn.map(k=>db[k].name)),btn('keepRoom','保存房间','primary'));break
 }
}
function storePanel(){
 let buy=screen==='shop'||screen==='seeds',pick=screen==='seeds';
 let h=pick?'点一袋种子选中，再拖到空田。':buy?'集市 · '+S.gold+' 金币':'背包 · '+S.gold+' 金币';
 let text=opts(btn('seeds','选种子',pick?'on':''),btn('shop','购种',screen==='shop'?'on':''),btn('bag','出售',screen==='bag'?'on':''),btn('kitchen','厨房'));
 text+=(buy?S.seeds:S.bag).map((n,i)=>row(names[i]+' ×'+n+muted(buy?days[i]*10+' 分钟成熟 · '+SEAS[cSeason[i]]+'季双收':i===6?'团子垂钓带回的礼物':i>6?'手作料理':'可喂食或烹饪'),pick?btn('seed:'+i,i===seed?'已选中':'使用',i===seed?'on':'',n===0):buy?btn('buy:'+i,costs[i]+' 金币','warm',S.gold<costs[i]):btn('sell:'+i,'卖 '+round(prices[i]*(S.day%7?1:1.5))+' 金币','',n<=0),foodPic(i))).join('');
 shell(h,text)
}
function teamPanel(){
 let desc=guest?'你是搭档 · 岛屿进度由房主保存':online?'搭档已连接，双方可以同时操作':localDuo?'在同一部手机上轮流照顾小岛':'一人开房，另一人用浏览器加入';
 let body=noteBox(desc);
 if(guest)body+=btn('leave','离开房间','negative block');
 else if(room){
  const [addr,code]=room.split('|');
  body+='<p>搭档用手机浏览器打开</p><div class="link">'+esc(addr)+'</div>'+muted('六位房间码')+'<div class="link pin">'+code+'</div>'+opts(btn('copyRoom','复制邀请','primary'),btn('closeRoom','关闭房间','negative'))
 }else if(localDuo)body+=opts(btn('switch','换人操作','primary'),btn('closeRoom','回到单人'));
 else body+=bridge?btn('host','创建 Wi-Fi 房间','primary block')+btn('local','一台手机轮流玩','block'):noteBox('双机请用安卓安装包创建房间。搭档用浏览器输入房主显示的网址和房间码。')+btn('local','在本机轮流合作','primary block');
 body+=title('我们的约定')+S.players.map((n,i)=>row(esc(n)+(me===i?'（我）':''),tag(S.work[i]+' 次劳动'))).join('')+opts(btn('rename','改我的名字'),btn('almanac','小岛此刻'));
 body+=muted('双方各完成两次劳动可领 40 金币和一份莓果布丁。时间和天气跟随房主，午夜自动更新。请在可信的同一 Wi-Fi 下使用，房主保持前台，离开时关闭房间。');
 shell('双人小岛',body)
}
function renderUI(){
 if(snack&&screen!=='feed')resetSnack();
 document.body.dataset.view=screen||(editing?'editor':'farm');
 hud();
 if(!screen){$('sheet').innerHTML='';$('sheet').className='';screenStamp='';return}
 if(roomMode()){petPanel();return}
 switch(screen){
 case 'join':shell('登上朋友的小岛',noteBox('请连接房主所在的 Wi-Fi。让房主保持游戏在前台，在这里填入对方屏幕上的六位房间码。')+'<input inputmode="numeric" autocomplete="off" id="pin" maxlength="6" placeholder="六位房间码">'+btn('join','加入房间','primary block')+muted('每座岛限两位玩家，访客不覆盖个人存档。'));break;
 case 'progressCode':shell('恢复小岛存档',noteBox('粘贴之前复制的小岛存档，检查后再确认载入。')+'<textarea id="progressCode" rows="5" maxlength="500000" placeholder="在这里粘贴存档"></textarea>',btn('close','取消')+btn('restoreCode','检查存档','primary'));break;
 case 'menu':shell('啵啵岛 · 双人小岛',noteBox('第 '+S.day+' 天 · '+S.pets.length+' 只团子 · '+S.land.filter(Boolean).length+' 块陆地。'+(guest?'进度由房主保存。':saved?'已启用本机自动保存。':'自动保存不可用。'))+opts(btn('help','玩法指南','primary'),btn('team','双人合作'),btn('sound','音效 '+(sound?'开':'关')),btn('watch','观景模式'),btn('almanac','天气与动态','warm'))+opts(btn('journal','小岛手记'),btn('dew','露珠井'),btn('pair','团子合力'))+(!guest?opts(btn('save',inUniverse&&bridge?'复制存档':'导出存档'),btn('load',inUniverse&&bridge?'粘贴存档':'导入存档','',!!room||localDuo)):'')+(inUniverse?btn('universe','返回我们的小小宇宙','primary block'):'')+muted('双人小岛使用独立存档。双人房间内由房主保管小岛。'));break;
 case 'help':shell('在岛上过一天',noteBox('开局只有两只团子，先点上方的安家计划，选择屋主和房型，再在地面点一处绿色位置确认。红色代表还要填地或挪走物件。')+title('摸摸它，陪它成长')+'在伙伴里点「喂食」，按住餐盘中的食物，拖到团子身上，等它张嘴再松手。红心表示喜欢。轻点脸颊、来回挠痒、向上拨动或按住一秒，看看不同反应。试试唱小调、追泡泡，点贴纸册就能看到提示，集齐八张贴纸获得星花冠。还可以摸头、聊天、接球、洗澡和换装。每只都能有一个家，住下后能换床单和墙色，邀请朋友来玩。拖一只团子到另一只身上，或点「找伙伴」。它们会随机决定聊天、抛球、跳舞、贴贴、合唱或玩发条鸭。点「岛况」能找到正在读书、钓鱼、哼歌和玩玩具的团子。'+title('动手种田')+'拖镰刀到成熟的作物，拖种子到空田，拖水壶到未浇水的幼苗。也可点工具再点田。点种子袋可换种子。浇水后 10～30 分钟成熟，离线也计时。雨雪能自动浇水。没有体力限制。'+title('一格一格造岛')+'新铺的地形默认自动连接，金色预览代表补出的草地。关闭「自动连地」就能单独建岛。点「连接全岛」为所有分离的陆地补路，可以撤销。用海水挖水道。建筑和家具占据完整格子。点击已有物件可搬动、转向、改色。长按拖动地面扩建。两指移动或捏合，单指拖空地转镜头。右上角准星让镜头回正。'+title('双人生活')+'两人可以分工建房、浇水、种植和照顾团子。小岛昼夜跟随房主的现实时间，撤销针对全岛最近一步布置。',btn('close','去试试','primary'));break;
 case 'pets':case 'owners':{
 let home=screen==='owners';
 shell(home?'选一位屋主':'岛上的伙伴',(!home&&S.meeting?btn('watchPair','再看一次 · '+games[S.meeting.mode],'pals block'):'')+S.pets.map((p,i)=>row(esc(p.name)+'　'+tag(stage(p))+muted((homeOf(S,i)?'已入住':'等待小家')+' · 亲密 '+p.love+' · 饱食 '+p.food),btn((home?'home:':'pet:')+i,home?homeOf(S,i)?'搬家':'盖家':'陪伴','primary'),face(p))).join('')+(!home?opts(btn('adopt','领养新团子','warm',S.pets.length>=10),btn('pair','团子合力','',S.pair),btn('owners','安排住房')):''),'','每只团子都有自己的衣柜和小屋');break}
 case 'seeds':case 'shop':case 'bag':storePanel();break;
 case 'kitchen':shell('小岛厨房',[[0,4],[1,2,3]].map((arr,i)=>row(names[7+i]+muted(arr.map(k=>names[k]+' '+S.bag[k]+'/1').join(' · ')),btn('cook:'+(i+7),'制作','primary',arr.some(k=>!S.bag[k])),foodPic(i+7))).join('')+opts(btn('bag','背包'),btn('almanac','岛况')));break;
 case 'journal':shell('小岛手记',noteBox(SEAS[season(S.day)]+' '+(mod(S.day-1,7)+1)+' 日 · '+sky.clock+' '+weatherNames[sky.kind]+' · 已收成 '+S.harvest+' 份')+(S.day%7===0&&!S.festival?btn('fest','参加'+FEST[season(S.day)],'warm block'):'')+(!S.story?'<div class="quote">'+(S.day%2?'两只小团子捡到一篮野果。今天怎么分？':'一株小芽在小径边冒了头。要给它找哪位邻居？')+opts(btn('story:0','摆摊的小贩'),btn('story:1','果园的花匠'))+'</div>':'')+opts(btn('team','双人约定'),btn('almanac','岛况'),btn('owners','盖新家'))+S.logs.map(x=>row(esc(x))).join(''));break;
 case 'almanac':bulletin();break;
 case 'team':teamPanel();break;
 case 'rename':shell('我的名字','<input maxlength="10" id="playerName" value="'+esc(S.players[me])+'">',btn('name','保存','primary'));break;
 case 'import':shell('载入这座小岛？',noteBox('将以第 '+importing.day+' 天、拥有 '+importing.pets.length+' 只团子的存档替换当前小岛。可以先导出当前进度。'),btn('save','先备份')+btn('replace','确认载入','warm'));break;
 case 'tint':shell('更改主色',swatches('tint',plan.tint||db[plan.k].tint),btn('plain','使用原色')+btn('close','预览','primary'));break
 }
}

let chooseSpot=-1,context,needsRefresh=false;
function ding(n=554){
 if(!sound)return;
 try{context??=new (window.AudioContext||window.webkitAudioContext)();if(context.state==='suspended')context.resume();
 let osc=context.createOscillator(),gain=context.createGain(),t=context.currentTime;
 osc.type='sine';osc.frequency.value=n;osc.frequency.exponentialRampToValueAtTime(n*1.23,t+.1);
 gain.gain.setValueAtTime(.047,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.24);osc.connect(gain);gain.connect(context.destination);osc.start(t);osc.stop(t+.25)
 }catch{}
}
function flash(e){
 let x=innerWidth/2,y=innerHeight*.31;
 if(e.uid&&!roomMode()){let o=byId(S,e.uid);if(o){let [u,v]=center(o);[x,y]=point(u,.41,v)}}
 else if(e.i!==undefined&&!roomMode()&&S.pets[e.i]){let [u,v]=petPos(e.i,tick);[x,y]=point(u,.58,v)}
 let k=e.effect;
 for(let i=0;i<6;i++){let b=document.createElement('b');b.textContent=k==='heart'?'♥':k==='water'?'●':'✦';b.style.cssText='color:'+({water:'#279cdd',seed:'#efff75',heart:'#f86f86',cut:'#fff188'})[k]+';left:'+(x-10)+'px;top:'+(y+i*2)+'px;--dx:'+(i*21-54)+'px;animation-delay:'+(i*.045)+'s';$('fx').appendChild(b);setTimeout(()=>b.remove(),1350)}
}
function receive(e){
 if(e?.op==="clock"&&screen==="progressCode")return;
 if(e){
  if(e.i!==undefined&&S.pets[e.i]){
   if(['care','spot','adopt','dress'].includes(e.op)&&e.kind!=='nap')ripple(e.i,tick,e.kind==='feed'?.64:.94);
   if(e.op==='care')responsePose={i:e.i,kind:e.kind,j:e.j,start:tick}
  }
  if(e.op==='care'&&['tickle','spin','cuddle','kiss','echo','pop'].includes(e.kind)){
   const no=memoryKinds.indexOf(e.kind);if(sound)ding(352+no*27)
  }else if(e.kind==='feed'&&screen==='feed'&&pid===e.i)eatMotion(e);
  else if(e.effect){flash(e);ding(e.effect==='water'?690:554)}
  if(e.msg){
    if(roomMode()&&e.i===pid&&e.op==='care')reply=e.msg;
    else toast((e.who!==undefined&&e.who!==me?S.players[e.who]+' · ':'')+e.msg)
  }
  if(e.who===me&&['build','remove','undo','redo'].includes(e.op))clearPlan();
  if(e.op==='adopt'&&e.who===me){pid=e.i;draft=null;screen='pet'}
  if(['dress','decor'].includes(e.op)&&e.who===me){draft=null;screen='pet'}
  if(e.op==='together'&&e.who===me&&S.meeting){
   pid=e.i;outingPartner=e.j;outingMode=S.meeting.mode;draft=null;reply='';screen='outing';
   $('toast').className='';clearTimeout(toastId)
  }
  if(e.op==='spot'&&e.who===me)chooseSpot=-1;
  if(e.op==='care'&&screen==='visit'&&e.who===me)screen='pet'
 }
 if(screen==='outing'){
  let r=S.meeting;
  if(!r||!S.pets[outingPartner]||!([r.i,r.j].includes(pid)&&[r.i,r.j].includes(outingPartner)))screen='pet';
  else outingMode=r.mode
 }
 if(selected&&!byId(S,selected)){clearPlan();if(screen==='tint')screen=''}
 if(screen==='housing'&&!homeOf(S,pid)){draft=null;screen='pet'}
 if((dragged||gesture)&&!screen){needsRefresh=true;return}
 if(e&&e.who!==me&&['dress','adopt','rename','housing','play'].includes(screen))return;
 renderUI()
}
function clearPlan(){selected=null;plan=null;gridPoint=null;strokes.clear();overField=0}
function setEdit(on){editing=on;screen='';draft=null;watch=false;tab=on?0:tab;tool='';chooseSpot=-1;clearPlan();resetCam();renderUI()}
function chooseItem(o){
 selected=o.uid;plan=copy(o);gridPoint=center(o);tab=o.owner>=0?1:o.k==='soil'?2:db[o.k].cat+1;selectOwner=o.owner;renderUI()
}
function movePlan(x,z){
 if(!plan)return;let [w,h]=size(plan);
 plan.x=round(x-w/2);plan.z=round(z-h/2);gridPoint=[x,z]
}
function planHome(i){
 setEdit(true);tab=1;selectOwner=i;
 let o=homeOf(S,i);if(o){chooseItem(o);[cam.x,cam.z]=center(o);cam.z+=1;toast('点地面搬家，确认后生效')}
 else{newPlan('mushroom');toast('给'+S.pets[i].name+'选房型和位置，红色处需要先填地或挪开物件')}
 renderUI()
}
function newPlan(k){
 if(tab===1&&selectOwner<0)return open('owners');
 let o=tab===1?homeOf(S,selectOwner):null;
 if(o){chooseItem(o);toast('已有小屋。换房型前先收起原来那一间。');return}
 let pos=gridPoint||[cam.x,cam.z-1.4];selected=null;plan=piece(k,0,0,0,tab===1?selectOwner:-1);
 if(!gridPoint){
  let best=1e9;
  for(let z=-16;z<16;z++)for(let x=-16;x<16;x++){
   let cand={...plan,x,z};if(!at(S,x,z)||canFit(S,cand))continue;
   let [u,v]=center(cand),d=(cam.x-u)**2+(cam.z-1.6-v)**2;
   if(d<best){best=d;pos=[u,v]}
  }
 }
 movePlan(...pos);renderUI()
}
function place(){
 if(!plan)return;let o=byId(S,selected);
 let reason=canFit(S,plan,selected||-1);if(reason)return toast(reason);
 request({op:'build',k:plan.k,x:plan.x,z:plan.z,r:plan.r,tint:plan.tint,owner:plan.owner,uid:selected,ox:o?.x,oz:o?.z})
}
function care(kind,j){request({op:'care',kind,i:pid,j})}
function cmd(code){
 let [k,v,w]=code.split(':'),i=Number(v),p=S.pets[pid];
 if(['pet','dress','feed','visit','talk','play','seeds','kitchen','bag','shop','adopt','housing','pets','owners','journal','menu','help','almanac','team','rename','tint'].includes(k)&&k!=='pet'){open(k);return}
 switch(k){
 case 'back':backAction();break;
 case 'universe':backToUniverse();break;
 case 'restoreCode':loadFile($('progressCode').value.trim());break;
 case 'close':close();break;
 case 'watch':watch=!watch;close();break;
 case 'observe':{
  const p=actorsAt(S,islandNow()).poses[i];if(!p)break;
  close();cam.w=5.4;cam.x=p.x;cam.z=p.z-.12;cam.a=p.a-.52;cam.b=.59;break
 }
 case 'sound':sound=!sound;ding();renderUI();break;
 case 'home':planHome(i);break;
 case 'pet':showPet(i);break;
 case 'buddies':open('buddies');break;
 case 'together':request({op:'together',i:pid,j:i});break;
 case 'watchPair':if(S.meeting){pid=S.meeting.i;outingPartner=S.meeting.j;outingMode=S.meeting.mode;open('outing')}break;
 case 'album':tryFace=null;open('album');break;
 case 'seal':readSeal(i);break;
 case 'garland':request({op:'garland',i:pid});break;
 case 'echo':case 'pop':newActivity(k);break;
 case 'listen':demo();break;
 case 'freeSong':newActivity('echo');break;
 case 'note':case 'bubble':miniInput(k,i);break;
 case 'petting':care('pet');break;
 case 'wash':care('bath');break;
 case 'nap':care('nap');break;
 case 'say':care('talk',i);break;
 case 'invite':care('visit',i);break;
 case 'catch':{
  let area=$('match').getBoundingClientRect(),ball=$('match').querySelector('b').getBoundingClientRect();
  if(abs(ball.left+ball.width/2-area.left-area.width/2)<area.width*.118){
   if(screen==='play'){screen='pet';care('play');renderUI()}
  }else toast('差一点，再试一次！');break}
 case 'opt':if(v==='hat')draft.garland=false;draft[v]=+w;renderUI();break;
 case 'color':if(v==='tint')plan.tint=+w;else draft[v]=+w;renderUI();break;
 case 'keepLook':{
  if(!newName.trim())return toast('先给它起个名字吧');
  let a={...draft,name:newName.trim(),op:screen==='adopt'?'adopt':'dress',i:pid};
  request(a);break}
 case 'keepRoom':request({...draft,op:'decor',i:pid});break;
 case 'spot':chooseSpot=pid;close();tool='';toast('点一块空草地，选定玩耍位置');break;
 case 'edit':setEdit(true);break;
 case 'done':setEdit(false);toast(saved||guest?'布置已保存':'请导出存档');break;
 case 'select':case 'cancel':clearPlan();if(!tab)tab=2;renderUI();break;
 case 'tab':clearPlan();tab=i;if(tab===1)selectOwner=-1;$('catalog').scrollLeft=0;renderUI();break;
 case 'autoLink':joinLand=!joinLand;renderUI();toast(joinLand?'新地形将自动接到最近的陆地':'可以独立建岛，水道不会被自动填平');break;
 case 'unite':request({op:'unite'});break;
 case 'brush':brush=brush===1?3:brush===3?5:1;renderUI();break;
 case 'land':landType=i;renderUI();break;
 case 'new':newPlan(v);break;
 case 'rot':if(plan){let [x,z]=center(plan);plan.r=(plan.r+1)%4;movePlan(x,z);renderUI()}break;
 case 'plain':plan.tint=0;close();break;
 case 'del':request({op:'remove',uid:selected});break;
 case 'place':place();break;
 case 'undo':case 'redo':request({op:k});break;
 case 'resetCam':resetCam();break;
 case 'spin':cam.a+=PI/4;break;
 case 'zoomIn':cam.w=max(4,cam.w*.82);break;
 case 'zoomOut':cam.w=min(52,cam.w*1.2);break;
 case 'seed':seed=i;tool='seed';close();break;
 case 'buy':case 'sell':case 'cook':case 'story':request({op:k,j:i});break;
 case 'dew':case 'pair':case 'fest':request({op:k});break;
 case 'host':openRoom();break;
 case 'copyRoom':{let [url,pin]=room.split('|');bridge.copy('一起玩啵啵农场！连接同一 Wi-Fi，在浏览器打开 '+url+' ，输入房间码 '+pin);toast('邀请已复制');break}
 case 'local':localDuo=true;me=0;close();toast('同屏合作已开启，点换手轮流操作');break;
 case 'closeRoom':closeRoom();break;
 case 'switch':me=1-me;close();toast('轮到 '+S.players[me]+' 了');break;
 case 'join':join($('pin').value.trim());break;
 case 'leave':endGuest();break;
 case 'name':if(request({op:'name',name:$('playerName').value}))open('team');break;
 case 'save':download();break;
 case 'load':if(inUniverse&&bridge)open('progressCode');else if(bridge)bridge.load();else $('load').click();break;
 case 'replace':if(importing&&!guest&&!room&&!localDuo){S=importing;advance(S,Date.now());sky=climate(S,islandNow());islandEpoch=islandNow();importing=null;undoStack.length=redoStack.length=0;pid=0;chooseSpot=-1;store();setEdit(false);toast('欢迎回来！')}break
 }
}
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-c]');if(b&&!b.disabled){cmd(b.dataset.c);return}
 if(e.target===$('sheet')&&screen!=='join')backAction()
});
document.addEventListener('input',e=>{if(e.target.id==='petName')newName=e.target.value;let key=e.target.dataset.tint;if(key){let n=parseInt(e.target.value.slice(1),16)||1;if(key==='tint')plan.tint=n;else draft[key]=n}});
$('load').onchange=async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>500000)return toast('文件过大');loadFile(await f.text())};
document.addEventListener('keydown',e=>{if(e.key==='Escape')backAction();if(e.key==='Enter'&&screen==='join')cmd('join')});

const xy=e=>[e.clientX,e.clientY];
function fieldAt(x,y){
 let [u,v]=ground(x,y,.21),q=occupied(S,floor(u),floor(v));
 if(q?.k==='soil')return q;
 let best=.59,found=null;
 for(let o of S.items)if(o.k==='soil'){
  let [a,b]=point(o.x+.5,.437,o.z+.5),d=Math.hypot(a-x,b-y)*cam.w/innerWidth;
  if(d<best){best=d;found=o}
 }
 return found
}
function useTool(kind,q){if(q)request({op:'farm',uid:q.uid,kind,j:seed});else toast('请把农具拖到棕色菜田上')}
$('hud').addEventListener('pointerdown',e=>{
 let button=e.target.closest('[data-tool]');if(!button||dragged)return;
 e.preventDefault();let k=button.dataset.tool;dragged={id:e.pointerId,x:e.clientX,y:e.clientY,k,moved:false};button.setPointerCapture(e.pointerId);$('drag').innerHTML=icon(k)
});
window.addEventListener('pointermove',e=>{
 if(!dragged||dragged.id!==e.pointerId)return;
 let [x,y]=xy(e);
 if(Math.hypot(x-dragged.x,y-dragged.y)>7)dragged.moved=true;
 if(dragged.moved){overField=fieldAt(x,y)?.uid||0;$('drag').hidden=false;$('drag').style.transform='translate('+(x-29)+'px,'+(y-72)+'px) rotate(-15deg)'}
});
window.addEventListener('pointerup',e=>{
 if(!dragged||dragged.id!==e.pointerId)return;
 let g=dragged;dragged=null;overField=0;$('drag').hidden=true;
 if(g.moved){tool=g.k;useTool(g.k,fieldAt(...xy(e)))}
 else if(g.k==='seed'){open('seeds');return}
 else tool=tool===g.k?'':g.k;
 renderUI()
});
function stamp(x,z){
 let r=floor(brush/2);
 for(let j=floor(z)-r;j<=floor(z)+r;j++)for(let i=floor(x)-r;i<=floor(x)+r;i++)if(inside(i,j)&&strokes.size<128)strokes.add(idx(i,j))
}
function pinchInfo(){
 let [a,b]=[...pointers.values()];
 return {mid:[(a[0]+b[0])/2,(a[1]+b[1])/2],d:Math.hypot(a[0]-b[0],a[1]-b[1])}
}
function panBy(x,z){cam.x=clamp(cam.x+x,-15.5,15.5);cam.z=clamp(cam.z+z,-15.5,15.5)}
function pressFarm(o,x,z){
 if(chooseSpot>=0){request({op:'spot',i:chooseSpot,x,z});return}
 if(o?.pet!==undefined)return showPet(o.pet);
 if(o?.k==='soil'){
  if(tool)useTool(tool,o);
  else if(ripe(o))toast('成熟了！把镰刀拖到这里');
  else if(o.c<0)open('seeds');
  else toast(names[o.c]+(o.wet?' · 约 '+matureIn(o)+' 分钟后成熟':' · 该浇水了'));
  return
 }
 if(o?.owner>=0)return showPet(o.owner);
 if(o?.k==='well')return request({op:'dew'});
 if(o?.k==='market')return open('shop');
 if(o?.k==='pond'||!at(S,x,z))return;
 if(o?.k==='bakery'||o?.k==='home')return open('kitchen');
 if(o?.k==='wish'||o?.k==='mail')return open('journal');
 request({op:'move',x,z})
}
el.addEventListener('pointerdown',e=>{
 if(snack)return;
 if(screen){startPress(e);return}
 if(dragged)return;
 el.setPointerCapture(e.pointerId);let [u,v]=xy(e);pointers.set(e.pointerId,[u,v]);
 if(pointers.size>1){pinch=pinchInfo();gesture=null;strokes.clear();return}
 let pos=ground(u,v),hit=editing&&(!tab||plan)||watch||e.button?null:pickAt(u,v);
 let kind=e.button||e.shiftKey?'pan':editing?tab===0?'paint':plan?'place':hit?'select':'orbit':hit?.pet!==undefined?'pet':'orbit';
 gesture={u,v,hit,i:hit?.pet,kind,pos,origin:[...pos],camera:{...cam},moved:false};if(kind==='paint')stamp(...pos)
});
el.addEventListener('pointermove',e=>{
 if(squeeze?.id===e.pointerId){squeeze.dx=e.clientX-squeeze.x;squeeze.dy=e.clientY-squeeze.y;const s=squeeze,d=s.dx-s.anchor;if(abs(d)>.24*s.rx){if(s.dir&&Math.sign(d)!==s.dir)s.swipes++;s.dir=Math.sign(d);s.anchor=s.dx}return}
 if(!pointers.has(e.pointerId))return;
 let [u,v]=xy(e);pointers.set(e.pointerId,[u,v]);
 if(pointers.size>1){
  let now=pinchInfo(),p=ground(...pinch.mid);
  cam.w=clamp(cam.w*pinch.d/max(1,now.d),4,52);let q=ground(...now.mid);panBy(p[0]-q[0],p[1]-q[1]);pinch=now;return
 }
 let g=gesture;if(!g)return;
 g.pointer=[u,v];let dx=u-g.u,dy=v-g.v;if(Math.hypot(dx,dy)>6)g.moved=true;
 if(!g.moved)return;
 let next=ground(u,v);
 if(g.kind==='pan'){
  let [a,b]=rot(dx*cam.w/innerWidth,dy*cam.w/innerWidth/sin(cam.b),cam.a);
  cam.x=clamp(g.camera.x-a,-15.5,15.5);cam.z=clamp(g.camera.z-b,-15.5,15.5)
 }else if(g.kind==='orbit'){cam.a=g.camera.a-dx*.008;cam.b=clamp(g.camera.b+dy*.005,.382,1.481)}
 else if(g.kind==='select'||g.kind==='place'){
  if(g.kind==='select'){chooseItem(g.hit);g.kind='place'}
  movePlan(...next)
 }else if(g.kind==='paint'){
  let n=Math.ceil(Math.hypot(next[0]-g.pos[0],next[1]-g.pos[1])*2);
  for(let i=1;i<=n;i++)stamp(g.pos[0]+(next[0]-g.pos[0])*i/n,g.pos[1]+(next[1]-g.pos[1])*i/n)
 }
 g.pos=next
});
el.addEventListener('pointerup',e=>{
 if(endPress(e))return;
 pointers.delete(e.pointerId);let g=gesture;gesture=null;
 if(!g||screen||watch)return;
 if(g.kind==='pet'&&!g.moved)ripple(g.i,tick,.6);
 let [u,v]=xy(e),[x,z]=ground(u,v);
 if(g.kind==='paint'){if(strokes.size)request({op:'land',cells:[...strokes],j:landType,link:joinLand});strokes.clear()}
 else if(g.kind==='place'){movePlan(x,z);renderUI()}
 else if(g.kind==='select'){chooseItem(g.hit)}
 else if(g.kind==='pet'&&g.moved){
  let j=nearCompanion(g.i,u,v);
  if(j>=0)request({op:'together',i:g.i,j});
  else request({op:'spot',i:g.i,x:floor(x),z:floor(z)})
 }
 else if(!g.moved&&!editing&&g.kind!=='pan'){
  let o=g.hit;if(tool&&o?.pet===undefined){let f=fieldAt(u,v);if(f)o=f}
  pressFarm(o,floor(x),floor(z))
 }
 if(needsRefresh){needsRefresh=false;renderUI()}
});
window.addEventListener('pointercancel',e=>{endPress(e,true);pointers.delete(e.pointerId);gesture=dragged=null;overField=0;$('drag').hidden=true;strokes.clear()});
el.oncontextmenu=e=>e.preventDefault();
el.onwheel=e=>{e.preventDefault();cam.w=clamp(cam.w*Math.exp(clamp(e.deltaY,-140,140)*.0016),4,52)};
window.addEventListener('resize',()=>{if(!screen&&!editing)resetCam()});
document.addEventListener('pointerdown',()=>{
 if(!sound)return;
 try{context??=new (window.AudioContext||window.webkitAudioContext)();if(context.state==='suspended')context.resume()}catch{}
},{once:true,capture:true});
universeNavigation();sky=climate(S,islandNow());photoIcons();resetCam();renderUI();draw(0);requestAnimationFrame(loop);
if(guest){
 try{token=sessionStorage.getItem('ticket')||''}catch{}
 if(token){lastLink=Date.now();sync();pollTimer=setInterval(sync,340)}
}else{store()}
setInterval(wakeIsland,1000);
document.addEventListener('visibilitychange',wakeIsland);
window.addEventListener('pageshow',wakeIsland);

