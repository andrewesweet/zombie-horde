# Agent instructions

Start every agent root prompt with `/poteto-mode`, or `/poteto-agent` for a helper.
Use pstack throughout this project and follow `.claude/rules/pstack-models.md`.

In an Infinitary crew session, read the installed pstack `poteto-mode` skill for
`/poteto-mode` and its installed `poteto-agent` agent instructions for
`/poteto-agent`. The session may expose skills without the plugin's hooks or
agent definitions; read the relevant instructions rather than assuming a hook
ran. Follow the host's instructions when pstack conflicts with them: merges go
through the host and questions go on its cards.

## Major changes

A major change is any change to the game's rules, flow, input handling or models.
Changes to drawing and sound are not major changes.

Before a major change merges:

1. Run `/statechart` for each model it touches.
2. Run `/maintain-verification-skill` on `.claude/skills/verify-zombie-horde`.
3. Run `/maintain-formal-verification-skill` on
   `.claude/skills/verify-zombie-horde-models`.
4. Have someone who did not write the change review it. A fix made after a review
   needs a review too. The fault that failed the first nightly sweep came in with
   such a fix, in pull request 12.
5. Confirm both skills at the commit that was checked and reviewed.

`npm run verification-sync` is part of `npm run ci`. It fails when a covered file
no longer matches the digest that a skill records. Only step 5 refreshes a digest. It
refuses when a covered file changed after that commit, or when the skill's own checks
do not catch a break that you make on purpose. Balance numbers in
`src/game/balance.ts` are not covered.

To prove any change in the game itself, follow
`.claude/skills/verify-zombie-horde/SKILL.md`.
