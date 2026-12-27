# release-version

Computes the version to publish from the commits since the published one, and applies it to `package.json`.

**Its user:** the CI of an npm package, run from the package root after the tests pass.

## Interface

    node libraries/release-version/prepareVersion.js

1. Asks npm for the published version of the package.
2. Reads the commits since the git tag of that version (only the last commit if there is no tag).
3. Writes the next version to `package.json` and, in GitHub Actions, `version=<next>` to `GITHUB_OUTPUT`.

## Rules

| Commit | Release |
|---|---|
| title contains `#major`, or a `BREAKING CHANGE:` footer | major |
| title contains `#minor`, or starts with `feat:` | minor |
| anything else | patch |

Markers only count in the commit title, because squash merges put the PR description in the body.

## Tests

    npm test
