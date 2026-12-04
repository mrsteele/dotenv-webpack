import Dotenv = require('dotenv-webpack')
import type { Configuration } from 'webpack'

const options: Dotenv.DotenvOptions = { path: false, defaults: true, safe: './.env.example' }

export const config: Configuration = {
  plugins: [new Dotenv(), new Dotenv(options)]
}

// @ts-expect-error path must be a string or false
export const bad = new Dotenv({ path: true })
