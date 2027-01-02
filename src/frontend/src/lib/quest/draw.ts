/**
 * Quest mode pixel-art renderer. Draws one 256x256 frame (16x16 tiles of
 * 16 px) onto a canvas context: terrain for each level, sprites, dangers,
 * the shroud, the boss-gate beacon and the red warning edge.
 */
import { paintTone, type TimeOfDay, windowSpots } from "./tod";
import type { Danger, DangerType, QuestState } from "./engine";
import { LEPRECHAUN } from "./leprechaun-art";
import { findTile, seeing } from "./engine";
import { SPRITES, type SpriteDef } from "../sprites";
import type { WizardState } from "./wizard";
import { POOF_TICKS } from "./wizard";
import { heroIsFemale } from "./hero-gender";
import { l4Blit } from "./l4-art";

let ctx: CanvasRenderingContext2D;
let lv = 1;
let map: string[] = [];
let tick = 0;
let sel = 0;

function hs(a: number, b: number, n?: number): number{n=n||0;let x=(a*374761393+b*668265263+n*2147483647)|0;x=(x^(x>>13))*1274126177|0;return((x^(x>>16))>>>0)/4294967295}
function R(ox: number, oy: number, x: number, y: number, w: number, h: number, c: string): void{ctx.fillStyle=c;ctx.fillRect(ox+x,oy+y,w,h)}
function at(r: number, c: number): string{return r<0||c<0||r>15||c>15?'x':map[r][c]}
function isNpc(ch: string): boolean{return ch>='1'&&ch<='6'}
function under(ch: string): string{if(ch==='@'||ch==='G')return(lv===3||lv===6)?'.':'p';if(isNpc(ch)||ch==='9'||ch==='L')return lv===5||lv===4?'p':'.';return ch}
function speck(ox: number, oy: number, r: number, c: number, base: string, dk: string, lt: string, n: number): void{R(ox,oy,0,0,16,16,base);for(let i=0;i<n;i++){const x=Math.floor(hs(r,c,i)*15),y=Math.floor(hs(r,c,i+9)*15);R(ox,oy,x,y,1,1,i%3?dk:lt)}}
function water(ox: number, oy: number, r: number, c: number, a: string, b: string, hl: string): void{R(ox,oy,0,0,16,16,a);for(let i=0;i<3;i++){const y=Math.floor(hs(r,c,i)*14)+1,x=(Math.floor(hs(r,c,i+5)*10)+(tick>>1)*(i+1))%12;R(ox,oy,x,y,4,1,b);R(ox,oy,x+1,y-1,2,1,hl)}}
function bridge(ox: number, oy: number, vert: boolean, wood: string, dk: string): void{R(ox,oy,0,0,16,16,wood);for(let i=0;i<16;i+=4){vert?R(ox,oy,0,i,16,1,dk):R(ox,oy,i,0,1,16,dk)}vert?(R(ox,oy,0,0,2,16,dk),R(ox,oy,14,0,2,16,dk)):(R(ox,oy,0,0,16,2,dk),R(ox,oy,0,14,16,2,dk))}
function tree(ox: number, oy: number, _r: number, _c: number, k: string, dk: string, lt: string, trunk: string): void{R(ox,oy,5,13,6,2,'rgba(0,0,0,.18)');R(ox,oy,7,9,2,5,trunk);R(ox,oy,3,2,10,8,k);R(ox,oy,4,1,8,2,k);R(ox,oy,2,4,12,4,k);R(ox,oy,4,3,3,2,lt);R(ox,oy,9,6,4,3,dk);R(ox,oy,5,8,5,2,dk)}
function peak(ox: number, oy: number, r: number, c: number, base: string, shade: string, snow: string, dk: string): void{R(ox,oy,0,0,16,16,dk);const px=4+Math.floor(hs(r,c,1)*8);for(let y=0;y<16;y++){const w=Math.floor(y*0.9)+1;R(ox,oy,px-w,y,w*2,1,base);R(ox,oy,px,y,w,1,shade)}for(let y=0;y<5;y++){const w=Math.floor(y*0.9)+1;R(ox,oy,px-w,y,w*2,1,snow)}}
/** Windows glow at dusk and at night. */
let winLit=false;
function house(ox: number, oy: number, r: number, c: number, big: boolean): void{const nh=(a: number,b: number)=>{const x=at(a,b);return x==='H'||(big&&x==='U')};const top=!nh(r-1,c),bot=!nh(r+1,c),l=!nh(r,c-1),rt=!nh(r,c+1);
 if(!big){if(top){R(ox,oy,0,0,16,16,'#c0513b');for(let y=2;y<16;y+=4)R(ox,oy,0,y,16,1,'#8f3a2a');if(l)R(ox,oy,0,0,1,16,'#8f3a2a');if(rt)R(ox,oy,15,0,1,16,'#8f3a2a')}
 else{R(ox,oy,0,0,16,16,'#efe3c8');R(ox,oy,0,0,16,1,'#a58f66');if(l)R(ox,oy,0,0,1,16,'#c9b88e');if(rt)R(ox,oy,15,0,1,16,'#c9b88e');if(bot){R(ox,oy,0,15,16,1,'#a58f66');
 if(l){R(ox,oy,1,1,14,2,'#a58f66');R(ox,oy,1,1,14,1,'#c9b88e');R(ox,oy,2,3,12,13,'#4a2e16');R(ox,oy,3,4,10,12,'#8f5f2e');R(ox,oy,3,4,10,1,'#a87a42');R(ox,oy,6,4,1,12,'#6a4220');R(ox,oy,9,4,1,12,'#6a4220');R(ox,oy,3,7,10,1,'#3a3a44');R(ox,oy,3,12,10,1,'#3a3a44');R(ox,oy,10,9,2,2,'#f2d56a');R(ox,oy,10,9,2,1,'#fff3b8');R(ox,oy,1,14,14,2,'#b8b0a0');R(ox,oy,1,14,14,1,'#d8d0c0');R(ox,oy,0,15,16,1,'#8a8478')}
 else{R(ox,oy,0,3,3,9,'#3f7a3a');R(ox,oy,13,3,3,9,'#3f7a3a');R(ox,oy,1,4,1,7,'#2a5a2a');R(ox,oy,14,4,1,7,'#2a5a2a');R(ox,oy,3,2,10,11,'#6a4524');R(ox,oy,4,3,8,9,(winLit?'#ffc95a':'#8fc0e8'));R(ox,oy,4,3,3,3,(winLit?'#fff0a8':'#c8e4f8'));R(ox,oy,7,3,2,9,'#6a4524');R(ox,oy,4,7,8,1,'#6a4524');R(ox,oy,2,12,12,2,'#7a4a24');R(ox,oy,3,11,2,2,'#e87a9a');R(ox,oy,7,11,2,2,'#f4c430');R(ox,oy,11,11,2,2,'#e87a9a')}}
 else{R(ox,oy,3,3,10,9,'#6a4524');R(ox,oy,4,4,8,7,(winLit?'#ffc95a':'#8fc0e8'));R(ox,oy,7,4,2,7,'#6a4524');R(ox,oy,4,7,8,1,'#6a4524')}}return}
 if(top){R(ox,oy,0,0,16,16,'#e0b63a');for(let y=2;y<16;y+=4)R(ox,oy,0,y,16,1,'#b38a1c');R(ox,oy,0,0,16,1,'#fff3b8');if(l)R(ox,oy,0,0,2,16,'#fff3b8');if(rt)R(ox,oy,14,0,2,16,'#b38a1c')}
 else{R(ox,oy,0,0,16,16,'#fbf9f2');R(ox,oy,0,0,16,1,'#c9a02a');if(l)R(ox,oy,0,0,2,16,'#e6dfcb');if(rt)R(ox,oy,14,0,2,16,'#e6dfcb');if(bot){R(ox,oy,0,14,16,2,'#c9a02a');if(!l&&!rt){R(ox,oy,4,3,8,11,'#7a5a2b');R(ox,oy,7,3,2,11,'#5b4220')}}else if(!l&&!rt){R(ox,oy,5,4,6,6,'#9fd0ee');R(ox,oy,5,4,6,1,'#c9a02a')}}}
