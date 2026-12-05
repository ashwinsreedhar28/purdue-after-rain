# Releasing Purdue After Rain

## Story Mode preview

- Develop and test Story Mode on the `story-preview` branch. Commit and push Story Mode changes, including shared code changes made for the mode, to `public/story-preview` on GitHub. Use `npm run dev` for local playtesting.
- Keep this branch out of the live release until the owner explicitly authorizes publishing Story Mode to the live domain. While this restriction is active, do not merge or cherry-pick Story Mode changes into the live release branch, deploy the preview to Cloudflare, or remove the existing Story Mode exclusion from the production build. General instructions to deploy or push the latest changes do not authorize a Story Mode release.
- For mixed work, land independently releasable public-game changes through the live workflow below and keep Story Mode changes on `story-preview`.

## Live game

When delivering a live-game update, commit the work locally, publish the corresponding commits to the [public GitHub repository](https://github.com/joonyeoup/purdue-after-rain), and deploy the tested build to [the live site](https://purdue-after-rain.kim3649.workers.dev/). Verify both destinations before calling the release complete.

- Run `npm run build`, `npm test`, and `CHECK_DIST=1 npm test`. Deploy the site using `wrangler.jsonc`. When the room server changes, deploy `wrangler.legacy.jsonc` first because it owns the shared Durable Object.
- The `public` Git remote has a separate publication history. Extend its `main` branch with corresponding commits from the local branch. Preserve commit order and messages, add a `Source-Commit` trailer, omit the workspace-only `.agents/` directory, and use the GitHub noreply address for public author and committer metadata. Keep the existing `origin` connected to the private workspace repository.
- Compare the public tree with the local release tree, allowing the `.agents/` exclusion. Verify the live HTML and bundled asset match the tested `dist/` build.
