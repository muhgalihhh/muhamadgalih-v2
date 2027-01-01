#!/bin/bash
# run a blender python script headless; $1 = script, rest = args
D="$(cd "$(dirname "$0")" && pwd)"; s=$1; shift
timeout ${T:-110} "/mnt/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python-exit-code 3 --python "$(wslpath -w $D/$s)" -- "$@" 2>&1 | grep -vE "^(Fra:|Saved|Time:|$)" | grep -vE "Read prefs|quit" | tail -${N:-30}
