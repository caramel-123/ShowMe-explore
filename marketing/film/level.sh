#!/bin/zsh
# level.sh in.wav out.wav — brings a sound to -14 LUFS with peaks under -1.2 dB, without pumping
g=0; for k in 1 2 3; do i=$(ffmpeg -hide_banner -nostats -i $1 -af "volume=${g}dB,aresample=192000,alimiter=limit=0.86:attack=2:release=60:level=0,aresample=48000,ebur128=peak=true" -f null - 2>&1 | awk '/Integrated/{f=1} f&&/I:/{print $2; exit}'); g=$(printf '%.2f' $((g + (-14.0) - i))); done
ffmpeg -y -loglevel error -i $1 -af "volume=${g}dB,aresample=192000,alimiter=limit=0.86:attack=2:release=60:level=0,aresample=48000" $2
