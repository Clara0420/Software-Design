#!/usr/bin/env bash
set -euo pipefail

transcripts=$(cd "$(dirname "$0")" && pwd)
repository=$(cd "$transcripts/../.." && pwd)
entry="$repository/dist/main.js"
fixtures="$repository/tests/fixtures"
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT

replay() {
  local suite=$1
  local code_plugins=$2
  local config=$3
  local artifact=$4
  local cwd="$scratch/$suite"
  mkdir "$cwd"
  case "$suite" in
    cli-1) cp "$transcripts/other.svg" "$cwd/other.svg" ;;
    cli-commands)
      mkdir "$cwd/fixtures"
      touch "$cwd/.hidden" "$cwd/example.txt"
      ;;
  esac

  (
    cd "$cwd"
    if [[ -n "$code_plugins" ]]; then
      node "$entry" --commands "$code_plugins" < "$transcripts/$suite.txt" > "$scratch/$suite-a.txt"
    else
      node "$entry" < "$transcripts/$suite.txt" > "$scratch/$suite-a.txt"
    fi
    if [[ -n "$artifact" ]]; then mv "$artifact" "$scratch/$suite-a.svg"; fi
    node "$entry" --config "$config" < "$transcripts/$suite.txt" > "$scratch/$suite-b.txt"
    if [[ -n "$artifact" ]]; then mv "$artifact" "$scratch/$suite-b.svg"; fi
  )

  cmp "$scratch/$suite-a.txt" "$scratch/$suite-b.txt"
  cmp "$scratch/$suite-a.txt" "$transcripts/$suite.expected.txt"
  if [[ -n "$artifact" ]]; then cmp "$scratch/$suite-a.svg" "$scratch/$suite-b.svg"; fi
  if [[ "$suite" == cli-1 ]]; then cmp "$scratch/$suite-a.svg" "$transcripts/demo.expected.svg"; fi
  printf '%s: output matches byte for byte\n' "$suite"
}

replay cli-1 '' "$fixtures/empty-plugins.config.json" demo.svg
replay cli-box 'stats,dir,box' "$transcripts/box-plugins.config.json" flowchart-box.svg
replay cli-commands 'stats,dir' "$fixtures/command-plugins.config.json" ''
