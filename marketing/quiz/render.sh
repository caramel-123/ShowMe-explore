#!/bin/zsh
# Makes the quiz videos, one at a time. ./render.sh path/to/hyperframes work-folder out-folder [name ...]
# First: python3 build.py   (needs quiz.json, voice/ and ../motion, ../film)
HF=$1; W=$2; OUT=$3; shift 3; cd "$(dirname "$0")"; export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1; mkdir -p "$W" "$OUT"
N=($@); [[ ${#N} = 0 ]] && N=($(ls plans | sed 's/.json//'))
for n in $N; do
  python3 scenes.py plans/$n.json "$W/$n" || exit 1
  [[ -f "$W/$n/assets/sound.wav" ]] || { python3 sound.py plans/$n.json "$W/$n/raw.wav" && zsh ../film/level.sh "$W/$n/raw.wav" "$W/$n/assets/sound.wav" && rm "$W/$n/raw.wav"; } || exit 1
  "$HF" render "$W/$n" -o "$OUT/Showme-quiz-$n.mp4" --fps 30 --crf 19 --max-bitrate 9M > "$W/$n.log" 2>&1 && echo "$n $(ls -la "$OUT/Showme-quiz-$n.mp4" | awk '{print $5}')" || echo "$n FAILED"
done; echo finished
