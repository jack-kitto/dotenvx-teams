const t = require('tap')
const sinon = require('sinon')
const proxyquire = require('proxyquire')

t.test('decrypts a SOPS key file only for its matching public key', ct => {
  const execFileSync = sinon.stub().returns('DOTENV_PRIVATE_KEY=private-key\n')
  const providerFactory = proxyquire('../../../src/lib/providers/sops', {
    fs: { existsSync: sinon.stub().returns(true) },
    child_process: { execFileSync },
    '@dotenvx/primitives': {
      derive: sinon.stub().withArgs('private-key').returns('public-key'),
      scan: sinon.stub().returns({ parsed: { DOTENV_PRIVATE_KEY: ['private-key'] } })
    }
  })

  const provider = providerFactory({ envs: [{ type: 'envFile', value: '.env.production' }] })

  ct.same(provider('public-key'), { 'public-key': 'private-key' })
  ct.same(provider('other-key'), {})
  ct.match(execFileSync.firstCall.args[1].at(-1), /\.env\.production\.keys\.sops$/)
  ct.end()
})
