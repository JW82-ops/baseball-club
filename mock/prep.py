# 생성 그림을 시안용으로 정리 (샌드박스 로컬에만 둠)
from PIL import Image, ImageFilter
import os
H = os.path.expanduser('~')
G, B = H + '/gen/', H + '/bcst/assets/'
os.makedirs(B + 'ui/office/room', exist_ok=True)
for i in (1, 2, 3):
    Image.open(f'{G}s{i}.png').convert('RGB').resize((1280, 720), Image.LANCZOS).save(f'{B}ui/office/room/scout{i}.webp', quality=88)
for i in (1, 2, 3, 5):
    Image.open(f'{G}p{i}.png').convert('RGB').resize((2048, 1152), Image.LANCZOS).save(f'{G}plate{i}.webp', quality=88)
# 스카우트 팀장 흉상: 초록 배경 빼기
im = Image.open(G + 'sb.png').convert('RGBA'); px = im.load(); w, h = im.size
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        k = g - max(r, b)
        if k > 60: px[x, y] = (r, g, b, 0)
        elif k > 25:
            al = int(255 * (60 - k) / 35); px[x, y] = (r, min(g, max(r, b)), b, al)
bb = im.getbbox(); im = im.crop(bb)
im = im.resize((int(im.width * 360 / im.height), 360), Image.LANCZOS)
im.save(B + 'ui/scout.webp', quality=90)
print('ok', im.size)
