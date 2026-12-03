// Production-only screenshot-frame recording: exact readable holds, no control-strip footage.
// Run from repo root: node app/scripts/record-demo-video.mjs
// Requires production preview :4173; FFMPEG may point to any local ffmpeg executable.
import { chromium, expect } from '@playwright/test';
import QRCode from 'qrcode';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const out = process.env.VIDEO_OUT ?? '/Users/5425855/Desktop/Uoft Studying/RSM459/02 Assignments/Business Design Proposal/demo-video';
fs.mkdirSync(out,{recursive:true});
const frames=path.join(out,'stills'); fs.mkdirSync(frames,{recursive:true});
const browser=await chromium.launch();
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,timezoneId:'America/Toronto'});
const page=await context.newPage(); page.setDefaultTimeout(15000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const shots=[]; let time=0; let label="Friday 5:30 PM — at the till";
async function overlay(){await page.evaluate(label=>{
 let el=document.querySelector('#video-time');if(!el){el=document.createElement('div');el.id='video-time';document.body.append(el);}
 el.textContent=label;el.style.cssText='position:fixed;top:0;left:0;right:0;height:25px;background:#111;color:white;font:600 11px system-ui;display:flex;align-items:center;justify-content:center;z-index:99999;pointer-events:none';
 document.documentElement.style.setProperty('scroll-padding-top','28px');
 // Keep the recorded time label from obscuring the push-style banner's title.
 let style=document.querySelector('#video-layout');if(!style){style=document.createElement('style');style.id='video-layout';style.textContent='.notification-banner{top:30px!important}';document.head.append(style);}
},label);}
async function shot(name,seconds){await overlay();const file=path.join(frames,String(shots.length).padStart(3,'0')+'-'+name+'.png');await page.screenshot({path:file});shots.push({time,name,seconds,file});time+=seconds;console.log(time,name);}
async function tap(locator){await locator.scrollIntoViewIfNeeded();const b=await locator.boundingBox();await page.evaluate(({x,y})=>{document.querySelector('#video-tap')?.remove();const e=document.createElement('div');e.id='video-tap';e.style.cssText=`position:fixed;left:${x-17}px;top:${y-17}px;width:34px;height:34px;border:2px solid #e60028;border-radius:50%;background:#e6002830;z-index:999999;pointer-events:none`;document.body.append(e);},{x:b.x+b.width/2,y:b.y+b.height/2});await shot('tap',.35);await page.locator('#video-tap').evaluate(e=>e.remove());await locator.click();await page.waitForTimeout(450);}
const button=n=>page.getByRole('button',{name:n,exact:true});
const link=n=>page.getByRole('link',{name:n,exact:true});
async function jump(...names){await page.getByText('Concept prototype — Team 6, RSM459',{exact:true}).click({clickCount:3});for(const n of names)await button(n).click();await button('Close demo controls').click();await page.locator('.app-main').evaluate(e=>e.scrollTo(0,0));}
await page.goto('http://localhost:4173');await page.locator('.home-points-value').waitFor();
await page.getByText('Concept prototype — Team 6, RSM459',{exact:true}).click({clickCount:3});
await page.getByLabel('Dataset').selectOption({label:'Class demo'});await button('Reset demo').click();
await page.getByRole('link',{name:/My Fridge/i}).click();await page.locator('.fridge-card-name').first().waitFor();
await shot('fridge-start',5);
await tap(button('Add groceries'));await shot('add-groceries',5);
await tap(button('Checkout at Loblaws'));await page.locator('.tap-to-add-item').first().waitFor();await shot('till',5);
for(const n of ['Spinach','Eggs (dozen)','Paper towels']){await tap(page.locator('.tap-to-add-item',{hasText:n}));await shot('basket-'+n.replace(/\W/g,''),4);}
await page.locator('.app-main').evaluate(e=>e.scrollTo(0,0));await page.waitForTimeout(1800);await shot('basket-total',4);
await tap(button('Finish & pay'));await shot('collect-points',5);
await tap(button('Tap my PC Optimum card'));await page.locator('.checkout-points-earned').waitFor();await shot('points',2);
await button('Yes, update My Fridge').waitFor();await shot('update-consent',10);
await tap(button('Yes, update My Fridge'));await button('Go to Fridge').waitFor();await shot('receipt',5);
await tap(button('Go to Fridge'));await shot('fridge-use-soon',10);
await jump('7 PM');label='7:00 PM';await link('Home').click();await shot('evening-home',9);
await tap(link('AI assistant'));await shot('assistant',8);
await tap(page.getByRole('button',{name:/Use up my fridge tonight/i}));await shot('thinking',2);
await button('View in Tonight').waitFor();await expect(page.locator('.ai-answer-card')).toContainText('Beef taco bowl');await shot('beef-answer',9);
await tap(button('View in Tonight'));await expect(page.locator('.recipe-card-header h3').first()).toHaveText('Beef taco bowl');await shot('tonight',8);
await tap(page.locator('.recipe-card-header h3').first());await shot('recipe',10);
await tap(button('Cooked it'));await page.waitForTimeout(1200);await shot('celebration',9);
await tap(button('Nice!'));await shot('cooked',4);
await link('Fridge').click();await jump('+1 day','2 PM');label='Next day, 2:00 PM';
await page.locator('.notification-banner').waitFor();await shot('next-day-banner',10);
await tap(page.locator('.notification-banner-body'));await shot('next-day-meal',7);
await tap(button('Lock it in'));await expect(page.locator('.tonight-locked-card')).toContainText('Spinach & egg stir-fry');await shot('locked-in',9);
await tap(link('Savings'));await page.waitForTimeout(1500);await shot('savings',14);
await tap(link('Shop list'));await shot('shop-list',10);
const qr=await QRCode.toDataURL('https://rsm459-pc-optimum-fridge.vercel.app',{width:720,margin:2});
await page.setContent(`<html><body style="margin:0;background:#F7F6F2;font-family:Arial;text-align:center;height:844px;display:flex;flex-direction:column;justify-content:center;align-items:center"><h1 style="font-size:30px;margin:12px">Try it</h1><p style="font-size:17px;line-height:1.6">rsm459-pc-optimum-fridge<br>.vercel.app</p><img src="${qr}" width="270" height="270"><p style="font-size:14px;margin-top:40px">Concept prototype<br>Team 6, RSM459</p></body></html>`);
label='PC Optimum Fridge';await shot('end-card',17);
await browser.close();
if(errors.length)throw new Error(errors.join('\n'));
fs.writeFileSync(path.join(out,'chapters.json'),JSON.stringify(shots,null,2));
const list=shots.map(s=>`file '${s.file.replaceAll("'","'\\''")}'\nduration ${s.seconds}`).join('\n')+`\nfile '${shots.at(-1).file}'\n`;
fs.writeFileSync(path.join(out,'frames.ffconcat'),list);
const ff=process.env.FFMPEG??'ffmpeg';
function encode(args){const r=spawnSync(ff,args,{stdio:'inherit'});if(r.status!==0)throw new Error('ffmpeg failed: '+r.status);}
encode(['-y','-f','concat','-safe','0','-i',path.join(out,'frames.ffconcat'),'-vf','scale=1080:2340,fps=30','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-t',String(time),'-movflags','+faststart',path.join(out,'demo-phone.mp4')]);
encode(['-y','-i',path.join(out,'demo-phone.mp4'),'-vf','scale=-2:1000,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0xF7F6F2','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'demo-16x9.mp4')]);
console.log('TOTAL',time);
