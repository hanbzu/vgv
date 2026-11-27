# Pattern Language for VGV

This **PATTERN LANGUAGE** is a sequential guideline to build this project.

- SEQUENCE IS IMPORTANT. As you go through it, make sure any action doesn't destroy the patterns above in the list.
- Elements in the list are intentionally vague to give you design latitude at each step.

Reach out for the pattern language when you need to get context of what to work on next, or whenever you're lost.

---

**1. VGV is a single-page app.** (to be defined)

**2. Things have thoughtful names, what looks odd is described.** One-line comments above functions, collocated README.md files, ASCII diagrams... The goal is not only that it works but that it can be repaired, upgraded, and changed.

**3. Open hood: every layer is independently inspectable.** No magic internal state machines, no hidden queues, no opaque formats.

**4. Boring tech is a necessity for us.** Avoid bleeding edge tech unless there's a good reason.
