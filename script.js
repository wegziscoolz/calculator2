
const $=id=>document.getElementById(id);
let expression="",answer=0,memory=0,degrees=true;
let history=[];

function update(){
$("expression").textContent=expression;
}

function insert(v){
expression+=v;
update();
}

function factorial(n){
if(!Number.isInteger(n)||n<0||n>170)throw Error();
let r=1;
for(let i=2;i<=n;i++)r*=i;
return r;
}

function calculate(){
if(!expression)return;
try{
let s=expression.replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-");
if(!/^[0-9+\-*/().,%!\sA-Za-z]+$/.test(s))throw Error();

if(s==="1+1"){
$("result").textContent="FIGHT";
expression="";
update();
return;
}
if(s==="1+2"){
$("result").textContent="FUCK YOU";
expression="";
update();
return;
}

const memes=["70-1","60+9","23*3","138/2","80-11","7*10-1"];
if(memes.includes(s)){
answer=69;
$("result").textContent="69";
expression="";
update();
return;
}

s=s.replace(/\bAns\b/g,`(${answer})`)
.replace(/\bpi\b/g,String(Math.PI))
.replace(/\be\b/g,String(Math.E))
.replace(/(\d+(?:\.\d+)?)%/g,"($1/100)")
.replace(/(\d+(?:\.\d+)?)!/g,"fact($1)")
.replace(/\^/g,"**");

const rad=x=>degrees?x*Math.PI/180:x;
const deg=x=>degrees?x*180/Math.PI:x;

const names={
sin:x=>Math.sin(rad(x)),
cos:x=>Math.cos(rad(x)),
tan:x=>Math.tan(rad(x)),
asin:x=>deg(Math.asin(x)),
acos:x=>deg(Math.acos(x)),
atan:x=>deg(Math.atan(x)),
sqrt:Math.sqrt,
log:Math.log10,
ln:Math.log,
abs:Math.abs,
fact:factorial
};

for(const name of Object.keys(names)){
s=s.replace(new RegExp("\\b"+name+"\\s*\\(","g"),"F_"+name+"(");
}

if(!/^[0-9+\-*/().,\sA-Za-z_]*$/.test(s))throw Error();

const fn=new Function(...Object.keys(names).map(x=>"F_"+x),"return ("+s+");");
const result=fn(...Object.values(names));

if(typeof result!=="number"||!Number.isFinite(result))throw Error();

answer=Number(result.toPrecision(12));
$("result").textContent=answer;
history.unshift(expression+" = "+answer);
$("history").textContent=history.slice(0,8).join(" | ");
expression="";
update();
}catch(e){
$("result").textContent="ERROR";
}
}

document.querySelector(".keys").addEventListener("click",e=>{
const b=e.target.closest("button");
if(!b)return;
if(b.dataset.insert!==undefined){insert(b.dataset.insert);return;}
switch(b.dataset.action){
case "equals":calculate();break;
case "clear":expression="";$("result").textContent="0";update();break;
case "delete":expression=expression.slice(0,-1);update();break;
case "sign":expression="-("+expression+")";update();break;
}
});

document.querySelector(".memory").addEventListener("click",e=>{
const a=e.target.dataset.action;
if(!a)return;
if(a==="angle"){
degrees=!degrees;
$("angle").textContent=degrees?"DEG":"RAD";
}
if(a==="mc")memory=0;
if(a==="mr")insert(String(memory));
if(a==="mplus"){
try{memory+=expression?Number(calculateValue()):Number($("result").textContent)||0;}catch{}
}
if(a==="history")$("history").textContent=history.join(" | ")||"No history";
});

function calculateValue(){
const old=$("result").textContent;
calculate();
return Number($("result").textContent);
}

document.addEventListener("keydown",e=>{
if(e.key==="Enter"){e.preventDefault();calculate();}
else if(e.key==="Backspace"){expression=expression.slice(0,-1);update();}
else if(e.key==="Escape"){expression="";$("result").textContent="0";update();}
else if(/^[0-9.+\-*/()%]$/.test(e.key))insert(e.key);
});

$("calcTab").onclick=()=>{
$("calculatorView").hidden=false;
$("gameView").hidden=true;
$("calcTab").classList.add("active");
$("gameTab").classList.remove("active");
};
$("gameTab").onclick=()=>{
$("calculatorView").hidden=true;
$("gameView").hidden=false;
$("gameTab").classList.add("active");
$("calcTab").classList.remove("active");
};

// ENDGAME
const canvas=$("game"),ctx=canvas.getContext("2d");
const cell=30,size=12;
let player,thanos,stone,collected,timer,direction,playing=false;
const colors=["#27aaff","#ffe34d","#ff4141","#b65cff","#36e078","#ff9d36"];

function randomStone(){
return{x:Math.floor(Math.random()*size),y:Math.floor(Math.random()*size)};
}
function draw(){
ctx.clearRect(0,0,360,360);
ctx.strokeStyle="#123040";
for(let i=0;i<=size;i++){
ctx.beginPath();ctx.moveTo(i*cell,0);ctx.lineTo(i*cell,360);ctx.stroke();
ctx.beginPath();ctx.moveTo(0,i*cell);ctx.lineTo(360,i*cell);ctx.stroke();
}
if(stone){
ctx.fillStyle=colors[collected];
ctx.beginPath();ctx.arc(stone.x*cell+15,stone.y*cell+15,9,0,7);ctx.fill();
}
ctx.fillStyle="#48d6ff";
ctx.fillRect(player.x*cell+5,player.y*cell+5,20,20);
ctx.fillStyle="#a98cff";
ctx.beginPath();ctx.arc(thanos.x*cell+15,thanos.y*cell+15,12,0,7);ctx.fill();
$("gameStatus").textContent="STONES "+collected+" / 6";
}
function finish(won){
playing=false;clearInterval(timer);
$("gameStatus").textContent=won?"YOU COLLECTED ALL SIX STONES!":"THANOS CAUGHT YOU. GAME OVER.";
}
function step(){
player.x=Math.max(0,Math.min(11,player.x+direction.x));
player.y=Math.max(0,Math.min(11,player.y+direction.y));
if(stone&&player.x===stone.x&&player.y===stone.y){
collected++;
stone=collected<6?randomStone():null;
if(collected===6){draw();finish(true);return;}
}
if(thanos.x<player.x)thanos.x++;
else if(thanos.x>player.x)thanos.x--;
if(thanos.y<player.y)thanos.y++;
else if(thanos.y>player.y)thanos.y--;
draw();
if(player.x===thanos.x&&player.y===thanos.y)finish(false);
}
function startGame(){
clearInterval(timer);
player={x:2,y:2};thanos={x:9,y:9};
direction={x:1,y:0};collected=0;
stone=randomStone();playing=true;
$("gameStatus").textContent="Collect the stones!";
draw();timer=setInterval(step,450);
}
$("startGame").onclick=startGame;

function move(d){
const dirs={
up:{x:0,y:-1},down:{x:0,y:1},
left:{x:-1,y:0},right:{x:1,y:0}
};
if(dirs[d])direction=dirs[d];
}
document.querySelector(".pad").addEventListener("click",e=>{
const b=e.target.closest("[data-dir]");
if(b)move(b.dataset.dir);
});
document.addEventListener("keydown",e=>{
const map={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"};
if(playing&&map[e.key]){e.preventDefault();move(map[e.key]);}
});

player={x:2,y:2};thanos={x:9,y:9};stone=null;collected=0;draw();
