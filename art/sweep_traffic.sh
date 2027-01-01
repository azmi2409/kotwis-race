#!/bin/sh
# Proves the traffic always leaves a way to the arch (the flag traffic_paths_ok is `winnable` and `pads_on_path` run on
# the finished rows) for a range of seeds, without the unit tests (they need clang 16).
# Usage, from the game folder: ORC_HOME=... sh art/sweep_traffic.sh FIRST LAST
first=${1:-200}; last=${2:-359}; tmp=.orc/sweep; rm -rf "$tmp"; mkdir -p "$tmp"
for s in $(seq "$first" "$last"); do
  printf 'seed %s\nwait 1\nexpect traffic_paths_ok = true\nexpect rows >= 35\nexpect pads >= 5\n' "$s" > "$tmp/p$s.play"
done
node "${ORC:-/projects/sandbox/orc-blood/cli/orc.mjs}" play "$tmp"/*.play | tail -3
rm -rf "$tmp"
