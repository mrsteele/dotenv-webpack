import neostandard, { resolveIgnoresFromGitignore } from 'neostandard'

export default [
  { ignores: ['test/output/'] },
  ...neostandard({
    ts: true,
    ignores: resolveIgnoresFromGitignore()
  })
]
