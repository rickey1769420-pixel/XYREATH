import { useState, useEffect, useRef, useCallback, useMemo } from "react";

const S = {
  habits:"xy_h", logs:"xy_l", goals:"xy_g", uquotes:"xy_uq",
  gym:"xy_gym", biz:"xy_b", money:"xy_m", qIdx:"xy_qi",
  photos:"xy_photos", bgIdx:"xy_bgidx", pay:"xy_pay",
  clients:"xy_clients", revenue:"xy_rev", journal:"xy_journal",
  sleep:"xy_sleep", why:"xy_why", goalDate:"xy_gdate", xp:"xy_xp", weight:"xy_weight",
};
function load(k,f){try{const v=localStorage.getItem(k);return v?JSON.parse(v):f;}catch{return f;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}

const QUOTES = [
  "The lone wolf doesn't howl for company. He howls because the night is his.",
  "Hunger is not weakness. It is the proof you were made for more.",
  "They sleep. You sharpen.",
  "The wolf does not perform for the sheep.",
  "Some are born tame. You were not.",
  "The wound is the door. Walk through it.",
  "You were never broken. You were being rebuilt.",
  "Pain is the chisel. You are the stone becoming.",
  "What shattered you is now the sharpest part of you.",
  "From the ash of who you were, Xyreath rises.",
  "The rose grows through stone. So do you.",
  "Broken things let the light through.",
  "God did not bring you this far to abandon you in the dark.",
  "Your calling is louder than your fear.",
  "Faith is choosing to move before the path appears.",
  "Discipline is the highest form of self-respect.",
  "What God started in you, no circumstance can cancel.",
  "Kill who you were. Become who you're meant to be.",
  "Xyreath is not built in comfort.",
  "The predator does not question his nature.",
  "Silence is not emptiness. It is the calm before everything changes.",
];

const DEFAULT_HABITS = ["God first","Gym","Work on business","Boxing","Under 2000 cals","💎🔪","50 burners","Cardio/10k steps"];
const HABITS_VERSION = "xyreath_v5";
if(localStorage.getItem("xy_hv") !== HABITS_VERSION){
  localStorage.setItem("xy_h", JSON.stringify(DEFAULT_HABITS));
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate()-1);
  const yKey = yesterday.toISOString().split("T")[0];
  const el = JSON.parse(localStorage.getItem("xy_l")||"{}");
  const seeded = {}; DEFAULT_HABITS.forEach(h=>{ seeded[h]=true; });
  el[yKey] = seeded;
  localStorage.setItem("xy_l", JSON.stringify(el));
  localStorage.setItem("xy_hv", HABITS_VERSION);
}

const DEFAULT_GOALS = [
  {id:1,text:"Make $10k",done:false,cat:"money"},
  {id:2,text:"Start 5 businesses",done:false,cat:"biz"},
  {id:3,text:"Get a 6 pack",done:false,cat:"body"},
  {id:4,text:"Run 5k under 30 mins",done:false,cat:"body"},
  {id:5,text:"Get lean — abs + cardio",done:false,cat:"body"},
  {id:6,text:"Start boxing at home",done:false,cat:"body"},
  {id:7,text:"Antique physique",done:false,cat:"body"},
  {id:8,text:"Save $5,000",done:false,cat:"money"},
  {id:9,text:"First sale ✦",done:true,cat:"biz"},
  {id:10,text:"Hit $10k",done:false,cat:"money"},
  {id:11,text:"Hit $100k",done:false,cat:"money"},
  {id:12,text:"Hit $1,000,000",done:false,cat:"money"},
  {id:13,text:"Level up style + haircut",done:false,cat:"self"},
  {id:14,text:"Find peace — less noise, more discipline",done:false,cat:"self"},
  {id:15,text:"Go to a rage room",done:false,cat:"self"},
  {id:16,text:"Plant and grow a white rose tree",done:false,cat:"self"},
  {id:17,text:"Be the best version of myself",done:false,cat:"self"},
  {id:18,text:"Kill Rickey — become Xyreath",done:false,cat:"self"},
];

const WEEKLY = [
  {day:"Monday",work:"Chest + Back"},
  {day:"Tuesday",work:"Shoulders + Arms"},
  {day:"Wednesday",work:"Legs"},
  {day:"Thursday",work:"Chest + Back"},
  {day:"Friday",work:"Legs"},
  {day:"Saturday",work:"Shoulders + Arms"},
  {day:"Sunday",work:"Rest 🕊"},
];

const CAT = {money:{label:"Wealth",col:"#f59e0b"},biz:{label:"Empire",col:"#a78bfa"},body:{label:"Vessel",col:"#34d399"},self:{label:"Soul",col:"#f472b6"}};
const CF = "Georgia,'Palatino Linotype','Times New Roman',serif";

// XP LEVELS
const LEVELS = [
  {min:0,   title:"The Broken",      color:"#6b4fa0"},
  {min:50,  title:"The Crawling",    color:"#7c3aed"},
  {min:150, title:"The Rising",      color:"#a78bfa"},
  {min:300, title:"The Sharpened",   color:"#34d399"},
  {min:500, title:"The Becoming",    color:"#f59e0b"},
  {min:750, title:"The Inevitable",  color:"#f472b6"},
  {min:1000,title:"Xyreath",         color:"#fff"},
];
function getLevel(xp){ let l=LEVELS[0]; for(const lv of LEVELS){ if(xp>=lv.min) l=lv; } return l; }
function getNextLevel(xp){ for(const lv of LEVELS){ if(xp<lv.min) return lv; } return null; }

function dateKey(d){ return d.toISOString().split("T")[0]; }
function todayKey(){ return dateKey(new Date()); }
function todayDayName(){ return new Date().toLocaleDateString("en-AU",{weekday:"long"}); }

function calcStreak(logs, habits){
  if(!habits.length) return 0;
  let streak=0; const d=new Date(); d.setDate(d.getDate()-1);
  for(let i=0;i<365;i++){
    const key=dateKey(d); const log=logs[key]||{};
    if(habits.length>0&&habits.every(h=>log[h])){ streak++; d.setDate(d.getDate()-1); } else break;
  }
  return streak;
}

function calcWeeklyPct(logs, habits){
  const days=[]; const d=new Date(); d.setDate(d.getDate()-6);
  for(let i=0;i<7;i++){ days.push(dateKey(new Date(d))); d.setDate(d.getDate()+1); }
  if(!habits.length) return 0;
  const totalDone=days.reduce((s,k)=>{ const l=logs[k]||{}; return s+(habits.every(h=>l[h])?1:0); },0);
  return Math.round((totalDone/7)*100);
}

function fileToBase64(file){
  return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); });
}

// Particles
function Particles(){
  const canvas=useRef(); 
  useEffect(()=>{
    const c=canvas.current; if(!c) return;
    const ctx=c.getContext("2d");
    c.width=window.innerWidth; c.height=window.innerHeight;
    const pts=Array.from({length:35},()=>({
      x:Math.random()*c.width, y:Math.random()*c.height,
      vx:(Math.random()-.5)*0.3, vy:Math.random()*0.4+0.1,
      r:Math.random()*2+0.5, o:Math.random()*0.4+0.1,
      type:Math.random()>0.6?"petal":"dot"
    }));
    let af;
    function draw(){
      ctx.clearRect(0,0,c.width,c.height);
      pts.forEach(p=>{
        ctx.save(); ctx.globalAlpha=p.o;
        if(p.type==="petal"){
          ctx.fillStyle="#7c3aed";
          ctx.beginPath(); ctx.ellipse(p.x,p.y,p.r*2,p.r,p.x*0.01,0,Math.PI*2);
          ctx.fill();
        } else {
          ctx.fillStyle="#c084fc";
          ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill();
        }
        ctx.restore();
        p.x+=p.vx; p.y+=p.vy;
        if(p.y>c.height){ p.y=0; p.x=Math.random()*c.width; }
        if(p.x<0||p.x>c.width) p.vx*=-1;
      });
      af=requestAnimationFrame(draw);
    }
    draw();
    return()=>cancelAnimationFrame(af);
  },[]);
  return <canvas ref={canvas} style={{position:"absolute",inset:0,width:"100%",height:"100%",zIndex:2,pointerEvents:"none"}}/>;
}

function BG({src}){
  if(!src) return <div style={{position:"fixed",inset:0,zIndex:0,background:"linear-gradient(160deg,#0a0015,#0d0120,#05030a)"}}/>;
  return <>
    <div style={{position:"fixed",inset:0,zIndex:0,backgroundImage:`url(${src})`,backgroundSize:"cover",backgroundPosition:"center"}}/>
    <div style={{position:"fixed",inset:0,zIndex:1,background:"rgba(0,0,0,0.48)"}}/>
  </>;
}

function Card({children,style={}}){
  return <div style={{background:"rgba(6,2,14,0.78)",border:"1px solid rgba(167,139,250,0.13)",borderRadius:14,padding:15,marginBottom:10,...style}}>{children}</div>;
}

