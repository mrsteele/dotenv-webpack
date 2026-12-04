# Migration guide

## v10

### Requirements

- **Node.js 20 or later.** v9 supported Node 18.18.
- **webpack 5.** webpack 4 can't run on Node 20 without legacy OpenSSL flags,
  so support for it is gone.

### Breaking changes

**dotenv-defaults 7 (dotenv 18).** Env files are now read with dotenv 18, which
supports inline comments (`FOO=bar # comment`) and multiline values. If you
relied on parsing behaviour specific to older dotenv versions, check
[dotenv's changelog](https://github.com/motdotla/dotenv/blob/master/CHANGELOG.md).

**`path: false` loads no env file, quietly.** In v9 it tried to read a file
named `false` and printed a warning. With `safe: true` or `defaults: true`,
`./.env.example` and `./.env.defaults` are still read.

**Expansion handles escapes per reference.** With `expand: true`, a value like
`$HOST \$LITERAL` now expands to `example.com $LITERAL`. In v9, one escaped
`\$` anywhere in a value turned off expansion for the whole value.

**Circular references expand to an empty string.** `A=$B` and `B=$A` (or
`A=$A`) used to overflow the stack and crash the build.

**Package layout.** The package now has an `exports` map. Import
`dotenv-webpack`, not paths inside the package such as
`dotenv-webpack/src/index.js`. The `browser` field is gone: this is a webpack
plugin and only runs in Node.

### Other fixes

- Passing `path: undefined` or `prefix: undefined` now uses the defaults
  instead of failing.
- `target: false` no longer crashes the plugin; `process.env` is stubbed as it
  is for browser targets.
- The option types are exported: `Dotenv.DotenvOptions`.
