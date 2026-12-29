#!/bin/zsh
# The mother and son story, and the tall team video with the story in front. Needs Blender, ffmpeg, python3 with numpy, scipy and pillow.
# OUT=/some/folder ./make.sh    (about 20 minutes; run it again and it carries on from the last finished picture)
set -e; cd "${0:a:h}"; O=${OUT:-/tmp/showme-hook}; mkdir -p $O
python3 sound.py $O/story.wav $O/lips.json; ../film/level.sh $O/story.wav $O/story-level.wav
for s in cold town me daily callm calls yell blink alone a b c dot; do /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python story.py -- $O $s > $O/$s.log 2>&1; echo $s; done
python3 words.py $O $O/story.mp4
./join.sh $O
