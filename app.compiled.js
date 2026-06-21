
const { useState, useEffect, useRef } = React;

const S = { habits:"xy_h", logs:"xy_l", goals:"xy_g", uquotes:"xy_uq", gym:"xy_gym", biz:"xy_b", money:"xy_m", photos:"xy_photos", bgIdx:"xy_bgidx", pay:"xy_pay", splitLog:"xy_split", metrics:"xy_met", energy:"xy_eng", decisions:"xy_dec", challenges:"xy_ch", tabBgs:"xy_tabBgs" };
function load(k,f){try{const v=localStorage.getItem(k);return v?JSON.parse(v):f;}catch{return f;}}
function save(k,v,onError){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){if(onError)onError(e);}}

// --- IndexedDB for photos (localStorage is too small for images) ---
const IDB_NAME="xyreath_db", IDB_STORE="photos";
function idbOpen(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(IDB_NAME,1);
    req.onupgradeneeded=()=>{req.result.createObjectStore(IDB_STORE,{keyPath:"id"});};
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
async function idbGetAllPhotos(){
  try{
    const db=await idbOpen();
    return new Promise((resolve)=>{
      const tx=db.transaction(IDB_STORE,"readonly");
      const store=tx.objectStore(IDB_STORE);
      const req=store.getAll();
      req.onsuccess=()=>{
        const items=(req.result||[]).sort((a,b)=>a.id-b.id);
        resolve(items.map(i=>i.data));
      };
      req.onerror=()=>resolve([]);
    });
  }catch{return [];}
}
async function idbAddPhotos(dataUrls){
  try{
    const db=await idbOpen();
    const tx=db.transaction(IDB_STORE,"readwrite");
    const store=tx.objectStore(IDB_STORE);
    let id=Date.now();
    dataUrls.forEach(d=>{store.put({id:id++,data:d});});
    return new Promise((resolve)=>{tx.oncomplete=()=>resolve(true);tx.onerror=()=>resolve(false);});
  }catch{return false;}
}
async function idbSetAllPhotos(dataUrls){
  try{
    const db=await idbOpen();
    const tx=db.transaction(IDB_STORE,"readwrite");
    const store=tx.objectStore(IDB_STORE);
    store.clear();
    let id=Date.now();
    dataUrls.forEach(d=>{store.put({id:id++,data:d});});
    return new Promise((resolve)=>{tx.oncomplete=()=>resolve(true);tx.onerror=()=>resolve(false);});
  }catch{return false;}
}

const QUOTE_POOL = [
  "Everybody has a plan until they get punched in the mouth.",
  "Discipline is doing what needs to be done, even when you don't feel like it.",
  "The only way to grow is to suffer and overcome.",
  "Pain unlocks a level of strength most people never discover.",
  "The comeback is always stronger than the setback.",
  "The man who survives the storm becomes the storm.",
  "Nobody is coming to save you. Build yourself.",
  "Turn your pain into power.",
  "You don't heal by forgetting. You heal by becoming stronger than what hurt you.",
  "The version of me that was broken had to die so the stronger version could live.",
  "She broke me. Discipline rebuilt me.",
  "Heartbreak built the man I am becoming.",
  "Pain was the teacher. Strength was the lesson.",
  "Broken. Rebuilt. Unstoppable.",
  "The old me died in that chapter.",
  "Every scar is proof you survived.",
  "Weakness whispers surrender. Strength roars back.",
  "The pain you feel today becomes your power tomorrow.",
  "Your past doesn't define you. Your response to it does.",
  "What almost destroyed you is now your greatest weapon.",
  "Suffering teaches what comfort never could.",
];

const MILESTONES = [
  {streak:7,icon:"✦",badge:"Shadowborn",color:"#a78bfa",quote:"The darkness stirs. Your first breath as something new."},
  {streak:14,icon:"◆",badge:"Nightbringer",color:"#f472b6",quote:"Fourteen days. The night bends to your will."},
  {streak:30,icon:"◉",badge:"Voidwalker",color:"#34d399",quote:"Thirty days. You walk through the void unbroken."},
  {streak:60,icon:"⬟",badge:"Devourer",color:"#f59e0b",quote:"Sixty days. You consume your demons whole."},
  {streak:100,icon:"◈",badge:"Reaper",color:"#f97316",quote:"One hundred days. Death itself bows to you."},
  {streak:200,icon:"⬟",badge:"Infernal",color:"#dc2626",quote:"Two hundred days. Hellfire burns in your veins."},
  {streak:300,icon:"✤",badge:"Xyreath",color:"#8b5cf6",quote:"Three hundred days. The abyss bends. You are eternal."},
];

const WEEKLY_CHALLENGES = [
  {id:1,name:"No Misses",desc:"Complete all rites all 7 days",reward:"⚡ Unstoppable"},
  {id:2,name:"Gym Beast",desc:"Gym 6+ times this week",reward:"💪 Apex"},
  {id:3,name:"Money Moves",desc:"Log 3+ income entries",reward:"💰 Wealthy"},
  {id:4,name:"Business Wins",desc:"Log 3+ business entries",reward:"🏆 Conqueror"},
  {id:5,name:"Vision Quest",desc:"Journal 3+ times",reward:"✨ Awakened"},
];

const REFLECTION_PROMPTS = [
  "What challenged you today? How did you respond?",
  "Where are you stronger than you were a month ago?",
  "What decision are you avoiding? Why?",
  "If your old self could see you now, what would he say?",
  "What's the hardest part of your journey right now?",
  "How did you show discipline today when it mattered most?",
  "What are you grateful for about this pain?",
  "What's one thing you're learning about yourself?",
  "How did you test yourself today?",
  "What would the strongest version of you do differently?",
];

const DEFAULT_HABITS = ["God first","Gym","No fast food","Work on business","School focus","Boxing","Read"];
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

const today = new Date().toISOString().split("T")[0];
function getDayOfYear(){const d=new Date();const start=new Date(d.getFullYear(),0,0);const diff=d-start;const oneDay=1000*60*60*24;return Math.floor(diff/oneDay);}
const dailyQuoteIdx=getDayOfYear()%21;
const CAT = {money:{label:"Wealth",col:"#f59e0b"},biz:{label:"Empire",col:"#a78bfa"},body:{label:"Vessel",col:"#34d399"},self:{label:"Soul",col:"#f472b6"}};
const TABS = ["Home","Rites","Conquest","Vessel","Empire","Vault","Pay","Scrolls","Analytics","Decisions","Reflections","Ascension","Vision"];
const TAB_ICONS = {Home:"⌂",Rites:"✦",Conquest:"⚔",Vessel:"◈",Empire:"◆",Vault:"◇",Pay:"₿",Scrolls:"✒",Analytics:"📊",Decisions:"🎯",Reflections:"🔥",Ascension:"◉",Vision:"✼"};
const cursive = "Georgia, 'Palatino Linotype', 'Times New Roman', serif";

function Ring({pct,size=54,stroke=4,color="#a78bfa",label,sub}){
  const r=21; const circ=2*Math.PI*r;
  return (
    React.createElement("div", {style: ({display:"flex",flexDirection:"column",alignItems:"center",gap:3})}, React.createElement("svg", {width: (size), height: (size), viewBox: ("0 0 54 54")}, React.createElement("circle", {cx: ("27"), cy: ("27"), r: (r), fill: ("rgba(0,0,0,0.35)"), stroke: ("rgba(255,255,255,0.06)"), strokeWidth: (stroke)}), React.createElement("circle", {cx: ("27"), cy: ("27"), r: (r), fill: ("none"), stroke: (color), strokeWidth: (stroke), strokeDasharray: (circ), strokeDashoffset: (circ*(1-pct/100)), strokeLinecap: ("round"), transform: ("rotate(-90 27 27)"), style: ({transition:"stroke-dashoffset 0.6s ease",filter:`drop-shadow(0 0 5px ${color})`})}), React.createElement("text", {x: ("27"), y: ("31"), textAnchor: ("middle"), fill: ("#fff"), fontSize: ("10"), fontFamily: (cursive), fontWeight: ("bold")}, pct, "%")), React.createElement("span", {style: ({fontSize:9,color:"rgba(255,255,255,0.55)",fontFamily:cursive,fontStyle:"italic",letterSpacing:.5})}, label), sub&&React.createElement("span", {style: ({fontSize:8,color:"rgba(255,255,255,0.3)",fontFamily:cursive})}, sub))
  );
}

function calcStreak(logs,habits){
  if(!habits.length) return 0;
  let streak=0; const d=new Date();
  for(let i=0;i<365;i++){
    const key=d.toISOString().split("T")[0];
    const log=logs[key]||{};
    const done=habits.filter(h=>log[h]).length;
    if(done===habits.length&&habits.length>0){streak++;d.setDate(d.getDate()-1);}
    else if(i===0){d.setDate(d.getDate()-1);}
    else break;
  }
  return streak;
}

function getWeeklyStats(logs,habits){
  const stats=[];
  const today=new Date();
  for(let w=0;w<4;w++){
    const week=[]; let completed=0;
    for(let d=0;d<7;d++){
      const date=new Date(today);
      date.setDate(date.getDate()-(w*7+d));
      const key=date.toISOString().split("T")[0];
      const log=logs[key]||{};
      const done=habits.filter(h=>log[h]).length;
      week.push({date:key,done,total:habits.length});
      if(done===habits.length&&habits.length>0) completed++;
    }
    const weekPct=habits.length?Math.round((completed/7)*100):0;
    stats.push({week:w,completed,total:7,pct:weekPct,days:week});
  }
  return stats.reverse();
}

function getLast30Days(logs,habits){
  const days=[];
  const today=new Date();
  for(let i=0;i<30;i++){
    const date=new Date(today);
    date.setDate(date.getDate()-i);
    const key=date.toISOString().split("T")[0];
    const log=logs[key]||{};
    const done=habits.filter(h=>log[h]).length;
    const isComplete=done===habits.length&&habits.length>0;
    days.push({date:key,done,total:habits.length,isComplete});
  }
  return days.reverse();
}

function getHabitStats(logs,habits){
  const stats={};
  habits.forEach(h=>stats[h]={complete:0,total:0});
  const today=new Date();
  for(let i=0;i<30;i++){
    const date=new Date(today);
    date.setDate(date.getDate()-i);
    const key=date.toISOString().split("T")[0];
    const log=logs[key]||{};
    habits.forEach(h=>{
      stats[h].total++;
      if(log[h]) stats[h].complete++;
    });
  }
  return Object.entries(stats).map(([name,{complete,total}])=>({name,complete,total,pct:Math.round((complete/total)*100)})).sort((a,b)=>b.pct-a.pct);
}

function getMonthlyRecap(logs,gym,biz,goals){
  const now=new Date();
  const monthStart=new Date(now.getFullYear(),now.getMonth(),1);
  const monthEnd=new Date(now.getFullYear(),now.getMonth()+1,0);
  const gymMonth=gym.filter(g=>{const d=new Date(g.date);return d>=monthStart&&d<=monthEnd;});
  const bizMonth=biz.filter(b=>{const d=new Date(b.date);return d>=monthStart&&d<=monthEnd;});
  const winsThisMonth=bizMonth.filter(b=>b.win).length;
  const lessonsThisMonth=bizMonth.filter(b=>!b.win).length;
  const goalsDone=goals.filter(g=>g.done).length;
  return {gymCount:gymMonth.length,winCount:winsThisMonth,lessonCount:lessonsThisMonth,goalsProgress:goalsDone};
}

function getWeeklyChallengeProg(logs,gym,biz,uquotes,habits){
  const today=new Date();
  const weekStart=new Date(today);
  weekStart.setDate(today.getDate()-today.getDay());
  const weekEnd=new Date(weekStart);
  weekEnd.setDate(weekStart.getDate()+6);
  
  let noMisses=0;
  for(let d=weekStart;d<=weekEnd;d.setDate(d.getDate()+1)){
    const key=d.toISOString().split("T")[0];
    const log=logs[key]||{};
    if(habits.length&&habits.filter(h=>log[h]).length===habits.length) noMisses++;
  }
  
  const gymWeek=gym.filter(g=>{const d=new Date(g.date);return d>=weekStart&&d<=weekEnd;});
  const bizWeek=biz.filter(b=>{const d=new Date(b.date);return d>=weekStart&&d<=weekEnd;});
  const journalWeek=uquotes.filter(q=>{try{const d=new Date(q);return d>=weekStart&&d<=weekEnd;}catch{return false;}});
  
  return {
    noMisses:noMisses===7,
    gymBeast:gymWeek.length>=6,
    moneyMoves:false,
    businessWins:bizWeek.length>=3,
    visionQuest:journalWeek.length>=3
  };
}

function fileToBase64(file){
  return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});
}

