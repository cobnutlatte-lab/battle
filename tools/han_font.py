# 한자 글꼴 만들기: 게임 글꼴(Galmuri11 줄인 판)에 한자가 없어서, 갈무리 원본(src_assets/fonts/Galmuri11.ttf, OFL)에서
# 게임 코드에 쓰인 한자만 골라 assets/Galmuri11-Han.woff2로 뽑음. index.html의 @font-face G가 한자 범위(unicode-range)에서만 이 파일을 씀
# 쓰는 법: python3 tools/han_font.py <게임 폴더>   (한자를 새로 쓰면 다시 돌려야 함)
import re, sys, glob, os
from fontTools import subset
root = sys.argv[1] if len(sys.argv) > 1 else '.'
txt = ''.join(open(f, encoding='utf-8').read() for f in glob.glob(os.path.join(root, '*.js')) + glob.glob(os.path.join(root, '*.html')))
han = sorted(set(re.findall(r'[\u3400-\u9fff\uf900-\ufaff]', txt)))
src = os.path.join(os.path.dirname(__file__), '..', 'src_assets', 'fonts', 'Galmuri11.ttf')
opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = []; opt.name_IDs = ['*']
f = subset.load_font(src, opt); s = subset.Subsetter(opt); s.populate(unicodes=[ord(c) for c in han]); s.subset(f)
out = os.path.join(root, 'assets', 'Galmuri11-Han.woff2'); subset.save_font(f, out, opt)
print(len(han), '자', ''.join(han), '→', out, os.path.getsize(out), 'B')
