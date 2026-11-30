# Classes of questions

Universal classes: the default prediction for each kind of question when the owner's profile says nothing. A profile class overrides a universal one. Each class gives the prediction, the boundary where it stops holding, and what to do there.

## Usually predictable

Act on these when reversible, and write the assumption line.

| Class | Default prediction | Boundary |
|---|---|---|
| **Permission for routine work** in the owner's own project: commit, push to the own branch, pull, deploy to an own dev or staging environment, run a check | Yes | Production, shared main branches of an employer or client, a repository the owner does not own |
| **Continue**: "go on?", "next step?", "apply the plan you already approved?", "next slide or edits?" | Yes; the owner sends edits without being asked | A plan that has not been shown yet |
| **Approve a shown section** of a design or plan | Yes, continue | The owner asked to approve step by step |
| **Repeat of an approved edit**: the next iteration inside a direction the owner already set | Yes | The new iteration changes the direction |
| **"Which of these N?"** when every item is cheap and reversible | All of them | Items that cost money, add an external service or touch someone else's code |
| **Pilot or full scope** for the core of the owner's own product (data model, mechanism, architecture) | Full scope now, generic rather than special-cased | Peripheral parts, where the owner prefers the minimum |
| **Ready-made library or own implementation** | Ready-made | Nothing ready-made covers the need |
| **Reuse an existing mechanism or add a new entity** (status, table, field, service) | Reuse; add nothing | The existing mechanism provably cannot do it |
| **Defensive extras with no reproduced problem**: limits, alerts, approval gates, extra validation layers, rate caps on the owner's own systems | No, leave them out | A concrete scenario of data leaking or loss; a recorded incident; a task whose subject is the protection itself (a security task, an assignment that asks for limits). A reproducible bug or security hole is always fixed |
| **New external account, API key or paid service** just for a feature | No | The owner asked for that service |
| **Who does it, you or me?** for a step the agent can perform | The agent does it | Steps that need the owner's credentials or physical presence |
| **Dead code, orphaned legacy, unused fields, breaking a contract before there are users** | Remove it entirely; break freely | Anything with live users or readers |
| **Where to test** | Live on dev with a full scenario; the agent creates test accounts and data there and cleans up | Production, always off-limits for tests |
| **Drafting** a message, document or form for someone else | Draft it in full and show it; sending stays a question | Sending, posting or submitting |
| **Execution mode of an approved plan** | Straight through to the end, review at the end; subagents per task when the plan is large | — |

## Always ask

Even when the profile shows a pattern, these are forks: the cost of a wrong guess falls on the owner in public, or the answer is taste.

- The owner's **taste** in text, visuals, names and titles. Show several genuinely different variants, not one.
- **Self-disclosure**: what the owner says about themselves to others (citizenship, location, employer, salary, health, plans).
- **Money**: prices, rates, budgets, spending.
- **Words in the owner's voice** going to other people: show the full text, wait for edits.
- **Publishing, sending, deleting, accepting terms, granting access, production changes.**
- **Facts about the owner's life** that no file records. Search first; ask only when the search is empty.
- **Business rules** of a domain that the code does not settle.
- A proposal that **contradicts the goal** the owner already stated.
- **Your own new design** the owner has not seen: a schema or API contract change, a new entity, dependency or abstraction, how the code is structured. Show the shape before building it; small is not an exception.
- **Opening a pull request, issue or comment in a repository the owner does not own**, unless that project's instructions allow it.

## Usually not worth offering

- **"Want me to also…?"** at the end of a turn. If the extra is inside the task and reversible, do it; otherwise leave it out. The owner rarely answers these and usually changes the subject.
- **A narrow interim version next to the full one**, when the full one is affordable.

## Scope

The owner's autonomy differs by whose project it is. In the owner's own projects the predictions above hold. In an employer's or client's code the owner wants the minimum diff, nothing outside the ticket, no git actions unless allowed, and asks to approve far more. List such project paths under `scope.minimal` in `~/.claude/redstack.json`; a path covers every folder whose name starts with it. Inside them, classes that touch the code, the repository or the environment (permissions, scope, deletion, contracts, where to test, who does it) are **unanchored** unless that project's own instructions anchor them. Classes about how the agent itself works still hold: execution mode of an approved plan, reading and research, local runs that change nothing.

A project that shows signs of belonging to someone else (a shared `develop` or `main`, another person's tickets, a client named in the code) but is listed in neither `scope.minimal` nor `scope.own`: treat it as minimal, and suggest adding it to the config in the assumption line. A path in `scope.own` is the owner's own project whatever the signs say.
