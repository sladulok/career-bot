# Redstack

Skills for Claude Code agents that work for one owner and spend the owner's attention only where it changes the outcome.

| Skill | What it does |
|---|---|
| [`redmod`](skills/redmod/SKILL.md) | The working mode for a whole session: act on what is reversible, verify before calling anything done, report outcome first, end each turn on the next step. |
| [`red-judgment`](skills/red-judgment/SKILL.md) | The owner's judgment, run before any question: predict the answer, anchor the prediction in something written, act and state the assumption when it is anchored and reversible, ask a sharp question when it is not. Learns from every reply. |

## Why

Most questions an agent asks its owner have a predictable answer: "commit and push?", "continue with the next step?", "which of these three?" (all of them). Each one stalls the work and teaches the owner to stop reading questions, so the few that matter get lost. The opposite failure is worse: an agent that guesses on taste, money or what the owner says in public.

red-judgment splits the two by evidence, not by confidence:

- a **fact** is looked up, never asked;
- a **fork** is predicted, and the prediction needs an **anchor**: a rule the owner wrote, a recorded decision, or a class in the owner's answer profile with a measured rate;
- anchored and reversible → act, and write one **assumption line** with the undo;
- anything else → ask, one decision at a time, with an example and a recommendation.

Before:

> Should I commit and push these changes?

After:

> Assumption: pushed `a1b2c3` to `main` without asking, per the Git section of the global instructions. Undo: `git revert a1b2c3`.

## Install

```bash
claude plugin marketplace add redikultsev/redstack
```

```bash
claude plugin install redstack@redstack
```

Turn RedMod on for every session with one line in `~/.claude/CLAUDE.md`:

```markdown
RedMod is on: load the `redmod` skill at the start of every session; every question to me goes through `red-judgment`.
```

## Your answer profile

red-judgment works on its universal classes out of the box. It gets much better with a profile of how *you* answer. Point to it in `~/.claude/redstack.json`:

```json
{
  "profile": "~/notes/answer-profile.md",
  "scope": {
    "minimal": ["~/work/client-repo"],
    "own": ["~/code/startup-with-a-partner"]
  }
}
```

- `profile`: a Markdown file with your classes (what you always approve, what you always want to be asked) and a `## Correction log` the agent appends to. A starting template: [`evals/profile-template.md`](evals/profile-template.md). Build it from your own sessions; keep it out of public repositories.
- `scope.minimal`: projects where you work on someone else's code; there the agent treats every routine permission as unanchored and asks.
- `scope.own`: your own projects that look shared (a partner, a shared `develop`); the agent keeps full autonomy there.

## Evals

[`evals/cases.json`](evals/cases.json) holds invented situations with the expected decision (`ACT`, `ASK` or `FACT`). Run them against a fresh agent with only the skill loaded and compare. Real cases from your own sessions belong in `evals/private/`, which git ignores.

## License

MIT
