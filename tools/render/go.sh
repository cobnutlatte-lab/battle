for n in $*; do gcc -O3 -march=native -ffast-math -fopenmp -DSCENE="\"s_$n.h\"" main.c -o r_$n -lm 2>&1 | grep -E "error" ; s=$SECONDS; ./r_$n $n.raw; echo $n $((SECONDS-s))s; done; python3 post.py $*
python3 - $* <<'P'
import sys
from PIL import Image
k=sys.argv[1:];c=1 if len(k)<2 else 2;S=Image.new('RGB',(720*c,405*(-(-len(k)//c))))
for i,n in enumerate(k):S.paste(Image.open(n+'.png').convert('RGB'),(i%c*720,i//c*405))
S.save('sheet.png')
P
