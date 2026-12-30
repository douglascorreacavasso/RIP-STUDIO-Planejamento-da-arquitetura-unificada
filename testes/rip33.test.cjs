const assert = require('node:assert/strict')
const base = '../src/interface/rip3d/'
global.window = global
global.PlayerWorld3D = require(base + 'world3d_core')
global.PlayerSolidContact = require(base + 'solid_contact')
global.PlayerNPCNavigation = require(base + 'npc_navigation')
require(base + 'course')
const {levels, langs, format, simulate} = RipCourse
assert.deepEqual(levels.map(a => a.length), [8, 7, 8, 10])
assert.equal(langs.length, 5)
let tested = 0
levels.forEach((group, m) => group.forEach((a, k) => {
  langs.forEach((language, l) => {
    const label = [a[0], language].join(' / ')
    assert.ok(simulate(m,k,l,format(a[3],l)).pass, label)
    assert.ok(!simulate(m,k,l,format(a[2],l)).pass, label)
    tested++
  })
}))
const engine = require('../src/core/learning-graph')()
const graph = engine.restore(require('../experiencias/rip33/aprendizado.json'))
assert.equal(graph.events.length, 33)
assert.equal(engine.summary(graph).types.aula, 33)
console.log(tested, 'soluções e exemplos iniciais verificados', engine.summary(graph))
