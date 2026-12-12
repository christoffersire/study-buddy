# Study Buddy

[Open Study Buddy](https://hudson-study-buddy.vercel.app/)

Study Buddy is a mobile-first practice app for the Certified Surgical Technologist (CST) exam. Start with six questions, see why each answer works and come back to anything you missed. Study at your own pace or try a timed practice set.

[![Study Buddy home screen with flashcards, quick quizzes, review and practice exams](docs/study-buddy.png)](https://hudson-study-buddy.vercel.app/)

## Get started

Open the app and choose **Start quick quiz**. Tap **Save & exit** to pause, then **Resume session** to pick up where you left off. After a round, choose **Review** to revisit missed questions and flashcards marked **Study again**.

On iPhone, open the link in Safari and choose **Share → Add to Home Screen**. Open the installed app online once and check for **Ready offline** in Settings. Reference links still need internet access.

The app uses React, TypeScript and Vite. Fonts, illustrations, questions and explanations are bundled locally. There’s no account, backend, analytics or remote grading service.

## Run and check

Use Node 22.14 or a compatible newer release. Run `npm ci` to install dependencies. The development server (`npm run dev`) skips the service worker. Build the production PWA and standalone review copy, then start the local preview.

```sh
npm run build
npm run preview -- --port 4273 --strictPort
```

Open the local preview at `http://127.0.0.1:4273/` or open `review/Study Buddy.html` directly after the build. The standalone file and hosted app keep separate progress. For browser tests, install Playwright WebKit once and use an installed copy of Chrome. The tests start a preview if needed.

```sh
npx playwright install webkit
npm test
npm run test:browser
```

The build creates a versioned offline cache from the files in `dist`. New versions take effect after all old windows close and the updated worker activates. On a secure origin, open Settings and look for **Ready offline** before going offline. External reference links still need internet access. After adding the app to a phone’s home screen, open the installed copy online once.

## Study behavior

- Flashcards use 35 terms in four categories. **Got it** and **Study again** update the last rating.
- Core quizzes draw from five six-question sets. A quick quiz favors less-practiced items and brings back missed questions. Each quiz moves from Learn to Apply to Prepare, with shuffling within each level.
- Review includes missed questions, unanswered timed items and cards marked for more study. The latest result determines whether an item is still in review.
- Exams offer 12 additional scenarios, 30 core items or all 42. The optional practice timer allows one minute per item and keeps running after exit. It counts a selected choice at expiry. Skipped items lower that exam score but do not count as attempted answers in overall accuracy.
- One session can be resumed per browser. Replacing a session keeps submitted answers. Progress shows lifetime accuracy on submitted answers, the latest correct count by topic and up to 30 completed sessions. Data stays in local storage. Clearing site data or changing the browser, device or site address can remove access to it.

## Content and limitations

The material was adapted from the supplied vocabulary list, worksheet and phone slides. The slides and worksheet repeat the same prompts. See the [card notes](docs/cards.md), [question review](docs/questions.md) and [additional scenarios](docs/scenarios.md). Stable IDs preserve progress across minor wording edits.

The [NBSTSA outline](https://www.nbstsa.org/uploads/2024_CST_ECO.pdf) spans perioperative care, ancillary duties and basic science. This app concentrates on perioperative care and selected safety, equipment and basic science concepts. Anatomy, pharmacology, equipment processing and specialty procedures need broader study. See the [official exam preparation guide](https://www.nbstsa.org/cst-prepare-for-exam). These independent exercises have no clinician sign-off or official endorsement.

## Hosting

The production build is a static website. Run `npm run build` and serve the contents of `dist` at the root of an HTTPS domain. The service worker caches only the app files. A separate installation or browser has its own study history.
