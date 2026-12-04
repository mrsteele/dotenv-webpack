'use strict'

const { readFileSync } = require('node:fs')
const { parse } = require('dotenv-defaults')

const DEFAULT_PATH = './.env'
const DEFAULT_PREFIX = 'process.env.'

// `$NAME` or `${NAME}`, optionally escaped with a leading backslash (`\$NAME`).
const VARIABLE = /(\\)?\$(?:\{(\w+)\}|(\w+))/g

/**
 * Expands `$NAME` and `${NAME}` references in a value. Unknown names expand
 * to an empty string, `\$NAME` is kept as a literal `$NAME`, and a reference
 * back to a variable that is already being expanded (`A=$B`, `B=$A`) expands
 * to an empty string instead of recursing forever.
 * @param {string} value - The value to expand.
 * @param {Record<string, string | undefined>} vars - The variables to read from.
 * @param {Set<string>} [seen] - The names being expanded, to detect cycles.
 * @returns {string}
 */
const interpolate = (value, vars, seen = new Set()) =>
  value.replace(VARIABLE, (match, escaped, braced, bare) => {
    if (escaped) {
      return match.slice(1)
    }

    const key = braced ?? bare
    const next = Object.hasOwn(vars, key) ? vars[key] : undefined
    if (next == null || seen.has(key)) {
      return ''
    }

    return interpolate(next, vars, new Set(seen).add(key))
  })

const isMainThreadElectron = (target) =>
  target.startsWith('electron') && target.endsWith('main')

class Dotenv {
  /**
   * The dotenv-webpack plugin.
   * @param {import('../types').DotenvOptions} [config] - The options.
   */
  constructor (config = {}) {
    this.config = {
      ...config,
      path: config.path ?? DEFAULT_PATH,
      prefix: config.prefix ?? DEFAULT_PREFIX
    }
  }

  /**
   * @param {import('webpack').Compiler} compiler
   */
  apply (compiler) {
    const { DefinePlugin } = compiler.webpack
    const data = this.formatData({
      variables: this.gatherVariables(),
      target: compiler.options.target ?? 'web'
    })

    new DefinePlugin(data).apply(compiler)
  }

  gatherVariables () {
    const { safe, allowEmptyValues, systemvars } = this.config
    const { env, blueprint } = this.getEnvs()

    // System variables win over anything read from a file.
    const vars = systemvars ? { ...env, ...process.env } : { ...env }

    if (safe) {
      for (const key of Object.keys(blueprint)) {
        const value = Object.hasOwn(vars, key) ? vars[key] : undefined
        if (value == null || (!allowEmptyValues && value === '')) {
          throw new Error(`Missing environment variable: ${key}`)
        }
      }
    }

    return vars
  }

  getEnvs () {
    const { safe } = this.config
    const env = parse(this.loadFile(this.config.path), this.getDefaults())

    if (!safe) {
      return { env, blueprint: env }
    }

    const file = safe === true ? `${this.basePath()}.example` : safe
    return { env, blueprint: parse(this.loadFile(file)) }
  }

  getDefaults () {
    const { defaults } = this.config

    if (!defaults) {
      return ''
    }

    return this.loadFile(defaults === true ? `${this.basePath()}.defaults` : defaults)
  }

  /**
   * The path that `.example` and `.defaults` are appended to. With
   * `path: false` no env file is read, but `./.env.example` and
   * `./.env.defaults` can still be.
   * @returns {string}
   */
  basePath () {
    return this.config.path || DEFAULT_PATH
  }

  formatData ({ variables = {}, target }) {
    const { expand, prefix } = this.config
    const formatted = {}

    for (const [key, value] of Object.entries(variables)) {
      const expanded = expand && typeof value === 'string'
        ? interpolate(value, variables, new Set([key]))
        : value

      formatted[`${prefix}${key}`] = JSON.stringify(expanded)
    }

    // We have to stub any remaining `process.env`s due to Webpack 5 not polyfilling it anymore
    // https://github.com/mrsteele/dotenv-webpack/issues/240#issuecomment-710231534
    // However, if someone targets Node or Electron `process.env` still exists, and should therefore be kept
    // https://webpack.js.org/configuration/target
    if (this.shouldStub({ target })) {
      // Results in `"MISSING_ENV_VAR".NAME` which is valid JS
      formatted['process.env'] = '"MISSING_ENV_VAR"'
    }

    return formatted
  }

  shouldStub ({ target }) {
    const { prefix, ignoreStub } = this.config

    // Only stub `process.env` itself, and never when told not to.
    if (prefix !== DEFAULT_PREFIX || ignoreStub === true) {
      return false
    }

    if (ignoreStub === false) {
      return true
    }

    // `target: false` (or anything that isn't a target name) gives us nothing
    // to go on, so treat it like the browser and stub.
    const targets = [target].flat().filter((t) => typeof t === 'string')

    return targets.every((t) => !t.includes('node') && !isMainThreadElectron(t))
  }

  /**
   * Reads a file, warning (unless silent) and returning an empty string if
   * it can't be read. `false` skips the file without a warning.
   * @param {string | false} file - The file to load.
   * @returns {string}
   */
  loadFile (file) {
    if (file === false) {
      return ''
    }

    try {
      return readFileSync(file, 'utf8')
    } catch {
      this.warn(`Failed to load ${file}.`)
      return ''
    }
  }

  /**
   * Prints a warning unless the `silent` option is set.
   * @param {string} msg - The message.
   */
  warn (msg) {
    if (!this.config.silent) {
      console.warn(msg)
    }
  }
}

module.exports = Dotenv
