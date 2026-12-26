# TechVerse

Explore technology and discover tomorrow through lessons, quizzes, a coding playground, and games.

## Run locally

With Node.js installed, run `npm start` and open <http://localhost:3000>. Set `PORT` to use a different port. No dependencies or build step are required.

Run the focused checks with `npm test`. Named profiles, XP, streaks, saved discoveries, and other progress are stored in browser local storage on the current device; clearing browser data removes them. Profiles are local, not sign-in accounts, and do not sync between devices. The playground runs user code in a sandboxed preview.

## Publish the public site

The site can be published at <https://koa1acoder.github.io/TechVerse/>. After this change is merged into `main`, open the repository's **Settings → Pages** and set the build and deployment source to **GitHub Actions**. The **Deploy TechVerse** workflow will then publish the static site after each push to `main` (or when manually run from the Actions tab). The first deployment may take a few minutes.