function tile(r: number, c: number): void{tile0(r,c);const ch=map[r][c],ox=c*16,oy=r*16;if(ch==='G')gate(ox,oy);if(ch==='@')arrow(ox,oy,'#f2d56a',0)}
function gate(ox: number, oy: number): void{const P=({1:'#8b909b',2:'#6b4a2a',3:'#b23a2a',4:'#7b7f87',5:'#e0b63a',6:'#5a5668'}[lv as 1] as string);R(ox,oy,0,0,4,16,P);R(ox,oy,12,0,4,16,P);R(ox,oy,0,0,16,4,P);R(ox,oy,0,0,16,1,'rgba(255,255,255,.35)');R(ox,oy,5,4,6,5,'#c0392b');R(ox,oy,7,6,2,2,'#f8f4e8');R(ox,oy,5,9,2,2,'#c0392b');R(ox,oy,9,9,2,2,'#c0392b');arrow(ox,oy,'#f2d56a',9)}
function arrow(ox: number, oy: number, c: string, y: number): void{const o=((tick>>1)%3),yy=6+(y/3|0);R(ox,oy,5+o,yy,2,6,c);R(ox,oy,7+o,yy+1,2,4,c);R(ox,oy,9+o,yy+2,2,2,c)}
function tile0(r: number, c: number): void{const ch=map[r][c],ox=c*16,oy=r*16,u=under(ch);
 if(lv===1){
  if(u==='.'||u==='f'||u==='T')speck(ox,oy,r,c,'#78b858','#68a84c','#8ccb66',6);
  if(u==='p'){speck(ox,oy,r,c,'#d3bf92','#bda67a','#e4d4ae',4);R(ox,oy,0,5,16,1,'#c4ae82');R(ox,oy,8,0,1,16,'#c4ae82')}
  if(u==='f'){R(ox,oy,4,5,2,2,'#f08ab0');R(ox,oy,10,9,2,2,'#f6d84a');R(ox,oy,7,12,2,2,'#fff')}
  if(u==='T')tree(ox,oy,r,c,'#3f8a3f','#2f6f33','#63b25a','#6a4524');
  if(u==='M')peak(ox,oy,r,c,'#8b909b','#6f7480','#f3f6fa','#7c818c');
  if(u==='H')house(ox,oy,r,c,false);
  if(u==='~')water(ox,oy,r,c,'#4aa3df','#6dbcea','#c8e8fa');
  if(u==='=')bridge(ox,oy,true,'#a0703c','#6f4a24');
  if(u==='G'){peak(ox,oy,r,c,'#8b909b','#6f7480','#f3f6fa','#7c818c');R(ox,oy,2,3,12,13,'#d9c27a');R(ox,oy,4,5,8,11,'#2d2a22');R(ox,oy,2,3,12,2,'#f2d56a')}
 }else if(lv===2){
  if(u==='.'||u==='f'||u==='T'||u==='D'||u==='M'||u==='S'||u==='U')speck(ox,oy,r,c,'#3e7a3f','#356b36','#4f9150',6);
  if(u==='U'){R(ox,oy,2,7,12,9,'#6b4423');for(let y=8;y<16;y+=3)R(ox,oy,2,y,12,1,'#4a2e16');R(ox,oy,6,9,4,7,'#1c120a');R(ox,oy,7,10,2,6,'#3a2410');R(ox,oy,0,5,16,3,'#c79a44');R(ox,oy,1,3,14,3,'#b08a3a');R(ox,oy,3,1,10,3,'#9a7630');R(ox,oy,5,0,6,2,'#86652a');for(let x=1;x<15;x+=3)R(ox,oy,x,4+(x%2),1,3,'#7a5a20')}
  if(u==='p'){speck(ox,oy,r,c,'#9a7448','#85623a','#b08a5a',5)}
  if(u==='f'){R(ox,oy,5,9,1,3,'#e8e0c8');R(ox,oy,3,7,5,3,'#d04a3a');R(ox,oy,4,8,1,1,'#fff');R(ox,oy,10,11,3,2,'#f0d060')}
  if(u==='D'){R(ox,oy,0,0,16,16,'#17402a');R(ox,oy,1,2,8,7,'#1f5a35');R(ox,oy,7,5,8,8,'#1b4d2e');R(ox,oy,3,9,9,6,'#215f38');R(ox,oy,3,3,3,2,'#2d7a47')}
  if(u==='T')tree(ox,oy,r,c,'#2f7d3a','#255f2d','#4fa05a','#5a3b1e');
  if(u==='M'){R(ox,oy,0,0,16,16,'#3e7a3f');R(ox,oy,1,6,14,10,'#8a7a4e');R(ox,oy,3,3,10,5,'#9c8c5c');R(ox,oy,5,1,6,3,'#a89868');R(ox,oy,3,10,3,1,'#6a5b36');R(ox,oy,9,12,4,1,'#6a5b36')}
  if(u==='~'||u==='S'){water(ox,oy,r,c,'#3e93b8','#5bb0d4','#bfe6f4');if(u==='S'){R(ox,oy,2,3,5,4,'#8d8f95');R(ox,oy,3,3,3,1,'#b5b7bc');R(ox,oy,9,9,5,4,'#7c7e84');R(ox,oy,10,9,3,1,'#a5a7ac')}}
  if(u==='G'){R(ox,oy,0,0,16,16,'#17402a');R(ox,oy,2,3,12,13,'#8a6a3a');R(ox,oy,4,5,8,11,'#c6e7a8');R(ox,oy,2,3,12,2,'#b99556')}
 }else if(lv===3){
  const nb=[at(r-1,c),at(r+1,c),at(r,c-1),at(r,c+1)].some(x=>x==='~'||x==='x');
  if(u==='~'||u==='x')water(ox,oy,r,c,'#2c86c2','#4aa1d8','#bfe3f6');
  if(u==='.'||u==='f'){if(nb)speck(ox,oy,r,c,'#e8d8a0','#d2c088','#f4ead0',7);else speck(ox,oy,r,c,'#9ccf63','#88bd52','#b2de7c',6);if(hs(r,c,3)>0.82){R(ox,oy,3,5,1,8,'#6aa03e');R(ox,oy,5,3,1,10,'#7ab04a');R(ox,oy,5,3,2,2,'#8a5a2a')}}
  if(u==='='){const v=at(r-1,c)==='='||at(r+1,c)==='=';water(ox,oy,r,c,'#2c86c2','#4aa1d8','#bfe3f6');bridge(ox,oy,v,'#a0703c','#6f4a24')}
  if(u==='U'){water(ox,oy,r,c,'#2c86c2','#4aa1d8','#bfe3f6');
   R(ox,oy,0,11,16,4,'#6a4524');R(ox,oy,0,11,16,1,'#8a5f34');R(ox,oy,1,14,14,1,'#4a2e16');R(ox,oy,0,15,16,1,'rgba(255,255,255,.35)');
   R(ox,oy,1,3,14,9,'#b9905a');for(let y=5;y<12;y+=3)R(ox,oy,1,y,14,1,'#8a6a3a');R(ox,oy,1,3,1,9,'#8a6a3a');R(ox,oy,14,3,1,9,'#8a6a3a');
   R(ox,oy,0,2,16,2,'#7a2a1e');R(ox,oy,1,0,14,3,'#d24a38');R(ox,oy,1,0,14,1,'#f06a58');R(ox,oy,3,1,1,1,'#fff');
   R(ox,oy,6,5,5,7,'#3a2410');R(ox,oy,7,6,3,6,'#7a4a24');R(ox,oy,9,9,1,1,'#f2d56a');
   R(ox,oy,2,6,3,3,'#4a2e16');R(ox,oy,3,7,1,1,(winLit?'#ffc95a':'#8fc0e8'));R(ox,oy,2,7,3,1,(winLit?'#ffc95a':'#8fc0e8'));
   R(ox,oy,12,5,2,3,'#4a2e16');R(ox,oy,12,6,2,1,(winLit?'#fff0a8':'#e8d8a0'))}
  if(u==='G'){speck(ox,oy,r,c,'#e8d8a0','#d2c088','#f4ead0',5);R(ox,oy,1,2,3,14,'#b23a2a');R(ox,oy,12,2,3,14,'#b23a2a');R(ox,oy,0,2,16,3,'#d24a38');R(ox,oy,2,6,12,2,'#8a2a1e');R(ox,oy,5,8,6,8,'#f2d56a')}
 }else if(lv===4){
  l4Blit(ctx,map,ox,oy);
  if(u==='='){const v=at(r-1,c)==='=';bridge(ox,oy,v,'#b08a4a','#7c5c2a')}
  if(u==='G'){R(ox,oy,0,0,16,16,'#50545c');R(ox,oy,2,3,12,13,'#d9c27a');R(ox,oy,4,5,8,11,'#2d2a22');R(ox,oy,2,3,12,2,'#f2d56a')}
 }else if(lv===5){
  const chk=(r+c)%2===0;
  if(u==='.'||u==='f'||u==='c'||u==='W'||u==='H'||u==='F'||u==='G'||u==='x')R(ox,oy,0,0,16,16,chk?'#f2eee3':'#e6e0d0');
  if(u==='p'){R(ox,oy,0,0,16,16,'#f8ecc2');R(ox,oy,0,0,16,1,'#e0b63a');R(ox,oy,0,15,16,1,'#e0b63a');R(ox,oy,7,3,2,10,'#efd88a')}
  if(u==='f'){R(ox,oy,3,8,10,6,'#5aa57a');R(ox,oy,2,10,12,4,'#4a9468');R(ox,oy,4,6,2,2,'#f08ab0');R(ox,oy,9,7,2,2,'#fff');R(ox,oy,7,11,2,2,'#f6d84a')}
  if(u==='c'){R(ox,oy,0,0,16,16,chk?'#f2eee3':'#e6e0d0');R(ox,oy,3,12,10,3,'#e0b63a');R(ox,oy,5,3,6,9,'#ffffff');R(ox,oy,5,3,1,9,'#e6dfcb');R(ox,oy,10,3,1,9,'#d6cfba');R(ox,oy,3,1,10,3,'#e0b63a')}
  if(u==='F'){R(ox,oy,0,0,16,16,'#fbf9f2');R(ox,oy,0,0,16,4,'#e0b63a');R(ox,oy,0,4,16,1,'#b38a1c');for(let x=1;x<16;x+=4)R(ox,oy,x,6,2,10,'#e6dfcb')}
  if(u==='H')house(ox,oy,r,c,true);
  if(u==='U'){R(ox,oy,0,0,16,16,'#fbf9f2');R(ox,oy,0,14,16,2,'#c9a02a');R(ox,oy,1,0,14,3,'#e0b63a');R(ox,oy,2,3,12,12,'#e0b63a');
   R(ox,oy,3,4,10,11,'#5b3620');R(ox,oy,4,5,8,10,'#7a4a2b');R(ox,oy,7,4,2,11,'#3a2210');R(ox,oy,3,4,10,1,'#fff3b8');
   for(const yy of [7,10,13]){R(ox,oy,5,yy,1,1,'#f2d56a');R(ox,oy,10,yy,1,1,'#f2d56a')}R(ox,oy,6,9,1,2,'#f2d56a');R(ox,oy,9,9,1,2,'#f2d56a');R(ox,oy,0,0,1,14,'#e6dfcb');R(ox,oy,15,0,1,14,'#e6dfcb')}
  if(u==='W'){R(ox,oy,1,1,14,14,'#e0b63a');R(ox,oy,2,2,12,12,'#9fd0ee');water(ox+2,oy+2,r,c,'#9fd0ee','#c8e8fa','#ffffff');R(ox,oy,6,5,4,6,'#fbf9f2');R(ox,oy,7,2+(tick>>1)%3,2,3,'#ffffff')}
  if(u==='G'){R(ox,oy,0,0,16,16,'#e0b63a');R(ox,oy,2,3,12,13,'#fbf9f2');R(ox,oy,4,5,8,11,'#7a5a2b');R(ox,oy,7,5,2,11,'#e0b63a');R(ox,oy,0,0,16,3,'#fff3b8')}
 }else{
  if(u==='#'||u==='x'){R(ox,oy,0,0,16,16,'#26222f');for(let y=0;y<16;y+=4){R(ox,oy,0,y,16,1,'#1a1722');const o=(y/4%2)*4;for(let x=o;x<16;x+=8)R(ox,oy,x,y,1,4,'#1a1722')}R(ox,oy,1,1,6,2,'#312c3d');
   const nf=[at(r-1,c),at(r+1,c),at(r,c-1),at(r,c+1)].some(x=>x!=='#'&&x!=='x');
   if(nf&&hs(r,c,7)>.8){const f=(tick%3);R(ox,oy,7,6,2,5,'#4a3a2a');R(ox,oy,6,3+(f?0:1),4,3,'#ff9a3c');R(ox,oy,7,2+(f?0:1),2,2,'#ffe27a')}}
  else{R(ox,oy,0,0,16,16,'#3a3547');for(let i=0;i<4;i++){const x=Math.floor(hs(r,c,i)*12),y=Math.floor(hs(r,c,i+4)*12);R(ox,oy,x,y,3,2,'#443f55')}if(hs(r,c,9)>.9){R(ox,oy,2,8,6,1,'#2c2838');R(ox,oy,5,9,1,3,'#2c2838')}if(hs(r,c,11)>.93){R(ox,oy,10,10,4,3,'#5b8a6a')}
   if(u==='U'){R(ox,oy,0,0,16,16,'#26222f');for(let y=0;y<16;y+=4){R(ox,oy,0,y,16,1,'#1a1722')}R(ox,oy,1,1,14,15,'#5a5668');R(ox,oy,2,2,12,14,'#1a1722');R(ox,oy,3,3,10,13,'rgba(255,160,70,'+(0.28+0.07*(tick%3))+')');
    for(let x=3;x<13;x+=3)R(ox,oy,x,2,1,14,'#8d8aa0');R(ox,oy,2,8,12,1,'#8d8aa0');R(ox,oy,10,9,3,3,'#e0b63a');R(ox,oy,11,9,1,1,'#7a5a1a');R(ox,oy,0,0,16,1,'#3a3547')}
   if(u==='G'){R(ox,oy,1,1,14,15,'#5a5668');R(ox,oy,3,3,10,13,'#2c2838');for(let x=4;x<12;x+=3)R(ox,oy,x,3,1,13,'#8d8aa0');R(ox,oy,0,0,16,16,'rgba(255,154,60,'+(0.12+0.06*(tick%3))+')')}}
 }
}
const OUT: [string, string][]=[['#f1c9a0','#3a2a1a'],['#e8b98a','#1c1c1c'],['#f1c9a0','#8a4a1a'],['#d9a878','#e8e0d0'],['#f1c9a0','#6a2a2a'],['#e8b98a','#2a3a5a']];
const BODY: Record<number, string[]>={1:['#b85a3a','#4a7aa8','#7a5aa0','#5a8a4a','#c08a2a','#a04a6a'],2:['#6a8a3a','#8a6a3a','#5a7a9a','#9a5a3a','#6a5a8a','#4a8a6a'],3:['#2a7aa0','#c08a2a','#8a5a3a','#3a8a6a','#a05a5a','#6a6aa0'],4:['#8a6a4a','#5a6a8a','#7a7a7a','#a08a3a','#6a4a3a','#4a7a6a'],5:['#d8b04a','#7aa0c8','#c87a9a','#8a7ac8','#c89a5a','#5aa88a'],6:['#7a6a9a','#4a8a7a','#9a6a4a','#6a7aa0','#a05a5a','#8a8a5a']};
/** The people of the map share the look of the login screen's hero and heroine: a big head, a dark outline, a tunic and boots. */
const HERO_ROWS = ["....dddd....","...dddddd...","..dppppppd..","..dpkppkpd..","..pppppppp..","...pppppp...","..uuuuuuuu..",".uuuuuuuuuu.",".puuunnuuup.",".puuuuuuuup.","..uuuuuuuu..","..nn....nn..","..nn....nn..",".bbb....bbb."];
const HEROINE_ROWS = ["...rdddd....","..dddddddd..",".ddppppppdd.",".ddpkppkpdd.",".ddppppppdd.",".dd.pppp.dd.","..uuuuuuuu..",".uuuuuuuuuu.",".puuuuuuuup.",".uuuuuuuuuu.","uuuuuuuuuuuu","..pp....pp..","..pp....pp..",".bbb....bbb."];
/** Townsfolk vary: the same body with long hair, or a hat, picked by the person's number. */
const LONG_HAIR = ["...dddddd...","..dddddddd..",".ddppppppdd.",".ddpkppkpdd.",".ddppppppdd.",".dd.pppp.dd.","..uuuuuuuu.."];
const HAT = ["..dddddddd..",".dddddddddd.","..dppppppd..","..dpkppkpd..","..pppppppp..","...pppppp...","..uuuuuuuu.."];
const shade=(c: string,a: number): string=>{const n=[1,3,5].map((i)=>parseInt(c.slice(i,i+2),16));return '#'+n.map((v)=>Math.round(v*(1-a)).toString(16).padStart(2,'0')).join('')};
/**
 * Paint one person of the map at any whole-number scale `s` (one sprite pixel is s x s canvas pixels, so the figure
 * never shows gaps or lines between its pixels). (ox, oy) is the top left of the 14 x 16 figure with its outline.
 */
