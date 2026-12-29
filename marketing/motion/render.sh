#!/bin/sh
# Makes both videos. Usage: ./render.sh path/to/hyperframes work-folder [wide|tall]
# HyperFrames does not follow links out of its folder, so each size gets a real copy of the files in the work folder.
set -e; HF=$1; OUT=$2; cd "$(dirname "$0")"; export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1
for s in ${3:-wide tall}; do
  mkdir -p "$OUT/$s"; cp -R assets film.js style.css "$OUT/$s/"
  if [ "$s" = tall ]; then cp tall/index.html "$OUT/$s/"; else cp index.html "$OUT/$s/"; fi
  "$HF" render "$OUT/$s" -o "$OUT/$s.mp4" --fps 30 --quality delivery
done
