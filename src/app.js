'use strict'
const app=document.getElementById('app')
const nav=document.querySelector('nav')
const notice=document.getElementById('notice')
const storageKey='guanci.1'
let old
try{ old=JSON.parse(localStorage.getItem(storageKey)) }
catch(e){ warn('无法读取上次的记录。本次可继续查词。') }
const {entries,prompts,scenes,sources}=library
const book=study(entries,prompts,old)
const {byName,groups,state}=book
state.recall=!!(old && old.recall)
function warn(message){
  notice.textContent=message
  notice.hidden=false
}
function persist(){
  try {localStorage.setItem(storageKey,JSON.stringify(state))}
  catch(e) {warn('无法保存到本机，退出后本次记录可能丢失。请检查可用空间。')}
}
const paths={
  book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14',
  pen:'M16 4l4 4M4 20l1-5L17 3q1-1 2 0l2 2q1 1 0 2L9 19zM13 20h8',
  saved:'M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-4-7 4z',
  search:'M17 10a7 7 0 11-14 0 7 7 0 1114 0Zm-2 5 6 6',
  right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',back:'M20 12H4m7-7-7 7 7 7',
  cross:'M6 6l12 12M6 18 18 6',check:'m4 12 5 5L20 6',
  arrow:'M3 12h17m-7-7 7 7-7 7',
  refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
  info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 16v-5m0-3h.01',
  help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0Zm-13-3a3 3 0 1 1 4.6 2.6Q12 12.5 12 14m0 3h.01',
  time:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 6v6l4 2.5',
  map:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  bars:'M4 20v-6h3v6H4Zm6.5 0V4h3v16h-3Zm6.5 0V9h3v11h-3Z',
  levels:'M3 6h7m4 0h7M3 12h12m4 0h2M3 18h2m4 0h12M14 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm5 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  layers:'M12 3l10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',
  trend:'m2 17 7-7 5 5 8-9m-7 0h7v7',
  bulb:'M9 21h6M9 17c0-4-4-4-4-9a7 7 0 0114 0c0 5-4 5-4 9ZM12 17v-6m-2-2 2 2 2-2',
  smile:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM8 14q4 5 8 0M9 9h.01M15 9h.01',
  heart:'M12 21 4 13C-3 5 7-1 12 6c5-7 15-1 8 7Z',
  flag:'M5 22V3c5-3 9 4 15 0v11c-6 4-10-3-15 0',
  users:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20a7 6 0 0 1 14 0M17 4a4 4 0 0 1 0 8m1 3q4 1 4 5',
  flow:'M4 8h6V2H4Zm10 14h6v-6h-6zM7 8v10h7m3-6V5h-7',
  task:'M16 4h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3m0-2h8v5H8zm0 12 3 3 5-6',
  case:'M3 7h18v13H3ZM9 7V3h6v4M3 11q9 5 18 0M12 12v3',
  warning:'M12 2 1.5 21h21ZM12 9v5m0 3h.01',
  voice:'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2ZM7 9h10m-10 4h6',
  source:'M5 2h10l5 5v15H5Zm9 0v6h6M9 12h7m-7 4h4',
  scale:'M12 2v19m-6 0h12M3 6h18M6 6l-4 8q4 4 8 0Zm12 0-4 8q4 4 8 0ZM2 14h8m4 0h8',
  send:'m3 10 18-7-6 18-4-7Zm8 4L21 3',
  cube:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10',
  grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  recent:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-5v6l4 2',
  play:'M6 3v18l15-9z',down:'M12 3v17m-6-6 6 6 6-6'
}
function icon(key,fill=false){
  return '<svg aria-hidden="true" class="ic" viewBox="0 0 24 24" stroke="currentColor" fill="'+(fill?'currentColor':'none')+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+paths[key]+'"/></svg>'
}
const areaNames=['事物与变化','人与社会','行动与成效','表达与判断']
const areaLabels=['事物','人物','行动','表达']
const themes=groups.map(g=>entries.filter(e=>e.group===g))
const groupsPerArea=groups.length/areaNames.length
const themeIcons='time map bars levels layers trend flag scale bulb smile heart bulb task users smile case flow flag flow scale bars warning trend warning voice pen source scale send cube grid search'.split(' ')
const tabs=['词典','练习','复习']
const current=()=>stack[stack.length-1]
let stack=[{view:'词典'}], area=0, sceneIndex=0, angleIndex=0
let query=''
const esc=n=>String(n).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const action=(code,arg='')=>'data-act="'+code+'" data-arg="'+esc(arg)+'"'
const button=(code,content,kind='',arg='',label='')=>'<button class="'+kind+'" '+action(code,arg)+(label?' aria-label="'+esc(label)+'"':'')+'>'+content+'</button>'
const backButton=()=>button('back',icon('back'),'icon-btn','','返回')
function subHeader(title,end=''){
  return '<header class="subtop">'+backButton()+'<h1>'+title+'</h1><div>'+end+'</div></header>'
}
function head(title,end=''){
  return '<div class="heading"><h2>'+title+'</h2>'+end+'</div>'
}
function mainHead(title){
  return '<header class="mainhead"><h1>'+title+'</h1>'+button('guide',icon('help')+'学习指南','quiet')+'</header>'
}
const wordLink=(term,html,cls='',label='查看')=>button('word',html,cls,term,label+term)
function scene(){
  const item=scenes[sceneIndex],a=item.angles[angleIndex]
  const example=sceneIndex ? '<div class="passage"><span aria-hidden="true">“</span><p class="scene-text">'+item.text+'</p></div>' :
    '<div class="scene-picture"><p class="scene-text">'+item.text+'</p></div>'
  return '<div class="scene">'+example+
    '<div class="angles" role="group" aria-label="换个角度">'+item.angles.map(([ask],i)=>
      '<button '+action('angle',i)+' aria-pressed="'+(angleIndex===i)+'">'+ask+'</button>').join('')+'</div>'+
    '<div aria-live="polite">'+wordLink(a[1],'<b>'+a[1]+'</b><span>'+a[2]+'</span>'+icon('right'),'scene-answer')+'</div></div>'
}
function topicList(practise=false){
  const areas=areaLabels.map((name,i)=>'<button '+action('area',i)+' aria-pressed="'+(area===i)+'">'+name+'</button>').join('')
  const first=area*groupsPerArea
  return '<div class="areas" role="group" aria-label="选择领域">'+areas+'</div>'+
    '<div class="topics">'+groups.slice(first,first+groupsPerArea).map((name,i)=>{
      const words=themes[first+i]
      const done=words.filter(e=>state.stats[e.term]).length
      const note=practise ? '已练 '+done+' / '+words.length+' 词' : words.slice(0,3).map(e=>e.term).join('、')
      return button(practise?'begin':'group','<span class="topic-mark hue'+(i%6)+'">'+icon(themeIcons[first+i])+'</span>'+
        '<span class="row-main"><b>'+name+'</b><small>'+note+'</small></span>'+
        '<small>'+(practise?'练 5 题':words.length+' 词')+'</small>'+icon('right'),'row',name)
    }).join('')+'</div>'
}
function homeContent(){
  return head('一句多解',button('change',icon('refresh')+'换一句','quiet'))+
    '<div id="scene">'+scene()+'</div>'+
    head('主题词典 <small>'+groups.length+' 类 · '+entries.length+' 词</small>',button('prompts','常见问法'+icon('right'),'link'))+
    '<div id="topics">'+topicList()+'</div>'
}
function home(){
  return mainHead('<img src="mark.svg" alt="">观词<span>概括维度词典</span>')+
    '<div class="search">'+icon('search')+'<input type="search" autocomplete="off" autocorrect="off" maxlength="90" placeholder="搜词或问法，如多久一次" aria-label="搜索词语或口语描述" value="'+esc(query)+'">'+
    '<button '+action('clear')+' class="icon-btn" aria-label="清空搜索" '+(query?'':'hidden')+'>'+icon('cross')+'</button></div>'+
    '<div id="home">'+(query.trim()?results():homeContent())+'</div>'
}
function empty(title,text,cta=''){return '<section class="empty"><h2>'+title+'</h2><p>'+text+'</p>'+cta+'</section>'}
function list(words,detail=false){
  return '<div class="rows">'+words.map(e=>wordLink(e.term,
    '<span class="row-main"><b>'+e.term+'</b><span>'+(detail?e.meaning:e.ask)+'</span></span>'+
    (state.saved.includes(e.term)?'<i class="tag">'+icon('saved',true)+'</i>':'')+icon('right'),'row term')).join('')+'</div>'
}
function results(){
  const words=book.search(query)
  return words.length?head('相关词语 <small>'+words.length+' 词</small>')+list(words):
    empty('没找到合适的词','试试更短的说法，如“怎么分”“有多快”。',button('prompts','看看常见问法','soft'))
}
function allPrompts(){
  return subHeader('常见问法')+'<p class="intro">先读一个具体问题，再点开比较几种概括角度。</p><div class="rows">'+
    prompts.map(([q,names],i)=>button('prompt','<span class="row-main"><b>'+q+'</b><span>'+names.slice(0,4).join('、')+'</span></span>'+icon('right'),'row term',i)).join('')+'</div>'
}
function groupPage(name){
  const words=themes[groups.indexOf(name)]
  return subHeader(name,button('begin',icon('pen')+'练习','link',name))+
    '<p class="intro">'+areaNames[Math.floor(groups.indexOf(name)/groupsPerArea)]+' · '+words.length+' 个维度词</p>'+list(words)
}
function mark(s,word){return s.replace(word,'<em>'+word+'</em>')}
function saveBtn(name){
  const flag=state.saved.includes(name)
  return button('save',icon('saved',flag)+(flag?'已收藏':'收藏'),flag?'link on':'quiet',name,flag?'取消收藏':'收藏')
}
function article(name){
  const e=byName.get(name)
  const near=byName.has(e.near)?wordLink(e.near,e.near+icon('right'),'inline','辨析词'):e.near
  const pool=current().pool
  const n=pool.indexOf(name)
  const browse=pool.length>1
  return subHeader(button('group',e.group+icon('right'),'parent',e.group),saveBtn(name))+
    '<article><div class="term-head"><h2>'+name+'</h2><p>'+e.ask+'</p></div><p class="meaning">'+e.meaning+'</p>'+
    '<div class="paired"><section><h3>具体描述</h3><p>'+e.example+'</p></section>'+
    '<section><h3>一句概括</h3><p>'+mark(e.summary,name)+'</p></section></div>'+
    '<section class="distinguish"><h3>辨一辨</h3><div class="compare">'+name+'<span>与</span>'+near+'</div><p>'+e.contrast+'</p></section></article>'+
    '<div class="article-actions">'+(browse?button('jump',icon('left'),'icon-btn',-1,'上一个词'):'')+
    button('single',icon('pen')+'练这个词','primary',name)+(browse?button('jump',icon('right'),'icon-btn',1,'下一个词'):'')+'</div>'+
    (browse?'<p class="where">'+(n+1)+' / '+pool.length+'</p>':'')
}

