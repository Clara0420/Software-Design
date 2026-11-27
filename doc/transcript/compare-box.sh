#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo 'usage: bash doc/transcript/compare-box.sh <code checkout> <config checkout>' >&2
  exit 2
fi
code_repo=$(cd "$1" && pwd)
config_repo=$(cd "$2" && pwd)
transcripts=$(cd "$(dirname "$0")" && pwd)
run_dir=$(mktemp -d)
trap 'rm -rf "$run_dir"' EXIT
mkdir "$run_dir/work"

(
  cd "$run_dir/work"
  node "$code_repo/dist/main.js" --commands stats,dir,box < "$transcripts/cli-box.txt" > "$run_dir/code.txt"
  mv flowchart-box.svg "$run_dir/code.svg"
  node "$config_repo/dist/main.js" --config "$config_repo/plugins.config.json" < "$transcripts/cli-box.txt" > "$run_dir/config.txt"
  mv flowchart-box.svg "$run_dir/config.svg"
)
cmp "$run_dir/code.txt" "$run_dir/config.txt"
cmp "$run_dir/code.svg" "$run_dir/config.svg"
cmp "$run_dir/config.txt" "$transcripts/cli-box.expected.txt"
echo 'box: both transcripts and saved SVG match byte for byte'
