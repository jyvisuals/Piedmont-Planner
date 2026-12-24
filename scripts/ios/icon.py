"""Draws the app icon: three plants' years as strips, with the box that marks where you are.   python3 scripts/ios/icon.py"""
from PIL import Image, ImageDraw
S = 1024; K = 4; im = Image.new('RGB', (S * K, S * K), '#14121A'); d = ImageDraw.Draw(im)
B, G, P, Y = '#6DB3FF', '#74C947', '#B49CFF', '#FFC02E'
box = lambda a, c: d.rectangle([a[0] * K, a[1] * K, a[2] * K - 1, a[3] * K - 1], fill=c)
gap = 40; h = (S - 2 * gap) / 3
for r, row in enumerate([[(0, .4, B), (.4, .7, P), (.7, 1, Y)], [(0, .5, G), (.5, 1, Y)], [(0, .3, Y), (.3, .62, B), (.62, 1, G)]]):
    y = r * (h + gap)
    for a, b, c in row: box((a * S, y, b * S, y + h), c)
# the box: a black ring with a white one inside it, sitting on the middle strip where sowing turns to harvest
m = h + gap; cx = S / 2; w = 190
box((cx - w - 52, m - 52, cx + w + 52, m + h + 52), '#14121A'); box((cx - w, m, cx + w, m + h), '#FFFFFF')
box((cx - w + 40, m + 40, cx, m + h - 40), G); box((cx, m + 40, cx + w - 40, m + h - 40), Y)
im.resize((S, S), Image.LANCZOS).save('ios/App/Assets.xcassets/AppIcon.appiconset/icon.png')
