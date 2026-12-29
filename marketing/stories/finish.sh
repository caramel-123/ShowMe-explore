#!/bin/zsh
# finish.sh cart|mouse out.mp4 — joins picture and sound into the file that gets posted (about 30 MB)
cd "$(dirname "$0")"; ffmpeg -y -loglevel error -i $1.mp4 -i $1.wav -map 0:v -map 1:a -c:v libx264 -preset medium -crf 21 -maxrate 5M -bufsize 10M -profile:v high -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -ar 48000 -movflags +faststart $2
