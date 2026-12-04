'use strict'

const { describe, test, beforeEach, afterEach, mock } = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { readFileSync, rmSync } = require('node:fs')
const webpack = require('webpack')

const Dotenv = require('..')

const env = (name) => path.resolve(__dirname, 'envs', name)

const envEmpty = env('.empty')
const envEmptyExample = env('.empty.example')
const envSimple = env('.simple')
const envSimpleExample = env('.simple.example')
const envOneEmpty = env('.oneempty')
const envOneEmptyExample = env('.oneempty.example')
const envMissingOne = env('.missingone')
const envMissingOneExample = env('.missingone.example')
const envSystemvars = env('.systemvars')
const envSystemvarsExample = env('.systemvars.example')
const envExpanded = env('.expanded')
const envExpandedEdge = env('.expanded-edge')
const envDefaults = env('.defaults')

const emptyResult = {}
const defaultEnvResult = { TEST: 'hi' }
const simpleResult = { TEST: 'testing' }
const defaultsResult = { TEST: 'hi', TEST2: 'hidefault' }
const defaultsResult2 = { TEST: 'hi', TEST2: 'youcanseethis' }
const oneEmptyResult = { TEST: '', TEST2: 'Hello' }
const missingOneResult = { TEST2: 'Hello' }

const altDefaultEnvResult = { TEST_ALT: 'hi' }
const altSimpleResult = { TEST_ALT: 'testing' }
const altDefaultsResult = { TEST_ALT: 'hi', TEST2_ALT: 'hidefault' }
const altDefaultsResult2 = { TEST_ALT: 'hi', TEST2_ALT: 'youcanseethis' }
const altOneEmptyResult = { TEST_ALT: '', TEST2_ALT: 'Hello' }

let warn
let build = 0

beforeEach(() => {
  warn = mock.method(console, 'warn', () => {})
})

afterEach(() => {
  mock.restoreAll()
})

/**
 * Runs webpack with the plugin and resolves with the bundle's source, or
 * rejects with the error webpack reported.
 */
const compile = (plugin, target = 'web') => {
  const outputPath = path.resolve(__dirname, 'output', String(build++))
  rmSync(outputPath, { recursive: true, force: true })

  const config = {
    mode: 'development',
    devtool: false,
    target,
    entry: path.resolve(__dirname, 'fixtures/index'),
    output: { path: outputPath, chunkFormat: 'commonjs' },
    plugins: [plugin]
  }

  return new Promise((resolve, reject) => {
    webpack(config, (err, stats) => {
      if (err) {
        return reject(err)
      }

      assert.deepEqual(stats.compilation.errors, [])
      resolve(readFileSync(path.resolve(outputPath, 'main.js'), 'utf8'))
    })
  })
}

const expectReplacements = async (plugin, expected) => {
  const result = await compile(plugin)

  for (const [key, value] of Object.entries(expected)) {
    assert.ok(
      result.includes(`const ${key} = ${JSON.stringify(value)}`),
      `expected ${key} to be ${JSON.stringify(value)}`
    )
  }

  return result
}

const expectMissing = (plugin, name) =>
  assert.rejects(compile(plugin), { message: `Missing environment variable: ${name}` })

