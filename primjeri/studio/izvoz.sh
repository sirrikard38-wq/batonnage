#!/bin/bash
# Izvoz aplikacije za primjer „Studio” (bez trake i plutanja – njih umeće slozi.mjs)
cd /tmp/claude-0/s/678813038723/scratchpad/wt-studio || exit 1
rm -rf dist
CI=1 EXPO_OFFLINE=1 EXPO_PUBLIC_STRESS=1 npx expo export --platform web 2>&1 | tail -3
ls -la dist/_expo/static/js/web/ | tail -3
