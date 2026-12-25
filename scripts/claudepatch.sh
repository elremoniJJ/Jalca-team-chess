#!/usr/bin/env bash
# One-phrase patch deploy: merges my latest patches and deploys the FRONTEND only.
main() {
  set -e
  cd /workspaces/Jalca-team-chess
  if [ -n "$(git status --porcelain)" ]; then
    echo "== Saving your local edits first"
    git add -A && git commit -qm "wip (auto-saved before patch)"
  fi
  echo "== Fetching patches"
  git fetch origin claude-patches
  if ! git merge --no-edit origin/claude-patches; then
    git merge --abort || true
    echo "!! Merge conflict. Nothing was changed. Tell Claude."
    return 1
  fi
  echo "== Checking and building"
  cd src/frontend
  pnpm exec tsc --noEmit
  pnpm build
  cd ../..
  echo "== Deploying frontend"
  export DFX_WARNING=-mainnet_plaintext_identity
  dfx deploy frontend --network ic 2>&1 | tail -6
  echo "== Done. Hard refresh the page."
}
main "$@"
exit $?
