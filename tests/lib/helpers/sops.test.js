const t = require('tap')
const sinon = require('sinon')
const proxyquire = require('proxyquire')

t.test('uses .sops.yaml unless recipients are explicitly provided', ct => {
  const execFileSync = sinon.stub().returns('encrypted')
  const sops = proxyquire('../../../src/lib/helpers/sops', {
    child_process: { execFileSync }
  })

  sops.encrypt('secret', [], '.env.production.keys')
  ct.notOk(execFileSync.firstCall.args[1].includes('--age'))

  sops.encrypt('secret', ['age1alice', 'age1bob'], '.env.production.keys')
  ct.same(execFileSync.secondCall.args[1].slice(-2), ['--age', 'age1alice,age1bob'])
  ct.end()
})