function BG({src}){
  if(!src) return React.createElement("div", {style: ({position:"fixed",inset:0,zIndex:0,background:"linear-gradient(160deg,#0a0015,#0d0120,#05030a)"})});
  return(
    React.createElement(React.Fragment, null, React.createElement("div", {style: ({position:"fixed",inset:0,zIndex:0,backgroundImage:`url(${src})`,backgroundSize:"cover",backgroundPosition:"center"})}), React.createElement("div", {style: ({position:"fixed",inset:0,zIndex:1,background:"linear-gradient(to bottom,rgba(0,0,0,0.38) 0%,rgba(0,0,0,0.22) 35%,rgba(0,0,0,0.5) 100%)"})}))
  );
}

function Card({children,style={}}){
  return(
    React.createElement("div", {style: ({background:"rgba(4,2,10,0.52)",backdropFilter:"blur(18px)",WebkitBackdropFilter:"blur(18px)",border:"1px solid rgba(167,139,250,0.12)",borderRadius:16,padding:16,marginBottom:10,...style})}, children)
  );
}

function App(){
  const [tab,setTab]=useState("Home");
  const [habits,setHabits]=useState(()=>load(S.habits,DEFAULT_HABITS));
  const [logs,setLogs]=useState(()=>load(S.logs,{}));
  const [goals,setGoals]=useState(()=>load(S.goals,DEFAULT_GOALS));
  const [uquotes,setUquotes]=useState(()=>load(S.uquotes,["Kill who you were. Become who you're meant to be.","The wound is where the light enters."]));
  const [gym,setGym]=useState(()=>load(S.gym,[]));
  const [biz,setBiz]=useState(()=>load(S.biz,[]));
  const [money,setMoney]=useState(()=>load(S.money,{saved:0,target:5000,entries:[]}));
  const [photos,setPhotos]=useState([]);
  const [storageWarning,setStorageWarning]=useState("");
  const [bgIdx,setBgIdx]=useState(()=>load(S.bgIdx,0));
  const [splitLog,setSplitLog]=useState(()=>load(S.splitLog,{}));
  const [galIdx,setGalIdx]=useState(0);
  const [uploading,setUploading]=useState(false);
  const [pay,setPay]=useState(()=>load(S.pay,[]));
  const [metrics,setMetrics]=useState(()=>load(S.metrics,[]));
  const [energy,setEnergy]=useState(()=>load(S.energy,{}));
  const [decisions,setDecisions]=useState(()=>load(S.decisions,[]));
  const [challenges,setChallenges]=useState(()=>load(S.challenges,{}));
  const [tabBgs,setTabBgs]=useState(()=>load(S.tabBgs,{}));
  const [nh,setNh]=useState(""); const [nq,setNq]=useState(""); const [ng,setNg]=useState(""); const [ngCat,setNgCat]=useState("self");
  const [gymT,setGymT]=useState(""); const [gymN,setGymN]=useState("");
  const [bizN,setBizN]=useState(""); const [bizW,setBizW]=useState(true);
  const [mAmt,setMAmt]=useState(""); const [mNote,setMNote]=useState("");
  const [payAmt,setPayAmt]=useState(""); const [payFrom,setPayFrom]=useState(""); const [payNote,setPayNote]=useState("");
  const [mWeight,setMWeight]=useState(""); const [mMeasure,setMMeasure]=useState(""); const [mNote2,setMNote2]=useState("");
  const [decText,setDecText]=useState(""); const [decType,setDecType]=useState("major");
  const [reflectText,setReflectText]=useState(""); const [promptIdx,setPromptIdx]=useState(0);
  const fileRef=useRef();

  useEffect(()=>save(S.habits,habits),[habits]);
  useEffect(()=>save(S.logs,logs),[logs]);
  useEffect(()=>save(S.goals,goals),[goals]);
  useEffect(()=>save(S.uquotes,uquotes),[uquotes]);
  useEffect(()=>save(S.gym,gym),[gym]);
  useEffect(()=>save(S.biz,biz),[biz]);
  useEffect(()=>save(S.money,money),[money]);
  useEffect(()=>{idbGetAllPhotos().then(setPhotos);},[]);
  useEffect(()=>save(S.bgIdx,bgIdx),[bgIdx]);
  useEffect(()=>save(S.pay,pay),[pay]);
  useEffect(()=>save(S.metrics,metrics),[metrics]);
  useEffect(()=>save(S.energy,energy),[energy]);
  useEffect(()=>save(S.decisions,decisions),[decisions]);
  useEffect(()=>save(S.splitLog,splitLog),[splitLog]);
  useEffect(()=>save(S.challenges,challenges),[challenges]);
  useEffect(()=>save(S.tabBgs,tabBgs),[tabBgs]);

  const todayLog=logs[today]||{};
  const done=habits.filter(h=>todayLog[h]).length;
  const pct=habits.length?Math.round((done/habits.length)*100):0;
  const streak=calcStreak(logs,habits);
  const goalsDone=goals.filter(g=>g.done).length;
  const goalsPct=goals.length?Math.round((goalsDone/goals.length)*100):0;
  const moneyPct=Math.min(100,Math.round((money.saved/money.target)*100));
  const bg=photos.length?photos[bgIdx%photos.length]:null;
  const bg2=photos.length>1?photos[(bgIdx+1)%photos.length]:bg;
  const toggleH=(h)=>setLogs({...logs,[today]:{...todayLog,[h]:!todayLog[h]}});
  const weeklyStats=getWeeklyStats(logs,habits);
  const last30Days=getLast30Days(logs,habits);
  const habitStats=getHabitStats(logs,habits);
  const unlockedMilestones=MILESTONES.filter(m=>streak>=m.streak);
  const dailyQuote=QUOTE_POOL[dailyQuoteIdx];
  const todaySplit=splitLog[today]||{};
  const monthlyRecap=getMonthlyRecap(logs,gym,biz,goals);
  const weekChallProg=getWeeklyChallengeProg(logs,gym,biz,uquotes,habits);
  const todayEnergy=energy[today]||5;
  const isStreakAtRisk=streak>0&&done<habits.length;

  async function handleUpload(e){
    const files=Array.from(e.target.files);if(!files.length)return;setUploading(true);
    try{
      const b64s=await Promise.all(files.map(fileToBase64));
      await idbAddPhotos(b64s);
      setPhotos(prev=>[...prev,...b64s]);
    }catch(err){
      setStorageWarning("Couldn't save photo(s) — your device may be low on storage.");
    }
    setUploading(false);e.target.value="";
  }

  function TabBgPicker(){
    if(photos.length===0) return null;
    const currentBgIdx=tabBgs[tab];
    return(
      React.createElement(Card, {style: ({position:"fixed",bottom:0,left:0,right:0,borderRadius:0,borderTop:"1px solid rgba(167,139,250,0.2)",marginBottom:0,background:"rgba(4,2,10,0.95)",backdropFilter:"blur(20px)"})}, React.createElement("p", {style: ({...lbl,paddingLeft:12})}, "Pick background for this tab"), React.createElement("div", {style: ({display:"flex",gap:6,overflowX:"auto",padding:"0 12px 12px",paddingBottom:12})}, photos.map((p,i)=>(
            React.createElement("div", {key: (i), onClick: (()=>setTabBgs({...tabBgs,[tab]:i})), style: ({width:56,height:56,borderRadius:10,backgroundImage:`url(${p})`,backgroundSize:"cover",backgroundPosition:"center",border:currentBgIdx===i?"3px solid #a78bfa":"2px solid rgba(167,139,250,0.2)",cursor:"pointer",flexShrink:0,boxShadow:currentBgIdx===i?"0 0 12px rgba(167,139,250,0.5)":"none",transition:"all 0.2s"})})
          )), React.createElement("div", {onClick: (()=>fileRef.current.click()), style: ({width:56,height:56,borderRadius:10,border:"1px dashed rgba(167,139,250,0.3)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",flexShrink:0,color:"rgba(167,139,250,0.4)",fontSize:20,background:"rgba(0,0,0,0.2)"})}, "+")))
    );
  }

  const tabBg={};
  TABS.forEach(t=>{
    const assignedPhotoIdx=tabBgs[t];
    if(assignedPhotoIdx!==undefined&&photos.length>0){
      tabBg[t]=photos[assignedPhotoIdx%photos.length];
    }else{
      tabBg[t]=null;
    }
  });

  const inp={background:"rgba(0,0,0,0.45)",backdropFilter:"blur(10px)",border:"1px solid rgba(167,139,250,0.2)",borderRadius:10,color:"#fff",padding:"11px 13px",fontSize:14,width:"100%",boxSizing:"border-box",fontFamily:cursive,fontStyle:"italic",outline:"none"};
  const btn=(on=true,col="#7c3aed")=>({background:on?`linear-gradient(135deg,rgba(76,29,149,0.85),${col})`:"rgba(0,0,0,0.35)",backdropFilter:"blur(8px)",border:on?"none":"1px solid rgba(167,139,250,0.2)",borderRadius:10,color:"#fff",padding:"11px 16px",cursor:"pointer",fontSize:13,fontFamily:cursive,fontStyle:"italic",letterSpacing:.5,boxShadow:on?`0 4px 15px ${col}44`:"none"});
  const ghost={background:"rgba(0,0,0,0.3)",border:"1px solid rgba(167,139,250,0.12)",borderRadius:6,color:"rgba(167,139,250,0.45)",padding:"4px 9px",cursor:"pointer",fontSize:11,fontFamily:cursive};
  const lbl={fontSize:10,letterSpacing:3,textTransform:"uppercase",color:"rgba(167,139,250,0.45)",marginBottom:10,marginTop:0,fontFamily:cursive,fontStyle:"italic"};
  const bar={height:3,background:"rgba(255,255,255,0.07)",borderRadius:2,overflow:"hidden",marginTop:8};
  const fill=(p,col="#a78bfa")=>({height:"100%",width:`${p}%`,background:`linear-gradient(90deg,rgba(76,29,149,0.8),${col})`,transition:"width 0.6s",borderRadius:2,boxShadow:`0 0 6px ${col}`});

  const WEEKLY=[
    {day:"Monday",work:"Chest + Back"},
    {day:"Tuesday",work:"Shoulders + Arms"},
    {day:"Wednesday",work:"Legs"},
    {day:"Thursday",work:"Chest + Back"},
    {day:"Friday",work:"Legs"},
    {day:"Saturday",work:"Shoulders + Arms"},
    {day:"Sunday",work:"Rest 🕊"},
  ];

  const views={
    Home:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Home)}), React.createElement("div", {style: ({position:"relative",zIndex:2,paddingBottom:80})}, React.createElement("div", {style: ({padding:"44px 20px 20px",textAlign:"center"})}, React.createElement("p", {style: ({margin:"0 0 6px",fontSize:10,letterSpacing:6,color:"rgba(255,255,255,0.35)",fontFamily:cursive,fontStyle:"italic",textTransform:"uppercase"})}, today), React.createElement("h1", {style: ({margin:"0 0 6px",fontSize:44,fontWeight:"bold",letterSpacing:3,fontFamily:cursive,color:"#fff",textShadow:"0 0 40px rgba(167,139,250,0.9),0 2px 8px rgba(0,0,0,0.9)"})}, "Xyreath"), React.createElement("p", {style: ({margin:0,fontSize:12,fontFamily:cursive,fontStyle:"italic",color:"rgba(255,255,255,0.38)",letterSpacing:2})}, "Inevitable · Rising · Becoming")), React.createElement("div", {style: ({padding:"0 12px"})}, storageWarning&&(
              React.createElement(Card, {style: ({borderLeft:"3px solid #dc2626",background:"rgba(220,38,38,0.1)",marginBottom:10,position:"relative"})}, React.createElement("p", {style: ({margin:0,fontSize:12,color:"#fca5a5",fontFamily:cursive,fontWeight:"bold"})}, "⚠ Storage Issue"), React.createElement("p", {style: ({margin:"4px 0 0",fontSize:11,color:"rgba(255,255,255,0.5)",fontFamily:cursive})}, storageWarning), React.createElement("button", {style: ({...ghost,position:"absolute",top:12,right:12}), onClick: (()=>setStorageWarning(""))}, "✕"))
            ), isStreakAtRisk&&(
              React.createElement(Card, {style: ({borderLeft:"3px solid #dc2626",background:"rgba(220,38,38,0.1)",marginBottom:10})}, React.createElement("p", {style: ({margin:0,fontSize:12,color:"#fca5a5",fontFamily:cursive,fontWeight:"bold"})}, "⚠ Streak at Risk"), React.createElement("p", {style: ({margin:"4px 0 0",fontSize:11,color:"rgba(255,255,255,0.5)",fontFamily:cursive})}, "You're ", habits.length-done, " away from breaking your ", streak, "-day streak. Finish strong."))
            ), React.createElement(Card, {style: ({borderLeft:"2px solid rgba(167,139,250,0.5)",marginBottom:10})}, React.createElement("p", {style: ({margin:"0 0 5px",fontSize:9,letterSpacing:3,color:"rgba(167,139,250,0.4)",fontFamily:cursive,textTransform:"uppercase"})}, "Daily Word · ", today), React.createElement("p", {style: ({margin:0,fontStyle:"italic",fontSize:15,lineHeight:1.9,color:"#fff",fontFamily:cursive,textShadow:"0 1px 6px rgba(0,0,0,0.9)"})}, dailyQuote)), React.createElement(Card, {style: ({marginBottom:10})}, React.createElement("p", {style: ({...lbl,marginBottom:6})}, "Today's State"), React.createElement("div", {style: ({display:"flex",alignItems:"center",gap:12,marginBottom:10})}, React.createElement("span", {style: ({fontSize:13,fontFamily:cursive,color:"rgba(255,255,255,0.5)"})}, "Energy:"), React.createElement("div", {style: ({display:"flex",gap:4})}, [1,2,3,4,5,6,7,8,9,10].map(e=>(
                    React.createElement("div", {key: (e), onClick: (()=>setEnergy({...energy,[today]:e})), style: ({width:20,height:20,borderRadius:"50%",background:todayEnergy===e?"#a78bfa":"rgba(167,139,250,0.2)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:"#fff",transition:"all 0.2s"})}, e)
                  )))), React.createElement("div", {style: ({display:"flex",justifyContent:"space-around",alignItems:"center",paddingTop:4,paddingBottom:4})}, React.createElement(Ring, {pct: (pct), color: ("#a78bfa"), label: ("Rites"), sub: (`${done}/${habits.length}`)}), React.createElement(Ring, {pct: (goalsPct), color: ("#f472b6"), label: ("Conquest"), sub: (`${goalsDone}/${goals.length}`)}), React.createElement(Ring, {pct: (moneyPct), color: ("#f59e0b"), label: ("Vault"), sub: (`$${money.saved}`)}), React.createElement("div", {style: ({display:"flex",flexDirection:"column",alignItems:"center",gap:3})}, React.createElement("div", {style: ({width:54,height:54,borderRadius:"50%",border:"3px solid rgba(167,139,250,0.35)",display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.4)",backdropFilter:"blur(10px)",boxShadow:"0 0 16px rgba(167,139,250,0.25)"})}, React.createElement("span", {style: ({fontSize:20,fontWeight:"bold",color:"#fff",fontFamily:cursive})}, streak)), React.createElement("span", {style: ({fontSize:9,color:"rgba(255,255,255,0.5)",fontFamily:cursive,fontStyle:"italic"})}, "Streak"), React.createElement("span", {style: ({fontSize:8,color:"rgba(255,255,255,0.28)",fontFamily:cursive})}, "days")))), React.createElement(Card, {style: ({marginBottom:10})}, React.createElement("p", {style: (lbl)}, "30-Day Streak"), React.createElement("div", {style: ({display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:6})}, last30Days.map(d=>(
                  React.createElement("div", {key: (d.date), style: ({aspectRatio:"1",display:"flex",alignItems:"center",justifyContent:"center",borderRadius:8,background:d.isComplete?"rgba(52,211,153,0.2)":"rgba(0,0,0,0.3)",border:d.isComplete?"1px solid #34d399":"1px solid rgba(255,255,255,0.1)",cursor:"pointer",fontSize:10,color:d.isComplete?"#34d399":"rgba(255,255,255,0.28)",fontWeight:"bold",boxShadow:d.isComplete?"0 0 8px rgba(52,211,153,0.35)":"none",transition:"all 0.2s"}), title: (d.date)}, d.isComplete?"✦":"-")
                )))), unlockedMilestones.length>0&&(
              React.createElement(Card, {style: ({borderLeft:`3px solid ${unlockedMilestones[unlockedMilestones.length-1].color}55`,marginBottom:10})}, React.createElement("p", {style: (lbl)}, "Your Ascension"), React.createElement("div", {style: ({display:"flex",gap:10,alignItems:"center"})}, unlockedMilestones.slice(-3).map((m,i)=>(
                    React.createElement("div", {key: (i), style: ({textAlign:"center",flex:1})}, React.createElement("div", {style: ({fontSize:24,marginBottom:4})}, m.icon), React.createElement("span", {style: ({fontSize:10,color:m.color,fontFamily:cursive,fontWeight:"bold"})}, m.badge))
                  ))), React.createElement("button", {style: ({...ghost,fontSize:10,marginTop:10,width:"100%"}), onClick: (()=>setTab("Ascension"))}, "View all →"))
            ), React.createElement(Card, {style: ({marginBottom:10})}, React.createElement("p", {style: (lbl)}, "Today's Rites"), habits.slice(0,6).map(h=>(
                React.createElement("div", {key: (h), style: ({display:"flex",alignItems:"center",gap:11,marginBottom:11})}, React.createElement("div", {onClick: (()=>toggleH(h)), style: ({width:21,height:21,border:`1.5px solid ${todayLog[h]?"#a78bfa":"rgba(167,139,250,0.2)"}`,borderRadius:4,background:todayLog[h]?"rgba(167,139,250,0.25)":"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:"#a78bfa",flexShrink:0,boxShadow:todayLog[h]?"0 0 8px rgba(167,139,250,0.45)":"none"})}, todayLog[h]?"✦":""), React.createElement("span", {style: ({fontSize:14,color:todayLog[h]?"rgba(255,255,255,0.38)":"#fff",textDecoration:todayLog[h]?"line-through":"none",fontFamily:cursive,fontStyle:"italic",textShadow:"0 1px 4px rgba(0,0,0,0.9)"})}, h))
              )), habits.length>6&&React.createElement("button", {style: ({...ghost,fontSize:10}), onClick: (()=>setTab("Rites"))}, "+", habits.length-6, " more →"), React.createElement("div", {style: (bar)}, React.createElement("div", {style: (fill(pct))}))), React.createElement(Card, null, React.createElement("p", {style: (lbl)}, "Vision Board"), React.createElement("div", {style: ({display:"flex",gap:7,overflowX:"auto",paddingBottom:2})}, photos.map((p,i)=>(
                  React.createElement("div", {key: (i), onClick: (()=>setBgIdx(i)), style: ({width:64,height:64,borderRadius:10,backgroundImage:`url(${p})`,backgroundSize:"cover",backgroundPosition:"center",border:i===bgIdx?"2px solid #a78bfa":"2px solid transparent",cursor:"pointer",flexShrink:0,boxShadow:i===bgIdx?"0 0 10px rgba(167,139,250,0.55)":"none"})})
                )), React.createElement("div", {onClick: (()=>fileRef.current.click()), style: ({width:64,height:64,borderRadius:10,border:"1px dashed rgba(167,139,250,0.25)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",flexShrink:0,color:"rgba(167,139,250,0.4)",fontSize:24,background:"rgba(0,0,0,0.25)"})}, "+")))), React.createElement("input", {ref: (fileRef), type: ("file"), accept: ("image/*"), multiple: (true), style: ({display:"none"}), onChange: (handleUpload)})), React.createElement(TabBgPicker, null))
    ),

    Analytics:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Analytics)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement(Card, {style: ({borderLeft:"2px solid rgba(167,139,250,0.4)",marginBottom:10})}, React.createElement("p", {style: (lbl)}, "This Month"), React.createElement("div", {style: ({display:"grid",gridTemplateColumns:"1fr 1fr",gap:12})}, React.createElement("div", null, React.createElement("p", {style: ({margin:0,fontSize:28,fontWeight:"bold",color:"#34d399",fontFamily:cursive})}, monthlyRecap.gymCount), React.createElement("p", {style: ({margin:"4px 0 0",fontSize:11,color:"rgba(255,255,255,0.4)",fontFamily:cursive})}, "Gym Sessions")), React.createElement("div", null, React.createElement("p", {style: ({margin:0,fontSize:28,fontWeight:"bold",color:"#a78bfa",fontFamily:cursive})}, monthlyRecap.winCount), React.createElement("p", {style: ({margin:"4px 0 0",fontSize:11,color:"rgba(255,255,255,0.4)",fontFamily:cursive})}, "Business Wins")), React.createElement("div", null, React.createElement("p", {style: ({margin:0,fontSize:28,fontWeight:"bold",color:"#f59e0b",fontFamily:cursive})}, monthlyRecap.lessonCount), React.createElement("p", {style: ({margin:"4px 0 0",fontSize:11,color:"rgba(255,255,255,0.4)",fontFamily:cursive})}, "Lessons Learned")), React.createElement("div", null, React.createElement("p", {style: ({margin:0,fontSize:28,fontWeight:"bold",color:"#f472b6",fontFamily:cursive})}, monthlyRecap.goalsProgress), React.createElement("p", {style: ({margin:"4px 0 0",fontSize:11,color:"rgba(255,255,255,0.4)",fontFamily:cursive})}, "Goals Complete")))), React.createElement(Card, null, React.createElement("p", {style: (lbl)}, "30-Day Habit Analysis"), habitStats.map((h,i)=>(
              React.createElement("div", {key: (i), style: ({marginBottom:14})}, React.createElement("div", {style: ({display:"flex",justifyContent:"space-between",marginBottom:6})}, React.createElement("span", {style: ({fontSize:12,color:"#fff",fontFamily:cursive})}, h.name), React.createElement("span", {style: ({fontSize:12,color:h.pct===100?"#34d399":h.pct>=80?"#f59e0b":"#f472b6",fontWeight:"bold"})}, h.pct, "%")), React.createElement("div", {style: (bar)}, React.createElement("div", {style: (fill(h.pct,h.pct===100?"#34d399":h.pct>=80?"#f59e0b":"#f472b6"))})))
            ))), React.createElement(Card, {style: ({borderLeft:"2px solid rgba(52,211,153,0.4)",marginBottom:10})}, React.createElement("p", {style: (lbl)}, "Body Metrics"), React.createElement("div", {style: ({display:"flex",gap:8,marginBottom:9})}, React.createElement("input", {style: ({...inp,flex:1}), type: ("number"), placeholder: ("Weight (lbs)"), value: (mWeight), onChange: (e=>setMWeight(e.target.value))}), React.createElement("input", {style: ({...inp,flex:1}), placeholder: ("Measurement"), value: (mMeasure), onChange: (e=>setMMeasure(e.target.value))})), React.createElement("input", {style: ({...inp,marginBottom:9}), placeholder: ("Note (PR, milestone...)"), value: (mNote2), onChange: (e=>setMNote2(e.target.value))}), React.createElement("button", {style: (btn()), onClick: (()=>{if(mWeight||mMeasure){setMetrics([{id:Date.now(),date:today,weight:mWeight||"",measure:mMeasure,note:mNote2},...metrics]);setMWeight("");setMMeasure("");setMNote2("");}})}, "Log")), metrics.map(m=>(
            React.createElement(Card, {key: (m.id), style: ({display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"11px 14px"})}, React.createElement("div", null, React.createElement("p", {style: ({margin:0,fontSize:13,color:"#34d399",fontFamily:cursive,fontWeight:"bold"})}, m.weight&&`${m.weight} lbs`, m.weight&&m.measure?" · ":"", m.measure), m.note&&React.createElement("p", {style: ({margin:"4px 0 0",fontSize:11,color:"rgba(255,255,255,0.4)",fontFamily:cursive})}, m.note)), React.createElement("span", {style: ({fontSize:9,color:"rgba(255,255,255,0.28)",fontFamily:cursive})}, m.date))
          ))), React.createElement(TabBgPicker, null))
    ),

    Decisions:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Decisions)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement(Card, null, React.createElement("p", {style: (lbl)}, "Decision Log"), React.createElement("div", {style: ({display:"flex",gap:8,marginBottom:9})}, React.createElement("button", {style: ({...btn(decType==="major"),flex:1,padding:"8px 12px",fontSize:11}), onClick: (()=>setDecType("major"))}, "Major"), React.createElement("button", {style: ({...btn(decType==="personal","#f472b6"),flex:1,padding:"8px 12px",fontSize:11}), onClick: (()=>setDecType("personal"))}, "Personal"), React.createElement("button", {style: ({...btn(decType==="business","#a78bfa"),flex:1,padding:"8px 12px",fontSize:11}), onClick: (()=>setDecType("business"))}, "Business")), React.createElement("textarea", {style: ({...inp,height:88,resize:"vertical"}), value: (decText), onChange: (e=>setDecText(e.target.value)), placeholder: ("What are you deciding? Why does it matter?")}), React.createElement("button", {style: ({...btn(),marginTop:9}), onClick: (()=>{if(decText.trim()){setDecisions([{id:Date.now(),date:today,type:decType,text:decText},...decisions]);setDecText("");}})}, "Log Decision")), decisions.map(d=>{
            const col=d.type==="major"?"#7c3aed":d.type==="personal"?"#f472b6":"#a78bfa";
            return(
              React.createElement(Card, {key: (d.id), style: ({borderLeft:`2px solid ${col}55`,position:"relative"})}, React.createElement("div", {style: ({display:"flex",justifyContent:"space-between",marginBottom:6})}, React.createElement("span", {style: ({fontSize:10,color:col,letterSpacing:2,textTransform:"uppercase",fontFamily:cursive,fontWeight:"bold"})}, d.type), React.createElement("span", {style: ({fontSize:9,color:"rgba(255,255,255,0.28)",fontFamily:cursive})}, d.date)), React.createElement("p", {style: ({margin:0,fontSize:13,color:"rgba(255,255,255,0.8)",fontFamily:cursive,fontStyle:"italic",lineHeight:1.6})}, d.text), React.createElement("button", {style: ({...ghost,position:"absolute",top:12,right:12}), onClick: (()=>setDecisions(decisions.filter(x=>x.id!==d.id)))}, "✕"))
            );
          })))
    ),

    Reflections:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Reflections)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement(Card, {style: ({borderLeft:"2px solid rgba(249,115,22,0.4)"})}, React.createElement("p", {style: (lbl)}, "Reflection Prompt"), React.createElement("p", {style: ({margin:"0 0 12px",fontSize:13,color:"#fff",fontStyle:"italic",fontFamily:cursive,lineHeight:1.7})}, REFLECTION_PROMPTS[promptIdx]), React.createElement("textarea", {style: ({...inp,height:100,resize:"vertical"}), value: (reflectText), onChange: (e=>setReflectText(e.target.value)), placeholder: ("Write your truth...")}), React.createElement("div", {style: ({display:"flex",gap:8,marginTop:9})}, React.createElement("button", {style: ({...ghost,flex:1}), onClick: (()=>setPromptIdx((promptIdx-1+REFLECTION_PROMPTS.length)%REFLECTION_PROMPTS.length))}, "← Prev"), React.createElement("button", {style: ({...btn(),flex:2}), onClick: (()=>{if(reflectText.trim()){setUquotes([reflectText.trim(),...uquotes]);setReflectText("");setPromptIdx((promptIdx+1)%REFLECTION_PROMPTS.length);}})}, " Save & Next"), React.createElement("button", {style: ({...ghost,flex:1}), onClick: (()=>setPromptIdx((promptIdx+1)%REFLECTION_PROMPTS.length))}, "Next →"))), React.createElement(Card, null, React.createElement("p", {style: ({...lbl,fontSize:9})}, "Your Reflections"), uquotes.map((q,i)=>(
              React.createElement(Card, {key: (i), style: ({borderLeft:"2px solid rgba(249,115,22,0.25)",marginBottom:8,position:"relative"})}, React.createElement("p", {style: ({margin:0,fontStyle:"italic",color:"#fff",fontSize:12,lineHeight:1.7,fontFamily:cursive})}, q), React.createElement("button", {style: ({...ghost,position:"absolute",top:8,right:8}), onClick: (()=>setUquotes(uquotes.filter((_,j)=>j!==i)))}, "✕"))
            )))))
    ),

    Rites:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Rites)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement(Card, null, React.createElement("p", {style: (lbl)}, "Daily Rites — ", today), React.createElement("div", {style: ({display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10})}, React.createElement("span", {style: ({fontSize:34,fontWeight:"bold",color:"#fff",fontFamily:cursive,textShadow:"0 0 24px rgba(167,139,250,0.8)"})}, pct, "%"), React.createElement("span", {style: ({fontSize:11,color:"rgba(255,255,255,0.4)",fontFamily:cursive,fontStyle:"italic"})}, done, " of ", habits.length, " · ", streak, "🔥")), React.createElement("div", {style: (bar)}, React.createElement("div", {style: (fill(pct))}))), React.createElement(Card, {style: ({borderLeft:"2px solid rgba(167,139,250,0.3)",marginBottom:10})}, React.createElement("p", {style: ({...lbl,fontSize:9})}, "4-Week View"), React.createElement("div", {style: ({display:"flex",gap:6})}, weeklyStats.map((w,i)=>(
                React.createElement("div", {key: (i), style: ({flex:1,textAlign:"center"})}, React.createElement("div", {style: ({fontSize:20,fontWeight:"bold",color:w.pct===100?"#a78bfa":"rgba(255,255,255,0.4)",marginBottom:4,transition:"color 0.3s"})}, w.pct, "%"), React.createElement("span", {style: ({fontSize:9,color:"rgba(255,255,255,0.28)",fontFamily:cursive})}, "W", 4-w.week))
              )))), React.createElement(Card, null, habits.map(h=>(
              React.createElement("div", {key: (h), style: ({display:"flex",alignItems:"center",gap:12,marginBottom:13})}, React.createElement("div", {onClick: (()=>toggleH(h)), style: ({width:22,height:22,border:`1.5px solid ${todayLog[h]?"#a78bfa":"rgba(167,139,250,0.18)"}`,borderRadius:5,background:todayLog[h]?"rgba(167,139,250,0.22)":"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:"#a78bfa",flexShrink:0,boxShadow:todayLog[h]?"0 0 8px rgba(167,139,250,0.4)":"none"})}, todayLog[h]?"✦":""), React.createElement("span", {style: ({fontSize:15,color:todayLog[h]?"rgba(255,255,255,0.35)":"#fff",textDecoration:todayLog[h]?"line-through":"none",fontFamily:cursive,fontStyle:"italic",flex:1,textShadow:"0 1px 5px rgba(0,0,0,0.9)"})}, h), React.createElement("button", {style: (ghost), onClick: (()=>setHabits(habits.filter(x=>x!==h)))}, "✕"))
            )), React.createElement("div", {style: ({display:"flex",gap:8,marginTop:8})}, React.createElement("input", {style: (inp), value: (nh), onChange: (e=>setNh(e.target.value)), placeholder: ("Add a rite..."), onKeyDown: (e=>{if(e.key==="Enter"&&nh.trim()){setHabits([...habits,nh.trim()]);setNh("");}})}), React.createElement("button", {style: (btn()), onClick: (()=>{if(nh.trim()){setHabits([...habits,nh.trim()]);setNh("");}})}, "Add")))))
    ),

    Conquest:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Conquest)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement(Card, {style: ({borderLeft:"2px solid rgba(167,139,250,0.4)",marginBottom:10})}, React.createElement("p", {style: (lbl)}, "This Week's Challenges"), React.createElement("div", {style: ({display:"flex",flexDirection:"column",gap:8})}, WEEKLY_CHALLENGES.slice(0,3).map(ch=>{
                const isDone=ch.id===1?weekChallProg.noMisses:ch.id===2?weekChallProg.gymBeast:ch.id===3?weekChallProg.moneyMoves:ch.id===4?weekChallProg.businessWins:weekChallProg.visionQuest;
                return(
                  React.createElement("div", {key: (ch.id), style: ({padding:10,background:isDone?"rgba(52,211,153,0.15)":"rgba(0,0,0,0.2)",border:isDone?"1px solid #34d399":"1px solid rgba(167,139,250,0.15)",borderRadius:10})}, React.createElement("div", {style: ({display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:8})}, React.createElement("div", null, React.createElement("p", {style: ({margin:0,fontSize:12,color:isDone?"#34d399":"#fff",fontWeight:"bold",fontFamily:cursive})}, ch.name), React.createElement("p", {style: ({margin:"4px 0 0",fontSize:10,color:"rgba(255,255,255,0.4)",fontFamily:cursive})}, ch.desc)), React.createElement("div", {style: ({fontSize:11,color:isDone?"#34d399":"rgba(255,255,255,0.3)",fontFamily:cursive})}, isDone?"✓":"○")))
                );
              }))), Object.entries(CAT).map(([cat,{label,col}])=>(
            React.createElement(Card, {key: (cat), style: ({borderLeft:`3px solid ${col}55`})}, React.createElement("p", {style: ({...lbl,color:col+"99"})}, label), goals.filter(g=>g.cat===cat).map(g=>(
                React.createElement("div", {key: (g.id), style: ({display:"flex",alignItems:"center",gap:11,marginBottom:11})}, React.createElement("div", {onClick: (()=>setGoals(goals.map(x=>x.id===g.id?{...x,done:!x.done}:x))), style: ({width:21,height:21,border:`1.5px solid ${g.done?col:"rgba(255,255,255,0.12)"}`,borderRadius:"50%",background:g.done?col+"22":"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:col,flexShrink:0,boxShadow:g.done?`0 0 8px ${col}55`:""})}, g.done?"✦":""), React.createElement("span", {style: ({fontSize:13,color:g.done?"rgba(255,255,255,0.28)":"#fff",textDecoration:g.done?"line-through":"none",fontFamily:cursive,fontStyle:"italic",flex:1,textShadow:"0 1px 5px rgba(0,0,0,0.9)"})}, g.text), React.createElement("button", {style: (ghost), onClick: (()=>setGoals(goals.filter(x=>x.id!==g.id)))}, "✕"))
              )))
          )), React.createElement(Card, null, React.createElement("p", {style: (lbl)}, "Add conquest"), React.createElement("input", {style: ({...inp,marginBottom:9}), value: (ng), onChange: (e=>setNg(e.target.value)), placeholder: ("What must be conquered...")}), React.createElement("div", {style: ({display:"flex",gap:6,flexWrap:"wrap",marginBottom:9})}, Object.entries(CAT).map(([cat,{label,col}])=>(
                React.createElement("button", {key: (cat), style: ({...btn(ngCat===cat,col),padding:"7px 11px",fontSize:11}), onClick: (()=>setNgCat(cat))}, label)
              ))), React.createElement("button", {style: (btn()), onClick: (()=>{if(ng.trim()){setGoals([...goals,{id:Date.now(),text:ng.trim(),done:false,cat:ngCat}]);setNg("");}})}, "Add"))))
    ),

    Vessel:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Vessel)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement(Card, {style: ({borderLeft:"2px solid rgba(52,211,153,0.4)"})}, React.createElement("p", {style: (lbl)}, "Weekly Split"), WEEKLY.map(({day,work})=>{
              const isToday=new Date().toLocaleDateString("en-AU",{weekday:"long"})===day;
              const isDone=todaySplit[day];
              return(
                React.createElement("div", {key: (day), style: ({display:"flex",alignItems:"center",gap:11,padding:"9px 0",borderBottom:"1px solid rgba(255,255,255,0.04)"})}, isToday&&(
                    React.createElement("div", {onClick: (()=>setSplitLog({...splitLog,[today]:{...todaySplit,[day]:!isDone}})), style: ({width:21,height:21,border:`1.5px solid ${isDone?"#34d399":"rgba(52,211,153,0.2)"}`,borderRadius:4,background:isDone?"rgba(52,211,153,0.25)":"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:"#34d399",flexShrink:0,boxShadow:isDone?"0 0 8px rgba(52,211,153,0.45)":"none"})}, isDone?"✦":"")
                  ), !isToday&&React.createElement("div", {style: ({width:21,height:21})}), React.createElement("div", {style: ({flex:1})}, React.createElement("span", {style: ({fontSize:13,fontFamily:cursive,fontStyle:"italic",color:isToday?"#a78bfa":"rgba(255,255,255,0.42)",fontWeight:isToday?"bold":"normal",textShadow:isToday?"0 0 12px rgba(167,139,250,0.7)":"none"})}, day, isToday?" ←":""), React.createElement("span", {style: ({fontSize:13,fontFamily:cursive,fontStyle:"italic",color:isToday?"#fff":"rgba(255,255,255,0.35)",marginLeft:8})}, work)))
              );
            })), React.createElement(Card, null, React.createElement("p", {style: (lbl)}, "Log Session"), React.createElement("input", {style: ({...inp,marginBottom:9}), value: (gymT), onChange: (e=>setGymT(e.target.value)), placeholder: ("Type — Chest, Cardio, Boxing...")}), React.createElement("textarea", {style: ({...inp,height:76,resize:"vertical"}), value: (gymN), onChange: (e=>setGymN(e.target.value)), placeholder: ("What did you conquer today?")}), React.createElement("button", {style: ({...btn(),marginTop:9}), onClick: (()=>{if(gymN.trim()){setGym([{id:Date.now(),date:today,type:gymT||"Session",note:gymN},...gym]);setGymT("");setGymN("");}})}, "Log")), gym.map(g=>(
            React.createElement(Card, {key: (g.id), style: ({borderLeft:"2px solid rgba(52,211,153,0.35)",position:"relative"})}, React.createElement("div", {style: ({display:"flex",justifyContent:"space-between",marginBottom:5})}, React.createElement("span", {style: ({fontSize:9,color:"#34d399",letterSpacing:3,textTransform:"uppercase",fontFamily:cursive})}, g.type), React.createElement("span", {style: ({fontSize:9,color:"rgba(255,255,255,0.28)",fontFamily:cursive})}, g.date)), React.createElement("p", {style: ({margin:0,fontSize:13,color:"rgba(255,255,255,0.78)",fontFamily:cursive,fontStyle:"italic",lineHeight:1.6})}, g.note), React.createElement("button", {style: ({...ghost,position:"absolute",top:12,right:12}), onClick: (()=>setGym(gym.filter(x=>x.id!==g.id)))}, "✕"))
          ))))
    ),

    Empire:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Empire)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement(Card, null, React.createElement("p", {style: (lbl)}, "Log Entry"), React.createElement("div", {style: ({display:"flex",gap:8,marginBottom:9})}, React.createElement("button", {style: ({...btn(bizW),flex:1}), onClick: (()=>setBizW(true))}, "Win"), React.createElement("button", {style: ({...btn(!bizW,"#f472b6"),flex:1}), onClick: (()=>setBizW(false))}, "Lesson")), React.createElement("textarea", {style: ({...inp,height:76,resize:"vertical"}), value: (bizN), onChange: (e=>setBizN(e.target.value)), placeholder: ("What happened in the empire today?")}), React.createElement("button", {style: ({...btn(),marginTop:9}), onClick: (()=>{if(bizN.trim()){setBiz([{id:Date.now(),date:today,note:bizN,win:bizW},...biz]);setBizN("");}})}, "Log")), biz.map(b=>(
            React.createElement(Card, {key: (b.id), style: ({borderLeft:`2px solid ${b.win?"rgba(167,139,250,0.4)":"rgba(244,114,182,0.4)"}`,position:"relative"})}, React.createElement("div", {style: ({display:"flex",justifyContent:"space-between",marginBottom:5})}, React.createElement("span", {style: ({fontSize:9,color:b.win?"#a78bfa":"#f472b6",letterSpacing:3,textTransform:"uppercase",fontFamily:cursive})}, b.win?"✦ Win":"⚡ Lesson"), React.createElement("span", {style: ({fontSize:9,color:"rgba(255,255,255,0.28)",fontFamily:cursive})}, b.date)), React.createElement("p", {style: ({margin:0,fontSize:13,color:"rgba(255,255,255,0.78)",fontFamily:cursive,fontStyle:"italic",lineHeight:1.6})}, b.note), React.createElement("button", {style: ({...ghost,position:"absolute",top:12,right:12}), onClick: (()=>setBiz(biz.filter(x=>x.id!==b.id)))}, "✕"))
          ))))
    ),

    Vault:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Vault)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement(Card, {style: ({borderLeft:"2px solid rgba(245,158,11,0.4)"})}, React.createElement("p", {style: (lbl)}, "The Vault"), React.createElement("div", {style: ({display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:6})}, React.createElement("span", {style: ({fontSize:32,fontWeight:"bold",color:"#fff",fontFamily:cursive,textShadow:"0 0 20px rgba(245,158,11,0.6)"})}, "$", money.saved.toLocaleString()), React.createElement("span", {style: ({fontSize:12,color:"rgba(255,255,255,0.3)",fontFamily:cursive,fontStyle:"italic",paddingBottom:4})}, "of $", money.target.toLocaleString())), React.createElement("div", {style: (bar)}, React.createElement("div", {style: (fill(moneyPct,"#f59e0b"))})), React.createElement("div", {style: ({fontSize:10,color:"rgba(255,255,255,0.28)",marginTop:4,textAlign:"right",fontFamily:cursive,fontStyle:"italic"})}, moneyPct, "%"), React.createElement("div", {style: ({display:"flex",gap:8,marginTop:12})}, React.createElement("input", {style: ({...inp,flex:1}), type: ("number"), placeholder: ("$"), value: (mAmt), onChange: (e=>setMAmt(e.target.value))}), React.createElement("input", {style: ({...inp,flex:2}), placeholder: ("Note"), value: (mNote), onChange: (e=>setMNote(e.target.value))})), React.createElement("div", {style: ({display:"flex",gap:8,marginTop:8})}, React.createElement("button", {style: (btn()), onClick: (()=>{const a=parseFloat(mAmt);if(!isNaN(a)){setMoney({...money,saved:money.saved+a,entries:[{id:Date.now(),date:today,amt:a,note:mNote},...money.entries]});setMAmt("");setMNote("");}})}, "Add"), React.createElement("input", {style: ({...inp,flex:1}), type: ("number"), placeholder: ("New target $"), onBlur: (e=>{const t=parseFloat(e.target.value);if(!isNaN(t)&&t>0){setMoney({...money,target:t});e.target.value="";}})}))), money.entries.slice(0,15).map(e=>(
            React.createElement(Card, {key: (e.id), style: ({display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 14px"})}, React.createElement("span", {style: ({fontSize:14,color:e.amt>0?"#a78bfa":"#f472b6",fontFamily:cursive,fontStyle:"italic"})}, e.amt>0?"+":"", "$", Math.abs(e.amt).toLocaleString(), e.note&&` — ${e.note}`), React.createElement("span", {style: ({fontSize:9,color:"rgba(255,255,255,0.28)",fontFamily:cursive})}, e.date))
          ))))
    ),

    Pay:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Pay)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement(Card, {style: ({borderLeft:"2px solid rgba(245,158,11,0.5)"})}, React.createElement("p", {style: (lbl)}, "Total Earned"), React.createElement("span", {style: ({fontSize:38,fontWeight:"bold",color:"#fff",fontFamily:cursive,textShadow:"0 0 24px rgba(245,158,11,0.7)"})}, "\n              $", pay.reduce((s,p)=>s+p.amt,0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})), React.createElement("p", {style: ({margin:"5px 0 0",fontSize:11,color:"rgba(255,255,255,0.3)",fontFamily:cursive,fontStyle:"italic"})}, pay.length, " payment", pay.length!==1?"s":"", " logged")), React.createElement(Card, null, React.createElement("p", {style: (lbl)}, "Log a Payment"), React.createElement("div", {style: ({display:"flex",gap:8,marginBottom:9})}, React.createElement("input", {style: ({...inp,flex:1}), type: ("number"), placeholder: ("Amount $"), value: (payAmt), onChange: (e=>setPayAmt(e.target.value))}), React.createElement("input", {style: ({...inp,flex:2}), placeholder: ("From (truck shift, client...)"), value: (payFrom), onChange: (e=>setPayFrom(e.target.value))})), React.createElement("input", {style: ({...inp,marginBottom:9}), placeholder: ("Note (optional)"), value: (payNote), onChange: (e=>setPayNote(e.target.value))}), React.createElement("button", {style: (btn()), onClick: (()=>{const a=parseFloat(payAmt);if(!isNaN(a)&&a>0){setPay([{id:Date.now(),date:today,amt:a,from:payFrom.trim()||"Unknown",note:payNote.trim()},...pay]);setPayAmt("");setPayFrom("");setPayNote("");}})}, " Log Payment")), pay.length===0&&(
            React.createElement(Card, {style: ({textAlign:"center",padding:30})}, React.createElement("p", {style: ({margin:0,color:"rgba(255,255,255,0.22)",fontFamily:cursive,fontStyle:"italic",fontSize:13})}, "No payments logged yet. Every coin counts."))
          ), pay.map(p=>(
            React.createElement(Card, {key: (p.id), style: ({position:"relative",borderLeft:"2px solid rgba(245,158,11,0.3)"})}, React.createElement("div", {style: ({display:"flex",justifyContent:"space-between",alignItems:"flex-start"})}, React.createElement("div", null, React.createElement("span", {style: ({fontSize:22,fontWeight:"bold",color:"#f59e0b",fontFamily:cursive,textShadow:"0 0 12px rgba(245,158,11,0.5)"})}, "+$", p.amt.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})), React.createElement("p", {style: ({margin:"4px 0 0",fontSize:13,color:"#fff",fontFamily:cursive,fontStyle:"italic"})}, p.from), p.note&&React.createElement("p", {style: ({margin:"2px 0 0",fontSize:11,color:"rgba(255,255,255,0.38)",fontFamily:cursive,fontStyle:"italic"})}, p.note)), React.createElement("span", {style: ({fontSize:9,color:"rgba(255,255,255,0.28)",fontFamily:cursive,paddingTop:3})}, p.date)), React.createElement("button", {style: ({...ghost,position:"absolute",top:12,right:12}), onClick: (()=>setPay(pay.filter(x=>x.id!==p.id)))}, "✕"))
          ))))
    ),

    Scrolls:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Scrolls)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement(Card, {style: ({borderLeft:"2px solid rgba(167,139,250,0.4)"})}, React.createElement("p", {style: (lbl)}, "Write your truth"), React.createElement("textarea", {style: ({...inp,height:88,resize:"vertical"}), value: (nq), onChange: (e=>setNq(e.target.value)), placeholder: ("Words that carry you...")}), React.createElement("button", {style: ({...btn(),marginTop:9}), onClick: (()=>{if(nq.trim()){setUquotes([nq.trim(),...uquotes]);setNq("");}})}, "Save")), React.createElement(Card, null, React.createElement("p", {style: ({...lbl,fontSize:9})}, QUOTE_POOL.length, " auto scrolls in the vault · rotates on home every 30s · tap quote to shift")), uquotes.map((q,i)=>(
            React.createElement(Card, {key: (i), style: ({borderLeft:"2px solid rgba(167,139,250,0.25)",position:"relative"})}, React.createElement("p", {style: ({margin:0,fontStyle:"italic",color:"#fff",fontSize:14,lineHeight:1.85,fontFamily:cursive,textShadow:"0 1px 5px rgba(0,0,0,0.9)"})}, q), React.createElement("button", {style: ({...ghost,position:"absolute",top:12,right:12}), onClick: (()=>setUquotes(uquotes.filter((_,j)=>j!==i)))}, "✕"))
          ))))
    ),

    Ascension:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Ascension)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement(Card, {style: ({borderLeft:"2px solid rgba(167,139,250,0.5)",marginBottom:10})}, React.createElement("p", {style: (lbl)}, "Your Journey"), React.createElement("div", {style: ({display:"flex",alignItems:"baseline",gap:8,marginBottom:10})}, React.createElement("span", {style: ({fontSize:48,fontWeight:"bold",color:"#a78bfa",fontFamily:cursive,textShadow:"0 0 20px rgba(167,139,250,0.8)"})}, streak), React.createElement("span", {style: ({fontSize:16,color:"rgba(255,255,255,0.5)",fontFamily:cursive,fontStyle:"italic"})}, "day streak")), React.createElement("p", {style: ({margin:0,fontSize:12,color:"rgba(255,255,255,0.35)",fontFamily:cursive,fontStyle:"italic"})}, "You are becoming who you were meant to be.")), unlockedMilestones.length>0&&(
            React.createElement(React.Fragment, null, React.createElement("p", {style: ({...lbl,paddingLeft:12})}, "Unlocked Achievements"), unlockedMilestones.map((m,i)=>(
                React.createElement(Card, {key: (i), style: ({borderLeft:`3px solid ${m.color}55`,marginBottom:10})}, React.createElement("div", {style: ({display:"flex",alignItems:"center",gap:16})}, React.createElement("div", {style: ({fontSize:40,textShadow:`0 0 20px ${m.color}66`})}, m.icon), React.createElement("div", {style: ({flex:1})}, React.createElement("div", {style: ({display:"flex",alignItems:"baseline",gap:8,marginBottom:6})}, React.createElement("span", {style: ({fontSize:18,fontWeight:"bold",color:m.color,fontFamily:cursive})}, m.badge), React.createElement("span", {style: ({fontSize:11,color:"rgba(255,255,255,0.35)",fontFamily:cursive})}, "Day ", m.streak)), React.createElement("p", {style: ({margin:0,fontSize:13,color:"#fff",fontStyle:"italic",lineHeight:1.5,fontFamily:cursive})}, m.quote))))
              )))
          ), React.createElement("p", {style: ({...lbl,paddingLeft:12})}, "Locked Achievements"), MILESTONES.filter(m=>streak<m.streak).map((m,i)=>{
            const daysLeft=m.streak-streak;
            return(
              React.createElement(Card, {key: (i), style: ({borderLeft:`3px solid rgba(255,255,255,0.08)`,marginBottom:10,opacity:0.6})}, React.createElement("div", {style: ({display:"flex",alignItems:"center",gap:16})}, React.createElement("div", {style: ({fontSize:40,opacity:0.3})}, m.icon), React.createElement("div", {style: ({flex:1})}, React.createElement("div", {style: ({display:"flex",alignItems:"baseline",gap:8,marginBottom:6})}, React.createElement("span", {style: ({fontSize:18,fontWeight:"bold",color:"rgba(255,255,255,0.25)",fontFamily:cursive})}, m.badge), React.createElement("span", {style: ({fontSize:11,color:"rgba(255,255,255,0.2)",fontFamily:cursive})}, daysLeft, " days away")), React.createElement("p", {style: ({margin:0,fontSize:13,color:"rgba(255,255,255,0.2)",fontStyle:"italic",lineHeight:1.5,fontFamily:cursive})}, m.quote))))
            );
          }), React.createElement(Card, {style: ({textAlign:"center",borderLeft:"none",marginTop:20,padding:"24px 16px"})}, React.createElement("p", {style: ({margin:0,fontSize:14,color:"rgba(255,255,255,0.5)",fontStyle:"italic",fontFamily:cursive,lineHeight:1.8})}, "\n              Every day you show up is a day you're not who you were yesterday.\n            "))))
    ),

    Vision:(
      React.createElement("div", {style: ({position:"relative",minHeight:"100vh"})}, React.createElement(BG, {src: (tabBg.Vision)}), React.createElement("div", {style: ({position:"relative",zIndex:2,padding:"44px 12px 80px"})}, React.createElement("div", {style: ({display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12})}, React.createElement("h2", {style: ({margin:0,fontSize:20,fontFamily:cursive,color:"#fff",fontStyle:"italic",textShadow:"0 2px 10px rgba(0,0,0,0.9)"})}, "Vision"), React.createElement("button", {style: (btn()), onClick: (()=>fileRef.current.click())}, uploading?"...":"+ Add Photos")), React.createElement("input", {ref: (fileRef), type: ("file"), accept: ("image/*"), multiple: (true), style: ({display:"none"}), onChange: (handleUpload)}), photos.length===0?(
            React.createElement(Card, {style: ({textAlign:"center",padding:40})}, React.createElement("p", {style: ({color:"rgba(255,255,255,0.35)",fontFamily:cursive,fontStyle:"italic",margin:"0 0 14px",fontSize:14})}, "Upload your wolf, your roses, your vision."), React.createElement("button", {style: (btn()), onClick: (()=>fileRef.current.click())}, "Upload Now"))
          ):(
            React.createElement(React.Fragment, null, React.createElement(Card, {style: ({borderLeft:"2px solid rgba(167,139,250,0.4)",marginBottom:10})}, React.createElement("p", {style: (lbl)}, "Assign to Tabs"), React.createElement("div", {style: ({display:"grid",gridTemplateColumns:"1fr 1fr",gap:8})}, TABS.map(t=>{
                    const assignedIdx=tabBgs[t];
                    return(
                      React.createElement("button", {key: (t), onClick: (()=>setTabBgs({...tabBgs,[t]:galIdx})), style: ({padding:10,background:assignedIdx===galIdx?"rgba(52,211,153,0.2)":"rgba(0,0,0,0.3)",border:assignedIdx===galIdx?"1px solid #34d399":"1px solid rgba(167,139,250,0.15)",borderRadius:10,color:assignedIdx===galIdx?"#34d399":"rgba(255,255,255,0.5)",fontSize:11,fontFamily:cursive,cursor:"pointer",transition:"all 0.2s"})}, TAB_ICONS[t], " ", t, assignedIdx!==undefined?"✓":"")
                    );
                  }))), React.createElement("div", {style: ({position:"relative",borderRadius:16,overflow:"hidden",marginBottom:10,boxShadow:"0 8px 40px rgba(0,0,0,0.8)"})}, React.createElement("img", {src: (photos[galIdx]), alt: (""), style: ({width:"100%",display:"block",borderRadius:16,maxHeight:460,objectFit:"cover"})}), React.createElement("div", {style: ({position:"absolute",inset:0,background:"linear-gradient(to bottom,transparent 60%,rgba(0,0,0,0.65) 100%)",borderRadius:16})}), React.createElement("button", {onClick: (()=>setGalIdx(i=>(i-1+photos.length)%photos.length)), style: ({position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",background:"rgba(0,0,0,0.5)",backdropFilter:"blur(8px)",border:"1px solid rgba(255,255,255,0.18)",color:"#fff",borderRadius:"50%",width:36,height:36,cursor:"pointer",fontSize:17,display:"flex",alignItems:"center",justifyContent:"center"})}, "‹"), React.createElement("button", {onClick: (()=>setGalIdx(i=>(i+1)%photos.length)), style: ({position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"rgba(0,0,0,0.5)",backdropFilter:"blur(8px)",border:"1px solid rgba(255,255,255,0.18)",color:"#fff",borderRadius:"50%",width:36,height:36,cursor:"pointer",fontSize:17,display:"flex",alignItems:"center",justifyContent:"center"})}, "›"), React.createElement("div", {style: ({position:"absolute",bottom:10,left:0,right:0,display:"flex",justifyContent:"center",gap:5})}, photos.map((_,i)=>React.createElement("div", {key: (i), onClick: (()=>setGalIdx(i)), style: ({width:i===galIdx?18:6,height:6,borderRadius:3,background:i===galIdx?"#a78bfa":"rgba(255,255,255,0.28)",cursor:"pointer",transition:"width 0.2s"})})))), React.createElement("div", {style: ({display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:7})}, photos.map((p,i)=>(
                  React.createElement("div", {key: (i), style: ({position:"relative",aspectRatio:"1",borderRadius:11,overflow:"hidden",border:i===galIdx?"2px solid #a78bfa":"2px solid transparent",cursor:"pointer",boxShadow:i===galIdx?"0 0 12px rgba(167,139,250,0.5)":"none"}), onClick: (()=>setGalIdx(i))}, React.createElement("img", {src: (p), alt: (""), style: ({width:"100%",height:"100%",objectFit:"cover",display:"block"})}), React.createElement("button", {onClick: ((e)=>{e.stopPropagation();const np=photos.filter((_,j)=>j!==i);setPhotos(np);idbSetAllPhotos(np);if(galIdx>=np.length)setGalIdx(Math.max(0,np.length-1));}), style: ({position:"absolute",top:4,right:4,background:"rgba(0,0,0,0.65)",border:"none",color:"#fff",borderRadius:"50%",width:22,height:22,cursor:"pointer",fontSize:12,display:"flex",alignItems:"center",justifyContent:"center"})}, "✕"))
                ))))
          )))
    ),
  };

  return (
    React.createElement("div", {style: ({minHeight:"100vh",background:"#05030a",fontFamily:cursive})}, React.createElement("div", {style: ({
        position:"fixed",top:0,left:0,right:0,height:44,zIndex:200,
        background:"rgba(4,2,10,0.82)",
        backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",
        borderBottom:"1px solid rgba(167,139,250,0.1)",
        display:"flex",alignItems:"center",overflowX:"auto",
        padding:"0 6px",gap:2,
      })}, TABS.map(t=>{
          const active=tab===t;
          return(
            React.createElement("button", {key: (t), onClick: (()=>setTab(t)), style: ({
              display:"flex",alignItems:"center",gap:5,
              padding:"0 10px",height:44,
              border:"none",background:"transparent",cursor:"pointer",
              borderBottom:active?"2px solid #a78bfa":"2px solid transparent",
              whiteSpace:"nowrap",flexShrink:0,
              fontFamily:cursive,
            })}, React.createElement("span", {style: ({fontSize:13,color:active?"#a78bfa":"rgba(255,255,255,0.22)",textShadow:active?"0 0 8px rgba(167,139,250,0.7)":"none"})}, TAB_ICONS[t]), React.createElement("span", {style: ({fontSize:11,color:active?"#a78bfa":"rgba(255,255,255,0.22)",fontStyle:"italic",letterSpacing:.5,textShadow:active?"0 0 8px rgba(167,139,250,0.5)":"none"})}, t))
          );
        })), views[tab])
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(React.createElement(App, null));
