const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const all=['phenomena','people','process','expression'].flatMap(group=>require('../content/'+group+'.json'))
const prompts=require('../content/prompts.json')
const init=fs.existsSync('src/core.js') ? require('../src/core.js') : null
function open(state) {
  assert.ok(init,'查词和练习模块尚未就绪')
  return init(all,prompts,state)
}
test('原始的十一种问法都能同时看到相关的概括维度',()=>{
  const app=open()
  for(const [q,first] of [
    ['什么时候发生','时间 时序 周期'],['在哪里发生','空间 位置 分布'],
    ['有多少','数量 规模 比例'],['有多厉害','强度 程度'],
    ['多久发生一次','频率 周期'],['东西是怎么分配的','分配方式 分布格局'],
    ['人们喜欢什么','偏好 倾向'],['人们看重什么','价值取向 重视程度'],
    ['人们怎么做事','行为方式 行为模式'],['事物是怎么变化的','趋势 演变 规律'],
    ['各个部分怎样组成整体','结构 构成']
  ]){
    const names=app.search(q).slice(0,6).map(e=>e.term), expected=first.split(' ')
    assert.equal(names[0],expected[0],q)
    for(const name of expected)assert.ok(names.includes(name),q+' '+name)
  }
})
test('所有精确词条、收藏问法和多种口语可以查到',()=>{
  const app=open()
  for(const e of all) assert.equal(app.search(e.term)[0]?.term,e.term)
  for(const [q,terms] of prompts) assert.deepEqual(app.search(q).map(e=>e.term).slice(0,terms.length),terms,q)
  for(const [q,t] of Object.entries({
    '  多久，发生 一次？':'频率','隔多久来一回':'频率','一周有几回':'频率',
    '谁拍板':'权力','用来干嘛':'用途','多久转一圈':'周期','为什么会这样':'原因',
    '更喜欢什么':'偏好','谁来负责':'责任归属','怎么分':'分配方式',
    '我想知道人们看重什么呢':'价值取向','各占多少':'占比','前后两段怎么接':'过渡',
    '看重什么':'价值取向','有多严重':'严重程度','谁能看到':'知情范围',
    '它能干啥':'功能','能用多久':'使用寿命','人们为什么愿意做':'动机'
  })){
    const first=app.search(q).slice(0,4).map(e=>e.term)
    assert.ok(first.includes(t),q+' → '+first+' 没有 '+t)
  }
  assert.deepEqual(app.search('频率和周期').map(e=>e.term).slice(0,2),['频率','周期'])
  assert.equal(app.search(' 时间与节奏 ').length,all.filter(e=>e.group==='时间与节奏').length)
  for (const q of ['','    ','？？','abc999','蓝莓泡芙','xyz怎么xyz']) assert.equal(app.search(q).length,0,q)
})
test('练习优先抽没练过的词，专题范围内不重复，每题的四个选项不变',()=>{
  const s=open(), run=s.start('时间与节奏')
  assert.equal(run.questions.length,5)
  assert.equal(new Set(run.questions.map(q=>q.term)).size,5)
  for(const q of run.questions){
    assert.equal(s.byName.get(q.term).group,'时间与节奏')
    assert.equal(new Set(q.options).size,4)
    assert.ok(q.options.includes(q.term))
    s.answer(run,q.term)
    s.next(run)
  }
  const next=s.start('时间与节奏')
  assert.ok(next.questions.every(q=>!run.questions.some(x=>x.term===q.term)))
  assert.equal(s.start('我的收藏'),null)
})
test('中途退出后能接着作答，连点同一选项只计一次，错题答对后移出',()=>{
  const s=open(),run=s.start('综合练习'), first=run.questions[0]
  assert.equal(s.next(run),false)
  assert.equal(s.answer(run,'不存在的选项'),false)
  assert.equal(s.answer(run,first.options.find(n=>n!==first.term)),true)
  assert.equal(s.answer(run,first.term),false)
  assert.equal(s.state.stats[first.term].count,1)
  const again=open(JSON.parse(JSON.stringify(s.state)))
  assert.deepEqual(again.state.draft,run)
  assert.deepEqual(again.mistakes(),[first.term])
  again.next(again.state.draft)
  assert.equal(again.state.draft.index,1)
  const replay=again.start('错题重练')
  assert.equal(replay.questions.length,1)
  again.answer(replay,first.term)
  again.next(replay)
  assert.equal(again.state.draft,null)
  assert.equal(again.state.stats[first.term].count,2)
  assert.deepEqual(again.mistakes(),[])
})
test('随手练一词不会覆盖综合进度，收藏和最近浏览可读回，旧数据局部失效不影响其他记录',()=>{
  const s=open(),held=s.start('综合练习')
  s.toggle('频率');s.toggle('时间');s.toggle('时间')
  s.visit('频率');s.visit('时间');s.visit('频率')
  const single=s.start('练一词',['周期'])
  s.answer(single,'周期');s.next(single)
  assert.deepEqual(s.state.draft,held)
  const resumed=open({...s.state,history:[...s.state.history,'不存在'],draft:{questions:[{}]}})
  assert.deepEqual(resumed.state.history,['频率','时间'])
  assert.deepEqual(resumed.state.saved,['频率'])
  assert.equal(resumed.state.draft,null)
  assert.equal(resumed.start('我的收藏').questions[0].term,'频率')
  for(const broken of [null,123,'x',{saved:{},stats:{频率:null}}])assert.equal(open(broken).mistakes().length,0)
})
test('所有词条的口语别名均可在前五项中找到目标词',()=>{
  const s=open()
  for(const e of all)for(const q of e.keys)
    assert.ok(s.search(q).slice(0,5).includes(e),q+' → '+e.term)
})
test('普通的生活问句和跨主题说法能指向适当的概括角度',()=>{
  const s=open()
  for(const [phrase,term] of Object.entries({
    '大家满意吗':'满意度','有多远':'距离','跑多快':'速度','谁在做':'主体','由谁做':'主体',
    '与谁有关':'利益相关者','有什么好处':'收益','为什么做这件事':'动机','有什么风险':'风险',
    '用了什么办法':'方法','性格怎么样':'性格','有人参与吗':'参与者','重要不重要':'重要性',
    '发生了什么事':'事件','各自有什么好处和坏处':'利弊','这句话在说什么':'主旨',
    '问了多少人':'样本量','找谁调查':'调查对象','结果准不准':'准确性',
    '做某件事要付出什么':'代价','花得起吗':'可负担性','需要具备什么条件':'条件'
  }))assert.ok(s.search(phrase).slice(0,3).some(e=>e.term===term),phrase+' → '+term)
})
test('明确问法的结果应聚焦主题，过滤只匹配“有什么”等虚词的条目',()=>{
  const app=open()
  for(const [phrase,names] of [
    ['有什么影响',['影响','影响范围','直接影响','间接影响']],
    ['有什么风险',['风险','发生概率','严重程度']],
    ['有哪些不足',['缺点','局限性','劣势']],
    ['他是一个什么样的人',['性格','气质']],
    ['谁受影响',['利益相关者','影响范围']],
    ['从哪里开始',['起点']],['会花多少钱',['成本','预算']]
  ]) {
    const answer=app.search(phrase).map(e=>e.term)
    assert.equal(answer[0],names[0],phrase+' '+answer)
    for(const n of names) assert.ok(answer.slice(0,6).includes(n),phrase+' '+n)
    assert.ok(answer.length<=12,phrase+' '+answer.length)
  }
  assert.ok(!app.search('有什么影响').some(e=>e.term==='用途'))
  assert.ok(!app.search('有哪些不足').some(e=>e.term==='构成'))
  assert.ok(app.search('频率').slice(0,4).some(e=>e.term==='周期'))
})
test('从常见的具体描述联想到概括词',()=>{
  const s=open()
  for(const [q,names] of [
    ['每周两次',['频率']],['一周开两次会',['频率']],['每小时走5公里',['速度']],['他每个月去图书馆三次',['频率']],
    ['志愿队每隔两天来一次',['频率','间隔']],['每次开会两小时',['时长']],
    ['他每天跑步30分钟',['频率','时长']],['东门离车站800米',['距离']],
    ['全班有四十人',['数量']],['三成受访者支持这件事',['占比']],
    ['每月从两次增加到四次',['频率','趋势']],['比去年同期增长了12%',['同比','增长率']],
    ['学生更喜欢在家看书',['偏好']],['起初大家都反对，后来愿意尝试',['态度','演变']],
    ['父母更看重稳定的收入',['价值取向']],['每年深秋，白鹭飞到湖东岸',['时间','位置']],
    ['先登记，再领号，最后办理',['流程','步骤']],['下雨导致比赛取消',['原因','因果关系']],
    ['门票按先来后到分配',['分配方式']],['几个小组分别承担不同的任务',['分工']]
  ]){
    const hits=s.search(q).slice(0,5).map(e=>e.term)
    for(const n of names)assert.ok(hits.includes(n),q+' 中应有 '+n+'，查到 '+hits)
  }
})
test('词条例句能够反查原词，日期、时刻和距离不与无关量词混淆',()=>{
  const s=open()
  for(const e of all) assert.equal(s.search(e.example)[0]?.term,e.term,e.example)
  const find=q=>s.search(q).slice(0,4).map(e=>e.term)
  assert.equal(find('每小时走5公里')[0],'速度')
  assert.ok(find('下午3:30开始').includes('时点'))
  assert.ok(!find('下午3:30开始').includes('比例'))
  assert.ok(find('第一步报名，第二步审核').includes('步骤'))
  assert.ok(find('有一半以上的人赞成').includes('占比'))
  assert.ok(find('甲乙两组人数之比为3:2').includes('比例'))
  assert.ok(find('孩子在楼下跑了8分钟').includes('时长'))
})
test('日常提问能找到具体的概括角度，换说法仍保留关键意思',()=>{
  const s=open()
  for(const [q,term] of Object.entries({
    '哪些人受益':'受益者','有哪几种类型':'类别','两者之间有什么关系':'关系',
    '大概多久':'时长','需要多少时间':'时长','隔多长时间来一次':'频率',
    '一年发生了多少次':'频率','一个季度开几回会':'频率','能管多久':'有效期',
    '好处归谁':'受益者','他们怎么相处':'互动方式','谁有资格参加':'资格',
    '解决了什么问题':'问题','可以从中学到什么':'启示','以后应该怎么办':'对策',
    '为什么这件事值得做':'意义','一共发生几次':'次数','人长什么样':'外貌',
    '文章是怎么组织的':'结构','它由什么构成':'构成','拿哪方面来比':'维度'
  })){
    const names=s.search(q).slice(0,3).map(e=>e.term)
    assert.ok(names.includes(term),q+' → '+names+' 中缺少 '+term)
  }
})
test('时间、数量、比例和日常计量的线索能共存，量词不误读为人数或个数',()=>{
  const s=open()
  for(const [q,terms] of [
    ['班里有50人，其中30人是女生',['数量','占比']],
    ['3个人里有2个人赞成',['占比','数量']],
    ['一天喝3杯水',['数量','频率']],
    ['今天室外20摄氏度',['温度']],
    ['水池深2米',['深度']],
    ['他一周跑三回，每次二十分钟',['频率','时长']],
    ['本月支出比上个月多了30%',['环比','增长率']],
    ['路面比之前宽了两米',['宽度']],
    ['山顶海拔一千八百米',['海拔']]
  ]){
    const names=s.search(q).slice(0,5).map(e=>e.term)
    for(const term of terms)assert.ok(names.includes(term),q+' → '+names+' 中缺少 '+term)
  }
  for(const q of ['花了两个小时','一个月去了两次','一个季度开几回会'])
    assert.ok(!s.search(q).map(e=>e.term).includes('数量'),q)
})
test('扩充后的经济、社会、逻辑、安全与文学维度词均可检索，且兼容旧存档结构',()=>{
  const s=open({saved:['频率','时间'],history:['位置','频率'],stats:{频率:{count:2,wrong:true}},draft:null})
  assert.deepEqual(s.state.saved,['频率','时间'])
  assert.deepEqual(s.state.history,['位置','频率'])
  assert.deepEqual(s.mistakes(),['频率'])
  for(const [q,term] of Object.entries({
    '卖多少钱':'价格','净赚多少钱':'利润','靠什么赚钱':'盈利模式','超过70分贝就报警':'阈值',
    '最低不能低于多少':'下限','安不安全':'安全性','隐藏手机号':'隐私','老顾客介绍':'口碑',
    '大家都在怎么议论':'舆论','归根结底是什么':'本质','客不客观':'客观性','合不合逻辑':'逻辑',
    '文章站位高不高':'立意','借配角托出主角':'衬托','定性还是定量':'定性','健康状况':'健康状况'
  })){
    const hits=s.search(q).slice(0,5).map(e=>e.term)
    assert.ok(hits.includes(term),q+' → '+hits+' 中缺少 '+term)
  }
})
