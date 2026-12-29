#!/bin/zsh
# Makes the team video. Needs Blender, ffmpeg, python3 with numpy and scipy, and `npm install` done in the main folder.
# ./make.sh   everything      ./make.sh film   pictures and sound, with the 3D pictures made last time      ./make.sh sound   only the sound
# The Singapore part needs the pitch video: PITCH=/path/to/it ./make.sh (without PITCH it looks in Downloads)
set -e
cd "$(dirname "$0")"; for PY in python3 /opt/homebrew/bin/python3.11 /opt/homebrew/bin/python3; do $PY -c "import numpy, scipy" 2>/dev/null && break; done
export TEAM_TMP=${TEAM_TMP:-${TMPDIR:-/tmp}/showme-team}; T=$TEAM_TMP; mkdir -p $T; B=(/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1)
if [[ -z $1 ]]; then
  [[ -f $T/shirt.pc2 && -f $T/shirt.blend ]] || { npx electron blender/art.js; $B --python blender/shirt.py -- $T sim > $T/sim.log }
  P=(); $B --python blender/shirt.py -- $T render 0 149 > $T/r1.log & P+=$!; $B --python blender/shirt.py -- $T render 150 299 > $T/r2.log & P+=$!
  $B --python blender/stickers.py -- $T render wide 0 299 > $T/r3.log & P+=$!; $B --python blender/stickers.py -- $T render tall 0 299 > $T/r4.log & P+=$!; for p in $P; do wait $p; done
fi
if [[ $1 != sound ]]; then
  pitch/cut.sh ${PITCH:-$HOME/Downloads/showme-pitcn.mp4}
  job() { npx electron ../film/render.js '{"film":"../team/team.js","W":'$2',"H":'$3',"fps":60,"n":16,"crf":16,"out":"'$T/$1.mp4'"}' }
  job wide 1920 1080 & A=$!; job tall 1080 1920; wait $A
fi
$PY sound.py $T/a.wav; ../film/level.sh $T/a.wav $T/music.wav
for k in wide tall; do ffmpeg -y -loglevel error -i $T/$k.mp4 -i $T/music.wav -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart ../Showme-team-$k.mp4 && echo Showme-team-$k.mp4; done
