// Adds a layout to the site from a traced site map and its Google Maps link.
//   node tools/add-layout.mjs trace.json "https://maps.app.goo.gl/..."
// The trace format is described in layouts/README.md. Nothing is guessed: missing data stops the run.
import fs from "node:fs";import path from "node:path";import {fileURLToPath} from "node:url";
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),".."),[file,link]=process.argv.slice(2);
const stop=m=>{console.error("Stopped: "+m);process.exit(1)};
if(!file||!link)stop('use: node tools/add-layout.mjs trace.json "Google Maps link"');
const google=u=>{const h=new URL(u).hostname;return /(^|\.)(google\.[a-z.]+|goo\.gl)$/.test(h)};
async function place(u){if(!google(u))stop("that is not a Google Maps link");
 const find=x=>{const d=decodeURIComponent(x);for(const r of[/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,/[?&](?:q|query|ll|destination)=(?:loc:)?(-?\d+\.\d+),\s*(-?\d+\.\d+)/,/\/(?:search|place|dir)\/(-?\d+\.\d+),[+\s]*(-?\d+\.\d+)/,/@(-?\d+\.\d+),(-?\d+\.\d+)/]){const m=d.match(r);if(m)return[+m[1],+m[2]]}};
 let ll=find(u);for(let i=0;i<5&&!ll;i++){const r=await fetch(u,{redirect:"manual"}),n=r.headers.get("location");if(!n)break;u=new URL(n,u).href;if(!google(u))break;ll=find(u)}
 return ll||stop("no position found in the link; open the place in Google Maps, drop a pin and share that link")}
const d=JSON.parse(fs.readFileSync(file,"utf8")),bad=[];
for(const k of["id","en","ta","regEn","regTa","stEn","stTa","rules","sno","near","scale","boundary","plots","roads","entrance"])if(d[k]==null)bad.push(k+" is missing");
if(d.id&&!/^[a-z0-9-]+$/.test(d.id))bad.push("id may only use a-z, 0-9 and -");
if(d.rules&&!["tn","ka"].includes(d.rules))bad.push('rules must be "tn" or "ka"');
if(d.near&&d.near.length<3)bad.push("near needs 3 places");
const seen=new Set();for(const q of d.plots||[]){const n="plot "+q.n;if(seen.has(q.n))bad.push(n+" appears twice");seen.add(q.n);
 if(!(q.pts?.length>2))bad.push(n+" has no shape");if(!["av","bk","sd"].includes(q.status))bad.push(n+' needs status "av", "bk" or "sd"');
 if(!q.price&&!d.rate)bad.push(n+" needs a price (or give the layout a rate per sq ft)");for(const k of["w","d","road"])if(!q[k])bad.push(`${n} needs ${k}`)}
if(bad.length)stop("\n - "+bad.join("\n - "));
const out=path.join(root,"layouts",d.id+".js"),page=path.join(root,"index.html"),mark="<!-- layouts: new files are added above this line -->";
if(fs.existsSync(out))stop(`layouts/${d.id}.js already exists`);
let html=fs.readFileSync(page,"utf8");if(!html.includes(mark))stop("index.html has no layouts marker");
const ll=await place(link),k=d.scale.ft/d.scale.px,x0=Math.min(...d.boundary.map(p=>p[0])),y0=Math.min(...d.boundary.map(p=>p[1]));
const P=p=>[+((p[0]-x0)*k).toFixed(2),+((p[1]-y0)*k).toFixed(2)],keep=({id,en,ta,regEn,regTa,stEn,stTa,rules,sno,rate,rot,near,sample})=>({id,en,ta,regEn,regTa,stEn,stTa,ll,map:link,rot:rot||0,rate,rules,sno,near,sample});
const L={...keep(d),shape:{boundary:d.boundary.map(P),plots:d.plots.map(q=>({...q,pts:q.pts.map(P)})),roads:d.roads.map(r=>({line:r.line.map(P),width:r.width})),opens:(d.opens||[]).map(o=>({k:o.k,pts:o.pts.map(P)})),entrance:{at:P(d.entrance.at),dir:d.entrance.dir||0,width:d.entrance.width}}};
const area=a=>Math.abs(a.reduce((s,p,i)=>{const q=a[(i+1)%a.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2);
for(const q of L.shape.plots){const a=q.area||q.w*q.d,b=area(q.pts);if(Math.abs(a-b)/a>.06)console.warn(`Check plot ${q.n}: traced ${Math.round(b)} sq ft, site map says ${Math.round(a)}`)}
fs.writeFileSync(out,"(window.LAYOUTS=window.LAYOUTS||[]).push("+JSON.stringify(L)+");\n");
fs.writeFileSync(page,html.replace(mark,`<script src="layouts/${d.id}.js"></script>\n${mark}`));
console.log(`Added ${d.en}: ${L.shape.plots.length} plots at ${ll.join(", ")}`);
