import type { Compiler } from 'webpack'

declare namespace Dotenv {
  interface DotenvOptions {
    /**
     * The env file to load. `.example` and `.defaults` are appended to this
     * path when `safe` or `defaults` is `true`. `false` loads no env file.
     * @default './.env'
     */
    path?: string | false
    /**
     * Check that every variable in an example file is set. `true` uses
     * `path` + `.example`; a string is the path to the example file.
     * @default false
     */
    safe?: boolean | string
    /**
     * In safe mode, treat empty values (`FOO=`) as set instead of missing.
     * @default false
     */
    allowEmptyValues?: boolean
    /**
     * Also expose the system environment (`process.env`). System variables
     * win over values from the env files.
     * @default false
     */
    systemvars?: boolean
    /**
     * Don't print a warning when a file can't be read.
     * @default false
     */
    silent?: boolean
    /**
     * Expand `$NAME` and `${NAME}` references in values.
     * @default false
     */
    expand?: boolean
    /**
     * Fill in missing values from a defaults file. `true` uses `path` +
     * `.defaults`; a string is the path to the defaults file.
     * @default false
     */
    defaults?: boolean | string
    /**
     * `true` never replaces remaining `process.env` references with
     * `"MISSING_ENV_VAR"`, `false` always does. Unset, it depends on the
     * webpack target.
     */
    ignoreStub?: boolean
    /**
     * What variables are referenced through in your code.
     * @default 'process.env.'
     */
    prefix?: string
  }
}

declare class Dotenv {
  constructor (config?: Dotenv.DotenvOptions)
  apply (compiler: Compiler): void
}

export = Dotenv
