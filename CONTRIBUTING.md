# Contribute

Pull requests are accepted.

## Acceptance Criteria

Pull requests will be **considered** if they pass the following criteria:

1. `npm run lint`, `npm run typecheck` and `npm test` pass.
1. New behavior and bug fixes come with tests (`npm run coverage` shows coverage).
1. Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (see **Commit Format** below).

If all of the above is passed, your request will be considered. Please allow
for a few days for follow-up to your request. Any issues with your request
will be posted directly to the request itself.

## Commit Format

Releases are made by [semantic-release](https://github.com/semantic-release/semantic-release)
from commit messages, so they need to look like `<type>(<scope>): <subject>`,
for example `fix: expand variables next to escaped ones`. Use `feat` for new
features, `fix` for bug fixes, and add a `BREAKING CHANGE:` footer for changes
that need a major release.

When ready, open a [pull request](https://github.com/mrsteele/dotenv-webpack/compare?expand=1).
