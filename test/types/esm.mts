import Dotenv from 'dotenv-webpack'
import type { Configuration } from 'webpack'

export const config: Configuration = {
  plugins: [
    new Dotenv({
      path: './some.other.env',
      safe: true,
      allowEmptyValues: true,
      systemvars: true,
      silent: true,
      expand: true,
      defaults: false,
      ignoreStub: true,
      prefix: 'import.meta.env.'
    })
  ]
}

// @ts-expect-error unknown option
export const bad = new Dotenv({ notAnOption: true })
