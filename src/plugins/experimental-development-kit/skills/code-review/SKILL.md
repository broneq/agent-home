---

name: code-review
description: Reviews the local change - the branch against its base plus uncommitted work - with three independent reviewers and a judge, and reports broken intent, bugs, missing or unrealistic tests and outdated documentation without fixing them. Use when a change is finished, lint and tests have passed, and it is about to become a pull request, or when the user asks for a review. It costs several dollars, so do not run it for small edits on your own.
argument-hint: "[--base=<ref>] [issue, file or description of the intent]"
allowed-tools: Read Agent Skill(code-review) Skill(code-review *) Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git branch *) Bash(git merge-base *) Bash(git symbolic-ref *)
---

# Code review

Arguments: $ARGUMENTS

The result is a report. Do not fix anything, and do not run lint, types or the project's test suite: they ran before this review.

## 1. Base and intent

The base is the ref in `--base`, otherwise the default branch. On the default branch itself it is `HEAD`, and the change is the uncommitted work. Look at `git status --short` and `git diff --stat <base>...HEAD`, not at the code: the reviewers read it, and this conversation wrote much of it. With no change, say so and stop. When the base cannot be determined, ask for it.

The intent is what somebody said the change should do. Take it from the issue, file or text in the arguments, then from what the user asked for in this conversation, then from the commit messages. Write it as one sentence that names the source, such as `The change implements docs/issue-12.md.`, or as a few sentences when there is no document. A reviewer cannot open a GitHub issue that is only a number: fetch its text and include it. Never derive the intent from the code, because the review would then confirm that the code does what it does. With no source, say `No intent was stated.` and do not ask.

## 2. Three reviews at once

Start all three in one message. They must not know about each other, and you add no hints about what to look for: both make them find the same things.

1. **A plain review.** A `general-purpose` agent, in the background, with only this prompt. More instructions made reviews longer, not better.

   ```text
   Review the change on this branch against <base>, uncommitted work included. Report only, do not fix anything. <intent>
   ```

2. **Intent, tests and documentation.** `experimental-development-kit:reviewer`, in the background:

   ```text
   Base: <base>, uncommitted work included
   Intent: <intent>
   Language: <language of this conversation>
   ```

3. **The built-in review.** The `Skill` tool with the skill `code-review`, without a prefix, and the arguments `high <base>...HEAD <intent>`. Always give the level `high` first: without it the skill takes the last level the user typed, and `max` costs many times more. When there is uncommitted work, add `Uncommitted work belongs to the change.` When the tool refuses because the skill is turned off, go on with two reviews and say so in the answer.

When the change has more than about 4,000 changed lines without lockfiles and generated files, divide it into parts by directory, code together with its tests, and start reviews 1 and 2 once per part. Add `Review only <paths>; read the rest as context.` to their prompts.

## 3. The judge

When all reviews are in, start `experimental-development-kit:review-judge` with:

```text
Base: <base>, uncommitted work included
Intent: <intent>
Language: <language of this conversation>
Report file: .bdk/<branch with / replaced by ->/review/<n>.md

<each review, whole and unchanged, under a heading "Review 1", "Review 2", "Review 3">
```

`<n>` is the next free number. On the default branch, name the directory after the change. Pass on every review unshortened and without your opinion: what you leave out, nobody checks.

## 4. Answer

Give the judge's answer as it is, with the path of the report. Do not soften or drop a finding, also when you wrote the code: if you know a fact that disproves one, add it under the finding. Name a review that is missing.
