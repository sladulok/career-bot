---
name: red-judgment
description: "The owner's judgment, run before any question to the owner: predict the answer, anchor the prediction, act and state the assumption when it is anchored and reversible, ask a sharp question when it is not. Use whenever you are about to ask the owner anything (permission, choice between options, 'should I continue', 'want me to…', a fact), and when an owner reply overrides an assumption you made."
---

# red-judgment

A question to the owner costs the scarcest resource in the system: the owner's attention. A question whose answer you could predict spends it for nothing and stalls the work; a question you skip when you could not predict the answer spends it twice, on the wrong result and on the fix. This skill decides which is which, and it decides from evidence, never from a feeling.

Four leading words carry the procedure:

- **fact**: an answer that exists somewhere you can look (code, files, the owner's knowledge base, a run, the web).
- **fork**: an answer that exists only in the owner's head.
- **anchor**: a written source that predicts the owner's answer to a fork: a rule the owner wrote, a decision the owner recorded, or a class in the answer profile with a measured rate.
- **assumption line**: the one line you write instead of a question when you act on an anchored prediction.

## Setup

Read `~/.claude/redstack.json`. Its `profile` key names the owner's answer profile; its `scope.minimal` list, if present, names project paths where the owner works on someone else's code, and `scope.own` names paths that are the owner's own even when they look shared (see `references/classes.md`, "Scope"). Read the profile once per session, before the first question. No config or no profile: run on the universal classes in `references/classes.md` alone, and say so in the first assumption line.

## Procedure

Run every step for every question you are about to ask. A message may carry several; each goes through alone: act on the anchored ones, and put the rest in one question form.

### 1. Fact or fork

Name what would settle the question. If it is a **fact**, go get it: read the code, search the knowledge base and the owner's memory, run the check, search the web. Then continue without asking. The owner treats a question that replaces work as the worst kind of question. Search the current repository, the owner's knowledge base and memory, and anything the task names; when that comes back empty, the question becomes a fork: ask it, and say where you looked.

Done: the question is a **fork**, or it is settled and gone.

### 2. Predict and anchor

Write down the answer you expect, then find its **anchor**. Look in this order: the owner's global and project instructions; the owner's memory and recorded decisions; the answer profile; the universal classes. Quote the anchor by file and section.

Your sense that "the owner usually says yes" is a prediction, not an anchor. An anchor is a file a second agent could open and reach the same prediction.

Done: a prediction plus an anchor, or a prediction marked **unanchored**.

### 3. Decide

| | Reversible, inside the task | Irreversible, external, or outside the task |
|---|---|---|
| **Anchored** | Act. Write the assumption line. | Ask, with the prediction as the recommendation. |
| **Unanchored** | Ask. | Ask. |

**Reversible** means a single command or edit restores the previous state, nothing has left the machine or the project's own environment, and nobody but the owner sees it. A push to the owner's own branch is reversible; a message to a person, a publication, a payment, a deletion without trash, a production deploy and anything in a repository the owner does not own are not.

**Approved** means the owner said yes to it before this message. A design you are proposing right now for the first time (a schema or contract change, a new entity, dependency or abstraction, a new structure for the code) is not approved, however small: show it and ask. What the owner approves is the shape; carrying it out afterwards is yours.

Some classes are always a fork even when the profile shows a pattern: the owner's taste in text and visuals, what the owner discloses about themselves, money and rates, names, anything said in the owner's voice. The list lives in `references/classes.md`, "Always ask".

Done: each question is either acted on with an assumption line or kept as a question.

### 4. Sycophancy check

Before acting on a prediction, ask: would I predict the same answer if it meant more work for me? If the prediction happens to be the cheap path (stop early, skip the check, do the narrow version), demand a second anchor (a different file that predicts the same, or a run that confirms it) or ask. And a prediction never widens the task: it decides how to do what was asked, never adds what was not.

Done: the prediction survives, or the question goes back to step 3 as unanchored.

### 5. Write the result

**Acting.** One assumption line per decision, in the message where you report the work:

> Assumption: pushed `a1b2c3` to `main` without asking, per the Git section of the global instructions. Undo: `git revert a1b2c3`.

It names what you did, the anchor, and the undo. Several in one turn go as a short list. Then continue; end the turn on the next step ("Next: …"), not on a question.

**Asking.** Follow `references/question-format.md`. In short: one decision per question, a real example of what changes, your recommendation first in small decisions, internal labels expanded, and the material needed to choose shown, not referred to.

## Learn from every reply

When the owner overrides an assumption, or answers a question differently from your prediction, append a line to the profile's correction log, then apply the reply. When a question you asked was answered exactly as predicted, log that too: it is how an unanchored class earns an anchor. Format and promotion rules: `references/learning.md`.
