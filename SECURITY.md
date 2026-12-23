# Security and privacy

The diagnostic runs locally with Node.js built-ins. It reads the named file, validates a fixed schema and prints a small report. It has no browser bundle, telemetry, remote API, update client or authentication step. Anyone can inspect this public diagnostic. The project-wide comparison engine is separate.

## Protect your data

- Keep real evidence outside this checkout, in a private folder. Use a trusted local path. Avoid shared drives, synced folders and untrusted paths.
- Never put credentials, URLs, personal details, repository contents or raw exports in the example fields. Treat Git revisions and PR identifiers as internal information.
- The tool omits input values and paths from its reports and handled error messages. Your shell history, command line and CI logs may still show the filename. Use neutral names.
- Avoid running unreviewed changes on sensitive data. Verify the release contents before running tests or copying the utility.
- A clean sample is insufficient for migration approval. Validate rule inheritance, reviewer identity, coverage and evidence completeness independently.

## Report a problem privately

Email [WorksBien Studios](mailto:info@worksbienstudios.com?subject=Migration%20Checks%20security%20report) with the version and a minimal synthetic reproduction. Keep sensitive reports out of public issues. Never send tokens, production exports or customer identifiers.
