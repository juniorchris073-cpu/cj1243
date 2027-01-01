import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import VideoMaker from './components/VideoMaker'
import { Activity, BarChart3, Bell, CalendarDays, CheckCircle2, ChevronDown, CircleHelp, Clapperboard, Clock3, CloudDownload, FileVideo2, FolderOpen, Home, Camera, LayoutDashboard, Link2, Menu, MessageCircle, MoreHorizontal, Play, Plus, Search, Send, Settings, ShieldCheck, Sparkles, TrendingUp, Video, WandSparkles, Zap, Trash2, Check, RotateCcw } from 'lucide-react'

type Tab = 'Overview' | 'AI Studio' | 'Kids Studio' | 'Content Library' | 'Calendar' | 'Publishing' | 'Analytics' | 'Connections' | 'Settings'
const nav: {name:Tab; icon:any}[] = [
  {name:'Overview',icon:LayoutDashboard},{name:'AI Studio',icon:WandSparkles},{name:'Kids Studio',icon:Sparkles},{name:'Content Library',icon:FolderOpen},{name:'Calendar',icon:CalendarDays},{name:'Publishing',icon:Send},{name:'Analytics',icon:BarChart3},{name:'Connections',icon:Link2},{name:'Settings',icon:Settings}
]
const initialDrafts = [
  {title:'African football: the story everyone is talking about',type:'Short video',status:'Idea',channel:'YouTube',date:'Today'},
  {title:'5 business trends changing Africa in 2027',type:'Explainer',status:'Draft',channel:'Instagram',date:'Tomorrow'},
  {title:'The latest global sports headlines',type:'News roundup',status:'Ready for review',channel:'Facebook',date:'Jan 2'}
]
const platforms = [
  {name:'YouTube',desc:'Shorts and long-form videos',icon:Play,color:'red'},
  {name:'Facebook',desc:'Reels, videos and posts',icon:MessageCircle,color:'blue'},
  {name:'Instagram',desc:'Reels, stories and posts',icon:Camera,color:'pink'},
  {name:'TikTok',desc:'Vertical short-form videos',icon:Video,color:'dark'}
]
export default function App(){
 const [tab,setTab]=useState<Tab>('Overview')
 const [mobile,setMobile]=useState(false)
 const [drafts,setDrafts]=useState<any[]>([])
 const [session,setSession]=useState<any>(null)
 const [authLoading,setAuthLoading]=useState(true)
 const [email,setEmail]=useState('')
 const [authMessage,setAuthMessage]=useState('')
 const [authSending,setAuthSending]=useState(false)
 const [prompt,setPrompt]=useState('')
 const [generatedPack,setGeneratedPack]=useState('')
 const [kidsTopic,setKidsTopic]=useState('ABC Animal Adventure')
 const [kidsFormat,setKidsFormat]=useState('YouTube Shorts')
 const [kidsPack,setKidsPack]=useState('')
 const [contentFormat,setContentFormat]=useState('Short video')
 const [targetPlatforms,setTargetPlatforms]=useState('YouTube Shorts')
 const [scheduleAt,setScheduleAt]=useState('')
 const [showComposer,setShowComposer]=useState(false)
 const [notice,setNotice]=useState('')
 const [autoMode,setAutoMode]=useState(false)
 const [approval,setApproval]=useState(true)
 const [query,setQuery]=useState('')
 const [connected,setConnected]=useState<string[]>([])
 const [busyId,setBusyId]=useState<string|null>(null)
 const filtered=useMemo(()=>drafts.filter(d=>(d.title+' '+(d.brief||'')).toLowerCase().includes(query.toLowerCase())),[drafts,query])
 useEffect(()=>{
   let alive=true
   supabase.auth.getSession().then(({data})=>{
     if(!alive)return
     setSession(data.session)
     setAuthLoading(false)
   })
   const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,nextSession)=>{
     setSession(nextSession)
     setAuthLoading(false)
   })
   return ()=>{alive=false;subscription.unsubscribe()}
 },[])
 useEffect(()=>{
   if(!session?.user?.id)return
   let alive=true
   supabase.from('cjs_social_content').select('*').order('created_at',{ascending:false}).then(({data,error})=>{
     if(!alive)return
     if(error){setNotice('Could not load cloud drafts: '+error.message);return}
     setDrafts((data||[]).map((row:any)=>({id:row.id,title:row.title,type:row.content_type,status:row.status,channel:row.channel,date:new Date(row.created_at).toLocaleDateString(),brief:row.brief,scheduledFor:row.scheduled_for})))
   })
   return ()=>{alive=false}
 },[session?.user?.id])
 async function sendMagicLink(){
   if(!email.trim())return
   setAuthSending(true);setAuthMessage('')
   const {error}=await supabase.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:'https://cjs-social-manager.vercel.app'}})
   setAuthSending(false)
   setAuthMessage(error?error.message:'Magic sign-in link sent. Check your email and open the link on this device.')
 }
 async function createDraft(){
   if(!prompt.trim()||!session?.user)return
   const brief=generatedPack || prompt.trim()
   const scheduledFor=scheduleAt?new Date(scheduleAt).toISOString():null
   const {data,error}=await supabase.from('cjs_social_content').insert({title:prompt.trim(),content_type:generatedPack?'Content package':'Content brief',status:scheduledFor?'Scheduled':'Idea',channel:'CjsNews Hub',brief,scheduled_for:scheduledFor}).select().single()
   if(error){setNotice('Could not save your brief: '+error.message);return}
   setDrafts([{id:data.id,title:data.title,type:data.content_type,status:data.status,channel:data.channel,date:new Date(data.created_at).toLocaleDateString(),brief:data.brief,scheduledFor:data.scheduled_for},...drafts])
   setPrompt('');setGeneratedPack('');setScheduleAt('');setShowComposer(false);setTab('Content Library');setNotice('Your content package is saved securely in your cloud library.')
 }
 async function saveKidsEpisode(){
   if(!kidsPack.trim()||!session?.user)return
   const title=kidsTopic.trim()||'Yawatoto learning episode'
   const {data,error}=await supabase.from('cjs_social_content').insert({title,content_type:'Kids educational '+kidsFormat,status:'Idea',channel:'Yawatoto',brief:kidsPack,scheduled_for:null}).select().single()
   if(error){setNotice('Could not save kids episode: '+error.message);return}
   setDrafts(current=>[{id:data.id,title:data.title,type:data.content_type,status:data.status,channel:data.channel,date:new Date(data.created_at).toLocaleDateString(),brief:data.brief},...current])
   setNotice('Kids episode saved to your content library.')
   setTab('Content Library')
 }
 function downloadText(filename:string,content:string){
   const blob=new Blob([content],{type:'text/plain;charset=utf-8'})
   const url=URL.createObjectURL(blob)
   const link=document.createElement('a')
   link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove()
   window.setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 function downloadDraft(draft:any){
   const safe=(draft.title||'content').normalize('NFKD').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'content'
   const text=[draft.title||'Untitled content','CHANNEL: '+(draft.channel||'Unassigned'),'FORMAT: '+(draft.type||'Content brief'),'STATUS: '+(draft.status||'Idea'),'','PRODUCTION SCRIPT / BRIEF','',draft.brief||'No script text was saved for this item.'].join('\n')
   downloadText(safe+'.txt',text)
   setNotice('Downloaded '+(draft.title||'content')+' as a text file.')
 }
 async function updateDraftStatus(draft:any,status:string){
   if(!draft.id)return
   setBusyId(draft.id)
   const {error}=await supabase.from('cjs_social_content').update({status}).eq('id',draft.id)
   setBusyId(null)
   if(error){setNotice('Could not update this item: '+error.message);return}
   setDrafts(current=>current.map(item=>item.id===draft.id?{...item,status}:item))
   setNotice('Content moved to '+status+'.')
 }
 async function deleteDraft(draft:any){
   if(!draft.id)return
   if(!window.confirm('Delete this content item? This cannot be undone.'))return
   setBusyId(draft.id)
   const {error}=await supabase.from('cjs_social_content').delete().eq('id',draft.id)
   setBusyId(null)
   if(error){setNotice('Could not delete this item: '+error.message);return}
   setDrafts(current=>current.filter(item=>item.id!==draft.id))
   setNotice('Content item deleted.')
 }
 function connect(name:string){setNotice(name+' is not connected yet. We need its official account authorisation before this app can publish or read analytics.');}
 const title=tab==='Overview'?'Good morning, Chris 👋':tab
 if(authLoading)return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">CJS</div><h1>Opening your workspace…</h1><p>Checking your secure session.</p></div></div>
 if(!session)return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">CJS</div><div className="eyebrow">CJS SOCIAL MANAGER</div><h1>Your creator workspace</h1><p>Sign in with a secure email link. No password to remember.</p><form onSubmit={e=>{e.preventDefault();sendMagicLink()}}><label htmlFor="social-email">Email address</label><input id="social-email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/><button className="btn primary auth-submit" disabled={authSending}>{authSending?'Sending link…':'Email me a sign-in link'}</button></form>{authMessage&&<div className="auth-message">{authMessage}</div>}<small>Your content is private to your signed-in account.</small></div></div>
 return <div className="app-shell">
  <aside className={mobile?'sidebar open':'sidebar'}>
   <div className="brand"><div className="brand-mark">CJS</div><div><b>Cjs Social</b><small>MANAGER</small></div><button className="icon-btn mobile-close" onClick={()=>setMobile(false)}><MoreHorizontal size={19}/></button></div>
   <div className="workspace"><div className="avatar">CJ</div><div><b>Creator workspace</b><small>Personal command centre</small></div><ChevronDown size={15}/></div>
   <div className="nav-label">WORKSPACE</div>
   <nav>{nav.map(n=><button key={n.name} className={tab===n.name?'nav-item active':'nav-item'} onClick={()=>{setTab(n.name);setMobile(false)}}><n.icon size={18}/><span>{n.name}</span>{n.name==='AI Studio'&&<span className="new-tag">AI</span>}</button>)}</nav>
   <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><b>Need a hand?</b><p>Your social command centre, all in one place.</p><button onClick={()=>setNotice('Help centre will be added in the next setup phase.')}>Explore guide <span>→</span></button></div><div className="profile"><div className="avatar">CJ</div><div><b>Chris Junior</b><small>Workspace owner</small></div><MoreHorizontal size={18}/></div></div>
  </aside>
  <main className="main">
   <header className="topbar"><button className="icon-btn mobile-menu" onClick={()=>setMobile(!mobile)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{tab}</b></div><div className="top-actions"><div className="system-status"><i/> Workspace ready</div><button className="icon-btn" onClick={()=>setNotice('You are all caught up.')}><Bell size={18}/></button><button className="btn secondary small-btn" onClick={()=>supabase.auth.signOut()}>Sign out</button><div className="avatar small">CJ</div></div></header>
   <div className="page">
    {notice&&<div className="notice"><CheckCircle2 size={17}/><span>{notice}</span><button onClick={()=>setNotice('')}>×</button></div>}
    <div className="page-head"><div><div className="eyebrow">CJS SOCIAL MANAGER <span>•</span> YOUR CREATOR HQ</div><h1>{title}</h1><p>{tab==='Overview'?'Your content operation at a glance. Plan, create and publish from one place.':'Manage your content workflow from one simple workspace.'}</p></div><div className="head-buttons"><button className="btn secondary" onClick={()=>setTab('AI Studio')}><Sparkles size={16}/> Open AI Studio</button><button className="btn primary" onClick={()=>setShowComposer(true)}><Plus size={17}/> New content</button></div></div>
    {tab==='Overview'&&<>
      <section className="hero"><div className="hero-copy"><div className="hero-pill"><Zap size={13}/> YOUR CONTENT WORKSPACE</div><h2>One idea.<br/><em>Every platform.</em></h2><p>Create, organise and prepare original YouTube content for CjsNews Hub and Yawatoto.</p><div className="hero-actions"><button className="btn white" onClick={()=>setTab('AI Studio')}><WandSparkles size={16}/> Build a content plan</button><button className="hero-link" onClick={()=>setTab('Calendar')}>View content calendar <span>→</span></button></div></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="play-card"><div className="play-icon"><Play fill="currentColor" size={24}/></div><b>Content Production Planner</b><small>Ideas · Scripts · Scenes · Review</small><div className="wave"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div></div><div className="float-chip chip-top"><Sparkles size={14}/> AI powered</div><div className="float-chip chip-bottom"><CheckCircle2 size={14}/> Multi-platform</div></div></section>
      <section className="stats-grid"><Stat icon={FileVideo2} label="Content pieces" value={String(drafts.length).padStart(2,'0')} trend="In your workspace" tone="violet"/><Stat icon={CalendarDays} label="Scheduled posts" value="00" trend="Connect accounts to schedule" tone="blue"/><Stat icon={TrendingUp} label="Total reach" value="—" trend="Analytics not connected" tone="green"/><Stat icon={Activity} label="Connected channels" value={String(connected.length).padStart(2,'0')} trend="Authorisation required" tone="orange"/></section>
      <div className="content-grid"><section className="panel"><div className="panel-head"><div><h3>Content pipeline</h3><p>Keep every idea moving forward.</p></div><button className="text-btn" onClick={()=>setTab('Content Library')}>View library <span>→</span></button></div><div className="pipeline"><div><b>{drafts.filter(d=>d.status==='Idea').length}</b><span>Ideas</span><i className="pip violet"/></div><div><b>{drafts.filter(d=>d.status==='Draft').length}</b><span>In progress</span><i className="pip blue"/></div><div><b>{drafts.filter(d=>d.status==='Ready for review').length}</b><span>Ready</span><i className="pip green"/></div><div><b>0</b><span>Published</span><i className="pip orange"/></div></div><div className="panel-head list-head"><div><h3>Recent content</h3><p>Your latest ideas and drafts.</p></div><button className="icon-btn"><MoreHorizontal/></button></div><div className="draft-list">{drafts.slice(0,3).map((d,i)=><div className="draft-row" key={d.id||d.title}><div className={'draft-thumb t'+i}><Play size={17} fill="currentColor"/></div><div className="draft-info"><b>{d.title}</b><small>{d.type} <span>·</span> {d.channel}</small></div><span className={'status '+(d.status==='Ready for review'?'ready':d.status==='Draft'?'draft':'idea')}>{d.status}</span></div>)}</div></section>
      <section className="panel quick-panel"><div className="panel-head"><div><h3>Quick actions</h3><p>Make something happen.</p></div><div className="sparkle-mini"><Sparkles size={17}/></div></div><button className="quick-action" onClick={()=>setShowComposer(true)}><div className="quick-icon purple"><WandSparkles/></div><div><b>Start a content plan</b><small>Turn a topic into a production brief</small></div><span>→</span></button><button className="quick-action" onClick={()=>setTab('Calendar')}><div className="quick-icon blue"><CalendarDays/></div><div><b>Plan your week</b><small>Organise upcoming content</small></div><span>→</span></button><button className="quick-action" onClick={()=>setTab('Connections')}><div className="quick-icon green"><Link2/></div><div><b>Connect your socials</b><small>Authorise your channels</small></div><span>→</span></button><div className="daily-goal"><div className="goal-top"><b>Daily publishing goal</b><span>0 / 3</span></div><div className="progress"><i style={{width:'0%'}}/></div><small>Target: 3 videos per day · CjsNews Hub (separate from Yawatoto)</small></div></section></div>
      <section className="platform-strip"><div><h3>Your social channels</h3><p>Connect once, manage from here.</p></div><div className="platform-logos">{platforms.map(p=><button key={p.name} className="platform-chip" onClick={()=>{setTab('Connections');connect(p.name)}}><p.icon size={17}/><span>{p.name}</span><i className={connected.includes(p.name)?'connected-dot':'pending-dot'}/></button>)}</div></section>
    </>}
    {tab==='AI Studio'&&<section className="panel workspace-panel"><div className="section-icon"><WandSparkles/></div><h2>Content production studio</h2><p className="muted">Create a production package for CjsNews Hub. Kids videos stay in Kids Studio and are saved only for Yawatoto. This free-first planner does not yet render a finished video.</p><div className="composer-box"><label>What topic should we create content about?</label><textarea value={prompt} onChange={e=>{setPrompt(e.target.value);setGeneratedPack('')}} placeholder="e.g. Explain why African football academies matter to the future of the game..." /><div className="studio-options"><div><label htmlFor="content-format">Content format</label><select id="content-format" value={contentFormat} onChange={e=>setContentFormat(e.target.value)}><option>Short video</option><option>Long video</option><option>Instagram/Facebook post</option><option>Carousel</option></select></div><div><label htmlFor="content-platforms">YouTube format</label><select id="content-platforms" value={targetPlatforms} onChange={e=>setTargetPlatforms(e.target.value)}><option>YouTube Shorts</option><option>YouTube long-form</option></select></div></div><div className="composer-foot"><span><Sparkles size={14}/> CjsNews Hub · YouTube only · English · Africa + international audience</span><button className="btn primary" onClick={()=>setGeneratedPack(makeContentPack(prompt,contentFormat,targetPlatforms))} disabled={!prompt.trim()}><WandSparkles size={16}/> Build content package</button></div></div>{generatedPack&&<div className="generated-pack"><div className="pack-head"><div><span className="eyebrow">YOUR FIRST-DRAFT CONTENT PACKAGE</span><h3>Ready to review and refine</h3></div><button className="btn secondary small-btn" onClick={()=>navigator.clipboard?.writeText(generatedPack).then(()=>setNotice('Content package copied.')).catch(()=>setNotice('Copy was unavailable in this browser.'))}>Copy package</button></div><pre>{generatedPack}</pre><div className="schedule-field"><label htmlFor="studio-schedule">Schedule reminder (optional)</label><input id="studio-schedule" type="datetime-local" min={new Date().toISOString().slice(0,16)} value={scheduleAt} onChange={e=>setScheduleAt(e.target.value)}/></div><div className="composer-foot"><span>Review facts, add footage and record narration in your own voice.</span><button className="btn primary" onClick={createDraft}><Plus size={16}/> Save package to library</button></div></div>}<div className="feature-row"><Feature icon={Search} title="Research checklist" text="Verify names, dates, statistics and sources"/><Feature icon={Clapperboard} title="Production plan" text="Scene-by-scene visual direction"/><Feature icon={CloudDownload} title="Publishing kit" text="Captions, titles and hashtags"/></div><div className="integration-note"><ShieldCheck size={18}/><span><b>Transparent free-first setup.</b> This built-in starter builder does not call a paid AI service and does not invent live news. Full AI writing, video generation and direct social publishing still require separately connected services and permissions.</span></div></section>}
    {tab==='AI Studio'&&<VideoMaker channel="CjsNews Hub" defaultTitle={prompt}/>}
    {tab==='Kids Studio'&&<section className="panel workspace-panel kids-studio"><div className="section-icon"><Sparkles/></div><div className="eyebrow">YAWATOTO KIDS STUDIO · FREE-FIRST WORKFLOW</div><h2>Make learning feel like an adventure.</h2><p className="muted">Create original, age-appropriate YouTube learning videos for children aged 3–8 — both Shorts and longer lessons, stories and songs. Yawatoto is a YouTube-only channel. This free template tool prepares scripts and production plans; it does not render a finished animation by itself.</p><div className="kids-banner"><div><span>FIRST SERIES</span><b>Little Learners, Big Adventures</b><small>ABC · Numbers · Nature · Kindness · Science</small></div><div className="kids-emoji">🦁 🐘 🦒</div></div><div className="composer-box"><label htmlFor="kids-topic">Episode topic</label><input id="kids-topic" className="kids-topic-input" value={kidsTopic} onChange={e=>{setKidsTopic(e.target.value);setKidsPack('')}} placeholder="e.g. ABC Animal Adventure"/><div className="studio-options"><div><label>Audience age</label><select defaultValue="3–8 years"><option>3–5 years</option><option>3–8 years</option><option>6–8 years</option></select></div><div><label>YouTube video format</label><select value={kidsFormat} onChange={e=>{setKidsFormat(e.target.value);setKidsPack('')}}><option>YouTube Shorts</option><option>1–3 minute learning video</option><option>5–8 minute lesson</option><option>8–12 minute story or song</option></select></div></div><div className="composer-foot"><span><Sparkles size={14}/> YouTube only · Original characters · Simple English</span><button className="btn primary" disabled={!kidsTopic.trim()} onClick={()=>setKidsPack(makeKidsPack(kidsTopic,kidsFormat))}><WandSparkles size={16}/> Create episode plan</button></div></div>{kidsPack&&<div className="generated-pack"><div className="pack-head"><div><span className="eyebrow">EPISODE 01 · PRODUCTION SCRIPT</span><h3>{kidsTopic}</h3></div><div className="pack-actions"><button className="btn secondary small-btn" onClick={()=>downloadText((kidsTopic||'yawatoto-episode').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.txt',kidsPack)}><CloudDownload size={15}/> Download .txt</button><button className="btn secondary small-btn" onClick={()=>navigator.clipboard?.writeText(kidsPack).then(()=>setNotice('Kids episode copied.')).catch(()=>setNotice('Copy was unavailable in this browser.'))}>Copy script</button></div></div><pre>{kidsPack}</pre><div className="composer-foot"><span>Save this original script as a production brief.</span><button className="btn primary" onClick={saveKidsEpisode}><Plus size={16}/> Save to content library</button></div></div>}<div className="feature-row"><Feature icon={Clapperboard} title="Free animation" text="Use Wick Editor for frame-by-frame 2D animation."/><Feature icon={CloudDownload} title="Safe media" text="Use original drawings or check each asset licence before reuse."/><Feature icon={ShieldCheck} title="Kids-safe review" text="Check age suitability, privacy and Made for Kids settings." /></div><div className="free-tools"><b>Free production resources</b><div><a href="https://www.wickeditor.com/" target="_blank" rel="noreferrer">Wick Editor</a><a href="https://pixabay.com/" target="_blank" rel="noreferrer">Pixabay media</a><a href="https://www.youtube.com/audiolibrary" target="_blank" rel="noreferrer">YouTube Audio Library</a><a href="https://www.capcut.com/tools/text-to-speech" target="_blank" rel="noreferrer">CapCut text-to-speech</a></div><small>Free access and commercial-use permissions vary by tool and individual asset. Avoid Pro-labelled voices, paid credits and unlicensed cartoon characters.</small></div><div className="integration-note"><ShieldCheck size={18}/><span><b>Child-safety publishing rule.</b> We will use original characters, no requests for children's personal information, no misleading thumbnails, and the correct Made for Kids audience setting where required. Saving a script does not publish a video.</span></div></section>}
    {tab==='Kids Studio'&&<VideoMaker channel="Yawatoto" defaultTitle={kidsTopic}/>}
    {tab==='Content Library'&&<section className="panel"><div className="library-toolbar"><div><h3>Content library</h3><p className="muted">Ideas, briefs and production assets.</p></div><button className="btn primary" onClick={()=>setShowComposer(true)}><Plus size={16}/> Add content</button></div><div className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search your content..."/></div><div className="draft-list library-list">{filtered.map((d,i)=><div className="draft-row" key={d.id||d.title}><div className={'draft-thumb t'+(i%3)}><Play size={17} fill="currentColor"/></div><div className="draft-info"><b>{d.title}</b><small>{d.type} <span>·</span> {d.channel}</small></div><span className={'status '+(d.status==='Ready for review'?'ready':d.status==='Draft'?'draft':'idea')}>{d.status}</span><div className="draft-actions"><button className="mini-action" title="Download script or brief" onClick={()=>downloadDraft(d)}><CloudDownload size={14}/></button><button className="mini-action" disabled={busyId===d.id} title="Move to draft" onClick={()=>updateDraftStatus(d,'Draft')}><RotateCcw size={14}/></button><button className="mini-action approve" disabled={busyId===d.id} title="Mark ready for review" onClick={()=>updateDraftStatus(d,'Ready for review')}><Check size={14}/></button><button className="mini-action danger" disabled={busyId===d.id} title="Delete content" onClick={()=>deleteDraft(d)}><Trash2 size={14}/></button></div><span className="draft-date">{d.date}</span></div>)}</div>{filtered.length===0&&<div className="empty">No matching content yet. Add your first idea to get started.</div>}</section>}
    {tab==='Calendar'&&<section className="panel workspace-panel"><div className="section-icon"><CalendarDays/></div><h2>Your publishing calendar</h2><p className="muted">Plan upcoming content here. Saved times are planning reminders; automatic publishing activates after official channel connections are configured.</p><div className="calendar-list">{drafts.filter(d=>d.scheduledFor).sort((a,b)=>new Date(a.scheduledFor).getTime()-new Date(b.scheduledFor).getTime()).map(d=><div className="calendar-entry" key={d.id}><div className="calendar-entry-date"><b>{new Date(d.scheduledFor).toLocaleDateString(undefined,{day:'2-digit',month:'short'})}</b><small>{new Date(d.scheduledFor).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})}</small></div><div className="calendar-entry-info"><b>{d.title}</b><small>{d.channel} · {d.status}</small></div><span className="status draft">Scheduled</span></div>)}{drafts.filter(d=>d.scheduledFor).length===0&&<div className="empty">Nothing scheduled yet. Create a content brief and choose a publishing date to see it here.</div>}</div></section>}
    {tab==='Publishing'&&<section className="panel workspace-panel"><div className="section-icon"><Send/></div><h2>Publishing control room</h2><p className="muted">Automatic publishing is designed to run after each platform's official API access is authorised and tested.</p><div className="settings-row"><div><b>Publishing status</b><small>Official account connections and publishing permissions are not configured yet.</small></div><strong>Not active</strong></div><div className="settings-row"><div><b>Review policy</b><small>Every item should be checked before it is published, especially children's content.</small></div><strong>Manual review</strong></div><div className="integration-note"><ShieldCheck size={18}/><span>Publishing is currently inactive. No posts will be published until official account integrations are completed and tested.</span></div></section>}
    {tab==='Analytics'&&<section className="panel workspace-panel"><div className="section-icon"><BarChart3/></div><h2>Performance analytics</h2><p className="muted">Views, watch time, engagement and audience growth will appear here after channel analytics are connected.</p><div className="empty">No channel analytics available yet.</div></section>}
    {tab==='Connections'&&<section className="panel"><div className="panel-head"><div><h3>Social account connections</h3><p>Connect using official platform authorisation.</p></div><span className="status idea">Setup required</span></div><div className="connections">{platforms.map(p=><div className="connection-row" key={p.name}><div className={'connection-icon '+p.color}><p.icon size={21}/></div><div className="connection-info"><b>{p.name}</b><small>{p.desc}</small></div><span className={connected.includes(p.name)?'connected-label':'not-connected'}>{connected.includes(p.name)?'Connected':'Not connected'}</span><button className="btn secondary small-btn" onClick={()=>connect(p.name)}>Connect</button></div>)}</div><div className="integration-note"><ShieldCheck size={18}/><span>Connections will use OAuth and official APIs. Some post formats and features require platform review or account eligibility.</span></div></section>}
    {tab==='Settings'&&<section className="panel workspace-panel"><div className="section-icon"><Settings/></div><h2>Workspace settings</h2><div className="settings-row"><div><b>Daily video target</b><small>Planned output for CjsNews Hub (news and sports channel).</small></div><strong>3 videos / day</strong></div><div className="settings-row"><div><b>Primary language</b><small>Captions, scripts and metadata.</small></div><strong>English</strong></div><div className="settings-row"><div><b>Audience</b><small>Primary content audience.</small></div><strong>Africa + International</strong></div><div className="settings-row"><div><b>Preferred narration</b><small>Voice direction for generated content.</small></div><strong>AI narration preferred for kids content</strong></div></section>}
    <footer>© 2026 Cjs Social Manager <span>Built for your creator journey.</span></footer>
   </div>
  </main>
  {showComposer&&<div className="modal-backdrop" onClick={()=>setShowComposer(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><div className="eyebrow">NEW CONTENT</div><h2>Start with an idea</h2></div><button className="icon-btn" onClick={()=>setShowComposer(false)}>×</button></div><p className="muted">Write a topic or video idea. We'll save it as a production brief in your library.</p><textarea autoFocus value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="What do you want to create?"/><div className="schedule-field"><label htmlFor="modal-schedule">Schedule for (optional)</label><input id="modal-schedule" type="datetime-local" min={new Date().toISOString().slice(0,16)} value={scheduleAt} onChange={e=>setScheduleAt(e.target.value)}/></div><div className="modal-actions"><button className="btn secondary" onClick={()=>setShowComposer(false)}>Cancel</button><button className="btn primary" disabled={!prompt.trim()} onClick={createDraft}><Plus size={16}/> Save brief</button></div></div></div>}
 </div>
}
function makeKidsPack(topic:string,format:string){
 const clean=topic.trim().replace(/[.?!]+$/,'')
 const isAbc=clean.toLowerCase().includes('abc')
 const lesson=isAbc?[
 'LEARNING GOAL',
 'Recognise the letters A–E, say each letter name, and connect it with a familiar animal.',
 '',
 'VOICEOVER SCRIPT',
 'HOST: “Hello, little learners! Welcome to ABC Animal Adventure. Can you say A, B, C, D, E with me?”',
 'HOST: “A is for Alligator. A says /a/. A… Alligator!”',
 'HOST: “B is for Bear. B says /b/. B… Bear!”',
 'HOST: “C is for Cat. C says /k/. C… Cat!”',
 'HOST: “D is for Dog. D says /d/. D… Dog!”',
 'HOST: “E is for Elephant. E says /e/. E… Elephant!”',
 'HOST: “Your turn! Which letter starts Elephant? That’s right — E! Fantastic learning. See you next time!”',
 '',
 'VISUAL STORYBOARD',
 '0–4s | Five friendly original animal friends wave beside the title ABC ANIMAL ADVENTURE.',
 '4–10s | A large letter A appears; a smiling alligator pops in. Show “A a — Alligator” and say the short A sound.',
 '10–16s | Letter B with a gentle bear; show “B b — Bear” and repeat the /b/ sound.',
 '16–22s | Letter C with a playful cat; show “C c — Cat” and repeat the /k/ sound.',
 '22–28s | Letter D with a friendly dog; show “D d — Dog” and repeat the /d/ sound.',
 '28–34s | Letter E with a gentle elephant; show “E e — Elephant” and repeat the short E sound.',
 '34–42s | Quick A–E recap, pause for the question, then celebrate and show the Yawatoto end card.'
 ]:[
 'LEARNING GOAL',
 'Teach one simple idea at a time. Repeat key words, leave a short pause for children to answer, and celebrate effort without pressure.',
 '',
 'VOICEOVER SCRIPT',
 'HOST: “Hello, little learners! Are you ready for an adventure? Let’s learn together!”',
 'SCENE 1: “Today our animal friends are exploring '+clean+'!”',
 'SCENE 2: “Look closely! Can you say the word with me? Well done!”',
 'SCENE 3: “Let’s try it one more time. Listen, look, and say it aloud!”',
 'SCENE 4: “Amazing learning! You did a wonderful job today.”',
 'CLOSE: “See you next time for another little learning adventure!”',
 '',
 'VISUAL STORYBOARD',
 'Opening | Bright, calm title card; friendly original animal host introduces the learning goal.',
 'Teach | Break the topic into small, clear steps with matching original illustrations and examples.',
 'Practice | Include repeat-after-me moments, simple questions and pauses for children to answer.',
 'Recap | Review the key learning points with on-screen words and friendly animation.',
 'Closing | Celebrate the lesson and show the Yawatoto end card.'
 ]
 const longFormPlan=format==='YouTube Shorts'?[]:format==='1–3 minute learning video'?[
 'EXTENDED RUN OF SHOW (aim for 2 minutes; adjust to the selected topic)',
 '0:00–0:15 | Welcome, introduce the topic and state one clear learning goal.',
 '0:15–0:40 | Teach the first idea with a simple example and a large visual.',
 '0:40–1:05 | Teach the second idea; repeat the key word slowly.',
 '1:05–1:25 | Guided practice: ask one question, pause 3 seconds, then reveal the answer.',
 '1:25–1:45 | Quick movement or observation activity connected to the topic.',
 '1:45–2:00 | Recap the key learning and give a cheerful sign-off.'
 ]:format==='5–8 minute lesson'?[
 'EXTENDED RUN OF SHOW (target about 6 minutes; add topic-specific examples)',
 '0:00–0:30 | Welcome, introduce the topic and explain what children will learn.',
 '0:30–1:30 | Teach idea one using a clear example, visual labels and a repeat-after-me moment.',
 '1:30–2:30 | Teach idea two; compare it with the first idea and check understanding.',
 '2:30–3:30 | Teach idea three with a demonstration, simple story or real-world example.',
 '3:30–4:30 | Guided practice: ask 2 questions, pause 3–5 seconds after each, then explain the answers.',
 '4:30–5:30 | Fun recap game: identify, count, match, describe or repeat the key ideas.',
 '5:30–6:00 | Celebrate learning, recap the goal and close with the Yawatoto end card.'
 ]:[
 'EXTENDED RUN OF SHOW (target about 10 minutes; build a gentle story around the topic)',
 '0:00–0:45 | Welcome and introduce the learning adventure and its simple goal.',
 '0:45–2:00 | Meet the original characters and introduce the first key idea.',
 '2:00–3:30 | Explore the second idea through a story, demonstration or visual example.',
 '3:30–5:00 | Explore the third idea; repeat important vocabulary and show examples.',
 '5:00–6:30 | Character challenge: solve a simple problem using what was learned.',
 '6:30–8:00 | Interactive practice with 3 questions and pauses for children to answer.',
 '8:00–9:15 | Recap the main ideas with an original chant or rhythm; do not imitate known songs.',
 '9:15–10:00 | Celebrate, preview the next learning adventure and show the Yawatoto end card.'
 ]
 return [
 'YAWATOTO — ORIGINAL KIDS EPISODE PLAN',
 'EPISODE: '+clean,
 'AUDIENCE: Children aged 3–8 · English · gentle, encouraging delivery',
 'FORMAT: '+format+' · '+(format==='YouTube Shorts'?'approximately 35–60 seconds':format==='1–3 minute learning video'?'approximately 1–3 minutes':format==='5–8 minute lesson'?'approximately 5–8 minutes':'approximately 8–12 minutes')+' · YouTube only',
 'CHANNEL: Yawatoto (YouTube only — never route this content to other social platforms)',
 'CHARACTER RULE: Use original friendly animal characters only. Do not imitate copyrighted cartoon franchises or use unlicensed character designs.',
 '',
 ...lesson,
 '',
 ...longFormPlan,
 '',
 'ON-SCREEN TEXT',
 isAbc?'A a — Alligator  |  B b — Bear  |  C c — Cat  |  D d — Dog  |  E e — Elephant':'Use large high-contrast words, one concept per screen, accurate spelling and readable captions.',
 '',
 'AUDIO',
 'Use a warm, calm narrator. Keep music soft beneath speech. Use only original audio or tracks/sounds whose licence allows this use. Never use a recognisable copyrighted song without permission.',
 '',
 'YOUTUBE PACKAGING',
 'TITLE: '+clean+' | Fun Learning for Kids | Yawatoto',
 'DESCRIPTION: Join our friendly animal friends for a simple, positive learning adventure on Yawatoto — fun, safe and original learning content for children.',
 'HASHTAGS: #Yawatoto #KidsLearning #EarlyLearning #EducationalVideos '+(format==='YouTube Shorts'?'#Shorts':''),
 'AUDIENCE: Set the correct Made for Kids designation when the video is directed to children. Do not collect comments asking children to share personal details.',
 '',
 'FINAL QUALITY CHECK',
 'Check educational accuracy, pronunciation, spelling, flashing effects, sound levels, age suitability, privacy and all asset licences before upload.'
 ].join('\n')
}
function makeContentPack(topic:string,format:string,platforms:string){
 const clean=topic.trim().replace(/[.?!]+$/,'')
 const short=format==='Short video'
 const hook=short?'Wait — here is what you need to know about '+clean+'.':'Today, we are taking a closer look at '+clean+' and why it matters.'
 const duration=short?'45–60 seconds':'6–8 minutes'
 const scenes=short?[
 '0–3s | Hook: presenter on camera; bold on-screen headline.',
 '3–15s | Context: explain the background in plain language; show relevant, licensed visuals.',
 '15–38s | Main points: give 2–3 clearly separated points; add captions and supporting footage.',
 '38–52s | Why it matters: explain the impact for viewers in Africa and internationally.',
 '52–60s | Close: summarise and invite viewers to comment and follow.'
 ]:[
 'Opening | Start with the central question and promise a clear explanation.',
 'Background | Give verified context and define the key terms.',
 'Main section | Explain three key points with examples and supporting visuals.',
 'Impact | Explain what this means for people in Africa and globally.',
 'Conclusion | Summarise the evidence, acknowledge what remains uncertain and invite discussion.'
 ]
 return [
 'CONTENT TOPIC: '+clean,
 'FORMAT: '+format+' | TARGET LENGTH: '+duration,
 'PLATFORMS: '+platforms,
 '',
 'TITLE OPTIONS',
 '1. '+clean+': What You Should Know',
 '2. The Bigger Story Behind '+clean,
 '3. Why '+clean+' Matters Right Now',
 '',
 'OPENING HOOK',
 hook,
 '',
 'VOICEOVER / PRESENTER SCRIPT',
 'INTRO: “'+hook+'”',
 'CONTEXT: “First, let us understand the background. Explain what happened or what this topic means, using verified information and simple language.”',
 'MAIN POINT 1: “The first important point is [insert verified fact and source]. Here is why it matters.”',
 'MAIN POINT 2: “Another key detail is [insert verified fact, example or expert view].”',
 'MAIN POINT 3: “Finally, consider the wider impact for audiences in Africa and around the world.”',
 'CLOSE: “That is the key takeaway. What is your view? Share your thoughts below, and follow for more clear updates.”',
 '',
 'SCENE-BY-SCENE PRODUCTION PLAN',
 ...scenes,
 '',
 'ON-SCREEN TEXT',
 '• '+clean,
 '• The key facts',
 '• Why it matters',
 '• Join the conversation',
 '',
 'CAPTION',
 'A clear look at '+clean+'. We break down the context, the key points and why this topic matters. What do you think? Join the conversation.',
 '',
 'DESCRIPTION',
 'In this video, we explore '+clean+'. This is an original explainer draft. Check all current facts and add reliable source links before publishing.',
 '',
 'HASHTAGS',
 '#Africa #NewsExplained #TrendingTopics #Updates #CjsSocialManager',
 '',
 'THUMBNAIL / COVER IDEA',
 'Use one strong, relevant licensed image; a short 3–5 word headline; high contrast; no misleading imagery.',
 '',
 'FACT-CHECK BEFORE PUBLISHING',
 '1. Confirm names, dates, numbers and claims against reliable current sources.',
 '2. Add source links in the description where appropriate.',
 '3. Use licensed footage, images and music; do not reuse other creators’ work without permission.',
 '4. Record narration in your own voice and review captions.',
 '5. Check platform rules and monetisation eligibility.'
 ].join('\n')
}
function Stat({icon:Icon,label,value,trend,tone}:any){return <div className="stat-card"><div className={'stat-icon '+tone}><Icon size={19}/></div><span>{label}</span><strong>{value}</strong><small>{trend}</small></div>}
function Feature({icon:Icon,title,text}:any){return <div className="feature"><div><Icon size={18}/></div><b>{title}</b><small>{text}</small></div>}