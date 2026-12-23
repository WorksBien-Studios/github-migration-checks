# GitHub Migration Checks

**Did your Azure pipeline run for the right pull request after the move to GitHub?** A green manual build can hide a missing pull request trigger. This offline command-line tool checks one observation at a time, explains the first discrepancy, and tells you what to verify next.

| After moving to GitHub | Example | What the example catches |
| --- | --- | --- |
| Azure Pipelines | [pipelines.json](pipelines.json) | A successful manual run offered as PR validation |
| Azure Repos branch policies | [azure.json](azure.json) | Two required approvals became one |
| Azure Boards work item links | [boards.json](boards.json) | A PR link survived, a commit link disappeared |
| Bitbucket Data Center | [bitbucket.json](bitbucket.json) | A branch now permits force pushes |

**[Run the full project checks online →](https://migrations.worksbienstudios.com/)**  
Use Azure Pipelines, Repos and Boards together, or select Bitbucket Data Center. Compare a previous report after repairs and download CSV and JSON findings.

## Try a sample in under a minute

Download the [v1.0.0 source ZIP](https://github.com/WorksBien-Studios/github-migration-checks/archive/refs/tags/v1.0.0.zip) and extract it. In that folder, run the following with Node.js 22. No npm install, account, browser or access token is needed.

```sh
node migration-check.cjs pipelines.json
```

```json
{
  "check": "pipelines",
  "status": "difference",
  "code": "NOT_PR",
  "next": "Find a pull request validation run. A push or manual build is insufficient."
}
```

All four examples deliberately exit with code 1. To see a match, copy `azure.json` outside this checkout, change `githubReviews` from 1 to 2 in the copy and run the tool again. For a spreadsheet-friendly report use `node migration-check.cjs boards.json --csv`.

## Use your own observations

1. Pick one repository and a specific PR, branch or work item. Record the migration route, tool version, scope and capture time privately. Check the source baseline against the target for the same observation.
2. Copy the relevant example outside the repository. Follow the [field guide](GUIDE.md) to enter only the normalized values. Raw exports and YAML files are unsupported.
3. Start with `complete` set to `false`. Set it to `true` only once you have checked visibility, pagination, mappings and the applicable time window. Use `null` for unknown observations. A missing field is invalid.
4. Run the check, resolve the reported issue, then capture fresh evidence and repeat. A single sample can contain more than one discrepancy.

| Exit | Output | Meaning |
| --- | --- | --- |
| 0 | `sample_match` | The measured values agree in this sample. Help also exits 0. |
| 1 | `difference` | Review the finding before sign-off. A tighter target rule may be intentional. |
| 2 | `incomplete` | Gather the missing evidence and rerun. |
| 3 | Error on stderr | Check the file type, size, field names, values and arguments. |

## What this covers

The tool reads the local file you select and writes a result to stdout. It makes no network requests or repository changes. Reports contain fixed descriptions and codes, with no input filenames, commit IDs or raw values. [Privacy and safe reporting](SECURITY.md) explains how to keep project evidence local.

This is a spot check. It trusts the evidence you collect and cannot authorize cutover. It does not fetch records, evaluate full rulesets, confirm reviewer identities, prove that a status was required or resolve links against live services.

## Project reports and checkout

[Open GitHub Migration Checks](https://migrations.worksbienstudios.com/) and choose your checker. Download the project template, replace the example identifiers and review your file before checkout. The online tool uses a more detailed format than these offline examples.

- The Azure bundle includes Pipelines, Repos and Boards for one project. Bitbucket Data Center is a separate purchase.
- One-time payment through Stripe. The final screen shows the price before you leave for checkout. Access lasts 24 hours from order creation. Keep the same browser and project name for retests.
- Run up to 100 cases per manifest, 256 KiB per file. Compare against a previous report of up to 1 MiB.
- The online service processes evidence on Cloudflare and does not retain the uploaded files. Use aliases and remove credentials. The CLI in this repository stays offline.

[Privacy](https://migrations.worksbienstudios.com/#privacy) · [Terms and support](https://migrations.worksbienstudios.com/#terms)

## Verify the release

```sh
node test.cjs
```

Tests use synthetic fixtures, Node built-ins and disposable local files. The [latest release](https://github.com/WorksBien-Studios/github-migration-checks/releases/latest) includes the source, test suite and sample inputs. Use the checksums inside the extracted archive to verify the corresponding release.

© 2026 WorksBien Studios Inc. You may run this public diagnostic at no charge for personal or internal business use. All other rights reserved. WorksBien is independent of GitHub, Microsoft and Atlassian.