describe('Dotenv', () => {
  test('is a class', () => {
    assert.equal(typeof Dotenv, 'function')
    assert.equal(new Dotenv().constructor.name, 'Dotenv')
  })

  describe('Defaults', () => {
    test('includes variables from the .env file', async () => {
      await expectReplacements(new Dotenv(), defaultEnvResult)
    })

    test('treats undefined options like unset ones', async () => {
      await expectReplacements(new Dotenv({ path: undefined, prefix: undefined }), defaultEnvResult)
    })

    test('does not expand variables', async () => {
      /* eslint-disable no-template-curly-in-string */
      await expectReplacements(new Dotenv({ path: envExpanded }), {
        NODE_ENV: 'test',
        BASIC: 'basic',
        BASIC_EXPAND: '$BASIC',
        MACHINE: 'machine_env',
        MACHINE_EXPAND: '$MACHINE',
        UNDEFINED_EXPAND: '$UNDEFINED_ENV_KEY',
        ESCAPED_EXPAND: '\\$ESCAPED',
        MONGOLAB_DATABASE: 'heroku_db',
        MONGOLAB_USER: 'username',
        MONGOLAB_PASSWORD: 'password',
        MONGOLAB_DOMAIN: 'abcd1234.mongolab.com',
        MONGOLAB_PORT: '12345',
        MONGOLAB_URI: 'mongodb://${MONGOLAB_USER}:${MONGOLAB_PASSWORD}@${MONGOLAB_DOMAIN}:${MONGOLAB_PORT}/${MONGOLAB_DATABASE}',
        MONGOLAB_USER_RECURSIVELY: '${MONGOLAB_USER}:${MONGOLAB_PASSWORD}',
        MONGOLAB_URI_RECURSIVELY: 'mongodb://${MONGOLAB_USER_RECURSIVELY}@${MONGOLAB_DOMAIN}:${MONGOLAB_PORT}/${MONGOLAB_DATABASE}',
        WITHOUT_CURLY_BRACES_URI: 'mongodb://$MONGOLAB_USER:$MONGOLAB_PASSWORD@$MONGOLAB_DOMAIN:$MONGOLAB_PORT/$MONGOLAB_DATABASE',
        WITHOUT_CURLY_BRACES_USER_RECURSIVELY: '$MONGOLAB_USER:$MONGOLAB_PASSWORD',
        WITHOUT_CURLY_BRACES_URI_RECURSIVELY: 'mongodb://$MONGOLAB_USER_RECURSIVELY@$MONGOLAB_DOMAIN:$MONGOLAB_PORT/$MONGOLAB_DATABASE'
      })
      /* eslint-enable no-template-curly-in-string */
    })
  })

  describe('Expand', () => {
    test('expands variables', async () => {
      await expectReplacements(new Dotenv({ path: envExpanded, expand: true }), {
        NODE_ENV: 'test',
        BASIC: 'basic',
        BASIC_EXPAND: 'basic',
        MACHINE: 'machine_env',
        MACHINE_EXPAND: 'machine_env',
        UNDEFINED_EXPAND: '',
        ESCAPED_EXPAND: '$ESCAPED',
        MONGOLAB_DATABASE: 'heroku_db',
        MONGOLAB_USER: 'username',
        MONGOLAB_PASSWORD: 'password',
        MONGOLAB_DOMAIN: 'abcd1234.mongolab.com',
        MONGOLAB_PORT: '12345',
        MONGOLAB_URI: 'mongodb://username:password@abcd1234.mongolab.com:12345/heroku_db',
        MONGOLAB_USER_RECURSIVELY: 'username:password',
        MONGOLAB_URI_RECURSIVELY: 'mongodb://username:password@abcd1234.mongolab.com:12345/heroku_db',
        WITHOUT_CURLY_BRACES_URI: 'mongodb://username:password@abcd1234.mongolab.com:12345/heroku_db',
        WITHOUT_CURLY_BRACES_USER_RECURSIVELY: 'username:password',
        WITHOUT_CURLY_BRACES_URI_RECURSIVELY: 'mongodb://username:password@abcd1234.mongolab.com:12345/heroku_db'
      })
    })

    test('expands around escaped references', async () => {
      await expectReplacements(new Dotenv({ path: envExpandedEdge, expand: true }), {
        ESCAPED_MIDDLE: 'basic $LITERAL basic',
        SPECIAL_EXPAND: '$&'
      })
    })

    test('stops at circular references instead of overflowing the stack', async () => {
      await expectReplacements(new Dotenv({ path: envExpandedEdge, expand: true }), {
        CIRCULAR_A: 'a-b-',
        CIRCULAR_B: 'b-a-',
        SELF: 'self:'
      })
    })
  })

  describe('Simple configuration', () => {
    test('loads variables from the given file', async () => {
      await expectReplacements(new Dotenv({ path: envSimple }), simpleResult)
    })

    test('loads nothing, without a warning, when path is false', async () => {
      const result = await expectReplacements(new Dotenv({ path: false }), emptyResult)
      assert.match(result, /const TEST = "MISSING_ENV_VAR"\.TEST/)
      assert.equal(warn.mock.callCount(), 0)
    })

    test('recognizes safe mode', async () => {
      await expectReplacements(new Dotenv({ safe: true }), defaultEnvResult)
    })

    test('fails when safe mode is not satisfied', async () => {
      await expectMissing(new Dotenv({ path: envMissingOne, safe: true }), 'TEST')
    })
  })

  describe('Safe configuration', () => {
    test('loads when every variable is defined', async () => {
      await expectReplacements(new Dotenv({ path: envEmpty, safe: envEmptyExample }), emptyResult)
      await expectReplacements(new Dotenv({ path: envSimple, safe: envSimpleExample }), simpleResult)
    })

    test('fails when the env does not match the example', async () => {
      await expectMissing(new Dotenv({ path: envEmpty, safe: envSimpleExample }), 'TEST')
    })

    test('fails when the env file is missing', async () => {
      await expectMissing(new Dotenv({ path: env('.does.not.exist'), safe: envSimpleExample }), 'TEST')
    })

    test('uses ./.env.example when path is false', async () => {
      await expectMissing(new Dotenv({ path: false, safe: true }), 'TEST')
    })
  })

  describe('Defaults configuration', () => {
    test('loads .env.defaults when true', async () => {
      await expectReplacements(new Dotenv({ defaults: true }), defaultsResult)
    })

    test('loads the given defaults file', async () => {
      await expectReplacements(new Dotenv({ defaults: envDefaults }), defaultsResult2)
    })

    test('loads defaults when the env file is missing', async () => {
      await expectReplacements(
        new Dotenv({ path: env('.does.not.exist'), defaults: envDefaults, silent: true }),
        { TEST: 'nope', TEST2: 'youcanseethis' }
      )
    })

    test('loads only ./.env.defaults when path is false', async () => {
      await expectReplacements(new Dotenv({ path: false, defaults: true }), { TEST: 'nope', TEST2: 'hidefault' })
    })

    test('warns when the defaults file cannot be loaded', async () => {
      const missing = '.does.not.exist'
      await expectReplacements(new Dotenv({ defaults: missing }), defaultEnvResult)

      assert.deepEqual(warn.mock.calls.map((call) => call.arguments), [[`Failed to load ${missing}.`]])
    })
  })

  describe('System variables', () => {
    const originalPath = process.env.PATH

    beforeEach(() => {
      process.env.PATH = '/usr/local/bin:/usr/local/sbin:'
    })

    afterEach(() => {
      process.env.PATH = originalPath
      delete process.env.TEST
    })

    test('includes system variables', async () => {
      await expectReplacements(
        new Dotenv({ path: envSimple, systemvars: true }),
        { TEST: 'testing', PATH: '/usr/local/bin:/usr/local/sbin:' }
      )
    })

    test('lets a system variable satisfy safe mode', async () => {
      await expectReplacements(
        new Dotenv({ safe: envSystemvarsExample, systemvars: true }),
        { TEST: 'hi', PATH: '/usr/local/bin:/usr/local/sbin:' }
      )
    })

    test('does not let file variables override system variables', async () => {
      const result = await compile(new Dotenv({ path: envSystemvars, systemvars: true }))

      assert.match(result, /const TEST = "MISSING_ENV_VAR"\.TEST/)
      assert.match(result, /const PATH = "\/usr\/local\/bin:\/usr\/local\/sbin:"/)
    })

    test('gives system variables the highest priority', async () => {
      process.env.TEST = 'production'

      await expectReplacements(
        new Dotenv({ safe: true, systemvars: true, defaults: true }),
        { TEST: 'production', TEST2: 'hidefault' }
      )
    })
  })

  describe('Empty variables', () => {
    test('loads (not safe)', async () => {
      await expectReplacements(new Dotenv({ path: envOneEmpty }), oneEmptyResult)
    })

    test('fails in safe mode', async () => {
      await expectMissing(new Dotenv({ path: envOneEmpty, safe: envOneEmptyExample }), 'TEST')
    })

    test('passes in safe mode with allowEmptyValues', async () => {
      await expectReplacements(
        new Dotenv({ path: envOneEmpty, safe: envOneEmptyExample, allowEmptyValues: true }),
        oneEmptyResult
      )
    })
  })

  describe('Missing a variable', () => {
    test('loads (not safe)', async () => {
      await expectReplacements(new Dotenv({ path: envMissingOne }), missingOneResult)
    })

    test('fails in safe mode, even with allowEmptyValues', async () => {
      await expectMissing(new Dotenv({ path: envMissingOne, safe: envMissingOneExample }), 'TEST')
      await expectMissing(
        new Dotenv({ path: envMissingOne, safe: envMissingOneExample, allowEmptyValues: true }),
        'TEST'
      )
    })
  })

  describe('Silent mode', () => {
    test('warns about a missing file by default', async () => {
      await compile(new Dotenv({ path: env('.does.not.exist') }))
      assert.equal(warn.mock.callCount(), 1)
    })

    test('does not warn when silent', async () => {
      await compile(new Dotenv({ path: env('.does.not.exist'), silent: true }))
      assert.equal(warn.mock.callCount(), 0)
    })
  })

  describe('process.env stubbing', () => {
    const expectToBeStubbed = (result) => {
      assert.match(result, /const TEST = "testing"/)
      assert.match(result, /const TEST2 = "MISSING_ENV_VAR"\.TEST2/)
      assert.match(result, /const NODE_ENV = "development"/)
      assert.match(result, /const MONGOLAB_USER = "MISSING_ENV_VAR"\.MONGOLAB_USER/)
    }

    const expectNotToBeStubbed = (result) => {
      assert.match(result, /const TEST = "testing"/)
      assert.match(result, /const TEST2 = process\.env\.TEST2/)
      assert.match(result, /const NODE_ENV = "development"/)
      assert.match(result, /const MONGOLAB_USER = process\.env\.MONGOLAB_USER/)
    }

    const cases = [
      ['web', true],
      [['web'], true],
      ['es5', true],
      ['es2020', true],
      [['es2020', 'web'], true],
      ['electron-renderer', true],
      ['electron9-renderer', true],
      ['electron-preload', true],
      ['node', false],
      [['node'], false],
      ['node14', false],
      ['electron-main', false],
      ['electron9-main', false],
      [['es2020', 'node'], false]
    ]

    for (const [target, shouldStub] of cases) {
      test(`${JSON.stringify(target)} is ${shouldStub ? '' : 'not '}stubbed`, async () => {
        const result = await compile(new Dotenv({ path: envSimple }), target)
        if (shouldStub) {
          expectToBeStubbed(result)
        } else {
          expectNotToBeStubbed(result)
        }
      })
    }

    test('stubs when target is false', () => {
      assert.equal(new Dotenv().shouldStub({ target: false }), true)
    })

    describe('ignoreStub override', () => {
      test('never stubs when true', async () => {
        const plugin = new Dotenv({ ignoreStub: true, path: envSimple })
        expectNotToBeStubbed(await compile(plugin, 'web'))
        expectNotToBeStubbed(await compile(plugin, 'node'))
      })

      test('always stubs when false', async () => {
        const plugin = new Dotenv({ ignoreStub: false, path: envSimple })
        expectToBeStubbed(await compile(plugin, 'web'))
        expectToBeStubbed(await compile(plugin, 'node'))
      })
    })
  })

  describe('Alternative prefix', () => {
    const prefix = 'META_ENV_'

    test('includes variables from .env', async () => {
      await expectReplacements(new Dotenv({ prefix }), altDefaultEnvResult)
    })

    test('includes variables from the given file', async () => {
      await expectReplacements(new Dotenv({ path: envSimple, prefix }), altSimpleResult)
    })

    test('includes .env.defaults, with .env winning', async () => {
      await expectReplacements(new Dotenv({ defaults: true, prefix }), altDefaultsResult)
    })

    test('includes the given defaults file, with .env winning', async () => {
      await expectReplacements(new Dotenv({ defaults: envDefaults, prefix }), altDefaultsResult2)
    })

    test('includes empty values', async () => {
      await expectReplacements(new Dotenv({ path: envOneEmpty, prefix }), altOneEmptyResult)
    })

    test('does not stub process.env', async () => {
      const result = await compile(new Dotenv({ prefix, path: envSimple }))

      for (const expectation of [
        'const TEST_ALT = "testing"',
        'const TEST2_ALT = META_ENV_TEST2',
        // webpack itself replaces NODE_ENV with the configured mode.
        // @see https://webpack.js.org/configuration/mode/
        'const NODE_ENV = "development"',
        'const BASIC = process.env.BASIC',
        'const MONGOLAB_USER = process.env.MONGOLAB_USER',
        'const MONGOLAB_PORT = process.env.MONGOLAB_PORT'
      ]) {
        assert.ok(result.includes(expectation), `expected ${expectation}`)
      }
    })
  })
})