function practice(){
  const d=state.draft
  const mode=['直接选','先回想'].map((name,i)=>'<button '+action('mode',i)+' aria-pressed="'+(state.recall===!!i)+'">'+name+'</button>').join('')
  return mainHead('练习')+
    '<div class="practice-hero"><div class="mode" role="group" aria-label="答题方式">'+mode+'</div>'+
    '<h2>'+(d?d.label:'综合练习')+'</h2><p>'+(d?'上次练到第 '+(d.index+1)+' 题，共 '+d.questions.length+' 题。':'每轮 5 题，优先遇见没练过的词。')+'</p>'+
    '<p>'+(state.recall?'读完题先想一个词，再看选项。':'读一段话，选最贴切的概括词。')+'</p>'+
    (d?button('resume','继续练习'+icon('arrow'),'primary')+button('begin','重新组题','quiet','综合练习'):
    button('begin','开始练习'+icon('arrow'),'primary','综合练习'))+'</div>'+
    head('按主题练','<small>共 '+groups.length+' 个主题</small>')+'<div id="topics">'+topicList(true)+'</div>'
}
function review(){
  const wrong=book.mistakes()
  const learned=Object.keys(state.stats).length
  return mainHead('复习')+'<div class="progress"><div><b>已练 '+learned+' 词</b><span>共 '+entries.length+' 词</span></div>'+
    '<progress max="'+entries.length+'" value="'+learned+'" aria-label="词库练习进度"></progress></div>'+
    '<div class="rows liblinks">'+
    button('saved','<span class="topic-mark hue0">'+icon('saved')+'</span><b>我的收藏</b><small>'+state.saved.length+' 词</small>'+icon('right'),'row')+
    button('mistakes','<span class="topic-mark hue1">'+icon('refresh')+'</span><b>我的错题</b><small>'+wrong.length+' 题</small>'+icon('right'),'row')+
    '</div>'+
    (wrong.length?button('begin','错题重练'+icon('arrow'),'primary','错题重练'):
      '<p class="tip">还没有错题。答错的题会出现在这里，答对后自动移出。</p>')+
    head('最近查看',state.history.length?'<small>最近 '+state.history.length+' 词</small>':'')+
    (state.history.length?list(state.history.map(n=>byName.get(n))):
    empty('从一个具体问题开始','查过的词会留在这里，方便回头再看。',button('tab','去查词','soft','词典')))
}
function savedPage(wrong){
  const names=wrong?book.mistakes():state.saved
  const title=wrong?'我的错题':'我的收藏'
  const actions=names.length?button('begin',icon('pen')+'练习','link',wrong?'错题重练':'我的收藏'):''
  return subHeader(title,actions)+(names.length?'<p class="intro">'+names.length+' 词 · '+(wrong?'练对一次就会移出错题。':'点开词条可取消收藏。')+'</p>'+list(names.map(n=>byName.get(n))):
    empty(wrong?'还没有错题':'还没有收藏',wrong?'答错的题会放到这里。':'喜欢的词可以在词条页点“收藏”。',button('tab',wrong?'去练习':'去查词','soft',wrong?'练习':'词典')))
}
function guide(){
  return subHeader('学习指南')+'<article class="guide"><h2>从一句话里，找准你要说的那一面。</h2>'+
    '<p>把具体描述换成一个问题。例如“社团每周开两次会”，问“开得多勤”就看<strong>频率</strong>，问“每次开多久”就看<strong>时长</strong>。原句只交代了频率，不能推断时长。</p>'+
    '<h3>先问，再概括</h3><p>可以搜“多久一次”“谁拍板”，也可以输入“每周两次”“先登记，再领号，最后办理”等具体描述。一个问题可能对应几个词。读过辨析，再挑和材料最贴切的一个。</p>'+
    button('prompts','浏览 '+prompts.length+' 组常见问法'+icon('right'),'link')+
    '<h3>换个例子试试</h3><p>在词条里点“练这个词”，或者每次练 5 题。选“先回想”可暂时藏起选项。错题答对后会自动移出，想一直保留的词可以收藏。</p>'+
    '<h3>内容与记录</h3><p>本版收录 '+entries.length+' 个维度词，分为 '+groups.length+' 个主题。释义按例句里的意思编写，例句和题目为教学创作。分类便于学习，实际用法可以跨类。</p>'+
    '<p>词典和练习完全离线。搜索根据内置问法、关键词和常见句式推荐候选词。长句可以拆开来查。记录只保存在当前浏览器本地，清除浏览器数据后会丢失。</p>'+
    button('sources','编写参考 · '+sources.length+' 份资料'+icon('right'),'link')+
    '<p class="edition">观词 1.0 · 标题字采用 Noto Serif CJK SC</p></article>'
}
function sourcePage(){
  return subHeader('编写参考')+'<p class="intro">用于核对术语和辨析角度。点题名可查看参考范围，点击地址可在新标签页查阅原文。</p>'+
    sources.map(s=>{
      const url=esc(s.url)
      const link=/^https?:\/\//i.test(s.url) ? '<a class="url" href="'+url+'" target="_blank" rel="noopener noreferrer">'+url+'</a>' : '<div class="url">'+url+'</div>'
      return '<details><summary>'+esc(s.title)+'</summary><p>'+esc(s.note)+'</p>'+link+'</details>'
    }).join('')
}
function quizPage(){
  const run=current().arg, total=run.questions.length
  const q=run.questions[run.index], e=byName.get(q.term)
  const done=q.picked!==null, right=q.picked===q.term
  const progress='<span class="counter">'+(run.index+1)+' / '+total+'</span>'
  const choices=q.options.map((name,i)=>{
    const correct=done && name===q.term, bad=done && name===q.picked && !right
    return '<button class="choice '+(correct?'correct':bad?'incorrect':'')+'" '+action('pick',name)+(done?' disabled':'')+'>'+
      '<span class="letter">'+String.fromCharCode(65+i)+'</span><b>'+name+'</b>'+
      (correct?icon('check'):bad?icon('cross'):'')+'</button>'
  }).join('')
  const picked=byName.get(q.picked)
  const distinction=!right && picked && picked.term!==e.near ?
    '<p>你选了“'+picked.term+'”。这个词指'+picked.meaning+'</p>' : ''
  const feedback='<section class="feedback '+(right?'':'retry')+'" role="status"><h2>'+
    icon(right?'check':'bulb')+(right?'答对了':'正确答案是“'+q.term+'”')+'</h2>'+
    '<p>'+mark(e.meaning,e.term)+'</p>'+distinction+'<p>'+e.contrast+'</p>'+
    '<div class="between">'+button('word','查看词条'+icon('right'),'link',e.term)+saveBtn(e.term)+'</div></section>'+
    button('next',(run.index===total-1?'查看结果':'下一题')+icon('arrow'),'primary')
  return subHeader(run.label,progress)+'<div class="quiz"><progress aria-label="本轮答题进度" value="'+(run.index+(done?1:0))+'" max="'+total+'"></progress>'+
    '<p class="question">'+e.quiz+'</p>'+
    (state.recall && !current().revealed && !done ? '<div class="recall"><p>先在心里想一个词，再核对。</p>'+button('reveal','显示选项','primary')+'</div>':
      '<div class="choices">'+choices+'</div>')+(done?feedback:'')+'</div>'
}
function scorePage(){
  const items=current().arg.questions, missed=items.filter(q=>q.picked!==q.term)
  const summary='<section class="score"><h2>本轮答对 '+(items.length-missed.length)+' 题</h2><p>'+
    (missed.length?'还有 '+missed.length+' 题可以再练一次。':'共 '+items.length+' 题，全部答对。')+'</p></section>'
  return subHeader('练习结果')+summary+
    (missed.length?button('retry','重练本轮错题','primary'):'')+
    button('finish','完成',missed.length?'soft wide':'primary')+head('本轮回顾')+
    items.map(q=>wordLink(q.term,icon(q.picked===q.term?'check':'cross')+
      '<span class="row-main"><b>'+q.term+'</b><span>'+(q.picked===q.term?byName.get(q.term).ask:'你选了“'+q.picked+'”')+'</span></span>'+icon('right'),
      'row term '+(q.picked===q.term?'ok':'bad'))).join('')
}
function content(){
  const p=current()
  switch(p.view){
    case '词典':return home()
    case '练习':return practice()
    case '复习':return review()
    case 'group':return groupPage(p.arg)
    case 'prompts':return allPrompts()
    case 'prompt':{
      const [q,words]=prompts[p.arg]
      return subHeader('按问法查词')+'<h2 class="ask">'+q+'</h2>'+list(words.map(n=>byName.get(n)),true)
    }
    case 'word':return article(p.arg)
    case 'guide':return guide()
    case 'sources':return sourcePage()
    case 'saved':return savedPage(false)
    case 'mistakes':return savedPage(true)
    case 'quiz':return quizPage()
    case 'score':return scorePage()
    case 'replace':return subHeader('开始新练习')+empty('要换一组题吗？','“'+state.draft.label+'”还没练完。换题会结束上轮，已答过的记录会保留。',
      button('replace','换一组题','primary',p.arg)+button('back','返回','soft wide'))
  }
}
function draw(y=0){
  app.innerHTML=content()
  nav.hidden=stack.length>1
  document.body.classList.toggle('root',!nav.hidden)
  nav.innerHTML=nav.hidden?'':tabs.map((t,i)=>'<button '+action('tab',t)+(current().view===t?' aria-current="page"':'')+'>'+
    icon(['book','pen','saved'][i])+t+'</button>').join('')
  window.scrollTo(0,y)
}
function push(view,arg='',pool){
  current().y=window.scrollY
  stack.push({view,arg,pool})
  draw()
}
function goBack(){
  if(stack.length>1) {
    stack.pop()
    draw(current().y||0)
  } else if(current().view!=='词典') {
    stack=[{view:'词典'}];draw()
  } else if(query) {
    query='';draw()
  } else return false
  return true
}
function start(label,terms){
  const run=book.start(label,terms)
  if(!run)return
  persist()
  push('quiz',run)
}
function openWord(name){
  const currentWords=Array.from(app.querySelectorAll('.term[data-act=word]'),b=>b.dataset.arg)
  const pool=currentWords.includes(name)?currentWords:entries.filter(e=>e.group===byName.get(name).group).map(e=>e.term)
  book.visit(name);persist()
  push('word',name,pool)
}
function updateSearch(q){
  query=q
  app.querySelector('[data-act=clear]').hidden=!q
  document.getElementById('home').innerHTML=q.trim()?results():homeContent()
  window.scrollTo(0,0)
}
document.addEventListener('input',ev=>{
  if(ev.target.type==='search'&&!ev.isComposing)updateSearch(ev.target.value)
})
document.addEventListener('compositionend',ev=>{if(ev.target.type==='search')updateSearch(ev.target.value)})
document.addEventListener('keydown',ev=>{
  if(ev.key==='Enter' && ev.target.type==='search'&&!ev.isComposing)ev.target.blur()
  if(ev.key==='Escape'&&goBack())ev.preventDefault()
})
document.addEventListener('click',ev=>{
  const target=ev.target.closest('[data-act]')
  if(!target || target.disabled)return
  const code=target.dataset.act, arg=target.dataset.arg, p=current()
  switch(code){
    case 'tab':stack=[{view:arg}];draw();break
    case 'back':goBack();break
    case 'clear':{
      const input=app.querySelector('input')
      input.value='';updateSearch('');input.focus();break
    }
    case 'angle':case 'change':{
      if(code==='change'){sceneIndex=(sceneIndex+1)%scenes.length;angleIndex=0}
      else angleIndex=Number(arg)
      document.getElementById('scene').innerHTML=scene()
      break
    }
    case 'area':area=Number(arg);document.getElementById('topics').innerHTML=topicList(p.view==='练习');break
    case 'word':openWord(arg);break
    case 'jump':{
      p.arg=p.pool[(p.pool.indexOf(p.arg)+Number(arg)+p.pool.length)%p.pool.length]
      book.visit(p.arg);persist();draw();break
    }
    case 'save':book.toggle(arg);persist();target.outerHTML=saveBtn(arg);break
    case 'mode':state.recall=!!Number(arg);persist();draw(window.scrollY);break
    case 'single':start('练一词',[arg]);break
    case 'begin':
      if(state.draft)push('replace',arg)
      else start(arg)
      break
    case 'replace':{
      stack.pop()
      const previous=stack.findIndex(page=>page.arg===state.draft)
      if(previous>0)stack.length=previous
      start(arg);break
    }
    case 'resume':push('quiz',state.draft);break
    case 'reveal':p.revealed=true;draw(window.scrollY);break
    case 'pick':
      if (book.answer(p.arg,arg)){
        const y=window.scrollY
        persist();draw(y)
        const feedback=app.querySelector('.feedback')
        if(feedback.getBoundingClientRect().bottom>innerHeight)
          window.scrollTo(0,Math.max(0,document.documentElement.scrollHeight-innerHeight))
      }
      break
    case 'next':
      if(book.next(p.arg)) {
        persist()
        p.revealed=false
        if(p.arg.index===p.arg.questions.length)p.view='score'
        draw()
      }
      break
    case 'finish':
      stack.pop()
      while(stack.length>1 && !['quiz','score'].includes(current().view))stack.pop()
      draw(current().y||0)
      break
    case 'retry':{
      const names=p.arg.questions.filter(q=>q.term!==q.picked).map(q=>q.term)
      const single=p.arg.label==='练一词'
      stack.pop()
      start(single?'练一词':'本轮错题',names)
      break
    }
    default:push(code,arg)
  }
})
draw()
