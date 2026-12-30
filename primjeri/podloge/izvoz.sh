#!/bin/bash
# Izvoz aplikacije s grane primjer-podloge, pa slaganje primjera
S=/tmp/claude-0/s/678813038723/scratchpad; cd $S/wt-podloge || exit 1
rm -rf dist
CI=1 EXPO_OFFLINE=1 EXPO_PUBLIC_STRESS=1 npx expo export --platform web > $S/pod-izvoz.txt 2>&1; tail -1 $S/pod-izvoz.txt
node $S/podloge/slozi.mjs