export function paintFolk(c: CanvasRenderingContext2D, ox: number, oy: number, s: number, body: string, skin: string, hair: string, look: number | 'male' | 'female' = 0, hideArms = false): void{
 const female=look==='female';
 let rows=female?HEROINE_ROWS:HERO_ROWS;
 if(look===1||look===2){rows=look===1?LONG_HAIR.concat(HERO_ROWS.slice(7)):HAT.concat(HERO_ROWS.slice(7))}
 if(hideArms)rows=rows.map((row,j)=>j>=7&&j<=9?row.split('').map((ch,i)=>i<=1||i>=10?'.':ch).join(''):row);
 const pal: Record<string,string>={d:hair,p:skin,k:'#222222',u:body,n:shade(body,0.3),b:'#3a2a1a',r:'#d85a8a'};
 const on=(i: number,j: number)=>{const ch=rows[j]?.[i];return !!ch&&ch!=='.'};
 c.fillStyle='#0b0b10';
 for(let j=-1;j<=rows.length;j++)for(let i=-1;i<=12;i++)if(!on(i,j)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>on(i+a,j+b)))c.fillRect(ox+(i+1)*s,oy+(j+1)*s,s,s);
 for(let j=0;j<rows.length;j++)for(let i=0;i<12;i++)if(on(i,j)){c.fillStyle=pal[rows[j][i]];c.fillRect(ox+(i+1)*s,oy+(j+1)*s,s,s)}}
