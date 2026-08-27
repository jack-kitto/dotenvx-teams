const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const { derive, scan } = require('@dotenvx/primitives')

function encryptedKeysFile (filepath) {
  return filepath.endsWith('.sops') ? filepath : `${filepath}.sops`
}

function filepaths (options = {}) {
  const explicit = options.envKeysFile || options.fk
  if (explicit) {
    return (Array.isArray(explicit) ? explicit : [explicit]).map(encryptedKeysFile)
  }

  const envFiles = (options.envs || [])
    .filter(env => env.type === 'envFile')
    .flatMap(env => {
      const filepath = path.resolve(env.value)
      return [`${filepath}.keys.sops`, path.join(path.dirname(filepath), '.env.keys.sops')]
    })

  return envFiles.length > 0 ? [...new Set(envFiles)] : [path.resolve('.env.keys.sops')]
}

function decrypt (filepath) {
  return execFileSync(process.env.DOTENVX_SOPS_BIN || 'sops', [
    'decrypt',
    '--input-type', 'dotenv',
    '--output-type', 'dotenv',
    filepath
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

function keyring (src) {
  const ring = {}
  const { parsed } = scan(src)

  for (const [name, values] of Object.entries(parsed)) {
    if (!name.startsWith('DOTENV_PRIVATE_KEY')) continue

    for (const value of values) {
      for (const privateKey of value.split(',')) {
        ring[derive(privateKey)] = privateKey
      }
    }
  }

  return ring
}

function sopsProvider (options = {}) {
  const candidates = filepaths(options)

  return function provider (publicKey) {
    for (const filepath of candidates) {
      if (!fs.existsSync(filepath)) continue

      const ring = keyring(decrypt(filepath))
      if (ring[publicKey]) return { [publicKey]: ring[publicKey] }
    }

    return {}
  }
}

sopsProvider.available = function available (options = {}) {
  return filepaths(options).some(filepath => fs.existsSync(filepath))
}

module.exports = sopsProvider
