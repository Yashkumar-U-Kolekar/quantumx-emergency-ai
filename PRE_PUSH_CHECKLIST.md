# 🔒 PRE-PUSH CHECKLIST & GIT COMMANDS

This document contains the final checklist and the exact terminal commands required to safely push this project to GitHub.

## 🏁 LAST MINUTE HACKATHON CHECKS
Before executing the git commands below, manually verify the following locally:
- [ ] **Verify Live Demo:** Click "Run Demo" in the UI. Ensure it runs fully from Tick 0 to 50 without crashing.
- [ ] **Verify API Keys Locally:** Ensure your `.env` files are working and maps/agents load correctly on your machine.
- [ ] **Verify Routes Work:** Confirm that the cyan glowing route actually avoids the red hazard zones.
- [ ] **Verify Optimization Flow:** Ensure the QUBO convergence matrix updates dynamically during reroutes.
- [ ] **Verify No Contradictions:** Ensure the Communication Agent's SMS alerts match the Optimizer's selected route.
- [ ] **Verify Pitch Deck:** Read through `PITCH_DECK_CONTENT.md` and practice the 5-minute flow.
- [ ] **Verify README Screenshots:** Ensure you have added actual high-res screenshots to the `README.md` (Step 8) and committed the image files.

---

## 💻 AUTOMATED GIT COMMANDS

Copy and paste these commands into your terminal to securely initialize, commit, and push your repository.

### Step 1: Initialize and Purge Accidentally Tracked Secrets
Run these commands to ensure no `.env` files or caches are accidentally tracked in your commit history.

```bash
# Initialize git (if not already done)
git init

# Remove any accidentally tracked environment files from git cache
git rm -r --cached backend/.env frontend/.env .env credentials.json serviceAccountKey.json 2>/dev/null || true

# Remove any node_modules or python caches just in case
git rm -r --cached node_modules backend/__pycache__ 2>/dev/null || true
```

### Step 2: Verify Tracked Files
Double-check what git is about to commit to ensure no secrets are listed.

```bash
git status
```

### Step 3: Stage and Commit
If the status looks clean, stage all files and create the final submission commit.

```bash
git add .
git commit -m "feat: Initial commit - Secure & Intelligent Emergency Response System (Hackathon Submission)"
```

### Step 4: Branch and Remote Setup
Set the main branch and connect to your newly created GitHub repository.
*(Replace the URL below with your actual GitHub repository URL)*

```bash
git branch -M main
git remote add origin https://github.com/your-username/quantumx-emergency-ai.git
```

### Step 5: Final Push
Push the code to GitHub.

```bash
git push -u origin main
```

🎉 **Congratulations! Your project is now live on GitHub and ready for the judges!**