function person(x: number, y: number, body: string, skin: string, hair: string, _out: boolean, bob: number, look: number | 'male' | 'female' = 0): void{
 const ox=x*16+1,oy=y*16+bob;
 ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(ox+3,oy+14,8,2);
 paintFolk(ctx,ox,oy,1,body,skin,hair,look)}
function drawNpc(i: number, r: number, c: number): void{const b=BODY[lv][i-1],o=OUT[i-1];const bob=((tick>>1)+i)%4<2?0:-1;person(c,r,b,o[0],o[1],true,bob,i%3===2?1:i%3===0?2:0);
 const ox=c*16,oy=r*16-5+bob;R(ox,oy,5,0,7,7,'#fff');R(ox,oy,5,0,7,1,'#222');R(ox,oy,4,1,1,5,'#222');R(ox,oy,12,1,1,5,'#222');R(ox,oy,5,6,7,1,'#222');
 ctx.fillStyle=i===sel?'#c0392b':'#222';ctx.font='7px sans-serif';ctx.textAlign='center';ctx.fillText(String(i),c*16+8.5,r*16+bob+0.5)}

function drawDanger(d: Danger): void{const ox=d.c*16,oy=d.r*16,b=(((tick>>1)+d.r)%2)?0:-1,t=d.type,P=(x: number,y: number,w: number,h: number,c: string)=>R(ox+2,oy+1+b,x,y,w,h,c);
 if(t==='croc'){R(ox,oy,0,0,16,16,'rgba(0,0,0,0)');R(ox,oy,1,8,14,5,'#3f7a3a');R(ox,oy,1,8,14,1,'#5a9a4a');R(ox,oy,11,6,5,5,'#3f7a3a');R(ox,oy,12,6,2,2,'#f2d56a');R(ox,oy,13,8,1,1,'#222');R(ox,oy,12,10,4,1,'#fff');R(ox,oy,0,9,2,3,'#2f6030');R(ox,oy,3,7,1,2,'#2f6030');R(ox,oy,6,7,1,2,'#2f6030');R(ox,oy,0,13,16,1,'rgba(200,232,250,.5)')}
 else if(t==='jaguar'){R(ox,oy+b,2,8,11,5,'#d9a23a');R(ox,oy+b,11,5,4,5,'#d9a23a');R(ox,oy+b,12,6,1,1,'#222');R(ox,oy+b,14,8,1,1,'#222');R(ox,oy+b,0,7,3,2,'#d9a23a');R(ox,oy+b,3,13,2,2,'#b8821f');R(ox,oy+b,10,13,2,2,'#b8821f');R(ox,oy+b,4,9,2,2,'#222');R(ox,oy+b,8,10,2,2,'#222');R(ox,oy+b,6,8,1,1,'#222')}
 else if(t==='monkey'){R(ox,oy+b,5,7,6,6,'#8a5a2a');R(ox,oy+b,5,2,6,6,'#8a5a2a');R(ox,oy+b,6,4,4,3,'#e8c9a0');R(ox,oy+b,6,4,1,1,'#222');R(ox,oy+b,9,4,1,1,'#222');R(ox,oy+b,11,8,2,5,'#8a5a2a');R(ox,oy+b,12,6,2,3,'#8a5a2a');R(ox,oy+b,4,3,1,2,'#8a5a2a');R(ox,oy+b,11,3,1,2,'#8a5a2a')}
 else if(t==='bigfoot'){R(ox,oy+b,2,2,12,12,'#4a2f1c');R(ox,oy+b,4,0,8,5,'#5a3a22');R(ox,oy+b,5,2,2,1,'#fff');R(ox,oy+b,9,2,2,1,'#fff');R(ox,oy+b,6,4,4,1,'#2a1a10');R(ox,oy+b,0,5,3,7,'#4a2f1c');R(ox,oy+b,13,5,3,7,'#4a2f1c');R(ox,oy+b,3,14,4,2,'#2a1a10');R(ox,oy+b,9,14,4,2,'#2a1a10')}
 else if(t==='falcon'){const w=(tick%2)?0:2;R(ox,oy,5,12,6,2,'rgba(0,0,0,.2)');R(ox,oy+b,1,5+w,14,2,'#7a5a3a');R(ox,oy+b,6,4,4,7,'#a07a48');R(ox,oy+b,6,3,4,3,'#f1e6c8');R(ox,oy+b,9,4,3,1,'#e0b63a');R(ox,oy+b,8,4,1,1,'#222');R(ox,oy+b,7,10,2,3,'#7a5a3a')}
 else if(t==='goat'){R(ox,oy+b,3,7,9,5,'#ebe6d8');R(ox,oy+b,11,4,4,5,'#ebe6d8');R(ox,oy+b,12,2,1,3,'#a09070');R(ox,oy+b,14,2,1,3,'#a09070');R(ox,oy+b,13,5,1,1,'#222');R(ox,oy+b,14,8,1,3,'#cfc7b0');R(ox,oy+b,4,12,2,3,'#6a6050');R(ox,oy+b,10,12,2,3,'#6a6050')}
 else{const C={soldier:['#7a7f88','#e8b98a','#222'],guard:['#e0b63a','#e8b98a','#f8f4e8'],pirate:['#8a2a2a','#e8b98a','#111'],zombie:['#4a5a3a','#8aa86a','#2a3a2a'],mummy:['#e6dfc8','#e6dfc8','#cfc6a6'],werewolf:['#4a4650','#7a7580','#2a2630']}[t];person(d.c,d.r,C[0],C[1],C[2],false,b);
  if(t==='soldier'||t==='guard'){P(3,0,6,2,t==='guard'?'#e0b63a':'#9a9fa8');P(5,-1,2,2,t==='guard'?'#f8f4e8':'#c0392b')}
  if(t==='pirate'){P(2,0,8,2,'#111');P(4,-1,4,2,'#111');P(4,3,2,2,'#111')}
  if(t==='mummy'){for(let y=1;y<11;y+=3)P(3,y+1,6,1,'#b8ae8a')}
  if(t==='zombie'){P(3,7,2,2,'#7a3a3a');P(9,8,3,1,'#6a8a4a');P(4,3,1,1,'#c8d86a')}
  if(t==='werewolf'){P(3,-1,2,2,'#2a2630');P(7,-1,2,2,'#2a2630');P(4,3,1,1,'#ff3030');P(7,3,1,1,'#ff3030');P(4,5,4,1,'#e8e8e8')}}
 if(d.warned&&tick%2){const k=d.kind==='kill'?'#e0453a':'#f0a030';R(ox,oy,7,-4,2,4,k);R(ox,oy,7,1,2,1,k)}}

