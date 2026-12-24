"""Shrinks a folder of screenshots into a few JPEG sheets and prints them as text, so a build can be looked over straight from its log.
python3 scripts/ios/contact_sheet.py shots            prints them
python3 scripts/ios/contact_sheet.py --read log.txt out   turns a saved log back into pictures"""
import base64, glob, io, os, re, sys

if sys.argv[1] == '--read':
    text = open(sys.argv[2], errors='replace').read()
    os.makedirs(sys.argv[3], exist_ok=True)
    for name in sorted(set(re.findall(r'SHEET (\S+) 0 ', text))):
        parts = sorted((int(n), data) for n, data in re.findall(rf'SHEET {re.escape(name)} (\d+) (\S+)', text))
        open(f'{sys.argv[3]}/{name}.jpg', 'wb').write(base64.b64decode(''.join(d for _, d in parts)))
        print(name)
    sys.exit()

from PIL import Image, ImageDraw
files = sorted(glob.glob(sys.argv[1] + '/*.png'))
for kind, group, per, height in (('widgets', [f for f in files if '/widget-' in f], 16, 300), ('screens', [f for f in files if '/widget-' not in f], 8, 760)):
    for n in range(0, len(group), per):
        pictures = []
        for f in group[n:n + per]:
            p = Image.open(f).convert('RGBA'); p.thumbnail((700, height)); back = Image.new('RGB', p.size, '#777777'); back.paste(p, mask=p.split()[3]); pictures.append((os.path.basename(f), back))
        cols = 4; wide = max(p.width for _, p in pictures) + 10; tall = max(p.height for _, p in pictures) + 20; rows = -(-len(pictures) // cols)
        sheet = Image.new('RGB', (cols * wide, rows * tall), '#777777'); draw = ImageDraw.Draw(sheet)
        for i, (name, p) in enumerate(pictures):
            x, y = i % cols * wide + 5, i // cols * tall + 15; sheet.paste(p, (x, y)); draw.text((x, y - 13), name, fill='white')
        out = io.BytesIO(); sheet.save(out, 'JPEG', quality=62); text = base64.b64encode(out.getvalue()).decode()
        for i in range(0, len(text), 4000): print(f'SHEET {kind}-{n // per} {i // 4000} {text[i:i + 4000]}')
