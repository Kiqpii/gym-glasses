#!/bin/bash
# bash encode.sh <work> <clips folder> <id>: picture + sound, two passes, below 3 MB
set -e
raw=$1/raw/$3; out=$2/$3.webm; sound=$1/sound/$3.wav
seconds=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$sound")
kbit=$(python3 -c "print(int(min(1100, 2.72 * 8000 / $seconds - 56)))")
video="-c:v libvpx-vp9 -b:v ${kbit}k -pix_fmt yuv420p -g 48 -row-mt 1 -tile-columns 2 -threads 4"
ffmpeg -loglevel error -y -i "$raw.mkv" -an $video -cpu-used 4 -pass 1 -passlogfile "$raw" -f null -
ffmpeg -loglevel error -y -i "$raw.mkv" -i "$sound" -map 0:v -map 1:a -map_metadata -1 $video -cpu-used 3 -pass 2 -passlogfile "$raw" -c:a libopus -b:a 48k -ac 1 "$out"
# The same clip for iPhones that cannot play WebM
ffmpeg -loglevel error -y -i "$out" -c:v libx264 -preset medium -crf 30 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart "$2/$3.mp4"
rm -f "$raw"-0.log