export interface DrawOptions {
  shroud: boolean;
  beacon: boolean;
  /** The spell teacher's character; `always` shows them even in the dark. */
  teacher?: { id: string; always: boolean } | null;
  /** The wizard, drawn even in the dark so the player can see him coming. */
  wizard?: WizardState | null;
  /** The time of day: colours the whole map and lights the windows of the houses at dusk and night. */
  tod?: TimeOfDay;
}

const WIZ_PAL: Record<string, string> = {
  h: "#5b49a0",
  g: "#e2b45f",
  b: "#3b2f5e",
  d: "#0d0a13",
  y: "#f2d28e",
  w: "#e4dfee",
  r: "#4a3d7a",
  c: "#efe6cf",
  f: "#f2b84a",
};
const WIZ_ROWS = [
  ".....hh.....",
  "....hhhh....",
  "....hggh....",
  "..bbbbbbbb..",
  "...dyddyd...",
  "..wwwwwwww.f",
  "..wwwwwwww.c",
  "..rwwwwwwr.c",
  ".rrrwwwwrrrc",
  ".rrrrwwrrrrc",
  ".rrrrrrrrrr.",
  ".rrrrrrrrrr.",
  "..rrrrrrrr..",
  "..dd....dd..",
];

/** The wizard from the tour, as a 12x14 map sprite with sparkles and a glow. */
function drawWizard(w: WizardState): void {
  const ox = w.c * 16 + 2;
  const oy = w.r * 16 + 1;
  const fade = w.mode === "poof" ? w.poof / POOF_TICKS : 1;
  ctx.save();
  ctx.globalAlpha = 0.18 * fade;
  ctx.fillStyle = "#f2d28e";
  ctx.fillRect(w.c * 16 - 6, w.r * 16 - 6, 28, 28);
  ctx.globalAlpha = 0.16 * fade;
  ctx.fillRect(w.c * 16 - 2, w.r * 16 - 2, 20, 20);
  ctx.globalAlpha = fade;
  // Light outline so he shows on any ground.
  ctx.fillStyle = "#f4f0ff";
  for (let y = 0; y < WIZ_ROWS.length; y++) {
    for (let x = 0; x < 12; x++) {
      if (WIZ_ROWS[y][x] === ".") continue;
      ctx.fillRect(ox + x - 1, oy + y, 3, 1);
      ctx.fillRect(ox + x, oy + y - 1, 1, 3);
    }
  }
  for (let y = 0; y < WIZ_ROWS.length; y++) {
    for (let x = 0; x < 12; x++) {
      const ch = WIZ_ROWS[y][x];
      if (ch === ".") continue;
      ctx.fillStyle =
        ch === "f" && tick % 2 ? "#fff1c4" : (WIZ_PAL[ch] ?? "#ffffff");
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
  ctx.restore();
  // Sparkles drift upward around him; more when he vanishes.
  const count = w.mode === "poof" ? 14 : 4;
  for (let i = 0; i < count; i++) {
    const hx = Math.floor(hs(i, tick >> 1, 7) * 22);
    const hy = Math.floor(hs(i, tick >> 1, 11) * 22);
    const rise = (tick + i * 3) % 6;
    ctx.fillStyle = i % 2 ? "#fff1c4" : "#e2b45f";
    ctx.fillRect(w.c * 16 - 3 + hx, w.r * 16 - 3 + hy - rise, 1, 1);
  }
}

/** The spell teacher: a Battle arena character, with a gold "?" above. */
function drawTeacher(def: SpriteDef, r: number, c: number, glow: boolean): void {
  const bob = ((tick >> 1) + 3) % 4 < 2 ? 0 : -1;
  const rows = def.rows;
  const w = Math.max(...rows.map((row) => row.length));
  const ox = c * 16 + Math.floor((16 - w) / 2);
  const oy = r * 16 + Math.min(1, 16 - rows.length) + bob;
  ctx.fillStyle = "rgba(0,0,0,.25)";
  ctx.fillRect(ox + 1, oy + rows.length - 1, w - 2, 2);
  if (glow) {
    ctx.fillStyle = `rgba(242,210,142,${0.25 + 0.2 * (tick % 3)})`;
    ctx.fillRect(c * 16 + 1, r * 16 + 1, 14, 15);
  }
  const px = (x: number, y: number) => {
    const ch = rows[y]?.[x];
    return ch && ch !== "." ? ch : null;
  };
  ctx.fillStyle = "#ffffff";
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < w; x++) {
      if (!px(x, y)) continue;
      ctx.fillRect(ox + x - 1, oy + y, 3, 1);
      ctx.fillRect(ox + x, oy + y - 1, 1, 3);
    }
  }
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < w; x++) {
      const ch = px(x, y);
      if (!ch) continue;
      ctx.fillStyle = def.pal[ch] ?? "#888888";
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
  const bx = c * 16;
  const by = r * 16 - 5 + bob;
  R(bx, by, 5, 0, 7, 7, "#f2d28e");
  R(bx, by, 5, 0, 7, 1, "#222");
  R(bx, by, 4, 1, 1, 5, "#222");
  R(bx, by, 12, 1, 1, 5, "#222");
  R(bx, by, 5, 6, 7, 1, "#222");
  ctx.fillStyle = "#222";
  ctx.font = "7px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("?", c * 16 + 8.5, r * 16 + bob + 0.5);
}