function Ring({pct,color="#a78bfa",label,sub}){
  const r=20,circ=2*Math.PI*r;
  return(
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
      <svg width={50} height={50} viewBox="0 0 50 50">
        <circle cx="25" cy="25" r={r} fill="rgba(0,0,0,0.4)" stroke="rgba(255,255,255,0.06)" strokeWidth={4}/>
        <circle cx="25" cy="25" r={r} fill="none" stroke={color} strokeWidth={4}
          strokeDasharray={circ} strokeDashoffset={circ*(1-pct/100)}
          strokeLinecap="round" transform="rotate(-90 25 25)" style={{transition:"stroke-dashoffset 0.5s"}}/>
        <text x="25" y="29" textAnchor="middle" fill="#fff" fontSize="9" fontFamily={CF} fontWeight="bold">{pct}%</text>
      </svg>
      <span style={{fontSize:9,color:"rgba(255,255,255,0.5)",fontFamily:CF,fontStyle:"italic"}}>{label}</span>
      {sub&&<span style={{fontSize:8,color:"rgba(255,255,255,0.28)",fontFamily:CF}}>{sub}</span>}
    </div>
  );
}

const inp={background:"rgba(0,0,0,0.5)",border:"1px solid rgba(167,139,250,0.2)",borderRadius:10,color:"#fff",padding:"10px 12px",fontSize:14,width:"100%",boxSizing:"border-box",fontFamily:CF,fontStyle:"italic",outline:"none"};
const lbl={fontSize:9,letterSpacing:3,textTransform:"uppercase",color:"rgba(167,139,250,0.42)",marginBottom:10,marginTop:0,fontFamily:CF,fontStyle:"italic"};
const barS={height:3,background:"rgba(255,255,255,0.07)",borderRadius:2,overflow:"hidden",marginTop:7};
function fillS(p,col="#a78bfa"){return{height:"100%",width:`${p}%`,background:`linear-gradient(90deg,rgba(76,29,149,0.8),${col})`,transition:"width 0.5s",borderRadius:2};}
function btnS(on=true,col="#7c3aed"){return{background:on?`linear-gradient(135deg,rgba(76,29,149,0.88),${col})`:"rgba(0,0,0,0.35)",border:on?"none":"1px solid rgba(167,139,250,0.2)",borderRadius:10,color:"#fff",padding:"10px 15px",cursor:"pointer",fontSize:13,fontFamily:CF,fontStyle:"italic"};}
const ghostS={background:"transparent",border:"1px solid rgba(167,139,250,0.12)",borderRadius:6,color:"rgba(167,139,250,0.4)",padding:"3px 8px",cursor:"pointer",fontSize:11,fontFamily:CF};

