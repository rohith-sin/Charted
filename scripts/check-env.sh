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
  if [ "$(major "$v")" -ge 20 ]; then green "node $v"; else red "node $v (need >= 20, see .nvmrc)"; fi
else red "node missing (install Node 22 LTS via nvm)"; fi

if command -v npm >/dev/null; then green "npm $(npm --version)"; else red "npm missing"; fi

PY=$(command -v python3 || command -v python || true)
if [ -n "$PY" ]; then
  v=$($PY --version 2>&1 | awk '{print $2}')
  minor=$(echo "$v" | cut -d. -f2)
  if [ "$(major "$v")" -eq 3 ] && [ "$minor" -ge 11 ]; then green "python $v"; else yellow "python $v (3.11+ recommended for Lambda)"; fi
else red "python3 missing"; fi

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
    echo "    region:   $(aws configure get region 2>/dev/null || echo '(unset, set ap-south-1)')"
    case "$ident" in *":root"*) red "You are signed in as ROOT. Use an IAM Identity Center or IAM user instead.";; esac
  else
    yellow "profile '$profile' has no valid credentials (run: aws configure sso --profile charted, then export AWS_PROFILE=charted)"
  fi
fi

echo; echo "Summary: $ok ok, $warn warnings, $fail missing/failed"
[ "$fail" -eq 0 ]
