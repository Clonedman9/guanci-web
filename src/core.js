'use strict'

function study(entries, prompts, saved) {
  const byName = new Map(entries.map(e=>[e.term,e]))
  const groups = Array.from(new Set(entries.map(e=>e.group)))
  const raw = saved || {}
  const validNames = names => Array.from(new Set(Array.isArray(names) ? names.filter(n=>byName.has(n)) : []))
  const state = {saved:validNames(raw.saved), history:validNames(raw.history).slice(0,30), stats:{}, draft:null}
  for (const e of entries) {
    const stat = raw.stats && raw.stats[e.term]
    if (stat && Number.isSafeInteger(stat.count) && stat.count>0 && typeof stat.wrong==='boolean')
      state.stats[e.term]={count:stat.count, wrong:stat.wrong}
  }
  function choices(term) { return [term].concat(byName.get(term).options) }
  const d=raw.draft
  if (d && ['综合练习','错题重练','我的收藏','本轮错题'].concat(groups).includes(d.label)
      && Array.isArray(d.questions) && d.questions.length<=5
      && Number.isInteger(d.index) && d.index>=0 && d.index<d.questions.length
      && d.questions.every((q,i)=> q && byName.has(q.term) && Array.isArray(q.options)
        && q.options.length===4 && choices(q.term).every(n=>q.options.includes(n))
        && (i<d.index || q.picked ? q.options.includes(q.picked) : q.picked===null))) state.draft=d

  function clean(s) {
    return s.replace(/[\s，。、！？,!?：:“”‘’（）()…·～~]/g,'')
      .replace(/^(我想知道|我想问|请问|想问一下|能不能告诉我)/,'').replace(/[啊呀呢嘛啦吗]$/,'')
      .replace(/如何|怎样|咋/g,'怎么').replace(/啥/g,'什么').replace(/几回/g,'几次')
  }
  const skipPairs=new Set(['怎么','什么','有什','哪些','有哪','没有','为何','样的','是什','是不'])
  const terms=entries.map(e=>[e, [e.ask].concat(e.keys).map(clean)])
  const examples=new Map(entries.map(e=>[clean(e.example),e]))
  const common=prompts.map(([q,list])=>[clean(q),list])
  // 从句中可见的数量、时间单位和关系词推测几个候选角度，不推断未给出的事实。
  const clues=[
    [/比.{0,8}快了|每(?:小时|分钟|秒).{0,6}#(?:千米|公里|米)/,'速度'],
    [/每(?:隔[^次]{1,5}|个?(?:小时|星期|月|季度)|分钟|天|日|周|晚|年|季)|#个?(?:天|周|月|年|星期|小时|季度).{0,10}(?:#|几)(?:次|回|趟|杯)/,'频率'],
    [/每隔|相隔|隔了|隔上/,'间隔'],
    [/#个?(?:小时|钟头|分钟|秒钟|毫秒)|花了#(?:天|周|年)|持续了?#(?:秒|天|周|月|年)/,'时长'],
    [/(?:上午|下午|凌晨|晚)[上下间]?#点|#月#日|深秋|入冬|来年|清晨/,'时间'],
    [/(?:早上|上午|下午|中午|凌晨|晚上)?#点(?:#分|半|整)?|(?:^|[^0-9])[0-2]?[0-9][:：][0-5][0-9](?:$|[^0-9])/,'时点'],
    [/每年(?:春|夏|秋|冬|初|盛|深)|每到(?:春|夏|秋|冬)|每逢/,'季节性'],
    [/离.{0,10}#(?:千|公)?米|相距|路程|公里|千米|#里路/,'距离'],
    [/(?:位于|坐落在|正对着)|[东西南北](?:岸|侧|面|边|角|部)/,'位置'],
    [/#平方米|#公顷|#平方公里/,'面积'],
    [/#(?:摄氏|华氏|℃|℉)(?:度)?|(?:气温|温度).{0,3}#度/,'温度'],
    [/深(?:了|出)?#(?:毫米|厘米|米)|#(?:毫米|厘米|米)深/,'深度'],
    [/#人.{0,8}(?:其中|中|里).{0,8}#人|#个人里(?:有)?#个人|#个里(?:有)?#个/,'占比'],
    [/#(?:个(?!小时|钟头|分钟|秒|天|周|月|年|星期|季度)|人|位|份|辆|本|家|件|棵|只|杯|名|户|张|条|种|座)/,'数量'],
    [/#成|占.{0,6}(?:%|％|分之|一半)|其中.{0,7}(?:%|％)|一半以上/,'占比'],
    [/#比#|(?:之比|比例|配比).{0,5}#[:：]#|是.{0,7}的#倍/,'比例'],
    [/#倍/,'倍数'],
    [/(?:增长|上升|上涨|下降|减少|增加|下跌|降低|多)了?#(?:%|％)|增速/,'增长率'],
    [/去年同期|上年同期|比去年(?:同月|同季)/,'同比'],
    [/上(?:一)?(?:个月|月|季度|季度末|一季)比|比上(?:一)?(?:个月|月|季度|季)/,'环比'],
    [/增加到|下降到|持续上升|逐年|越来越|逐渐|不断增|逐步减|一直下降/,'趋势'],
    [/从.{1,12}(?:变成|发展成|转为|改成)|起初.{1,25}后来/,'演变'],
    [/(?:更|最|比较|尤其|特别)?喜欢|偏爱|更爱|更愿意选|更乐意选/,'偏好'],
    [/看重|更在意|最重视|把.{1,7}放在第一位/,'价值取向 重视程度'],
    [/反对|很赞成|很支持|不认同|坚决支持|持中立/,'态度'],
    [/先.{1,12}再.{1,12}(?:然后|最后)|第一步.{1,12}第二步/,'流程 步骤 时序'],
    [/导致|造成了|因为.{1,25}所以|由于.{1,20}因而/,'原因 因果关系 结果'],
    [/为了|目的是|力争|旨在/,'目的 目标'],
    [/按.{1,15}(?:分配|分发|发放|平分)|抽签分|先到先得/,'分配方式 分配依据'],
    [/分别(?:承担|负责|完成)|各自负责|分头负责/,'分工 职责'],
    [/由.{1,20}(?:组成|构成)|分为.{1,10}部分/,'构成 结构'],
    [/满意|不满的地方/,'满意度'],
    [/卖#(?:元|块|万)|标价#(?:元|块)|定价#(?:元|块)|每(?:斤|件|本|张|次)#(?:元|块)/,'价格 费用'],
    [/净赚|毛利|盈利|亏损|扣(?:掉|除|去).{0,10}(?:成本|开销|房租)/,'利润 收入 支出'],
    [/(?:一|只要)?超过#.{0,6}(?:就|才|便)(?:报警|触发|停|变|启动)|低于#.{0,6}(?:就|才|便)/,'阈值 触发条件'],
    [/不得少于|至少要有|最低(?:不能)?低于|保底/,'下限 门槛'],
    [/不收集|不上传.{0,6}(?:定位|通讯录|信息)|隐藏手机号|星号隐藏/,'隐私 安全性'],
    [/防烫|断电保护|防滑|漏电保护|安全隐患/,'安全性 隐患'],
    [/口口相传|老顾客介绍|自发推荐|好评如潮/,'口碑 满意度'],
    [/网友热议|媒体普遍|公众讨论|网上风向/,'舆论 民意']
  ]
  function search(value) {
    const q=clean(value)
    if(!q) return []
    if(examples.has(q))return [examples.get(q)]
    if(groups.includes(q))return entries.filter(e=>e.group===q)
    const ranks=new Map()
    function award(term,score) {
      if(score>(ranks.get(term)||0)) ranks.set(term,score)
    }
    const concrete=value.replace(/\s/g,'').replace(/[0-9０-９一二两三四五六七八九十百千万亿]+(?:[.][0-9０-９]+)?/g,'#')
    for(const [pattern,list] of clues)
      if(pattern.test(concrete) || pattern.test(value)) list.split(' ').forEach((n,i)=>award(n,800-i))
    const exact=byName.get(q)
    if(exact && byName.has(exact.near)) award(exact.near,860)
    // 整句问法可对应多个词。保留编辑指定的先后顺序。
    for(const [ask,names] of common) {
      const score=ask===q ? 1100 : q.length>=3 && ask.includes(q) ? 740 :
        ask.length>=3 && q.includes(ask) ? 760 : 0
      if(score) names.forEach((n,i)=>award(n,score-i))
    }
    const pieces = q.split(/和|与|跟|或|区别|有什么不同|对比|以及|还是|的差别/).filter(Boolean)
    if(pieces.length>1) pieces.forEach((name,i)=>{if(byName.has(name))award(name,1020-i)})
    const pairs=[]
    for(let i=1;i<q.length;i++) {
      const pair=q.slice(i-1,i+1)
      if(!skipPairs.has(pair)) pairs.push(pair)
    }
    for(const [e,phrases] of terms) {
      const name=e.term
      if (name===q) award(name,1200)
      else if (name.includes(q)) award(name,680-name.length)
      else if (q.includes(name)) award(name,610+name.length-q.indexOf(name))
      for (const p of phrases) {
        if (q===p) { award(name,980); break }
        if (q.length>=2 && p.includes(q)) award(name,710-p.length)
        else if (p.length>=2 && q.includes(p)) award(name,570+p.length)
        else if(q.length>=3 && p.length>=3) {
          let overlap=0
          for(const pair of pairs) if(p.includes(pair)) overlap++
          if(overlap>=2 && overlap*4>=Math.max(p.length,q.length))
            award(name,Math.round(490*2*overlap/(p.length+q.length)))
        }
      }
      if(q.length>1 && (e.meaning.includes(q)||e.example.includes(q)||e.summary.includes(q))) award(name,80)
      if(e.near===q) award(name,510)
    }
    const names=Array.from(ranks.keys()).sort((a,b)=>ranks.get(b)-ranks.get(a))
    // 已命中完整词名或整句问法时，去掉只碰巧在例句中提到的词。
    const strong=ranks.get(names[0])>=980
    return names.filter(n=>!strong || ranks.get(n)>=500).map(n=>byName.get(n))
  }
  function toggle(name) {
    if(!byName.has(name))return
    if (state.saved.includes(name)) state.saved=state.saved.filter(n=>n!==name)
    else state.saved.unshift(name)
  }
  function visit(name) {
    if(byName.has(name)) state.history=[name].concat(state.history.filter(n=>n!==name)).slice(0,30)
  }
  function mistakes() {return Object.keys(state.stats).filter(n=>state.stats[n].wrong)}
  function shuffle(arr) {
    for(let i=arr.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1))
      const temp=arr[i];arr[i]=arr[j];arr[j]=temp
    }
    return arr
  }
  function start(label,subset) {
    const pool=validNames(subset || (label==='错题重练' ? mistakes() :
      label==='我的收藏' ? state.saved : entries.filter(e=>label==='综合练习'||label===e.group).map(e=>e.term)))
    if(!pool.length)return null
    const counts=n=>state.stats[n]?state.stats[n].count:0
    const names=shuffle(pool).sort((a,b)=>counts(a)-counts(b)).slice(0,5)
    const run={label,index:0,questions:names.map(term=>({term,options:shuffle(choices(term)),picked:null}))}
    if(label!=='练一词') state.draft=run
    return run
  }
  function answer(run,name) {
    const q=run.questions[run.index]
    if (!q || q.picked || !q.options.includes(name)) return false
    q.picked=name
    const previous=state.stats[q.term]
    state.stats[q.term]={count:previous ? previous.count+1 : 1,wrong:name!==q.term}
    return true
  }
  function next(run) {
    const q=run.questions[run.index]
    if(!q || !q.picked) return false
    run.index++
    if(run.index===run.questions.length && state.draft===run)state.draft=null
    return true
  }
  return {state,byName,groups,search,toggle,visit,mistakes,start,answer,next}
}
if(typeof module!=='undefined')module.exports=study
