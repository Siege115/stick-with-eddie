#!/bin/bash
# assemble.sh <partsdir> <mix.wav> <out.mp4>: join picture parts, master to -14 LUFS / true peak under -1 dB, mux
set -e
parts=$1; mix=$2; out=$3; t=$(mktemp -d)
for f in $(ls "$parts"/p*.mp4 | sort); do echo "file '$(realpath "$f")'"; done > $t/l.txt
I=$(ffmpeg -hide_banner -nostats -i "$mix" -af ebur128=framelog=quiet -f null - 2>&1 | awk '/I:/{v=$2}END{print v}')
G=$(python3 -c "print(round(-14-($I),2))")
ffmpeg -y -loglevel error -f concat -safe 0 -i $t/l.txt -i "$mix" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 17 -maxrate 18M -bufsize 36M -pix_fmt yuv420p -r 24 -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
 -af "volume=${G}dB,alimiter=limit=0.84:level=disabled" -ar 48000 -c:a aac -b:a 256k -movflags +faststart -shortest "$out"
rm -r $t; echo "gain ${G} dB -> $out"
