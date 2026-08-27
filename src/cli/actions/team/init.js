const fsx = require('../../../lib/helpers/fsx')
const sops = require('../../../lib/helpers/sops')
const encryptTransform = require('../../../lib/transforms/encrypt')
const catchAndLog = require('../../../lib/helpers/catchAndLog')
const { logger } = require('../../../shared/logger')

async function init () {
  const options = this.opts()
  const recipients = options.recipient || []
  const selectedEnv = (this.envs || []).find(env => env.type === 'envFile')
  const fk = options.envKeysFile || `${selectedEnv ? selectedEnv.value : '.env'}.keys`
  const encryptedFilepath = `${fk}.sops`

  try {
    const result = await encryptTransform({
      envs: this.envs || [],
      fk,
      noArmor: true,
      noCreate: options.create === false
    })

    if (!result.keysSrc) {
      throw new Error(`[MISSING_PRIVATE_KEY] no private key found in ${fk}`)
    }

    const encryptedKeys = sops.encrypt(result.keysSrc, recipients, fk)
    await fsx.writeFileX(encryptedFilepath, encryptedKeys)

    for (const env of result.processedEnvs) {
      if (env.error) throw env.error
      if (env.changed) await fsx.writeFileX(env.filepath, env.envSrc)
    }

    logger.success(`◈ team encryption ready (${encryptedFilepath})`)
    if (await fsx.exists(fk)) {
      logger.warn(`plaintext ${fk} still exists; remove it after verifying every recipient can decrypt`)
    }
  } catch (error) {
    catchAndLog(error)
    process.exitCode = 1
  }
}

module.exports = init
