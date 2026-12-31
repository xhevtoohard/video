#!/bin/bash
# sheet.sh film cols t1,t2,...  -> work/<film>.jpg
cd "$(dirname "$0")/.."; d=work/st_$1; rm -rf $d; node shared/render.mjs $1 $d --still $3 --scale 0.5 --workers 2; ffmpeg -v error -y -pattern_type glob -i "$d/*.jpg" -vf scale=${4:-380}:-1,tile=$2 -frames:v 1 work/$1.jpg