export default function App(){
  const [tab,setTab]=useState("Home");
  const [showMore,setShowMore]=useState(false);
  const [habits,setHabits]=useState(()=>load(S.habits,DEFAULT_HABITS));
  const [logs,setLogs]=useState(()=>load(S.logs,{}));
  const [goals,setGoals]=useState(()=>load(S.goals,DEFAULT_GOALS));
  const [uq,setUq]=useState(()=>load(S.uquotes,["Kill who you were. Become who you're meant to be.","The wound is where the light enters."]));
  const [gym,setGym]=useState(()=>load(S.gym,[]));
  const [biz,setBiz]=useState(()=>load(S.biz,[]));
  const [money,setMoney]=useState(()=>load(S.money,{saved:0,target:5000,entries:[]}));
  const [photos,setPhotos]=useState(()=>load(S.photos,[]));
  const [bgIdx,setBgIdx]=useState(()=>load(S.bgIdx,0));
  const [qIdx,setQIdx]=useState(()=>load(S.qIdx,0));
  const [pay,setPay]=useState(()=>load(S.pay,[]));
  const [clients,setClients]=useState(()=>load(S.clients,[]));
  const [revenue,setRevenue]=useState(()=>load(S.revenue,{target:10000,earned:0,entries:[]}));
  const [journal,setJournal]=useState(()=>load(S.journal,[]));
  const [sleep,setSleep]=useState(()=>load(S.sleep,[]));
  const [weight,setWeight]=useState(()=>load(S.weight,[]));
  const [why,setWhy]=useState(()=>load(S.why,""));
  const [goalDate,setGoalDate]=useState(()=>load(S.goalDate,"2026-12-31"));
  const [xp,setXp]=useState(()=>load(S.xp,0));
  const [qAnim,setQAnim]=useState(true);
  const [galIdx,setGalIdx]=useState(0);
  const [uploading,setUploading]=useState(false);
  const [xpFlash,setXpFlash]=useState(false);

  // form states
  const [nh,setNh]=useState(""); const [ng,setNg]=useState(""); const [ngCat,setNgCat]=useState("self");
  const [gymT,setGymT]=useState(""); const [gymN,setGymN]=useState("");
  const [bizN,setBizN]=useState(""); const [bizW,setBizW]=useState(true);
  const [mAmt,setMAmt]=useState(""); const [mNote,setMNote]=useState("");
  const [pAmt,setPAmt]=useState(""); const [pFrom,setPFrom]=useState(""); const [pNote,setPNote]=useState("");
  const [nq,setNq]=useState("");
  const [clientName,setClientName]=useState(""); const [clientStatus,setClientStatus]=useState("Lead");
  const [clientNote,setClientNote]=useState("");
  const [revAmt,setRevAmt]=useState(""); const [revNote,setRevNote]=useState("");
  const [journalText,setJournalText]=useState("");
  const [sleepHrs,setSleepHrs]=useState(""); const [sleepNote,setSleepNote]=useState("");
  const [weightKg,setWeightKg]=useState(""); const [weightNote,setWeightNote]=useState("");
  const [whyEdit,setWhyEdit]=useState(false); const [whyDraft,setWhyDraft]=useState("");
  const [goalDateEdit,setGoalDateEdit]=useState(false);
  const fileRef=useRef();

  useEffect(()=>save(S.habits,habits),[habits]);
  useEffect(()=>save(S.logs,logs),[logs]);
  useEffect(()=>save(S.goals,goals),[goals]);
  useEffect(()=>save(S.uquotes,uq),[uq]);
  useEffect(()=>save(S.gym,gym),[gym]);
  useEffect(()=>save(S.biz,biz),[biz]);
  useEffect(()=>save(S.money,money),[money]);
  useEffect(()=>save(S.photos,photos),[photos]);
  useEffect(()=>save(S.bgIdx,bgIdx),[bgIdx]);
  useEffect(()=>save(S.qIdx,qIdx),[qIdx]);
  useEffect(()=>save(S.pay,pay),[pay]);
  useEffect(()=>save(S.clients,clients),[clients]);
  useEffect(()=>save(S.revenue,revenue),[revenue]);
  useEffect(()=>save(S.journal,journal),[journal]);
  useEffect(()=>save(S.sleep,sleep),[sleep]);
  useEffect(()=>save(S.why,why),[why]);
  useEffect(()=>save(S.goalDate,goalDate),[goalDate]);
  useEffect(()=>save(S.xp,xp),[xp]);
  useEffect(()=>save(S.weight,weight),[weight]);

  // Quote rotation 1hr
  useEffect(()=>{
    const t=setInterval(()=>{ setQAnim(false); setTimeout(()=>{ setQIdx(i=>(i+1)%QUOTES.length); setQAnim(true); },250); },3600000);
    return()=>clearInterval(t);
  },[]);

  // BG rotation 20s
  useEffect(()=>{
    if(photos.length<2) return;
    const t=setInterval(()=>setBgIdx(i=>(i+1)%photos.length),20000);
    return()=>clearInterval(t);
  },[photos.length]);

  // Midnight handler
  useEffect(()=>{
    const now=new Date();
    const ms=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)-now;
    const t=setTimeout(()=>{ setQIdx(i=>(i+1)%QUOTES.length); },ms);
    return()=>clearTimeout(t);
  },[]);

  // Derived
  const tk=todayKey();
  const todayLog=logs[tk]||{};
  const done=habits.filter(h=>todayLog[h]).length;
  const pct=habits.length?Math.round((done/habits.length)*100):0;
  const streak=useMemo(()=>calcStreak(logs,habits),[logs,habits]);
  const weeklyPct=useMemo(()=>calcWeeklyPct(logs,habits),[logs,habits]);
  const goalsDone=useMemo(()=>goals.filter(g=>g.done).length,[goals]);
  const goalsPct=goals.length?Math.round((goalsDone/goals.length)*100):0;
  const moneyPct=Math.min(100,Math.round((money.saved/money.target)*100));
  const totalPay=useMemo(()=>pay.reduce((s,p)=>s+p.amt,0),[pay]);
  const revPct=Math.min(100,Math.round((revenue.earned/revenue.target)*100));
  const currentQ=QUOTES[qIdx%QUOTES.length];
  const bg=photos.length?photos[bgIdx%photos.length]:null;
  const bg2=photos.length>1?photos[(bgIdx+1)%photos.length]:bg;
  const level=getLevel(xp); const nextLv=getNextLevel(xp);
  const xpToNext=nextLv?nextLv.min-xp:0;
  const curMin=getLevel(xp).min||0;
  const xpPct=nextLv&&(nextLv.min-curMin)>0?Math.min(100,Math.round(((xp-curMin)/(nextLv.min-curMin))*100)):100;

  // Live countdown tick
  const [tick,setTick]=useState(0);
  useEffect(()=>{ const t=setInterval(()=>setTick(i=>i+1),60000); return()=>clearInterval(t); },[]);

  // Countdown
  const countdown=useMemo(()=>{
    const end=new Date(goalDate); const now=new Date();
    const diff=end-now; if(diff<0) return {days:0,hrs:0,mins:0};
    return {
      days:Math.floor(diff/86400000),
      hrs:Math.floor((diff%86400000)/3600000),
      mins:Math.floor((diff%3600000)/60000),
    };
  },[goalDate,tick]);

  const toggleH=useCallback((h)=>{
    setLogs(prev=>{
      const key=todayKey(); const tl=prev[key]||{};
      const newVal=!tl[h];
      const updated={...prev,[key]:{...tl,[h]:newVal}};
      // Award XP when completing a rite
      if(newVal){ setXp(x=>x+10); setXpFlash(true); setTimeout(()=>setXpFlash(false),1200); }
      else { setXp(x=>Math.max(0,x-10)); }
      return updated;
    });
  },[]);

  const cycleQ=useCallback(()=>{ setQAnim(false); setTimeout(()=>{ setQIdx(i=>(i+1)%QUOTES.length); setQAnim(true); },200); },[]);

  async function handleUpload(e){
    const files=Array.from(e.target.files); if(!files.length) return;
    setUploading(true);
    try{ const b64s=await Promise.all(files.map(fileToBase64)); setPhotos(p=>[...p,...b64s]); }catch{}
    setUploading(false); e.target.value="";
  }

  const tabBg={Home:bg,Rites:bg2,Conquest:bg,Vessel:bg2,Empire:bg,Vault:bg2,Pay:bg,Scrolls:bg2,Vision:bg,Mission:bg2,Journal:bg,Sleep:bg2,Weight:bg};

  const CLIENT_STATUSES=["Lead","Contacted","Demo","Proposal","Won","Lost"];
  const STATUS_COL={Lead:"#6b7280",Contacted:"#f59e0b",Demo:"#a78bfa",Proposal:"#34d399",Won:"#10b981",Lost:"#f472b6"};

  // ── VIEWS ──────────────────────────────────────────────────────────────────

  const HomeView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={tabBg.Home}/>
      <Particles/>
      <div style={{position:"relative",zIndex:3,paddingBottom:20}}>
        {/* Header */}
        <div style={{padding:"28px 16px 14px",textAlign:"center"}}>
          <p style={{margin:"0 0 3px",fontSize:10,letterSpacing:5,color:"rgba(255,255,255,0.32)",fontFamily:CF,fontStyle:"italic",textTransform:"uppercase"}}>{tk}</p>
          <h1 style={{margin:"0 0 3px",fontSize:40,fontWeight:"bold",letterSpacing:3,fontFamily:CF,color:"#fff",textShadow:"0 0 36px rgba(167,139,250,0.85),0 2px 6px rgba(0,0,0,0.9)"}}>Xyreath</h1>
          <p style={{margin:"0 0 6px",fontSize:11,fontFamily:CF,fontStyle:"italic",color:"rgba(255,255,255,0.34)",letterSpacing:2}}>Inevitable · Rising · Becoming</p>
          {/* Level badge */}
          <div style={{display:"inline-flex",alignItems:"center",gap:6,background:"rgba(0,0,0,0.5)",border:`1px solid ${level.color}44`,borderRadius:20,padding:"4px 12px"}}>
            <span style={{fontSize:11,color:level.color,fontFamily:CF,fontStyle:"italic",textShadow:`0 0 8px ${level.color}88`}}>{level.title}</span>
            <span style={{fontSize:10,color:"rgba(255,255,255,0.3)",fontFamily:CF}}>{xp} XP</span>
            {xpFlash&&<span style={{fontSize:10,color:"#a78bfa",fontFamily:CF,animation:"none"}}>+10</span>}
          </div>
        </div>

        <div style={{padding:"0 11px"}}>
          {/* XP bar */}
          <Card style={{padding:"10px 15px",marginBottom:8}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
              <span style={{fontSize:9,color:level.color,fontFamily:CF,fontStyle:"italic",letterSpacing:2,textTransform:"uppercase"}}>{level.title}</span>
              {nextLv&&<span style={{fontSize:9,color:"rgba(255,255,255,0.3)",fontFamily:CF,fontStyle:"italic"}}>{xpToNext} XP to {nextLv.title}</span>}
            </div>
            <div style={barS}><div style={{...fillS(xpPct,level.color)}}/></div>
          </Card>

          {/* Quote */}
          <Card style={{borderLeft:"2px solid rgba(167,139,250,0.45)",cursor:"pointer"}} onClick={cycleQ}>
            <p style={{margin:"0 0 4px",fontSize:9,letterSpacing:3,color:"rgba(167,139,250,0.38)",fontFamily:CF,textTransform:"uppercase"}}>Daily Word · tap to shift</p>
            <p style={{margin:0,fontStyle:"italic",fontSize:14,lineHeight:1.85,color:"#fff",fontFamily:CF,opacity:qAnim?1:0,transition:"opacity 0.22s",textShadow:"0 1px 5px rgba(0,0,0,0.9)"}}>{currentQ}</p>
          </Card>

          {/* Countdown */}
          <Card style={{textAlign:"center",borderTop:`2px solid rgba(167,139,250,0.3)`,paddingTop:14}}>
            <p style={{...lbl,textAlign:"center",marginBottom:6}}>Countdown</p>
            <div style={{display:"flex",justifyContent:"center",gap:16}}>
              {[{v:countdown.days,l:"Days"},{v:countdown.hrs,l:"Hrs"},{v:countdown.mins,l:"Min"}].map(({v,l})=>(
                <div key={l} style={{textAlign:"center"}}>
                  <div style={{fontSize:28,fontWeight:"bold",color:"#fff",fontFamily:CF,textShadow:"0 0 16px rgba(167,139,250,0.7)"}}>{v}</div>
                  <div style={{fontSize:9,color:"rgba(255,255,255,0.3)",fontFamily:CF,fontStyle:"italic"}}>{l}</div>
                </div>
              ))}
            </div>
            {goalDateEdit
              ? <div style={{marginTop:10,display:"flex",gap:8}}>
                  <input type="date" style={{...inp,flex:1,fontSize:13}} value={goalDate} onChange={e=>setGoalDate(e.target.value)}/>
                  <button style={btnS()} onClick={()=>setGoalDateEdit(false)}>Set</button>
                </div>
              : <button style={{...ghostS,marginTop:10,fontSize:10}} onClick={()=>setGoalDateEdit(true)}>Change date · {goalDate}</button>
            }
          </Card>

          {/* Rings */}
          <Card>
            <div style={{display:"flex",justifyContent:"space-around",alignItems:"center",padding:"4px 0"}}>
              <Ring pct={pct} color="#a78bfa" label="Rites" sub={`${done}/${habits.length}`}/>
              <Ring pct={goalsPct} color="#f472b6" label="Conquest" sub={`${goalsDone}/${goals.length}`}/>
              <Ring pct={moneyPct} color="#f59e0b" label="Vault" sub={`$${money.saved}`}/>
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                <div style={{width:50,height:50,borderRadius:"50%",border:"3px solid rgba(167,139,250,0.32)",display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.4)"}}>
                  <span style={{fontSize:19,fontWeight:"bold",color:"#fff",fontFamily:CF}}>{streak}</span>
                </div>
                <span style={{fontSize:9,color:"rgba(255,255,255,0.48)",fontFamily:CF,fontStyle:"italic"}}>Streak</span>
                <span style={{fontSize:8,color:"rgba(255,255,255,0.26)",fontFamily:CF}}>days</span>
              </div>
            </div>
          </Card>

          {/* Weekly summary */}
          <Card>
            <p style={lbl}>This Week</p>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <div style={{fontSize:22,fontWeight:"bold",color:"#fff",fontFamily:CF}}>{weeklyPct}%</div>
                <div style={{fontSize:11,color:"rgba(255,255,255,0.35)",fontFamily:CF,fontStyle:"italic"}}>rites completion</div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:14,color:"#f59e0b",fontFamily:CF,fontStyle:"italic"}}>${totalPay.toLocaleString()}</div>
                <div style={{fontSize:10,color:"rgba(255,255,255,0.3)",fontFamily:CF,fontStyle:"italic"}}>earned</div>
              </div>
            </div>
            <div style={barS}><div style={fillS(weeklyPct)}/></div>
          </Card>

          {/* Quick rites */}
          <Card>
            <p style={lbl}>Today's Rites</p>
            {habits.slice(0,6).map(h=>(
              <div key={h} style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                <div onClick={()=>toggleH(h)} style={{width:20,height:20,border:`1.5px solid ${todayLog[h]?"#a78bfa":"rgba(167,139,250,0.18)"}`,borderRadius:4,background:todayLog[h]?"rgba(167,139,250,0.22)":"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:"#a78bfa",flexShrink:0}}>{todayLog[h]?"✦":""}</div>
                <span style={{fontSize:14,color:todayLog[h]?"rgba(255,255,255,0.35)":"#fff",textDecoration:todayLog[h]?"line-through":"none",fontFamily:CF,fontStyle:"italic",textShadow:"0 1px 4px rgba(0,0,0,0.9)"}}>{h}</span>
              </div>
            ))}
            {habits.length>6&&<button style={{...ghostS,fontSize:10}} onClick={()=>setTab("Rites")}>+{habits.length-6} more →</button>}
            <div style={barS}><div style={fillS(pct)}/></div>
          </Card>

          {/* Vision strip */}
          <Card>
            <p style={lbl}>Vision Board</p>
            <div style={{display:"flex",gap:7,overflowX:"auto",paddingBottom:2}}>
              {photos.map((p,i)=>(
                <div key={i} onClick={()=>setBgIdx(i)} style={{width:62,height:62,borderRadius:9,backgroundImage:`url(${p})`,backgroundSize:"cover",backgroundPosition:"center",border:i===bgIdx?"2px solid #a78bfa":"2px solid transparent",cursor:"pointer",flexShrink:0}}/>
              ))}
              <div onClick={()=>fileRef.current.click()} style={{width:62,height:62,borderRadius:9,border:"1px dashed rgba(167,139,250,0.22)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",flexShrink:0,color:"rgba(167,139,250,0.38)",fontSize:22}}>+</div>
            </div>
            {photos.length===0&&<p style={{margin:"7px 0 0",fontSize:11,color:"rgba(255,255,255,0.22)",fontFamily:CF,fontStyle:"italic"}}>Upload photos — they fill each background</p>}
          </Card>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple style={{display:"none"}} onChange={handleUpload}/>
      </div>
    </div>
  );

  const RitesView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={tabBg.Rites}/>
      <div style={{position:"relative",zIndex:2,padding:"20px 11px 20px"}}>
        <Card>
          <p style={lbl}>Daily Rites — {tk}</p>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <span style={{fontSize:32,fontWeight:"bold",color:"#fff",fontFamily:CF,textShadow:"0 0 20px rgba(167,139,250,0.7)"}}>{pct}%</span>
            <span style={{fontSize:11,color:"rgba(255,255,255,0.38)",fontFamily:CF,fontStyle:"italic"}}>{done} of {habits.length} · {streak} day streak 🔥</span>
          </div>
          <div style={barS}><div style={fillS(pct)}/></div>
        </Card>

        {/* 4-week view */}
        <Card>
          <p style={lbl}>4-Week View</p>
          <div style={{display:"flex",justifyContent:"space-around",textAlign:"center"}}>
            {[0,1,2,3].map(w=>{
              const days=[]; const d=new Date(); d.setDate(d.getDate()-((3-w)*7+6));
              for(let i=0;i<7;i++){const k=dateKey(new Date(d));days.push(k);d.setDate(d.getDate()+1);}
              const wp=days.length?Math.round(days.reduce((sum,k)=>{const l=logs[k]||{};return sum+(habits.length>0&&habits.every(h=>l[h])?1:0);},0)/7*100):0;
              return(
                <div key={w}>
                  <div style={{fontSize:16,fontWeight:"bold",color:wp>66?"#a78bfa":wp>33?"#f59e0b":"rgba(255,255,255,0.3)",fontFamily:CF}}>{wp}%</div>
                  <div style={{fontSize:9,color:"rgba(255,255,255,0.3)",fontFamily:CF,fontStyle:"italic",marginTop:2}}>W{w+1}</div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Weekly summary card */}
        <Card style={{borderLeft:"2px solid rgba(167,139,250,0.3)"}}>
          <p style={lbl}>Weekly Summary</p>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div>
              <div style={{fontSize:20,fontWeight:"bold",color:"#fff",fontFamily:CF}}>{weeklyPct}%</div>
              <div style={{fontSize:10,color:"rgba(255,255,255,0.35)",fontFamily:CF,fontStyle:"italic"}}>this week's completion</div>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontSize:16,color:level.color,fontFamily:CF,fontWeight:"bold"}}>{xp} XP</div>
              <div style={{fontSize:10,color:"rgba(255,255,255,0.3)",fontFamily:CF,fontStyle:"italic"}}>{level.title}</div>
            </div>
          </div>
        </Card>

        <Card>
          {habits.map(h=>(
            <div key={h} style={{display:"flex",alignItems:"center",gap:11,marginBottom:12}}>
              <div onClick={()=>toggleH(h)} style={{width:22,height:22,border:`1.5px solid ${todayLog[h]?"#a78bfa":"rgba(167,139,250,0.16)"}`,borderRadius:5,background:todayLog[h]?"rgba(167,139,250,0.2)":"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:"#a78bfa",flexShrink:0}}>{todayLog[h]?"✦":""}</div>
              <span style={{fontSize:15,color:todayLog[h]?"rgba(255,255,255,0.32)":"#fff",textDecoration:todayLog[h]?"line-through":"none",fontFamily:CF,fontStyle:"italic",flex:1,textShadow:"0 1px 4px rgba(0,0,0,0.9)"}}>{h}</span>
              <button style={ghostS} onClick={()=>setHabits(habits.filter(x=>x!==h))}>✕</button>
            </div>
          ))}
          <div style={{display:"flex",gap:8,marginTop:8}}>
            <input style={inp} value={nh} onChange={e=>setNh(e.target.value)} placeholder="Add a rite..." onKeyDown={e=>{if(e.key==="Enter"&&nh.trim()){setHabits(p=>[...p,nh.trim()]);setNh("");}}}/>
            <button style={btnS()} onClick={()=>{if(nh.trim()){setHabits(p=>[...p,nh.trim()]);setNh("");}}}>Add</button>
          </div>
        </Card>
      </div>
    </div>
  );

  const MissionView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={tabBg.Mission}/>
      <div style={{position:"relative",zIndex:2,padding:"20px 11px 20px"}}>
        {/* Why I do this */}
        <Card style={{borderLeft:"3px solid rgba(167,139,250,0.5)"}}>
          <p style={lbl}>Why I Do This</p>
          {whyEdit?(
            <>
              <textarea style={{...inp,height:160,resize:"vertical",marginBottom:10}} value={whyDraft} onChange={e=>setWhyDraft(e.target.value)} placeholder="Write your mission. Why are you building Xyreath? What are you becoming?"/>
              <div style={{display:"flex",gap:8}}>
                <button style={btnS()} onClick={()=>{setWhy(whyDraft);setWhyEdit(false);}}>Save</button>
                <button style={btnS(false)} onClick={()=>setWhyEdit(false)}>Cancel</button>
              </div>
            </>
          ):(
            <>
              <p style={{margin:"0 0 12px",fontSize:15,lineHeight:1.9,color:"#fff",fontFamily:CF,fontStyle:"italic",textShadow:"0 1px 4px rgba(0,0,0,0.9)",minHeight:60}}>{why||"Tap edit to write your mission statement..."}</p>
              <button style={ghostS} onClick={()=>{setWhyDraft(why);setWhyEdit(true);}}>Edit</button>
            </>
          )}
        </Card>

        {/* Countdown */}
        <Card style={{textAlign:"center"}}>
          <p style={{...lbl,textAlign:"center"}}>Time Remaining</p>
          <div style={{display:"flex",justifyContent:"center",gap:20,marginBottom:10}}>
            {[{v:countdown.days,l:"Days"},{v:countdown.hrs,l:"Hours"},{v:countdown.mins,l:"Minutes"}].map(({v,l})=>(
              <div key={l}>
                <div style={{fontSize:34,fontWeight:"bold",color:"#fff",fontFamily:CF,textShadow:"0 0 20px rgba(167,139,250,0.8)"}}>{v}</div>
                <div style={{fontSize:10,color:"rgba(255,255,255,0.3)",fontFamily:CF,fontStyle:"italic"}}>{l}</div>
              </div>
            ))}
          </div>
          {goalDateEdit
            ? <div style={{display:"flex",gap:8}}>
                <input type="date" style={{...inp,flex:1,fontSize:13}} value={goalDate} onChange={e=>setGoalDate(e.target.value)}/>
                <button style={btnS()} onClick={()=>setGoalDateEdit(false)}>Set</button>
              </div>
            : <button style={{...ghostS,fontSize:10}} onClick={()=>setGoalDateEdit(true)}>Target: {goalDate}</button>
          }
        </Card>

        {/* Level */}
        <Card style={{borderTop:`2px solid ${level.color}44`}}>
          <p style={lbl}>Ascension</p>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
            <div>
              <div style={{fontSize:20,fontWeight:"bold",color:level.color,fontFamily:CF,textShadow:`0 0 12px ${level.color}88`}}>{level.title}</div>
              <div style={{fontSize:10,color:"rgba(255,255,255,0.35)",fontFamily:CF,fontStyle:"italic"}}>{xp} XP total</div>
            </div>
            {nextLv&&<div style={{textAlign:"right"}}>
              <div style={{fontSize:12,color:"rgba(255,255,255,0.5)",fontFamily:CF,fontStyle:"italic"}}>{xpToNext} XP to</div>
              <div style={{fontSize:13,color:nextLv.color,fontFamily:CF,fontStyle:"italic"}}>{nextLv.title}</div>
            </div>}
          </div>
          <div style={barS}><div style={fillS(xpPct,level.color)}/></div>
          <div style={{marginTop:14}}>
            {LEVELS.map((lv,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:10,marginBottom:8,opacity:xp>=lv.min?1:0.35}}>
                <div style={{width:8,height:8,borderRadius:"50%",background:lv.color,flexShrink:0,boxShadow:xp>=lv.min?`0 0 6px ${lv.color}`:""}}/>
                <span style={{fontSize:12,color:xp>=lv.min?lv.color:"rgba(255,255,255,0.3)",fontFamily:CF,fontStyle:"italic"}}>{lv.title}</span>
                <span style={{fontSize:10,color:"rgba(255,255,255,0.2)",fontFamily:CF,marginLeft:"auto"}}>{lv.min} XP</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );

  const EmpireView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={tabBg.Empire}/>
      <div style={{position:"relative",zIndex:2,padding:"20px 11px 20px"}}>
        {/* Revenue goal */}
        <Card style={{borderLeft:"2px solid rgba(52,211,153,0.4)"}}>
          <p style={lbl}>Revenue Goal</p>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:5}}>
            <span style={{fontSize:26,fontWeight:"bold",color:"#fff",fontFamily:CF,textShadow:"0 0 16px rgba(52,211,153,0.6)"}}>${revenue.earned.toLocaleString()}</span>
            <span style={{fontSize:11,color:"rgba(255,255,255,0.3)",fontFamily:CF,fontStyle:"italic",paddingBottom:2}}>of ${revenue.target.toLocaleString()}</span>
          </div>
          <div style={barS}><div style={fillS(revPct,"#34d399")}/></div>
          <div style={{display:"flex",gap:8,marginTop:10}}>
            <input style={{...inp,flex:1}} type="number" placeholder="Add $" value={revAmt} onChange={e=>setRevAmt(e.target.value)}/>
            <input style={{...inp,flex:2}} placeholder="Note" value={revNote} onChange={e=>setRevNote(e.target.value)}/>
          </div>
          <div style={{display:"flex",gap:8,marginTop:8}}>
            <button style={btnS()} onClick={()=>{const a=parseFloat(revAmt);if(!isNaN(a)&&a>0){setRevenue(r=>({...r,earned:r.earned+a,entries:[{id:Date.now(),date:todayKey(),amt:a,note:revNote},...r.entries]}));setRevAmt("");setRevNote("");}}}>Add</button>
            <input style={{...inp,flex:1}} type="number" placeholder="New target $" onBlur={e=>{const t=parseFloat(e.target.value);if(!isNaN(t)&&t>0){setRevenue(r=>({...r,target:t}));e.target.value="";}}}/>
          </div>
        </Card>

        {/* AI Receptionist Clients */}
        <Card>
          <p style={lbl}>AI Receptionist Clients</p>
          <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:8}}>
            {CLIENT_STATUSES.map(s=>(
              <button key={s} style={{...btnS(clientStatus===s,STATUS_COL[s]),padding:"5px 10px",fontSize:11}} onClick={()=>setClientStatus(s)}>{s}</button>
            ))}
          </div>
          <input style={{...inp,marginBottom:8}} placeholder="Business name" value={clientName} onChange={e=>setClientName(e.target.value)}/>
          <input style={{...inp,marginBottom:8}} placeholder="Note (number, industry...)" value={clientNote} onChange={e=>setClientNote(e.target.value)}/>
          <button style={btnS()} onClick={()=>{if(clientName.trim()){setClients(p=>[{id:Date.now(),name:clientName,status:clientStatus,note:clientNote,date:todayKey()},...p]);setClientName("");setClientNote("");}}}>Add Client</button>
        </Card>

        {clients.map(c=>(
          <Card key={c.id} style={{position:"relative",borderLeft:`2px solid ${STATUS_COL[c.status]}44`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
              <div>
                <div style={{fontSize:14,color:"#fff",fontFamily:CF,fontStyle:"italic",fontWeight:"bold"}}>{c.name}</div>
                <div style={{display:"flex",gap:8,marginTop:4,alignItems:"center"}}>
                  <span style={{fontSize:10,color:STATUS_COL[c.status],fontFamily:CF,letterSpacing:1,textTransform:"uppercase"}}>{c.status}</span>
                  {c.note&&<span style={{fontSize:11,color:"rgba(255,255,255,0.35)",fontFamily:CF,fontStyle:"italic"}}>{c.note}</span>}
                </div>
              </div>
              <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
                <span style={{fontSize:9,color:"rgba(255,255,255,0.26)",fontFamily:CF}}>{c.date}</span>
                <select value={c.status} onChange={e=>setClients(p=>p.map(x=>x.id===c.id?{...x,status:e.target.value}:x))} style={{background:"rgba(0,0,0,0.5)",border:"1px solid rgba(167,139,250,0.2)",borderRadius:6,color:"#fff",fontSize:11,padding:"2px 6px",fontFamily:CF,cursor:"pointer"}}>
                  {CLIENT_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <button style={{...ghostS,position:"absolute",bottom:11,right:11}} onClick={()=>setClients(p=>p.filter(x=>x.id!==c.id))}>✕</button>
          </Card>
        ))}

        {/* Business log */}
        <Card>
          <p style={lbl}>Daily Log</p>
          <div style={{display:"flex",gap:8,marginBottom:8}}>
            <button style={{...btnS(bizW),flex:1}} onClick={()=>setBizW(true)}>Win</button>
            <button style={{...btnS(!bizW,"#f472b6"),flex:1}} onClick={()=>setBizW(false)}>Lesson</button>
          </div>
          <textarea style={{...inp,height:70,resize:"vertical"}} value={bizN} onChange={e=>setBizN(e.target.value)} placeholder="What happened in the empire today?"/>
          <button style={{...btnS(),marginTop:8}} onClick={()=>{if(bizN.trim()){setBiz(p=>[{id:Date.now(),date:todayKey(),note:bizN,win:bizW},...p]);setBizN("");}}}>Log</button>
        </Card>
        {biz.slice(0,5).map(b=>(
          <Card key={b.id} style={{borderLeft:`2px solid ${b.win?"rgba(167,139,250,0.38)":"rgba(244,114,182,0.38)"}`,position:"relative"}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
              <span style={{fontSize:9,color:b.win?"#a78bfa":"#f472b6",letterSpacing:3,textTransform:"uppercase",fontFamily:CF}}>{b.win?"✦ Win":"⚡ Lesson"}</span>
              <span style={{fontSize:9,color:"rgba(255,255,255,0.26)",fontFamily:CF}}>{b.date}</span>
            </div>
            <p style={{margin:0,fontSize:13,color:"rgba(255,255,255,0.78)",fontFamily:CF,fontStyle:"italic",lineHeight:1.6}}>{b.note}</p>
            <button style={{...ghostS,position:"absolute",top:11,right:11}} onClick={()=>setBiz(p=>p.filter(x=>x.id!==b.id))}>✕</button>
          </Card>
        ))}
      </div>
    </div>
  );

  const JournalView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={tabBg.Scrolls}/>
      <div style={{position:"relative",zIndex:2,padding:"20px 11px 20px"}}>
        <Card style={{borderLeft:"2px solid rgba(167,139,250,0.4)"}}>
          <p style={lbl}>Daily Journal — {tk}</p>
          <textarea style={{...inp,height:130,resize:"vertical"}} value={journalText} onChange={e=>setJournalText(e.target.value)} placeholder="Write freely. This is private. What happened today? How are you feeling? What did you learn?"/>
          <button style={{...btnS(),marginTop:8}} onClick={()=>{if(journalText.trim()){setJournal(p=>[{id:Date.now(),date:todayKey(),text:journalText},...p]);setJournalText("");}}}>Save Entry</button>
        </Card>
        {journal.map(j=>(
          <Card key={j.id} style={{borderLeft:"2px solid rgba(167,139,250,0.22)",position:"relative"}}>
            <div style={{fontSize:9,color:"rgba(167,139,250,0.4)",fontFamily:CF,letterSpacing:2,textTransform:"uppercase",marginBottom:6}}>{j.date}</div>
            <p style={{margin:0,fontSize:13,color:"rgba(255,255,255,0.78)",fontFamily:CF,fontStyle:"italic",lineHeight:1.7}}>{j.text}</p>
            <button style={{...ghostS,position:"absolute",top:11,right:11}} onClick={()=>setJournal(p=>p.filter(x=>x.id!==j.id))}>✕</button>
          </Card>
        ))}
        {/* Scrolls / quotes */}
        <Card style={{borderLeft:"2px solid rgba(167,139,250,0.38)",marginTop:10}}>
          <p style={lbl}>Personal Scrolls</p>
          <textarea style={{...inp,height:70,resize:"vertical"}} value={nq} onChange={e=>setNq(e.target.value)} placeholder="Words that carry you..."/>
          <button style={{...btnS(),marginTop:8}} onClick={()=>{if(nq.trim()){setUq(p=>[nq.trim(),...p]);setNq("");}}}>Save</button>
        </Card>
        {uq.map((q,i)=>(
          <Card key={i} style={{borderLeft:"2px solid rgba(167,139,250,0.2)",position:"relative"}}>
            <p style={{margin:0,fontStyle:"italic",color:"#fff",fontSize:14,lineHeight:1.85,fontFamily:CF}}>{q}</p>
            <button style={{...ghostS,position:"absolute",top:11,right:11}} onClick={()=>setUq(p=>p.filter((_,j)=>j!==i))}>✕</button>
          </Card>
        ))}
      </div>
    </div>
  );

  const SleepView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={bg2}/>
      <div style={{position:"relative",zIndex:2,padding:"20px 11px 20px"}}>
        <Card style={{borderLeft:"2px solid rgba(52,211,153,0.35)"}}>
          <p style={lbl}>Log Sleep</p>
          <div style={{display:"flex",gap:8,marginBottom:8}}>
            <input style={{...inp,flex:1}} type="number" placeholder="Hours (e.g. 7.5)" value={sleepHrs} onChange={e=>setSleepHrs(e.target.value)}/>
            <input style={{...inp,flex:2}} placeholder="Note (e.g. deep, restless)" value={sleepNote} onChange={e=>setSleepNote(e.target.value)}/>
          </div>
          <button style={btnS()} onClick={()=>{const h=parseFloat(sleepHrs);if(!isNaN(h)&&h>0){setSleep(p=>[{id:Date.now(),date:todayKey(),hrs:h,note:sleepNote},...p]);setSleepHrs("");setSleepNote("");}}}>Log</button>
        </Card>
        {/* Sleep avg */}
        {sleep.length>0&&(
          <Card>
            <p style={lbl}>Average Sleep</p>
            <span style={{fontSize:28,fontWeight:"bold",color:"#fff",fontFamily:CF,textShadow:"0 0 16px rgba(52,211,153,0.6)"}}>
              {(sleep.slice(0,7).reduce((s,e)=>s+e.hrs,0)/Math.min(sleep.length,7)).toFixed(1)}h
            </span>
            <span style={{fontSize:12,color:"rgba(255,255,255,0.35)",fontFamily:CF,fontStyle:"italic",marginLeft:8}}>last {Math.min(sleep.length,7)} nights</span>
          </Card>
        )}
        {sleep.map(s=>(
          <Card key={s.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",position:"relative"}}>
            <div>
              <span style={{fontSize:20,fontWeight:"bold",color:"#34d399",fontFamily:CF}}>{s.hrs}h</span>
              {s.note&&<span style={{fontSize:12,color:"rgba(255,255,255,0.4)",fontFamily:CF,fontStyle:"italic",marginLeft:8}}>{s.note}</span>}
            </div>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <span style={{fontSize:9,color:"rgba(255,255,255,0.26)",fontFamily:CF}}>{s.date}</span>
              <button style={ghostS} onClick={()=>setSleep(p=>p.filter(x=>x.id!==s.id))}>✕</button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );

  const VisionView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={tabBg.Vision}/>
      <div style={{position:"relative",zIndex:2,padding:"20px 11px 20px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:11}}>
          <h2 style={{margin:0,fontSize:19,fontFamily:CF,color:"#fff",fontStyle:"italic",textShadow:"0 2px 8px rgba(0,0,0,0.9)"}}>Vision</h2>
          <button style={btnS()} onClick={()=>fileRef.current.click()}>{uploading?"...":"+ Add Photos"}</button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple style={{display:"none"}} onChange={handleUpload}/>
        {photos.length===0?(
          <Card style={{textAlign:"center",padding:38}}>
            <p style={{color:"rgba(255,255,255,0.32)",fontFamily:CF,fontStyle:"italic",margin:"0 0 13px",fontSize:14}}>Upload your wolf, your roses, your vision.</p>
            <button style={btnS()} onClick={()=>fileRef.current.click()}>Upload Now</button>
          </Card>
        ):(
          <>
            <div style={{position:"relative",borderRadius:14,overflow:"hidden",marginBottom:9}}>
              <img src={photos[galIdx]} alt="" style={{width:"100%",display:"block",borderRadius:14,maxHeight:440,objectFit:"cover"}}/>
              <div style={{position:"absolute",inset:0,background:"linear-gradient(to bottom,transparent 55%,rgba(0,0,0,0.6) 100%)",borderRadius:14}}/>
              <button onClick={()=>setGalIdx(i=>(i-1+photos.length)%photos.length)} style={{position:"absolute",left:9,top:"50%",transform:"translateY(-50%)",background:"rgba(0,0,0,0.5)",border:"1px solid rgba(255,255,255,0.16)",color:"#fff",borderRadius:"50%",width:34,height:34,cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center"}}>‹</button>
              <button onClick={()=>setGalIdx(i=>(i+1)%photos.length)} style={{position:"absolute",right:9,top:"50%",transform:"translateY(-50%)",background:"rgba(0,0,0,0.5)",border:"1px solid rgba(255,255,255,0.16)",color:"#fff",borderRadius:"50%",width:34,height:34,cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center"}}>›</button>
              <div style={{position:"absolute",bottom:9,left:0,right:0,display:"flex",justifyContent:"center",gap:5}}>
                {photos.map((_,i)=><div key={i} onClick={()=>setGalIdx(i)} style={{width:i===galIdx?16:6,height:6,borderRadius:3,background:i===galIdx?"#a78bfa":"rgba(255,255,255,0.26)",cursor:"pointer",transition:"width 0.2s"}}/>)}
              </div>
            </div>
            <button style={{...btnS(),width:"100%",marginBottom:9}} onClick={()=>setBgIdx(galIdx)}>
              {bgIdx===galIdx?"✦ Current background":"Set as background"}
            </button>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:7}}>
              {photos.map((p,i)=>(
                <div key={i} style={{position:"relative",aspectRatio:"1",borderRadius:10,overflow:"hidden",border:i===bgIdx?"2px solid #a78bfa":"2px solid transparent",cursor:"pointer"}} onClick={()=>setGalIdx(i)}>
                  <img src={p} alt="" style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}/>
                  <button onClick={(e)=>{e.stopPropagation();const np=photos.filter((_,j)=>j!==i);setPhotos(np);if(galIdx>=np.length)setGalIdx(Math.max(0,np.length-1));}} style={{position:"absolute",top:4,right:4,background:"rgba(0,0,0,0.65)",border:"none",color:"#fff",borderRadius:"50%",width:20,height:20,cursor:"pointer",fontSize:11,display:"flex",alignItems:"center",justifyContent:"center"}}>✕</button>
                  {i===bgIdx&&<div style={{position:"absolute",bottom:3,left:3,background:"rgba(167,139,250,0.75)",borderRadius:3,fontSize:8,padding:"2px 4px",color:"#fff",fontFamily:CF}}>BG</div>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );

  // Simple views for remaining tabs
  const ConquestView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={tabBg.Conquest}/>
      <div style={{position:"relative",zIndex:2,padding:"20px 11px 20px"}}>
        {Object.entries(CAT).map(([cat,{label,col}])=>(
          <Card key={cat} style={{borderLeft:`3px solid ${col}44`}}>
            <p style={{...lbl,color:col+"88"}}>{label}</p>
            {goals.filter(g=>g.cat===cat).map(g=>(
              <div key={g.id} style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                <div onClick={()=>setGoals(p=>p.map(x=>x.id===g.id?{...x,done:!x.done}:x))} style={{width:20,height:20,border:`1.5px solid ${g.done?col:"rgba(255,255,255,0.1)"}`,borderRadius:"50%",background:g.done?col+"22":"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:col,flexShrink:0}}>{g.done?"✦":""}</div>
                <span style={{fontSize:13,color:g.done?"rgba(255,255,255,0.26)":"#fff",textDecoration:g.done?"line-through":"none",fontFamily:CF,fontStyle:"italic",flex:1}}>{g.text}</span>
                <button style={ghostS} onClick={()=>setGoals(p=>p.filter(x=>x.id!==g.id))}>✕</button>
              </div>
            ))}
          </Card>
        ))}
        <Card>
          <p style={lbl}>Add conquest</p>
          <input style={{...inp,marginBottom:9}} value={ng} onChange={e=>setNg(e.target.value)} placeholder="What must be conquered..."/>
          <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:9}}>
            {Object.entries(CAT).map(([cat,{label,col}])=>(
              <button key={cat} style={{...btnS(ngCat===cat,col),padding:"6px 10px",fontSize:11}} onClick={()=>setNgCat(cat)}>{label}</button>
            ))}
          </div>
          <button style={btnS()} onClick={()=>{if(ng.trim()){setGoals(p=>[...p,{id:Date.now(),text:ng.trim(),done:false,cat:ngCat}]);setNg("");}}}>Add</button>
        </Card>
      </div>
    </div>
  );

  const VesselView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={tabBg.Vessel}/>
      <div style={{position:"relative",zIndex:2,padding:"20px 11px 20px"}}>
        <Card style={{borderLeft:"2px solid rgba(52,211,153,0.35)"}}>
          <p style={lbl}>Weekly Split</p>
          {WEEKLY.map(({day,work})=>{
            const isToday=todayDayName()===day;
            return(
              <div key={day} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:"1px solid rgba(255,255,255,0.04)"}}>
                <span style={{fontSize:13,fontFamily:CF,fontStyle:"italic",color:isToday?"#a78bfa":"rgba(255,255,255,0.4)",fontWeight:isToday?"bold":"normal",textShadow:isToday?"0 0 10px rgba(167,139,250,0.6)":"none"}}>{day}{isToday?" ←":""}</span>
                <span style={{fontSize:13,fontFamily:CF,fontStyle:"italic",color:isToday?"#fff":"rgba(255,255,255,0.32)"}}>{work}</span>
              </div>
            );
          })}
        </Card>
        <Card>
          <p style={lbl}>Log Session</p>
          <input style={{...inp,marginBottom:8}} value={gymT} onChange={e=>setGymT(e.target.value)} placeholder="Type — Chest, Cardio, Boxing..."/>
          <textarea style={{...inp,height:74,resize:"vertical"}} value={gymN} onChange={e=>setGymN(e.target.value)} placeholder="What did you conquer today?"/>
          <button style={{...btnS(),marginTop:8}} onClick={()=>{if(gymN.trim()){setGym(p=>[{id:Date.now(),date:todayKey(),type:gymT||"Session",note:gymN},...p]);setGymT("");setGymN("");}}}>Log</button>
        </Card>
        {gym.map(g=>(
          <Card key={g.id} style={{borderLeft:"2px solid rgba(52,211,153,0.3)",position:"relative"}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
              <span style={{fontSize:9,color:"#34d399",letterSpacing:3,textTransform:"uppercase",fontFamily:CF}}>{g.type}</span>
              <span style={{fontSize:9,color:"rgba(255,255,255,0.26)",fontFamily:CF}}>{g.date}</span>
            </div>
            <p style={{margin:0,fontSize:13,color:"rgba(255,255,255,0.78)",fontFamily:CF,fontStyle:"italic",lineHeight:1.6}}>{g.note}</p>
            <button style={{...ghostS,position:"absolute",top:11,right:11}} onClick={()=>setGym(p=>p.filter(x=>x.id!==g.id))}>✕</button>
          </Card>
        ))}
      </div>
    </div>
  );

  const VaultView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={tabBg.Vault}/>
      <div style={{position:"relative",zIndex:2,padding:"20px 11px 20px"}}>
        <Card style={{borderLeft:"2px solid rgba(245,158,11,0.38)"}}>
          <p style={lbl}>The Vault</p>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:5}}>
            <span style={{fontSize:30,fontWeight:"bold",color:"#fff",fontFamily:CF,textShadow:"0 0 18px rgba(245,158,11,0.55)"}}>${money.saved.toLocaleString()}</span>
            <span style={{fontSize:11,color:"rgba(255,255,255,0.28)",fontFamily:CF,fontStyle:"italic",paddingBottom:3}}>of ${money.target.toLocaleString()}</span>
          </div>
          <div style={barS}><div style={fillS(moneyPct,"#f59e0b")}/></div>
          <div style={{fontSize:10,color:"rgba(255,255,255,0.26)",marginTop:3,textAlign:"right",fontFamily:CF,fontStyle:"italic"}}>{moneyPct}%</div>
          <div style={{display:"flex",gap:8,marginTop:11}}>
            <input style={{...inp,flex:1}} type="number" placeholder="$" value={mAmt} onChange={e=>setMAmt(e.target.value)}/>
            <input style={{...inp,flex:2}} placeholder="Note" value={mNote} onChange={e=>setMNote(e.target.value)}/>
          </div>
          <div style={{display:"flex",gap:8,marginTop:7}}>
            <button style={btnS()} onClick={()=>{const a=parseFloat(mAmt);if(!isNaN(a)){setMoney(m=>({...m,saved:m.saved+a,entries:[{id:Date.now(),date:todayKey(),amt:a,note:mNote},...m.entries]}));setMAmt("");setMNote("");}}}>Add</button>
            <input style={{...inp,flex:1}} type="number" placeholder="New target $" onBlur={e=>{const t=parseFloat(e.target.value);if(!isNaN(t)&&t>0){setMoney(m=>({...m,target:t}));e.target.value="";}}}/>
          </div>
        </Card>
        {money.entries.slice(0,15).map(e=>(
          <Card key={e.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 14px"}}>
            <span style={{fontSize:14,color:e.amt>0?"#a78bfa":"#f472b6",fontFamily:CF,fontStyle:"italic"}}>{e.amt>0?"+":""}${Math.abs(e.amt).toLocaleString()}{e.note&&` — ${e.note}`}</span>
            <span style={{fontSize:9,color:"rgba(255,255,255,0.26)",fontFamily:CF}}>{e.date}</span>
          </Card>
        ))}
      </div>
    </div>
  );

  const PayView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={tabBg.Pay}/>
      <div style={{position:"relative",zIndex:2,padding:"20px 11px 20px"}}>
        <Card style={{borderLeft:"2px solid rgba(245,158,11,0.45)"}}>
          <p style={lbl}>Total Earned</p>
          <span style={{fontSize:36,fontWeight:"bold",color:"#fff",fontFamily:CF,textShadow:"0 0 22px rgba(245,158,11,0.65)"}}>
            ${totalPay.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}
          </span>
          <p style={{margin:"5px 0 0",fontSize:10,color:"rgba(255,255,255,0.28)",fontFamily:CF,fontStyle:"italic"}}>{pay.length} payment{pay.length!==1?"s":""} logged</p>
        </Card>
        <Card>
          <p style={lbl}>Log a Payment</p>
          <div style={{display:"flex",gap:8,marginBottom:8}}>
            <input style={{...inp,flex:1}} type="number" placeholder="Amount $" value={pAmt} onChange={e=>setPAmt(e.target.value)}/>
            <input style={{...inp,flex:2}} placeholder="From (truck shift, client...)" value={pFrom} onChange={e=>setPFrom(e.target.value)}/>
          </div>
          <input style={{...inp,marginBottom:8}} placeholder="Note (optional)" value={pNote} onChange={e=>setPNote(e.target.value)}/>
          <button style={btnS()} onClick={()=>{const a=parseFloat(pAmt);if(!isNaN(a)&&a>0){setPay(p=>[{id:Date.now(),date:todayKey(),amt:a,from:pFrom.trim()||"Unknown",note:pNote.trim()},...p]);setPAmt("");setPFrom("");setPNote("");}}}>Log Payment</button>
        </Card>
        {pay.length===0&&<Card style={{textAlign:"center",padding:28}}><p style={{margin:0,color:"rgba(255,255,255,0.2)",fontFamily:CF,fontStyle:"italic",fontSize:13}}>No payments yet. Every coin counts.</p></Card>}
        {pay.map(p=>(
          <Card key={p.id} style={{position:"relative",borderLeft:"2px solid rgba(245,158,11,0.28)"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
              <div>
                <span style={{fontSize:20,fontWeight:"bold",color:"#f59e0b",fontFamily:CF}}>+${p.amt.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
                <p style={{margin:"3px 0 0",fontSize:13,color:"#fff",fontFamily:CF,fontStyle:"italic"}}>{p.from}</p>
                {p.note&&<p style={{margin:"2px 0 0",fontSize:11,color:"rgba(255,255,255,0.36)",fontFamily:CF,fontStyle:"italic"}}>{p.note}</p>}
              </div>
              <span style={{fontSize:9,color:"rgba(255,255,255,0.26)",fontFamily:CF,paddingTop:2}}>{p.date}</span>
            </div>
            <button style={{...ghostS,position:"absolute",top:11,right:11}} onClick={()=>setPay(p2=>p2.filter(x=>x.id!==p.id))}>✕</button>
          </Card>
        ))}
      </div>
    </div>
  );


  const WeightView=(
    <div style={{position:"relative",minHeight:"100vh"}}>
      <BG src={bg}/>
      <div style={{position:"relative",zIndex:2,padding:"20px 11px 20px"}}>
        {/* Current & goal */}
        <Card style={{borderLeft:"2px solid rgba(167,139,250,0.4)"}}>
          <p style={lbl}>Weight Tracker</p>
          {weight.length>0&&(
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:10}}>
              <div>
                <div style={{fontSize:34,fontWeight:"bold",color:"#fff",fontFamily:CF,textShadow:"0 0 20px rgba(167,139,250,0.7)"}}>{weight[0].kg}<span style={{fontSize:16,color:"rgba(255,255,255,0.4)",marginLeft:4}}>kg</span></div>
                <div style={{fontSize:11,color:"rgba(255,255,255,0.35)",fontFamily:CF,fontStyle:"italic"}}>Latest · {weight[0].date}</div>
              </div>
              {weight.length>1&&(
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:16,fontWeight:"bold",color:weight[0].kg<weight[weight.length-1].kg?"#34d399":"#f472b6",fontFamily:CF}}>
                    {weight[0].kg<weight[weight.length-1].kg?"↓":"↑"} {Math.abs(weight[0].kg-weight[weight.length-1].kg).toFixed(1)}kg
                  </div>
                  <div style={{fontSize:10,color:"rgba(255,255,255,0.3)",fontFamily:CF,fontStyle:"italic"}}>since start</div>
                </div>
              )}
            </div>
          )}
          <div style={{display:"flex",gap:8,marginBottom:8}}>
            <input style={{...inp,flex:1}} type="number" placeholder="Weight (kg)" value={weightKg} onChange={e=>setWeightKg(e.target.value)}/>
            <input style={{...inp,flex:2}} placeholder="Note (e.g. morning, post-gym)" value={weightNote} onChange={e=>setWeightNote(e.target.value)}/>
          </div>
          <button style={btnS()} onClick={()=>{
            const kg=parseFloat(weightKg);
            if(!isNaN(kg)&&kg>0){
              setWeight(p=>[{id:Date.now(),date:todayKey(),kg,note:weightNote},...p]);
              setWeightKg("");setWeightNote("");
            }
          }}>Log Weight</button>
        </Card>

        {/* Mini chart */}
        {weight.length>1&&(
          <Card>
            <p style={lbl}>Progress Chart</p>
            <div style={{position:"relative",height:100,display:"flex",alignItems:"flex-end",gap:3,paddingBottom:20}}>
              {weight.slice(0,14).reverse().map((w,i,arr)=>{
                const vals=arr.map(x=>x.kg);
                const min=Math.min(...vals)-1; const max=Math.max(...vals)+1;
                const h=Math.round(((w.kg-min)/(max-min))*80)+5;
                return(
                  <div key={w.id} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                    <div style={{width:"100%",height:h,background:"linear-gradient(to top,#7c3aed,#a78bfa)",borderRadius:"3px 3px 0 0",minHeight:4}}/>
                    <span style={{fontSize:7,color:"rgba(255,255,255,0.25)",fontFamily:CF,transform:"rotate(-45deg)",transformOrigin:"top left",whiteSpace:"nowrap",marginTop:2}}>{w.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* History */}
        {weight.map(w=>(
          <Card key={w.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 14px",position:"relative"}}>
            <div>
              <span style={{fontSize:18,fontWeight:"bold",color:"#a78bfa",fontFamily:CF}}>{w.kg}kg</span>
              {w.note&&<span style={{fontSize:12,color:"rgba(255,255,255,0.38)",fontFamily:CF,fontStyle:"italic",marginLeft:8}}>{w.note}</span>}
            </div>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <span style={{fontSize:9,color:"rgba(255,255,255,0.26)",fontFamily:CF}}>{w.date}</span>
              <button style={ghostS} onClick={()=>setWeight(p=>p.filter(x=>x.id!==w.id))}>✕</button>
            </div>
          </Card>
        ))}
        {weight.length===0&&(
          <Card style={{textAlign:"center",padding:28}}>
            <p style={{margin:0,color:"rgba(255,255,255,0.2)",fontFamily:CF,fontStyle:"italic",fontSize:13}}>No entries yet. Start tracking your vessel.</p>
          </Card>
        )}
      </div>
    </div>
  );

  const VIEWS = {
    Home:HomeView, Rites:RitesView, Conquest:ConquestView,
    Vessel:VesselView, Empire:EmpireView, Vault:VaultView,
    Pay:PayView, Journal:JournalView, Sleep:SleepView,
    Vision:VisionView, Mission:MissionView, Weight:WeightView,
  };

  const MAIN_TABS=[
    {id:"Home",icon:"⌂",label:"Home"},
    {id:"Rites",icon:"✦",label:"Rites"},
    {id:"Vessel",icon:"◈",label:"Vessel"},
    {id:"Vault",icon:"◇",label:"Vault"},
    {id:"Pay",icon:"₿",label:"Pay"},
  ];
  const MORE_TABS=[
    {id:"Conquest",icon:"⚔",label:"Conquest"},
    {id:"Empire",icon:"◆",label:"Empire"},
    {id:"Mission",icon:"🌹",label:"Mission"},
    {id:"Journal",icon:"✒",label:"Journal"},
    {id:"Sleep",icon:"🌙",label:"Sleep"},
    {id:"Vision",icon:"◉",label:"Vision"},
    {id:"Weight",icon:"⚖",label:"Weight"},
  ];
  const activeInMore=MORE_TABS.some(t=>t.id===tab);

  return (
    <div style={{minHeight:"100vh",background:"#05030a",fontFamily:CF}}>
      <style>{`
        * { -webkit-tap-highlight-color: transparent; box-sizing: border-box; }
        button { touch-action: manipulation; }
        input, textarea, select { -webkit-appearance: none; }
        ::-webkit-scrollbar { display: none; }
        body { overscroll-behavior: none; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .page-enter { animation: fadeIn 0.22s ease forwards; }
      `}</style>
      <div style={{paddingBottom:70}} key={tab} className="page-enter">
        {VIEWS[tab]||HomeView}
      </div>

      {/* More drawer */}
      {showMore&&(
        <div onClick={()=>setShowMore(false)} style={{position:"fixed",inset:0,zIndex:400,background:"rgba(0,0,0,0.65)"}}>
          <div onClick={e=>e.stopPropagation()} style={{position:"absolute",bottom:70,left:0,right:0,background:"rgba(8,4,20,0.97)",borderTop:"1px solid rgba(167,139,250,0.15)",borderRadius:"20px 20px 0 0",padding:"16px 8px 10px",animation:"fadeIn 0.18s ease"}}>
            <div style={{display:"flex",justifyContent:"space-around",flexWrap:"wrap",gap:4}}>
              {MORE_TABS.map(t=>{
                const active=tab===t.id;
                return(
                  <button key={t.id} onClick={()=>{setTab(t.id);setShowMore(false);}} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"10px 14px",border:"none",background:active?"rgba(167,139,250,0.12)":"transparent",borderRadius:12,cursor:"pointer",minWidth:70}}>
                    <span style={{fontSize:22,color:active?"#a78bfa":"rgba(255,255,255,0.5)"}}>{t.icon}</span>
                    <span style={{fontSize:10,color:active?"#a78bfa":"rgba(255,255,255,0.4)",fontFamily:CF,fontStyle:"italic"}}>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Bottom nav */}
      <div style={{position:"fixed",bottom:0,left:0,right:0,height:70,zIndex:500,background:"rgba(4,2,12,0.96)",borderTop:"1px solid rgba(167,139,250,0.1)",display:"flex",alignItems:"center",justifyContent:"space-around",padding:"0 4px env(safe-area-inset-bottom,6px)"}}>
        {MAIN_TABS.map(t=>{
          const active=tab===t.id;
          return(
            <button key={t.id} onClick={()=>{setTab(t.id);setShowMore(false);}} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3,padding:"8px 10px",border:"none",background:"transparent",cursor:"pointer",flex:1,minWidth:0}}>
              <span style={{fontSize:21,color:active?"#a78bfa":"rgba(255,255,255,0.26)",textShadow:active?"0 0 10px rgba(167,139,250,0.8)":"none",transition:"color 0.2s"}}>{t.icon}</span>
              <span style={{fontSize:9,color:active?"#a78bfa":"rgba(255,255,255,0.26)",fontFamily:CF,fontStyle:"italic",transition:"color 0.2s"}}>{t.label}</span>
            </button>
          );
        })}
        <button onClick={()=>setShowMore(s=>!s)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3,padding:"8px 10px",border:"none",background:"transparent",cursor:"pointer",flex:1,minWidth:0}}>
          <span style={{fontSize:21,color:activeInMore||showMore?"#a78bfa":"rgba(255,255,255,0.26)",textShadow:activeInMore||showMore?"0 0 10px rgba(167,139,250,0.8)":"none"}}>⋯</span>
          <span style={{fontSize:9,color:activeInMore||showMore?"#a78bfa":"rgba(255,255,255,0.26)",fontFamily:CF,fontStyle:"italic"}}>{activeInMore?MORE_TABS.find(t=>t.id===tab)?.label:"More"}</span>
        </button>
      </div>
    </div>
  );
}
