# Zero to JavaScript Teacher

A complete JavaScript course for someone who has never written code. It runs as a single web page in your browser, with no server and no account. It goes from "what is code?" all the way to closures, async/await, algorithms, the DOM, Git and finally **teaching** the material to others.

## Open it

Open `learn/index.html` in any modern browser (double-click it). Progress, your code and your written explanations are saved in that browser.

## What's inside

- **13 stages, 109 steps**: Welcome → First steps → Decisions → Functions → Loops → Arrays → Objects → Thinking like a programmer → Intermediate JS (closures, classes, errors, Map/Set, regex) → Async (promises, async/await, fetch) → Algorithms & data structures → The browser & real tools (DOM, events, VS Code, Git, a to-do project) → Mastery & teaching.
- **Read** lessons with runnable examples, written in plain language with analogies.
- **Code** exercises in a real editor. Your code runs in a background worker, so infinite loops can't freeze the page. Automatic checks show exactly what passes, with progressive hints, a model solution, and plain-English explanations of common errors.
- **Quizzes** (111 questions) with an explanation for every answer; 70% to pass.
- **Teach it back** steps: write an explanation in your own words, self-check it against key points, and compare it with an example explanation.
- **Review**: spaced practice that brings back old quiz questions, with the ones you missed more often.
- **Glossary** of 81 terms, a **Playground**, and curated free resources for every stage (MDN, javascript.info, Eloquent JavaScript, freeCodeCamp, The Odin Project, CS50, YouTube searches for the best-known explainers).

## Editing the course

The lessons live in plain-text files in `src/`. After editing them, rebuild `course.js`:

```
node build.js
```

The format is documented at the top of `build.js`. Each code exercise has a model solution and checks, and the build refuses malformed lessons.
