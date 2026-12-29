#!/bin/zsh
# Checks finished quiz videos: ./check.sh videos-folder picture-folder name ...
V=$1; O=$2; shift 2; cd "$(dirname "$0")"; mkdir -p $O
for n in $@; do f=$V/Showme-quiz-$n.mp4
  want=$(python3 -c "import json;print(json.load(open('plans/$n.json'))['T']['dur'])")
  info=$(ffprobe -v error -show_entries stream=codec_name,width,height,pix_fmt,avg_frame_rate -of csv=p=0 $f | tr '\n' ' '); len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $f)
  loud=$(ffmpeg -hide_banner -nostats -i $f -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):" | tail -2 | tr -s ' ' | tr '\n' ' ')
  bad=$(ffmpeg -hide_banner -nostats -i $f -vf blackdetect=d=0.1:pix_th=0.1 -af silencedetect=n=-50dB:d=0.7 -f null - 2>&1 | grep -E "black_start|silence_start" | wc -l | tr -d ' ')
  err=$(ffmpeg -v error -i $f -f null - 2>&1 | wc -l | tr -d ' ')
  echo "$n | plan $want got $len | $info|$loud| dark or silent parts $bad | errors $err"
  ffmpeg -y -loglevel error -i $f -vf "fps=1,scale=120:-1,tile=20x1" -frames:v 1 $O/$n.jpg
done
