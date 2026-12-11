import { registerComponents } from "./components.js";
import { InferenceEngine } from "./InferenceEngine.js";
import { CLASSES as NAMES } from "./MLModel.js";
registerComponents();
/* main.js - ES6 module: HUD, worker bridge, 3D explainable-AI panels */
/* ===== Main: HUD, worker bridge, 3D XAI ===== */
const S={P:8,V:2,D:5,S:2},q=s=>document.querySelector(s),bar=(v,n=10)=>"#".repeat(Math.round(v*n)).padEnd(n,"-");
let kb,engine,ML=null,worker,lastSig="",LOG=[],liveT=null,probe="Click equipment with the mouse to probe it";
async function init(){
 kb=await (await fetch("kb.json")).json(); engine=new InferenceEngine(kb);
 const defs=[["P","Steam pressure (bar)",18],["V","Turbine vibration (mm/s)",12],["D","Transformer DGA (ppm)",120],["S","H2S (ppm)",30]];
 q("#sl").innerHTML=defs.map(d=>`<label>${d[1]}: <b id="v${d[0]}">${S[d[0]]}</b><input type="range" min="0" max="${d[2]}" step=".1" value="${S[d[0]]}" id="s${d[0]}"></label>`).join("");
 defs.forEach(d=>q("#s"+d[0]).oninput=e=>{S[d[0]]=+e.target.value;run()});
 const sc={Normal:[8,2,5,2],"Silica scaling":[4.5,2.5,5,2],"Bearing wear":[9,7.5,6,2],"Transformer gas":[8,2,65,2],"H2S surge":[9.5,2,5,18],"Cascade":[14.5,9.5,85,15]};
 q("#sc").innerHTML=Object.keys(sc).map(k=>`<button data-k="${k}">${k}</button>`).join("")+'<button data-k="Live">Live drift: off</button>';
 q("#sc").onclick=e=>{if(e.target.dataset.k==="Live"){if(liveT){clearInterval(liveT);liveT=null}else liveT=setInterval(()=>{const mx={P:18,V:12,D:120,S:30};["P","V","D","S"].forEach(k=>{S[k]=+Math.max(0,Math.min(mx[k],S[k]+(Math.random()-.5)*mx[k]*.06)).toFixed(1);q("#s"+k).value=S[k]});run()},700);e.target.textContent="Live drift: "+(liveT?"on":"off");return}const v=sc[e.target.dataset.k];if(!v)return;["P","V","D","S"].forEach((k,i)=>{S[k]=v[i];q("#s"+k).value=v[i]});run()};
 ["P","V","D","S"].forEach((k,i)=>{const b=document.createElement("a-box");b.setAttribute("id","b"+k);b.setAttribute("width",".3");b.setAttribute("depth",".05");b.setAttribute("color","#4fd1c5");b.setAttribute("position",`${i*.9} 0 0`);q("#bars").appendChild(b);
  const t=document.createElement("a-text");t.setAttribute("value",k);t.setAttribute("position",`${i*.9-.07} -.12 0`);t.setAttribute("width","2");t.setAttribute("color","#fff");q("#bars").appendChild(t)});
 document.querySelectorAll(".probe").forEach(el=>el.addEventListener("click",()=>{const k=el.dataset.k;probe=`PROBE ${el.dataset.n}: ${k}=${S[k]} (thermal ${(60+S.P*11).toFixed(0)}C, acoustic ${(S.V*9+30).toFixed(0)}dB)`;ML&&show()}));
 worker=new Worker(new URL("./ml.worker.js",import.meta.url),{type:"module"});
 worker.onmessage=e=>{ML=e.data;show()};
 run();
}
function run(){["P","V","D","S"].forEach(k=>q("#v"+k).textContent=S[k]);worker.postMessage({x:[S.P,S.V,S.D,S.S]})}
let R=null;
function show(){
 R=engine.infer(engine.fuzzify(S,ML.p));const has=id=>R.selected.some(a=>a.id===id);
 q("#rotor").setAttribute("turbine","rpm",has("act_trip_turbine")||has("act_trip_breaker")?0:2+S.V*.3);
 q("#vent").setAttribute("steamvent","rate",has("act_open_relief")?1:S.P/18*.25);
 q("#br").setAttribute("breaker","open",has("act_trip_breaker"));
 q("#xf").setAttribute("glow","level",Math.min(1,S.D/100));
 q("#gas").setAttribute("material","opacity",Math.min(.5,S.S/60));
 q("#well").setAttribute("color",has("act_isolate_wellhead")?"#ff3b30":"#c9a227");
 q("#sep").setAttribute("color",R.hyps.hyp_scale>.5?"#8a6d3b":"#8895a7");
 const mx=Math.max(...ML.imp,.01);
 ["P","V","D","S"].forEach((k,i)=>{const h=Math.max(.02,ML.imp[i]/mx*.9),b=q("#b"+k);b.setAttribute("height",h);b.setAttribute("position",`${i*.9} ${h/2} 0`)});
 q("#mlt").setAttribute("value",[`MLP 4-10-5 (worker) test acc ${(ML.acc*100).toFixed(1)}%`,"CLASS PROBABILITIES",...NAMES.map((n,i)=>`${n.padEnd(14)} ${bar(ML.p[i])} ${ML.p[i].toFixed(2)}`),`FEATURE IMPORTANCE for ${NAMES[ML.top]}`,"(drop in prob. if sensor set to normal)",probe].join("\n"));
 const L=["SYMBOLIC PROOF (backward chaining, CF)",R.retract?`NON-MONOTONIC: default grid_stable(.90) RETRACTED by ${R.retract}`:"DEFAULT grid_stable(.90) holds"];
 R.selected.forEach(a=>{L.push(`DO p${a.p} ${a.label} cf=${a.cf.toFixed(2)}`);const f=kb.fopl[a.id];if(f)L.push("   "+f)});
 R.suppressed.forEach(a=>L.push(`SKIP ${a.label}: overridden by safety priority`));
 L.push("HOW: cf=min(IFs)*ruleCF; combine c+r(1-c)");
 R.fired.slice(0,6).forEach(f=>L.push(`${f.r.id} ${f.r.ifs.join("&")}>${f.r.then.replace("hyp_","")} ${f.v.toFixed(2)}`));
 R.why.slice(0,3).forEach(w=>L.push(w));
 q("#trt").setAttribute("value",L.slice(0,19).map(s=>s.slice(0,58)).join("\n"));
 const sig=R.selected.map(a=>a.id).join();if(sig!==lastSig){lastSig=sig;LOG.unshift(`${new Date().toLocaleTimeString()} ${R.selected.length?R.selected.map(a=>a.label).join("+"):"all clear"}`);LOG.length=Math.min(LOG.length,3)}
 const rk=Object.entries(R.hyps).sort((a,b)=>b[1]-a[1]);
 q("#rkt").setAttribute("value",["ABDUCTIVE DIAGNOSIS RANKING (best explanation first)",...rk.map(([h,v])=>`${h.replace("hyp_","").padEnd(10)} ${bar(v,16)} ${v.toFixed(2)}`),"CONFLICT RESOLUTION: safety p1 > equipment p2 > availability p4; ties by CF","MLP recall: "+ML.conf.map((r,i)=>NAMES[i].split("/")[0].slice(0,6)+" "+(r[i]/r.reduce((a,b)=>a+b)*100).toFixed(0)+"%").join(" | "),"EVENT LOG: "+LOG.join(" || ")].join("\n"));
 q("#st").textContent=R.selected.length?"ACTIONS: "+R.selected.map(a=>a.label).join("; "):`Stable. Acc ${(ML.acc*100).toFixed(0)}%. No action.`;
}
document.addEventListener("DOMContentLoaded",()=>q("a-scene").hasLoaded?init():q("a-scene").addEventListener("loaded",init));
