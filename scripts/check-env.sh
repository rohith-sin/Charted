#!/usr/bin/env bash
# Charted environment check. Run from the repo root: ./scripts/check-env.sh
set -u

ok=0; warn=0; fail=0
green() { printf '\033[32m✔\033[0m %s\n' "$*"; ok=$((ok+1)); }
yellow() { printf '\033[33m!\033[0m %s\n' "$*"; warn=$((warn+1)); }
red() { printf '\033[31m✘\033[0m %s\n' "$*"; fail=$((fail+1)); }

# major_version "v22.1.0" -> 22
major() { echo "$1" | sed -E 's/[^0-9]*([0-9]+).*/\1/'; }

echo "== Required tools =="
if command -v git >/dev/null; then green "git $(git --version | awk '{print $3}')"; else red "git missing"; fi

if command -v node >/dev/null; then
  v=$(node --version)
  if [ "$(major "$v")" -ge 22 ]; then green "node $v"
  elif [ "$(major "$v")" -ge 20 ]; then yellow "node $v (use 22, see .nvmrc: AWS SDK drops Node 20 in Jan 2027)"
  else red "node $v (need 22, see .nvmrc)"; fi
else red "node missing (install Node 22 LTS via nvm)"; fi

if command -v npm >/dev/null; then green "npm $(npm --version)"; else red "npm missing"; fi

# Optional. Skip the Windows Store "python3" stub, which prints "Python was not found".
v=""
for py in python3 python; do
  out=$($py --version 2>&1) || continue
  case "$out" in "Python 3."*) v=$(echo "$out" | awk '{print $2}'); break;; esac
done
if [ -n "$v" ]; then
  minor=$(echo "$v" | cut -d. -f2)
  if [ "$minor" -ge 11 ]; then green "python $v (optional)"; else yellow "python $v (optional; 3.11+ if used for Lambda)"; fi
else yellow "python not found (optional; the stack is TypeScript)"; fi

if command -v aws >/dev/null; then
  v=$(aws --version 2>&1 | awk '{print $1}' | cut -d/ -f2)
  if [ "$(major "$v")" -ge 2 ]; then green "aws-cli $v"; else red "aws-cli $v (need v2)"; fi
else red "aws-cli missing (install v2: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)"; fi

echo; echo "== Optional tools =="
if command -v cdk >/dev/null; then green "aws-cdk $(cdk --version 2>/dev/null | awk '{print $1}')"; else yellow "aws-cdk not installed (npm i -g aws-cdk), needed if we use CDK"; fi
if command -v docker >/dev/null; then green "docker $(docker --version | awk '{print $3}' | tr -d ,)"; else yellow "docker not installed (only needed for some Lambda builds)"; fi

echo; echo "== AWS account =="
if command -v aws >/dev/null; then
  profile="${AWS_PROFILE:-default}"
  if ident=$(aws sts get-caller-identity --output text --query '[Account,Arn]' 2>/dev/null); then
    green "profile '$profile' -> account $(echo "$ident" | awk '{print $1}')"
    echo "    identity: $(echo "$ident" | awk '{print $2}')"
    echo "    region:   $(aws configure get region 2>/dev/null || echo '(unset, set ap-southeast-2)')"
    case "$ident" in *":root"*) red "You are signed in as ROOT. Sign in as a project member with: aws login --profile charted";; esac
  else
    yellow "profile '$profile' has no valid credentials (run: aws login --profile charted, then export AWS_PROFILE=charted)"
  fi
fi

echo; echo "Summary: $ok ok, $warn warnings, $fail missing/failed"
[ "$fail" -eq 0 ]
