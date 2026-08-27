const { execFileSync } = require('child_process')

const bin = () => process.env.DOTENVX_SOPS_BIN || 'sops'

function encrypt (src, recipients, filename) {
  const args = [
    'encrypt',
    '--input-type', 'dotenv',
    '--output-type', 'dotenv',
    '--filename-override', filename
  ]
  if (recipients.length > 0) args.push('--age', recipients.join(','))

  return execFileSync(bin(), args, { input: src, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
}

module.exports = { encrypt }