/** The chef: a white hat and apron, with a red + so a hurt player can find them. */
function drawChef(r: number, c: number): void {
  const bob = ((tick >> 1) + 1) % 4 < 2 ? 0 : -1;
  ctx.fillStyle = `rgba(242,210,142,${0.25 + 0.2 * (tick % 3)})`;
  ctx.fillRect(c * 16 + 1, r * 16 + 1, 14, 15);
  person(c, r, "#f4f1ea", "#f1c9a0", "#cfcabb", true, bob);
  const ox = c * 16 + 2;
  const oy = r * 16 + 1 + bob;
  R(ox, oy, 2, -1, 8, 3, "#ffffff");
  R(ox, oy, 3, -3, 6, 3, "#ffffff");
  R(ox, oy, 3, 7, 6, 1, "#c0392b");
  const bx = c * 16;
  const by = r * 16 - 5 + bob;
  R(bx, by, 5, 0, 7, 7, "#fff");
  R(bx, by, 5, 0, 7, 1, "#222");
  R(bx, by, 4, 1, 1, 5, "#222");
  R(bx, by, 12, 1, 1, 5, "#222");
  R(bx, by, 5, 6, 7, 1, "#222");
  R(bx, by, 7, 3, 3, 1, "#c0392b");
  R(bx, by, 8, 2, 1, 3, "#c0392b");
}

