# Field guide for migration leads

Each UTF-8 JSON file describes one observation in one repository. Use the exact field names and types shown in an example. Keep every field, omit comments, and avoid duplicate keys. Use a regular file up to 256 KiB. Numbers must be ordinary decimal integers in the JavaScript safe range. Use booleans for controls, never strings such as `"false"`. The local scanner rejects unknown keys. It does not sanitize the original file.

## Azure Pipelines after a repository move

Use [pipelines.json](pipelines.json) for a pull request known to require validation. First identify the intended pipeline, triggering event, target branch, paths, applicable fork and draft settings, and expected revision. Keep that context privately with the evidence.

| Field | Observation |
| --- | --- |
| `pr` | Positive target pull request number. |
| `expectedRevision` | Full 40-character Git revision the pipeline should test. Choose the expected head or test merge revision consistently. |
| `reason` | Normalize the observed run to `pullRequest`, `manual`, `push` or `other`. Use `noRun` only after confirming that the observation window closed and the complete search found no run. |
| `runPr` | PR number associated with the observed validation run. |
| `runRevision` | Full revision actually built. A short revision or all-zero value is invalid. |
| `result` | `succeeded`, `failed`, `canceled`, `partiallySucceeded` or `pending`. |

For `noRun`, set `runPr`, `runRevision` and `result` to null. If access is missing, leave `complete` false. An observed unsuccessful PR run and an absent run lead to different findings. A manual run alone cannot establish whether a separate PR run exists. Resolve ambiguity before choosing the sample.

Read [Microsoft's post-migration steps for Enterprise Live Migrations](https://learn.microsoft.com/en-us/azure/devops/repos/enterprise-live-migrations/post-migration?view=azure-devops) for that route. See also the [Azure Builds List reference](https://learn.microsoft.com/en-us/rest/api/azure/devops/build/builds/list?view=azure-devops-rest-7.1). Record the actual importer and version separately.

## Azure Repos and Bitbucket Data Center branch controls

Use [azure.json](azure.json) or [bitbucket.json](bitbucket.json). Choose the same branch, changed path and actor on both sides. Resolve inherited rules, exceptions, overlapping patterns and bypass permissions first. An unresolved rule means incomplete evidence.

| Control | Source value | GitHub value |
| --- | --- | --- |
| Minimum required reviews | `sourceReviews` | `githubReviews` |
| Force push blocked | `sourceBlocksForcePush` | `githubBlocksForcePush` |
| Deletion blocked | `sourceBlocksDeletion` | `githubBlocksDeletion` |

Review counts are nonnegative integers. Block flags are true only if the operation is prevented for that actor. For Data Center set `projectRulesReviewed` true only after accounting for project restrictions and repository overrides. Bitbucket Cloud is outside this example.

The check reports a reduced review count first, followed by newly allowed force pushes or deletions. A stricter target deserves review too. Equal counts cannot prove that the right people must approve. Check reviewer groups and special paths separately.

## Azure Boards work item relations

Use [boards.json](boards.json) for one work item and one mapped destination repository. Identify expected destination IDs after accounting for PR renumbering or commit rewrites. List only confirmed development relations from that same scope.

- `expectedLinks` contains mapped targets expected to survive.
- `actualLinks` contains the observed targets in the destination scope.
- Each entry is `pr:42` or `commit:` followed by a full 40-digit hexadecimal Git revision. Each array supports up to 1,000 entries.
- An empty actual list means no links were observed. A null list means evidence is missing. Duplicate targets or an empty baseline require investigation.

The check compares membership, so equal counts with different targets still produce a discrepancy. It ignores order and revision letter case. Confirm actual reachability, association to the correct repository and the work item identity separately.

## After a discrepancy

Keep the original evidence under your own access controls. Have the migration owner decide on the remedy. Capture the same scope again after the change and rerun the sample. Store the non-sensitive report with its case reference separately. Close a finding only after checking its underlying evidence.
