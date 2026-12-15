HomeGrid Netlify demo repair
Root cause: unanchored data/ ignore rule excluded src/data/ from GitHub. Restored browser-only demo provider and changed ignore rule to /data/.
Upload all files, including src/data, to the existing GitHub repository. Netlify: npm run build, dist, VITE_HOMEGRID_DEMO_MODE=true. Redeploy latest commit.
Verified: original local workflow tests passed using Node 22 native TypeScript stripping. Run node --experimental-strip-types tests/local-demo-check.ts to repeat.
Full Vite build and browser deployment were not verified because dependencies could not be installed in the execution environment.
Demo only: browser storage, simulated authentication, OTP, payments and role checks are not production security. Do not enter real personal information. Assist uses offline catalog matching, not Gemini or image analysis. Production backend remains unchanged.