/** A danger drawn big (scaled up), for the death scene. */
export function drawDangerLarge(
  context: CanvasRenderingContext2D,
  type: DangerType,
  x: number,
  y: number,
  scale: number,
  t: number,
  flip = false,
): void {
  ctx = context;
  tick = t;
  ctx.save();
  ctx.translate(flip ? x + 16 * scale : x, y);
  ctx.scale(flip ? -scale : scale, scale);
  drawDanger({
    type,
    kind: "kill",
    r: 0,
    c: 0,
    hr: 0,
    hc: 0,
    t: 0,
    warned: false,
    cd: 0,
    fl: 0,
    fuse: 0,
  });
  ctx.restore();
}

/** The chef as a 16x16 portrait (for the chef panel). */
export function drawChefPortrait(context: CanvasRenderingContext2D): void {
  ctx = context;
  tick = 0;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 16, 16);
  person(0, 0, "#f4f1ea", "#f1c9a0", "#cfcabb", false, 0);
  R(2, 1, 2, -1, 8, 3, "#ffffff");
  R(2, 1, 3, -2, 6, 2, "#ffffff");
  R(2, 1, 3, 7, 6, 1, "#c0392b");
}

/** Draw the whole scene for the current state. */
export function drawScene(
  context: CanvasRenderingContext2D,
  st: QuestState,
  opts: DrawOptions,
): void {
  ctx = context;
  lv = st.lv;
  map = st.map;
  tick = st.tick;
  sel = st.sel;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 256, 256);
  winLit = opts.tod === "dusk" || opts.tod === "night";
  const { shroud, beacon } = opts;
  const pl = st.pl;
  for (let r = 0; r < 16; r++) {
    for (let c = 0; c < 16; c++) {
      const v = !shroud || seeing(st, r, c);
      if (!v && !st.mem[r * 16 + c]) {
        R(c * 16, r * 16, 0, 0, 16, 16, "#05060d");
        continue;
      }
      tile(r, c);
      if (!v) {
        R(c * 16, r * 16, 0, 0, 16, 16, "rgba(8,10,28,0.62)");
      } else if (shroud) {
        const e = Math.abs(r - pl.r) + Math.abs(c - pl.c);
        const a = e >= 4 ? 0.3 : e === 3 ? 0.14 : 0;
        if (a) R(c * 16, r * 16, 0, 0, 16, 16, `rgba(8,10,28,${a})`);
      }
    }
  }
  for (let i = 1; i <= 6; i++) {
    const p = findTile(map, String(i));
    if (p && (!shroud || seeing(st, p.r, p.c))) drawNpc(i, p.r, p.c);
  }
  if (opts.teacher) {
    const p = findTile(map, "7");
    const def = SPRITES[opts.teacher.id];
    if (p && def && (!shroud || opts.teacher.always || seeing(st, p.r, p.c))) {
      drawTeacher(def, p.r, p.c, opts.teacher.always);
    }
  }
  const cyclopsAt = findTile(map, "9");
  if (cyclopsAt && SPRITES.cyclops) drawTeacher(SPRITES.cyclops, cyclopsAt.r, cyclopsAt.c, true);
  const lepAt = findTile(map, "L");
  if (lepAt) drawTeacher(LEPRECHAUN, lepAt.r, lepAt.c, true);
  const chefAt = findTile(map, "8");
  if (chefAt) drawChef(chefAt.r, chefAt.c);
  for (const d of st.dangers) {
    if (!shroud || seeing(st, d.r, d.c)) drawDanger(d);
  }
  if (opts.wizard) drawWizard(opts.wizard);
  const g = findTile(map, "G");
  if (shroud && beacon && g && !st.mem[g.r * 16 + g.c]) {
    const k = 0.45 + 0.35 * ((tick % 4) / 3);
    R(g.c * 16, g.r * 16, 3, 3, 10, 10, `rgba(224,69,58,${k * 0.4})`);
    R(g.c * 16, g.r * 16, 6, 5, 4, 6, `rgba(255,120,100,${k})`);
  }
  const bob = (tick >> 1) % 4 < 2 ? 0 : -1;
  // Where the player stands: the exact pixel place when walking freely, else the middle of the tile.
  const pcx = st.fx !== undefined ? Math.round(st.fx - 8) / 16 : pl.c;
  const pcy = st.fy !== undefined ? Math.round(st.fy - 8) / 16 : pl.r;
  for (const k of st.crocs ?? []) drawCroc(k.x, k.y, k.face, tick);
  if (!st.swim) {
    ctx.fillStyle = "rgba(80,160,255,.35)";
    ctx.fillRect(pcx * 16 + 1, pcy * 16 + 14, 14, 2);
  }
  const fem = heroIsFemale();
  person(pcx, pcy, "#2b6cc4", "#f1c9a0", fem ? "#2a1a14" : "#3a2416", true, st.swim ? 0 : bob, fem ? "female" : "male");
  if (st.swim) {
    // Waist deep: water over the legs, a ripple ring round the swimmer.
    const wx = Math.round(pcx * 16), wy = Math.round(pcy * 16);
    ctx.fillStyle = "rgba(44,134,194,.78)";
    ctx.fillRect(wx, wy + 9, 16, 7);
    ctx.fillStyle = "rgba(226,244,255,.85)";
    ctx.fillRect(wx + 1, wy + 9, 14, 1);
    const ph = (tick >> 1) % 3;
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.fillRect(wx - 1 - ph, wy + 12, 2, 1);
    ctx.fillRect(wx + 15 + ph, wy + 12, 2, 1);
  }
  if (opts.tod) paintTone(ctx, opts.tod, st.tick, windowSpots(st.map, st.lv), 256, 1, st.lv !== 3 && st.lv !== 5);
  if (shroud && st.cue) {
    ctx.strokeStyle = `rgba(224,69,58,${0.35 + (0.3 * (tick % 3)) / 2})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 253, 253);
  }
}

/** A crocodile on the river: the snout, eyes and ridged back just above the water, with a wake behind it. */
function drawCroc(x: number, y: number, face: 1 | -1, t: number): void {
  const X = Math.round(x), Y = Math.round(y);
  const F = (dx: number, dy: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(face === 1 ? X + dx : X - dx - w, Y + dy, w, h);
  };
  const ph = (t >> 1) % 3;
  F(-12 - ph, 2, 4, 1, "rgba(255,255,255,.55)");
  F(-9, 3, 5, 1, "rgba(255,255,255,.4)");
  F(-8, -1, 9, 4, "#2f5a30");
  F(-10, 0, 3, 2, "#2f5a30");
  F(-7, -2, 1, 1, "#1d3a1e");
  F(-4, -2, 1, 1, "#1d3a1e");
  F(-1, -2, 1, 1, "#1d3a1e");
  F(1, -1, 7, 3, "#3f6b3a");
  F(6, 0, 3, 2, "#4d7f46");
  F(2, -2, 2, 1, "#e8d040");
  F(3, -2, 1, 1, "#141a10");
  F(8, -1, 1, 1, "#1d3a1e");
  F(-8, 3, 9, 1, "rgba(38,128,190,.7)");
}

/** Draw sprite number i of a level as a 16x16 portrait (for the talk panel). */
export function drawPortrait(
  context: CanvasRenderingContext2D,
  level: number,
  i: number,
): void {
  ctx = context;
  lv = level;
  tick = 0;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 16, 16);
  const body = BODY[level][i - 1];
  const o = OUT[i - 1];
  person(0, 0, body, o[0], o[1], false, 0);
}
