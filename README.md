# GitHub Migration Checks

**Did your Azure pipeline run for the right pull request after the move to GitHub?** A green manual build can hide a missing pull request trigger. This offline command-line tool checks one observation at a time, explains the first discrepancy, and tells you what to verify next.

| Free example | What the example catches | Optional project check |
| --- | --- | --- |
| [Azure Pipelines](#azure-pipelines-example) | A successful manual run offered as PR validation | [Check PR builds](https://migrations.worksbienstudios.com/?check=pipelines) |
| [Azure Repos](azure.json) | Two required approvals became one | [Check branch policies](https://migrations.worksbienstudios.com/?check=azure) |
| [Azure Boards](#azure-boards-example) | A PR link survived, a commit link disappeared | [Check work item links](https://migrations.worksbienstudios.com/?check=boards) |
| [Bitbucket Data Center](bitbucket.json) | A branch now permits force pushes | [Check restrictions](https://migrations.worksbienstudios.com/?check=bitbucket) |

Project file review is free. [See report features and pricing](#project-reports-and-checkout) before uploading evidence.

## Try a sample in under a minute

Download the [v1.0.0 source ZIP](https://github.com/WorksBien-Studios/github-migration-checks/archive/refs/tags/v1.0.0.zip) and extract it. Run the examples in that folder with Node.js 22. No npm install, account, browser or access token is needed. All four examples deliberately exit with code 1. Add `--csv` for a spreadsheet-friendly result.

### Azure Pipelines example

Did PR 42 trigger a build? The [free sample file](pipelines.json) has a successful **manual** build for the right revision. Extract the [offline checker ZIP](https://github.com/WorksBien-Studios/github-migration-checks/archive/refs/tags/v1.0.0.zip) and run this in its folder with Node.js 22.

```sh
node migration-check.cjs pipelines.json
```

The result is `NOT_PR`. A manual run leaves the PR trigger unverified. Try these edits in separate copies of the original sample.

| Change to the sample | Expected result |
| --- | --- |
| Set `reason` to `"noRun"` and `runPr`, `runRevision` and `result` to `null` | `NO_RUN` |
| Set `reason` to `"pullRequest"`, `runPr` to `42` and `result` to `"failed"` | `RUN_RESULT` |
| Set `reason` to `"pullRequest"` and `runPr` to `42` | `SAMPLE_ONLY` |

For a real comparison, filter by pipeline definition and tested revision first. Use `noRun` only after a complete search. A failed PR build still shows that validation fired. [Collect the evidence](GUIDE.md#azure-pipelines-after-a-repository-move).

**Checking multiple PRs?** [Open the Azure Pipelines project checker](https://migrations.worksbienstudios.com/?check=pipelines) to review a project file for free. The optional paid report compares runs and required checks across cases.

### Azure Boards example

Did both links survive the move? The [free sample file](boards.json) expects PR 42 and a commit, but only the PR appears. Extract the [offline checker ZIP](https://github.com/WorksBien-Studios/github-migration-checks/archive/refs/tags/v1.0.0.zip) and run this in its folder with Node.js 22.

```sh
node migration-check.cjs boards.json
```

The result is `MISSING_LINK`. In a copy of the sample, change only `actualLinks` and run it again.

| Contents of `actualLinks` | Expected result |
| --- | --- |
| The two entries from `expectedLinks`, once each | `SAMPLE_ONLY` |
| The same entries with the commit repeated | `DUPLICATE` |
| The same PR and a different 40-digit hexadecimal commit SHA | `MISSING_LINK` |

Filter to the mapped GitHub repository before comparing. An old Azure Repos link can carry the same SHA. After a repair, check that a second pass preserves the PR and leaves exactly one GitHub commit link. [Collect the evidence](GUIDE.md#azure-boards-work-item-relations).

**Checking multiple work items?** [Open the Azure Boards project checker](https://migrations.worksbienstudios.com/?check=boards) to review a project file for free. The optional paid report identifies affected cases and compares results after repairs.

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

The free CLI checks one observation at a time on your computer. The hosted service reviews a project file for free. A paid report adds case-by-case findings, CSV and JSON downloads and comparison with an earlier report.

| Report coverage | One-time price per project |
| --- | --- |
| Azure Pipelines, Azure Repos and Azure Boards | C$249 for all three together |
| Bitbucket Data Center | C$299 |

Download the selected checker's **project template**. It uses a different format from the offline samples. Fill it in and choose **Review evidence**. To purchase, choose **View checkout** and continue to Stripe.

- Applicable tax is calculated at checkout. Access lasts 24 hours from order creation. Keep the same browser and project name for retests.
- Run up to 100 cases per manifest, 256 KiB per file. Compare against a previous report of up to 1 MiB.
- The online service processes evidence on Cloudflare and does not retain the uploaded files. Use aliases and remove credentials. The CLI in this repository stays offline.

[Privacy](https://migrations.worksbienstudios.com/#privacy) · [Terms and support](https://migrations.worksbienstudios.com/#terms)

## Verify the release

```sh
node test.cjs
```

Tests use synthetic fixtures, Node built-ins and disposable local files. The [latest release](https://github.com/WorksBien-Studios/github-migration-checks/releases/latest) includes the source, test suite and sample inputs. Use the checksums inside the extracted archive to verify the corresponding release.

© 2026 WorksBien Studios Inc. You may run this public diagnostic at no charge for personal or internal business use. All other rights reserved. WorksBien is independent of GitHub, Microsoft and Atlassian.
