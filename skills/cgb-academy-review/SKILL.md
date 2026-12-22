---
name: cgb-academy-review
description: Review a CGB Academy user story, branch, or Pull Request with the team's seven checklists (GC, REQ, DIS, ARQ, PRU, CI, RIE), the author-versus-reviewer split, and the mandatory Spanish report format. Never approves, merges, or moves Jira states.
---

# CGB Academy: revisión de historias

Use this skill whenever someone asks to review, audit, or "revisar con la estructura" a user story (HU), a branch, or a Pull Request of CGB Academy, or to check whether a story meets what the course documents require. For changing code or opening PRs use `skills/cgb-academy-development-workflow/SKILL.md`; for stakeholders and requirements work use `skills/cgb-academy-requirements/SKILL.md`.

## Sources (read them; do not recite from memory)

- `docs/GUIA_DE_REVISION.md`: lists GC-01 to GC-25, REQ-01 to REQ-16, DIS-01 to DIS-18, ARQ-01 to ARQ-15; the mandatory report template (section 3); verdict and blockers (section 8); PR comment template (section 9); slide matrices (section 11).
- `docs/GUIA_DE_REVISION_PRUEBAS_CI_RIESGOS.md`: lists PRU-01 to PRU-25 (testing deck, 80 slides), CI-01 to CI-16 (continuous integration deck, 42 slides) and RIE-01 to RIE-16 (risk management deck, 14 slides); Java/JUnit/Maven to TypeScript/`node:test`/npm translation (section 3); per-HU application (section 9); dated starting-state facts (section 10, 21/12/2026); reference risk register R01 to R18 (Annex A).
- `docs/FLUJO_DE_TRABAJO.md`, `docs/definition-of-done.md`, `docs/REQUISITOS_APLICADOS.md` and `docs/configuracion.md` are canonical when they conflict with either guide.

## Procedure

1. **Identify the target** (HU number, Jira key, branch, PR). Run `git fetch`, `git status --short --branch` and `git log origin/main..<branch>`. Before saying anything about approval, check `gh pr view <n> --json author,reviewDecision,mergeStateStatus,statusCheckRollup` and the last pusher (`git log -1 --format=%an origin/<branch>`). Review from a clean worktree or clone of the published SHA; never modify the author's branch or the user's working tree.
2. **Gather real evidence the same day:** `npm ci`, `npm run lint`, `npm test`, and `npm run build` when the change touches build, routes, or dependencies; open the Actions run for the last SHA; read the diff, the tests, `docs/HU0nn-*.md`, and Jira only if Jira access is actually available (otherwise say it was not checked).
3. **Walk the seven lists point by point.** Every row of the report cites the list ID and the slide numbers from the matrices (guide section 11 and companion section 11). Split each list into 👤 author and 🔍 reviewer using its *Resp.* column.
4. **Assign states** ✅ ⚠️ ❌ ⏳ ⚪ with the guide's definitions. A ✅ without a named file, test, command, run, or commit drops to ⏳.
5. **Write the report in Spanish** with the exact template of `docs/GUIA_DE_REVISION.md` section 3 (it already includes apartados 5 🧪 Pruebas, 6 ⚙️ Integración continua, 7 🛡️ Gestión de riesgos and the seven rows of "Resumen del estado"), then the verdict from section 8 plus the blockers of companion section 8. Close with the "revisable" and "aprobable" sentences and the question about the next HU.
6. **Comment on the PR only when asked**, with the template of section 9 and `[GC|REQ|DIS|ARQ|PRU|CI|RIE-nn]` tags.

## Rules that do not bend

- Never approve, merge, close, publish, or move a Jira state without an explicit instruction from the person responsible for the review. An assistant working through a person's account makes that person author and last pusher; do not open or push to another person's story PR (see `docs/FLUJO_DE_TRABAJO.md`, "Autoría, último push y aprobación").
- Never report a test, run, interview, review, or approval that did not happen. The course labels some slide captures as historical, illustrative, or simulated: they are not evidence for this project. Passing tests, a green CI, or high coverage never means "no defects": say what was tested, at which level, and what was not.
- The slides use Java, JUnit and Maven; the project uses TypeScript, `node:test`, ESLint, npm and GitHub Actions. Review the principle with the translation table (companion section 3); do not demand the slide's tool.
- The facts in companion section 10 are a dated snapshot: re-run the command before quoting them as current. Material that is not in `main` (other branches, local labs, lecture PDFs) is cited as such.
- Risks come from the Annex A register or are proposed as new rows (R19 onward). A Critical or High risk touched by the story needs strategy, owner, contingency, and a recorded PO decision if it is accepted or transferred. Ethical and legal risks (privacy, consent, accessibility, copyright, use of progress data) need a verifiable acceptance criterion.
- Keep personal data and credentials out of reports, PR comments, and prompts.
- Leave unrelated working-tree changes alone, stage explicit paths only, and do not commit or push unless asked.

## Quick reference

| Question | Where |
|---|---|
| What must every HU carry? | `docs/GUIA_DE_REVISION.md` 11.0 and companion section 2 |
| What blocks a merge? | `docs/GUIA_DE_REVISION.md` section 8 and companion section 8 |
| What does slide N of a deck demand? | `docs/GUIA_DE_REVISION.md` section 11 or companion section 11 |
| What is the current test and CI baseline? | companion section 10 (re-verify first) |
| Which risks and techniques apply to a given HU? | companion section 9 and Annex A |

Closeout: state the files read, the commands actually run, what could not be verified, and the decisions pending for the PO.
