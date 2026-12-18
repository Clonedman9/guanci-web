const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')

const read = name => fs.existsSync('content/'+name+'.json') ?
  JSON.parse(fs.readFileSync('content/'+name+'.json', 'utf8')) : []
const entries = ['phenomena','people','process','expression'].flatMap(read)
const terms = new Set(entries.map(e => e.term))
test('每个主题都能开始一轮练习，主词没有重复', () => {
  const groups = new Set(entries.map(e => e.group))
  assert.equal(groups.size, 32)
  for (const g of groups) assert.ok(entries.filter(e=>e.group===g).length >= 5, g)
  assert.equal(terms.size, entries.length)
})
test('从原始问法到其他领域的核心词都能读到完整词条', () => {
  for(const term of '时间 时序 周期 空间 位置 分布 数量 规模 比例 强度 程度 频率 分配方式 分布格局 偏好 倾向 价值取向 重视程度 行为方式 行为模式 趋势 演变 规律 结构 构成 原因 目标 需求 论据 代表性 适用范围 功能 受众 语体 分类依据'.split(' ')) assert.ok(terms.has(term), term)
})
test('每个词都有可检索的问法、例句、提炼和辨析，每道题拥有四个不同选项', () => {
  assert.ok(entries.length)
  const questions = new Set()
  for (const e of entries) {
    for (const field of ['term','group','ask','meaning','example','summary','near','contrast','quiz'])
      assert.ok(e[field] && e[field].trim() === e[field] && !/[<>\uFFFD]/.test(e[field]), e.term+' '+field)
    assert.ok(new Set(e.keys).size >= 3 && e.keys.every(k=>k.trim()), e.term)
    assert.notEqual(e.near, e.term)
    assert.notEqual(e.example, e.summary)
    assert.notEqual(e.example, e.quiz)
    assert.ok(!questions.has(e.quiz), e.term)
    questions.add(e.quiz)
    assert.equal(e.options.length, 3, e.term)
    assert.equal(new Set([e.term,...e.options]).size, 4, e.term)
    assert.ok(e.options.every(k=>terms.has(k)),e.term+' 的选项未收录')
    assert.ok(!e.quiz.includes(e.term),e.term+' 题干泄漏答案')
  }
})
test('问法与多角度例句只能链接到真实词条', () => {
  const prompts=read('prompts'), scenes=read('scenes')
  assert.ok(prompts.length>=24 && scenes.length>=4)
  for(const [ask, refs] of prompts) {
    assert.ok(ask && refs.length>1)
    for (const name of refs) assert.ok(terms.has(name),name)
  }
  for(const item of scenes) {
    assert.ok(item.text && item.angles.length>=3)
    for (const [ask, name, summary] of item.angles) assert.ok(ask && terms.has(name) && summary,name)
  }
})
test('有可核对的资料题名、原文链接和采用范围', () => {
  const sources = read('sources')
  assert.ok(sources.length>=10)
  assert.equal(new Set(sources.map(s=>s.url)).size, sources.length)
  for (const s of sources) assert.ok(s.title && s.note && /^https?:$/.test(new URL(s.url).protocol))
})
test('每个辨析词都能打开学习，每个概括句都用到了主词',()=>{
  const missing=[]
  for(const e of entries){
    if(!terms.has(e.near))missing.push(e.term+' → '+e.near)
    assert.ok(e.summary.includes(e.term),e.summary)
  }
  assert.deepEqual(missing,[])
})
test('按领域浏览时，生活计量、人物经历、问题分析、叙事描写都有专题可练',()=>{
  const choices=[
    ['phenomena','测量与感官','长度 重量 温度'],
    ['people','身份与经历','身份 职业 外貌'],
    ['process','问题与改进','问题 对策 启示'],
    ['expression','叙事与描写','线索 情节 照应']
  ]
  for(const [domain,topic,names] of choices) {
    const words=read(domain).filter(e=>e.group===topic).map(e=>e.term)
    for(const name of names.split(' ')) assert.ok(words.includes(name),topic+' 缺少 '+name)
  }
})
test('新增人物背景、问题跟进和文本描写角度有独立词条与参考资料',()=>{
  const expected=[
    ['people','身份与经历','受教育程度 婚姻状况 迁移经历 住房状况 居住方式 家庭结构'],
    ['process','问题与改进','关键问题 短板 整改 整改进展 问题排查'],
    ['expression','叙事与描写','人物描写 外貌描写 动作描写 神态描写 心理描写 环境描写 景物描写 细节描写 正面描写 侧面描写']
  ]
  for(const [file,group,terms] of expected){
    const words=read(file).filter(e=>e.group===group).map(e=>e.term)
    assert.ok(words.length>=12,group+' 词条偏少')
    for(const term of terms.split(' '))assert.ok(words.includes(term),group+' 缺少 '+term)
  }
  const titles=read('sources').map(s=>s.title).join('\n')
  for(const source of ['第七次全国人口普查方案','写人作文','经验启示'])assert.ok(titles.includes(source),source)
})
