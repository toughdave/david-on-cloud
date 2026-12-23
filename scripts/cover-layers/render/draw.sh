# Draws the two rendered covers. Run in this folder on Linux with g++, after `python tex.py`.
set -e
g++ -O3 -march=native -ffast-math -o scene scene.cpp -lpthread; mkdir -p fr; T="full.rgb sheet.rgb"
./scene full.bin 1536 220 $T; ./scene plate.bin 1536 220 blank.rgb sheet.rgb x
export CROP=.34,.30,.81,.91
ARROW=1 ./scene abare.bin 1200 160 $T x; ARROW=1 ./scene abareL.bin 1536 200 $T x; ARROW=1 ./scene arrowL.bin 1536 220 $T
for i in $(seq 0 23); do ARROW=$(python3 -c "print(.07+.93*$i/23)") ./scene fr/$i.bin 1200 80 $T; done
