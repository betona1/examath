# -*- coding: utf-8 -*-
"""examath PWA 아이콘 생성기 (PIL).
셰프 아미고(햄스터 셰프) 느낌의 귀여운 아이콘을 오렌지 배경에 그린다.
고해상도(1024)로 그린 뒤 각 크기로 다운스케일 → 선명하게.
"""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "icons")
os.makedirs(OUT, exist_ok=True)

S = 1024  # 작업 캔버스


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def draw_bg(img, bleed):
    """오렌지 세로 그라데이션 배경. bleed=True면 꽉 채움(maskable), 아니면 둥근 사각형."""
    d = ImageDraw.Draw(img)
    top = (0xFF, 0xB8, 0x5C)
    bot = (0xF0, 0x82, 0x22)
    for y in range(S):
        d.line([(0, y), (S, y)], fill=lerp(top, bot, y / S))
    if not bleed:
        # 둥근 사각형 마스크 적용
        mask = Image.new("L", (S, S), 0)
        md = ImageDraw.Draw(mask)
        md.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255)
        img.putalpha(mask)


def draw_chef(img):
    d = ImageDraw.Draw(img, "RGBA")
    cx = S // 2
    cy = int(S * 0.54)
    fw = int(S * 0.40)  # 얼굴 반지름폭
    fh = int(S * 0.37)
    cream = (0xFD, 0xF1, 0xDC, 255)
    creamsh = (0xEA, 0xD8, 0xB8, 255)

    # 귀
    er = int(S * 0.16)
    for ex in (cx - int(fw * 0.72), cx + int(fw * 0.72)):
        ey = cy - int(fh * 0.78)
        d.ellipse([ex - er, ey - er, ex + er, ey + er], fill=cream)
        d.ellipse([ex - er // 2, ey - er // 2, ex + er // 2, ey + er // 2],
                  fill=(0xF6, 0xC9, 0xB0, 255))

    # 얼굴
    d.ellipse([cx - fw, cy - fh, cx + fw, cy + fh], fill=cream, outline=creamsh,
              width=6)

    # 볼(핑크)
    chr_ = int(S * 0.11)
    for bx in (cx - int(fw * 0.62), cx + int(fw * 0.62)):
        by = cy + int(fh * 0.18)
        d.ellipse([bx - chr_, by - chr_ // 1.4, bx + chr_, by + chr_ // 1.4],
                  fill=(0xFF, 0xAF, 0xB0, 190))

    # 눈
    ew, eh = int(S * 0.045), int(S * 0.07)
    for exx in (cx - int(fw * 0.34), cx + int(fw * 0.34)):
        ey = cy - int(fh * 0.02)
        d.ellipse([exx - ew, ey - eh, exx + ew, ey + eh], fill=(0x33, 0x27, 0x22, 255))
        # 눈 하이라이트
        d.ellipse([exx - ew + 6, ey - eh + 8, exx - ew + 22, ey - eh + 26],
                  fill=(255, 255, 255, 230))

    # 코
    nr = int(S * 0.032)
    d.ellipse([cx - nr, cy + int(fh * 0.12) - nr, cx + nr, cy + int(fh * 0.12) + nr],
              fill=(0xC9, 0x6A, 0x55, 255))

    # 입 (작은 곡선)
    my = cy + int(fh * 0.26)
    d.arc([cx - int(fw * 0.16), my - 20, cx + int(fw * 0.16), my + 40], 20, 160,
          fill=(0x8a, 0x50, 0x40, 255), width=8)

    # 빨간 셰프 두건 (이마 밴드 + 매듭)
    red = (0xE2, 0x48, 0x3B, 255)
    redsh = (0xC0, 0x37, 0x2C, 255)
    band_top = cy - int(fh * 0.86)
    band_bot = cy - int(fh * 0.34)
    # 밴드 본체를 얼굴 윗부분에 맞춰 둥근 사각형으로
    band = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(band)
    bd.rounded_rectangle([cx - fw + 10, band_top, cx + fw - 10, band_bot],
                         radius=40, fill=red)
    # 얼굴 타원으로 클리핑
    fmask = Image.new("L", (S, S), 0)
    fmd = ImageDraw.Draw(fmask)
    fmd.ellipse([cx - fw, cy - fh, cx + fw, cy + fh], fill=255)
    img.paste(band, (0, 0), Image.composite(band.split()[3], Image.new("L", (S, S), 0), fmask))
    # 매듭(옆쪽)
    kx = cx + int(fw * 0.9)
    ky = cy - int(fh * 0.5)
    d.ellipse([kx - 46, ky - 46, kx + 46, ky + 46], fill=red, outline=redsh, width=5)
    d.polygon([(kx, ky), (kx + 80, ky - 70), (kx + 90, ky + 10)], fill=red)
    d.polygon([(kx, ky), (kx + 80, ky + 80), (kx + 96, ky + 4)], fill=redsh)


def build(bleed, name, sizes):
    base = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    draw_bg(base, bleed)
    draw_chef(base)
    for sz in sizes:
        out = base.resize((sz, sz), Image.LANCZOS)
        path = os.path.join(OUT, name.format(sz=sz))
        out.save(path)
        print("saved", path)


build(bleed=False, name="icon-{sz}.png", sizes=[192, 512])
build(bleed=False, name="apple-touch-icon.png".replace("{sz}", ""), sizes=[180])
build(bleed=True, name="maskable-{sz}.png", sizes=[192, 512])
# 파비콘
build(bleed=False, name="favicon-{sz}.png", sizes=[32])
print("done")
