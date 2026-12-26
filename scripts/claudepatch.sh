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
  # "dfx deploy frontend" also builds and upgrades the backend, because dfx.json lists it as a dependency of the
  # frontend. This script must never touch the backend, so for this one deploy the dependency is taken out of
  # dfx.json, and put back afterwards (also if the deploy is stopped).
  cp dfx.json /tmp/dfx.json.keep
  trap 'cp /tmp/dfx.json.keep dfx.json' EXIT INT TERM
  node -e 'const fs=require("fs");const d=JSON.parse(fs.readFileSync("dfx.json","utf8"));delete d.canisters.frontend.dependencies;fs.writeFileSync("dfx.json",JSON.stringify(d,null,2))'
  dfx deploy frontend --network ic --yes 2>&1 | tail -8
  cp /tmp/dfx.json.keep dfx.json
  trap - EXIT INT TERM
  echo "== Done. Hard refresh the page."
}
main "$@"
exit $?
