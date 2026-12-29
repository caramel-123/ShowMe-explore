#!/bin/zsh
# Makes all the videos. Needs ffmpeg, python3 with numpy and scipy, and `npm install` done in the main folder.
# ./make.sh          everything        ./make.sh sound   only the sound, put onto the pictures made last time
set -e
cd "$(dirname "$0")"; for PY in python3 /opt/homebrew/bin/python3.11 /opt/homebrew/bin/python3; do $PY -c "import numpy, scipy" 2>/dev/null && break; done; T=${FILM_TMP:-${TMPDIR:-/tmp}/showme-film}; mkdir -p $T; R=(npx electron render.js)
job() { $R '{"W":'$2',"H":'$3',"fps":60,"n":20,'$4',"out":"'$T/$1.mp4'"}' }
if [[ $1 != sound ]]; then
  ( job logo 1920 1080 '"sting":"sun","from":7.25,"to":12.33,"hold":2.1,"crf":15'; job logo-dark 1920 1080 '"sting":true,"from":7.25,"to":12.33,"hold":2.1,"crf":15'; job wide 1920 1080 '"crf":16' ) &
  A=$!; job tall 1080 1920 '"crf":16'; wait $A
fi
[[ $1 == pictures ]] && exit
$PY sound.py $T/a.wav; $PY sting.py $T/b.wav; ./level.sh $T/a.wav $T/music.wav; ./level.sh $T/b.wav $T/sting.wav
join() { ffmpeg -y -loglevel error -i $T/$1.mp4 -i $T/$2.wav -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart ../Showme-$3.mp4 && echo Showme-$3.mp4 }
join logo sting logo; join logo-dark sting logo-dark; join wide music ad-wide; join tall music ad-tall
