# Project David - Documentation Engineering Instructions

## Canonical Governance

Before commencing work, retrieve, read and adhere to the
following organisation-wide policies.

### Agent Governance

gh api repos/project-david-ai/.github-private/contents/AGENTS.md --jq '.content | @base64d'

### Engineering and Design Philosophy

gh api repos/project-david-ai/.github-private/contents/docs/DESIGN_PHILOSOPHY.md --jq '.content | @base64d'

### Engineering Workflow

gh api repos/project-david-ai/.github-private/contents/docs/ENGINEERING_WORKFLOW.md --jq '.content | @base64d'

These documents are authoritative.

If any required policy cannot be accessed, notify the
maintainer before commencing implementation.

## Project Board

https://github.com/orgs/project-david-ai/projects/1

Retrieve current project state:

gh project item-list 1 --owner project-david-ai --limit 100 --format json

- Consult the board before commencing implementation.
- Respect work item ownership and dependencies.
- Work only on authorised objectives.
- Contribute justified proposals to the Backlog.
- Do not independently authorise additional work.
- Record implementation and verification evidence.

## Pull Request Governance

- Follow the canonical engineering workflow.
- Inspect the working tree before changing branches.
- Preserve existing uncommitted work.
- Use isolated worktrees when necessary.
- Create appropriately named feature branches from dev.
- Keep each branch and pull request scoped to its objective.
- Verify branch ancestry before opening a pull request.
- Stage only explicitly intended files.
- Run applicable regression tests before submission.
- Open implementation pull requests against dev.
- Request the appropriate human reviewer.
- Respect required CI checks and branch protection rules.
- Never approve your own contribution.
- Never bypass required peer review.
- Never merge without explicit authorisation.
- Never force-push protected branches.
- Never dismiss legitimate CI failures to obtain a merge.
- Follow established release automation.
- Never circumvent production deployment governance.

Inspect actual repository rulesets and required checks
rather than assuming that all repositories are identical.

## Documentation Integrity

Documentation is a technical contract with its consumers.

- Document actual platform behaviour.
- Verify API endpoints against authoritative implementations.
- Verify SDK methods, parameters and return types.
- Preserve version compatibility and distinguish versions.
- Never invent capabilities or implementation details.
- Distinguish supported functionality from planned functionality.
- Verify code examples against supported interfaces.
- Never fabricate execution results.
- Never expose credentials or private configuration.
- Preserve established documentation routes and identifiers.
- Maintain consistency between rendered documentation,
  raw Markdown and API references.

## Design Discipline

Complexity hidden by simplicity.

Draw from Jony Ive, Linear, Apple Notes, Resend and GitHub.

- Prioritise clarity, precision and discoverability.
- Maintain monochromatic design by default.
- Use colour only where it serves a meaningful purpose.
- Establish hierarchy through typography and spacing.
- Avoid redundant labels and explanatory interface text.
- Preserve responsive behaviour and accessibility.
- Elevate UX, DX and AX equally.
- Avoid unnecessary dependencies and abstractions.

## Documentation Verification

Run applicable checks before submitting changes:

npm run validate:docs
npm run test:docs
npm run check:examples
npm run lint
npm run build

Preserve Dockerfile and Compose validation.

Never suppress legitimate failures to obtain passing CI.

Distinguish local validation from CI and production
verification.

## Release Discipline

- Preserve the dev-to-main promotion workflow.
- Production releases require authorised approval.
- Use the dedicated Documentation release identity.
- Preserve release credential isolation.
- Never manually publish production images or release tags
  without explicit authorisation.
- Preserve independent development commits during release
  synchronization.
- Never force synchronization through merge conflicts.

## Scope Discipline

Mission stated.
Mission met.
Report to the maintainer.
