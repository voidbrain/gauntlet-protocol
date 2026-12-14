# EvalOpt and SkillOpt: what they offer Gauntlet and 🦺 Harness skills

F-041-T01, reading part only, 2026-12-14. The FreeHand against Claude Code runs are not part of this page. They need real model calls, and a hosted run needs the owner's OK first. Sources: the two project pages and their GitHub READMEs, read on 2026-12-14. The papers' numbers are as the pages report them and were not checked here. Everything below is a proposal. A follow-up becomes a record in the repository that owns it.

## EvalOpt

[EvalOpt](https://microsoft.github.io/EvalOpt/) (Microsoft with Fudan and others; MIT; research code with no release; arXiv 2612.02431) revises a seed evaluator for open-ended outputs from pairwise human preferences, with the model frozen. The evaluator is a JSON spec in three parts: a task sheet, observations with defined levels, and a preference program that scores them. A depth-first search tests one hypothesis at a time about where the evaluator is wrong (reweight, discover or correct). Each step is checked twice, "is it implemented?" and "does it help?" (a sign test on a held-out CHECK split). Steps are confirmed, staged or rolled back, and the final version is chosen on a CONFIRM split that no training decision sees. Reported result: held-out agreement with humans went from 61.5% to 69.6% over 19 domains. It needs an OpenAI-compatible endpoint with JSON-schema output, and it sends the task and candidate text to that provider.

| Idea | Fits | Why |
|---|---|---|
| Evaluator as an executable spec (observations with levels, then a scoring program) | Gauntlet judging: yes, as a design pattern | It matches the S+V checklist of image-generation and a future mesh judge. A judge answers fixed observations, and a deterministic program scores them. Gauntlet already keeps the scoring outside the model |
| Pairs picked where the signals disagree | Gauntlet: maybe, for rubric upkeep | Use it when a deterministic rubric and a model judge disagree on the same reply: those are the replies a person should label first. No owner data leaves the Mac if the judge is local |
| Task-disjoint FIT, CHECK and CONFIRM splits, and a stricter bar for each further selection | Gauntlet: yes | It extends the regression and holdout splits. Any rubric or judge tuning should be chosen on cases it was never tuned on. The public holdout limit (H1) still applies |
| Depth-first hypothesis search with rollback | Gauntlet: not now | It needs labelled preference pairs that Gauntlet does not have. Its graders are mostly exact, not preference-based |
| Critique-guided revision | Neither | It improves outputs, not measurement. That is outside an evaluation library |

## SkillOpt

[SkillOpt](https://microsoft.github.io/SkillOpt/) (Microsoft AgentOpt; MIT; v0.2.0 on PyPI; NeurIPS 2026 Spotlight; arXiv 2605.23904) treats a short skill document (300 to 2,000 tokens) as the trainable state of a frozen agent. The loop runs the skill on scored batches, reflects on successes and failures separately and proposes bounded add, delete or replace edits. It keeps a candidate only if a held-out score improves. Rejected edits go back to the optimizer as negative examples. Deployment adds no model calls: only the final `best_skill.md` ships. Backends include OpenAI-compatible endpoints and `claude_code_exec`. SkillOpt-Sleep (preview) runs the loop nightly for local coding agents.

| Idea | Fits | Why |
|---|---|---|
| Validation gate: an edit is kept only if held-out scores improve | 🦺 Harness skills: yes | A skill or rule change would be measured on cases it was not written from. The harness behaviour checks already compare runs. This adds "no gain, no merge" for skill text |
| Bounded edits ("textual learning rate") | 🦺 Harness skills: yes | It matches the harness rule against unattended rewrites of governing rules: small, reviewable diffs, never a full rewrite |
| Rejected-edit buffer | 🦺 Harness: maybe | Recording rejected rule or skill changes with their measured loss would stop the same proposal from coming back. Owner review stays required |
| Skill documents as the optimised artifact, scored by Gauntlet packs | Gauntlet: yes, as the scorer | Gauntlet packs could be the scored batches and the held-out gate for a consumer's skill or prompt. Gauntlet stays the measurement and the consumer owns the skill |
| SkillOpt-Sleep nightly self-evolution | Not now | It edits agent instructions unattended, which the harness forbids for governing rules. A scheduled job also needs the owner's OK |
| Transfer of a skill across models | Gauntlet: a measurement to offer | A pack run before and after a skill on two models shows whether the skill transfers. This needs real runs, so it waits for an explicit run request |

## Not done here

- FreeHand and Claude Code on 3 to 5 Gauntlet cases, with one hosted and one local model. It needs real model runs (an evaluation run needs the owner's approval), a hosted run that may cost money and a FreeHand install in a disposable folder. F-041-T01 stays open for that part.
