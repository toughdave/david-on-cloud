# Draws the switch, manual and padlock with every frame of their motion (about 25 minutes).
# Run in this folder on Linux with g++, after `python more.py`.
set -e
g++ -O3 -march=native -ffast-math -o scene scene.cpp -lpthread; mkdir -p sw mn lk
p() { python3 -c "print(round($1,4))"; }
SWITCH=0 ./scene sw/full.bin 1536 170 term2.rgb panel.rgb; MANUAL=0 ./scene mn/full2.bin 1536 170 pageL.rgb pageA.rgb
export CROP=.24,.18,.66,.74
LOCK=0 ./scene lk/bare.bin 1536 170 pageL.rgb pageB.rgb x; LOCK=0 ./scene lk/full.bin 1536 170 pageL.rgb pageB.rgb; LOCK=0 ./scene lk/b.bin 1200 120 pageL.rgb pageB.rgb x
for i in $(seq 0 13); do LOCK=$(p $i/13) ./scene lk/$i.bin 1200 70 pageL.rgb pageB.rgb; done
unset CROP
SWITCH=0 DOWN=1 ./scene sw/blank.bin 1200 130 term0.rgb panel.rgb x; CROP=.15,0,.68,.5 SWITCH=0 DOWN=1 ./scene sw/none.bin 1200 110 term1.rgb panel.rgb x
for i in $(seq 0 12); do CROP=.58,.58,1,1 DOWN=1 SWITCH=$(p $i/12) ./scene sw/$i.bin 1200 90 term0.rgb panel.rgb; done
export CROP=.10,.0,.86,.86
MANUAL=0 ./scene mn/B.bin 1200 120 pageL.rgb pageB.rgb; MANUAL=0 ./scene mn/A.bin 1200 120 pageL.rgb pageA.rgb
for i in $(seq 1 12); do MANUAL=$(p $i/13) LEAF=pageA.rgb ./scene mn/a$i.bin 1200 70 pageL.rgb pageB.rgb; done
