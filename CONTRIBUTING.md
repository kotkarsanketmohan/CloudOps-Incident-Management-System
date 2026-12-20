# Review and publication

Keep sample records fictional. Work on a feature branch, write a regression test for each bug and review the diff before committing. Run npm run format, npm run lint, npm test and npm run build. Review the development log and remove any sensitive data.

For the initial submission, complete the Code0 sessions and update the README. Create an empty public GitHub repository named CloudOps without an initial README. Use the following from the extracted project folder, substituting your own GitHub username.

```powershell
git init
git add .
git status --short
git diff --cached --stat
```

Check that no private .env files, tokens, personal records, dependency directories or database exports are staged. The .env.example files contain only examples. When satisfied, continue.

```powershell
git commit -m "Build CloudOps incident management workspace"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/CloudOps.git
git push -u origin main
```

Open the repository in a signed-out browser. Verify the screenshots and CI status. Share the public repository URL with the recruiter. Do not publish a live environment with demo accounts.
