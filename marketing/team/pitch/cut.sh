#!/bin/zsh
# cut.sh pitch.mp4 — takes the parts of the Singapore pitch that the team video uses: three lines of speech, the applause, and the pictures.
set -e; IN=${1:-$HOME/Downloads/showme-pitcn.mp4}; IN=${IN:A}; cd "$(dirname "$0")"
say(){ ffmpeg -v error -y -i $IN -af "atrim=$2:$3,asetpts=PTS-STARTPTS,pan=mono|c0=c0,highpass=f=100,afftdn=nr=16:nf=-42:tn=1,equalizer=f=260:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=0.9:g=4,afade=t=in:d=$4,areverse,afade=t=in:d=0.12,areverse,loudnorm=I=-19:TP=-2:LRA=7" -ar 48000 ../voices/$1.wav; }
say pitch-gap 1.56 5.24 0.02; say pitch-help 9.67 13.72 0.025; say pitch-aging 45.54 51.35 0.02
ffmpeg -v error -y -i $IN -af "atrim=51.62:53.26,asetpts=PTS-STARTPTS,pan=mono|c0=c0,highpass=f=150,afade=t=in:d=0.03" -ar 48000 ../voices/applause.wav
T=${TEAM_TMP:?}; rm -f $T/pitch-*.jpg(N)
# the numbers in the names are the frames of the pitch video (30 a second)
for r in 1.0:6.3 9.0:15.2 16.0:19.0 27.0:30.0 44.8:53.2; do a=${r%:*}; b=${r#*:}; n=$(printf '%.0f' $((a*30))); ffmpeg -v error -y -i $IN -vf "trim=$a:$b,setpts=PTS-STARTPTS,scale=1920:1080:flags=lanczos,unsharp=5:5:0.5:5:5:0,colorbalance=rm=0.02:gm=-0.035:bm=0.05:rh=0.01:gh=-0.02:bh=0.02,eq=contrast=1.05:saturation=1.05" -r 30 -start_number $n -q:v 2 $T/pitch-%04d.jpg & done; wait
