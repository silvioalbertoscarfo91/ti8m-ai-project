# GOAL

You are working in the repository at `~/Projects/ti8m-ai-project`. It contains three modules:
`backend/` (Spring Boot 4, Java, Maven), `frontend/` (Angular 22, guest app) and
`manager-app/` (Angular 22, staff app).

Your goal is to execute, in order, **every task T01 through T25** defined in the file
`REVIEW-TASKS.md` at the root of this repository.

## How to work

1. Read `REVIEW-TASKS.md` in full before you start.
2. Work on exactly **one task at a time**, in numeric order: T01, then T02, then T03, and so on.
   Never skip a task. Never start a task before the previous one is complete and verified.
3. For each task:
   a. Re-read that task's section in `REVIEW-TASKS.md`.
   b. Read every file the task names before you edit it.
   c. Make the change exactly as described. Do not add anything the task does not ask for.
   d. Run that task's **Verify** commands.
   e. If a verify command fails, fix the code and run it again. Repeat until it passes.
   f. Only then print a one-line status: `T<nn> DONE — <what changed>` and move to the next task.
4. If a task is genuinely impossible in this environment (for example Docker is not installed),
   do the largest part of it that is possible, then print
   `T<nn> BLOCKED — <exact reason> — <what was still completed>` and continue with the next task.
   Never silently skip a task.

## Hard rules

- Never delete, disable, skip or weaken an existing test to make a command pass.
- Never use `any` in TypeScript. Never add `@ts-ignore`, `eslint-disable` or `@SuppressWarnings`.
- Never change public HTTP paths, JSON field names, or existing database migration files.
- Never modify files outside `~/Projects/ti8m-ai-project`. In particular, never touch `~/.m2/settings.xml`.
- Never commit, never create branches, never push. Leave all changes in the working tree.
- Never put a secret, password or token into a file that is tracked by git.
- Preserve every existing `data-testid` attribute exactly — the tests select on them.
- When moving an Angular template into an `.html` file, copy the markup verbatim: same indentation,
  same Tailwind classes, same `@if` / `@for` / `@else` blocks, same `*transloco="let t"`.
  Only the surrounding backticks and the `template:` property disappear.

## Definition of done

You are finished — and only finished — when **all** of the following are true at the same time,
verified by actually running the commands and reading their output:

1. Every task T01–T25 in `REVIEW-TASKS.md` is implemented, or explicitly reported as BLOCKED with a reason.

2. **The backend compiles and its tests pass:**
   ```bash
   cd ~/Projects/ti8m-ai-project/backend && ./mvnw -DskipTests compile
   cd ~/Projects/ti8m-ai-project/backend && ./mvnw verify
   ```
   Both exit 0. (`verify` runs Testcontainers integration tests and needs a running Docker daemon.
   If Docker is unavailable, `./mvnw test` must pass instead and you must say so explicitly.)

3. **The backend starts:**
   ```bash
   docker compose up -d postgres
   cd ~/Projects/ti8m-ai-project/backend && ./mvnw spring-boot:run
   ```
   and `curl -sf http://localhost:8080/api/health` returns HTTP 200. Then stop it.

4. **Both frontends build, lint clean and test green:**
   ```bash
   cd ~/Projects/ti8m-ai-project/frontend    && npx ng build && npx eslint . && npx ng test --watch=false
   cd ~/Projects/ti8m-ai-project/manager-app && npx ng build && npx eslint . && npx ng test --watch=false
   ```
   All six commands exit 0. No test count went down compared to the baseline
   (frontend: 60 tests, manager-app: 17 tests before your changes).

5. **No inline templates are left anywhere:**
   ```bash
   grep -rn "template: \`" ~/Projects/ti8m-ai-project/frontend/src ~/Projects/ti8m-ai-project/manager-app/src
   ```
   returns no matches, and every Angular component sits in its own folder with a
   `<name>.component.ts` + `<name>.component.html` pair.

6. **No stale error code is left:**
   ```bash
   grep -rn "ILLEGAL_TRANSITION" ~/Projects/ti8m-ai-project/frontend ~/Projects/ti8m-ai-project/manager-app --include="*.ts" --include="*.json" --exclude-dir=node_modules --exclude-dir=dist
   ```
   returns no matches other than `ILLEGAL_STATUS_TRANSITION`.

## Final report

When the definition of done is met, print a final report containing:

- one line per task: `T01 … T25` with `DONE` or `BLOCKED — <reason>`;
- the exact final output line of each of the commands in points 2, 4, 5 and 6 above;
- the frontend and manager-app test counts before and after;
- a list of every file you created, moved or deleted.

Do not stop, do not ask for confirmation, and do not report success until every condition
in the definition of done actually holds.
