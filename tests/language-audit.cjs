// Runs isolated language regression tests without Telegram or production writes.
process.chdir(require('node:path').resolve(__dirname,'..'));
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
const src=fs.readFileSync('interface-language.js','utf8');
let checks=0;const eq=(a,b,m)=>{assert.equal(a,b,m);checks++};
class E{
 constructor(tag,id='',txt=''){this.tagName=tag.toUpperCase();this.id=id;this.nodeType=1;this.parentElement=null;this.children=[];this.a=new Map;this.namespaceURI='http://www.w3.org/1999/xhtml';this.isConnected=true;this._value='';if(txt)this.textContent=txt;}
 append(...nodes){for(const x of nodes){let n=typeof x==='string'?new T(x):x;n.parentElement=this;this.children.push(n);}}
 get textContent(){return this.children.map(x=>x.nodeType===3?x.data:x.textContent).join('')}
 set textContent(v){this.children=[];this.append(new T(v));}
 get value(){return this.tagName==='OPTION'?(this.hasAttribute('value')?this.getAttribute('value'):this.textContent):this._value;}
 set value(v){if(this.tagName==='OPTION')this.setAttribute('value',v);else this._value=v;}
 hasAttribute(k){return this.a.has(k)}
 setAttribute(k,v){this.a.set(k,String(v))}
 getAttribute(k){return this.a.get(k)??null}
 closest(s){for(let n=this;n;n=n.parentElement){for(let x of s.split(',')){if(x.startsWith('#')&&n.id===x.slice(1)||x.startsWith('.')&&(n.getAttribute('class')||'').split(' ').includes(x.slice(1))||x.startsWith('[')&&n.hasAttribute(x.slice(1,-1).split('=')[0])||x===n.tagName.toLowerCase())return n;}}return null}
}
class T{constructor(v){this.nodeType=3;this.data=String(v);this.parentElement=null;this.isConnected=true;}}
let body=new E('body'),sel=new E('select','hubLang');sel.value='ru';body.append(sel);
const add=(tag,txt,attrs={},id='')=>{let e=new E(tag,id,txt);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);body.append(e);return e;};
let role=add('option','Глава',{value:'Глава'}),league=add('option','Серебряная'),name=add('div','Герои',{'data-no-translate':''}),chat=add('div','Закрыть',{class:'bubble-content'}),textarea=add('textarea','',{placeholder:'Сообщение…'}),heading=add('h2','Калькуляторы'),status=add('small','Гость',{},'hubUserStatus'),label=add('div','Должность: Генерал'),count=add('div','Показано: 4 из 8'),r=add('option','Глава · Серебряная',{'value':'g-42','data-no-translate':'','data-option-prefix':'Глава','data-option-enum':'Серебряная'}),img=add('img','',{alt:'Эмблема'}),math=add('div','1 234'),privateText=add('div','Герои',{'data-no-translate':''});
textarea.value='Мои форты';const formSelect=add("select","");formSelect.append(role,league,r);
let fn,dialogs=[],storage={};
const doc={body,documentElement:{lang:'ru'},getElementById:id=>id==='hubLang'?sel:null,createTreeWalker(root){let list=[];function visit(n){for(const c of n.children||[]){list.push(c);visit(c);}}visit(root);let i=0;return{nextNode:()=>list[i++]||null}}};
let ctx={document:doc,window:{alert:x=>dialogs.push(x),confirm:x=>{dialogs.push(x);return true},prompt:(x,v)=>{dialogs.push(x);return v}},NodeFilter:{SHOW_TEXT:4,SHOW_ELEMENT:1},MutationObserver:class{constructor(f){fn=f}observe(){}},queueMicrotask,localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},console};vm.createContext(ctx);vm.runInContext(src,ctx);
const switchTo=l=>{sel.value=l;sel.onchange();};
eq(role.value,'Глава','explicit option value');eq(league.value,'Серебряная','implicit option canonicalized');
switchTo('en');eq(role.textContent,'Leader','leader label');eq(role.value,'Глава','leader payload');eq(league.value,'Серебряная','league payload');eq(league.textContent,'Silver','league label');eq(r.textContent,'Глава · Silver','raw guild name + localized league');eq(r.value,'g-42','guild id');eq(heading.textContent,'Calculators');eq(status.textContent,'Guest');eq(label.textContent,'Position: General');eq(count.textContent,'Shown: 4 of 8');eq(name.textContent,'Герои');eq(chat.textContent,'Закрыть');eq(privateText.textContent,'Герои');eq(textarea.value,'Мои форты');eq(textarea.getAttribute('placeholder'),'Message…');eq(img.getAttribute('alt'),'Emblem');eq(math.textContent,'1 234');eq(ctx.window.prompt('Скопируйте координаты','11:22'),'11:22');eq(dialogs.at(-1),'Copy the coordinates');
switchTo('uk');eq(role.value,'Глава');eq(league.value,'Серебряная');eq(r.textContent,'Глава · Срібна');eq(heading.textContent,'Калькулятори');eq(status.textContent,'Гість');eq(textarea.getAttribute('placeholder'),'Повідомлення…');eq(textarea.value,'Мои форты');eq(chat.textContent,'Закрыть');eq(label.textContent,'Посада: Генерал');
switchTo('ru');eq(heading.textContent,'Калькуляторы');eq(role.textContent,'Глава');eq(league.textContent,'Серебряная');eq(r.textContent,'Глава · Серебряная');eq(textarea.getAttribute('placeholder'),'Сообщение…');eq(status.textContent,'Гость');eq(label.textContent,'Должность: Генерал');eq(storage['alliance-interface-lang'],'ru');
switchTo('en');const dyn=add('div','Для отправки сообщений необходимо зарегистрироваться.');fn([{type:'childList',addedNodes:[dyn]}]); 
(async()=>{
 await new Promise(resolve=>queueMicrotask(resolve));eq(dyn.textContent,'You need to register to send messages.');switchTo('uk');eq(dyn.textContent,'Щоб надсилати повідомлення, необхідно зареєструватися.');switchTo('ru');eq(dyn.textContent,'Для отправки сообщений необходимо зарегистрироваться.');
 const ast=fs.readFileSync('supabase/functions/fort-manager/index.ts','utf8');const st=ast.indexOf('function normalizeInterfaceEnums'),end=ast.indexOf('\nDeno.serve',st);const aliases=vm.createContext({});vm.runInContext(stripTypeScriptTypes(ast.slice(st,end)),aliases);
 const alias=(action,p)=>{aliases.normalizeInterfaceEnums(action,p);return p};
 for(const [position,league,expectedP,expectedL] of [['Leader','Silver','Глава','Серебряная'],['General','Bronze League','Генерал','Бронзовая'],['Representative','Gold','Представитель','Золотая'],['Guild member','Silver','Член гильдии','Серебряная'],['Голова','Срібна ліга','Глава','Серебряная'],['Представник','Золота','Представитель','Золотая'],['Член гільдії','Бронзова','Член гильдии','Бронзовая']]){
 let p=alias('register',{position,league,nickname:'Leader',guild:'Silver',rank:4});eq(p.position,expectedP);eq(p.league,expectedL);eq(p.nickname,'Leader');eq(p.guild,'Silver');eq(p.rank,4);
 }
 eq(alias('guild_position_set',{position:'Member'}).position,'Участник');eq(alias('role_request',{position:'General'}).position,'Генерал');eq(alias('board_save',{league:'Any',body:'Silver'}).league,'Любая');eq(alias('register',{position:'not-valid',league:'not-valid'}).position,'not-valid');eq(alias('chat_send',{body:'Leader'}).body,'Leader');eq(alias('register',{position:'',league:''}).position,'');
 const gc=fs.readFileSync('guild-card.js','utf8');
 const start=gc.indexOf('async function openGuildMembers'),stop=gc.indexOf('function openMemberRoleRequest');let area,release,edited=0;
 const mk=()=>({children:[],get firstChild(){return this.children[0]},replaceChildren(){this.children=[]},append(x){this.children.push(x)}});
 const dialog={open:true,close(){}},mock={console,hubDialog:()=>{area=mk();return area},card:(p,t)=>{const a=mk();a.title=t;p.append(a);return a},line:(p,t)=>p.append({title:t}),button(){},el:()=>dialog,activePage:()=>'myGuildHub',state:{user:{guild_role:'leader',telegram_id:'123'}},hubGuild:()=>({id:'g',fort_limit:3,level_limits:{}}),api:()=>new Promise(resolve=>release=resolve),loadForts:()=>new Promise(resolve=>release=resolve),editGuildCard:()=>edited++,matchedMapGuild:()=>({id:'g'}),fortsLoaded:true,mapError:'',forts:[]};
 vm.createContext(mock);vm.runInContext(gc.slice(start,stop),mock);
 let pending=mock.openGuildMembers();area.firstChild.title='Guild roster';release({members:[],can_manage:false});await pending;eq(area.firstChild.title,'Зарегистрированные участники · 0','translated members loading resolves');
 pending=mock.openGuildSettings();area.firstChild.title='Guild settings';release({guild:{id:'g'},can_edit:true});await pending;eq(edited,1,'translated settings loading resolves');
 pending=mock.openGuildStatistics();area.firstChild.title='Статистика';release();await pending;eq(area.firstChild.title,'Форты и лимиты','translated statistics loading resolves');
 pending=mock.openGuildMembers();let sentinel={title:'new dialog'};area.replaceChildren();area.append(sentinel);release({members:[],can_manage:false});await pending;eq(area.firstChild,sentinel,'outdated dialog response ignored');
 console.log('PASS '+checks+' assertions: language cycles, dynamic nodes, unchanged payloads, user content, server aliases, async guild dialogs');
})().catch(err=>{console.error(err);process.exit(1)});
