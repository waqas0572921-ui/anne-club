"""Generates the MESH WORKFLOW logo (square, rounded corners) in every size the build needs."""
import os, sys
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.dirname(os.path.abspath(__file__))

def logo(size):
    S = 1024
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    grad = Image.new("RGBA", (S, S))
    gp = grad.load()
    for y in range(S):
        for x in range(S):
            t = (x + y) / (2 * S)
            r = int(0x7a + (0xff - 0x7a) * t * 0.85); g = int(0x45 + (0x7a - 0x45) * t * 0.6); b = int(0xf0 + (0xd9 - 0xf0) * t)
            gp[x, y] = (r, g, b, 255)
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=230, fill=255)
    img.paste(grad, (0, 0), mask)
    # glass highlight
    hl = Image.new("L", (S, S), 0)
    ImageDraw.Draw(hl).ellipse([-300, -700, S + 300, 420], fill=70)
    hl = Image.composite(hl, Image.new("L", (S, S), 0), mask)
    img = Image.composite(Image.new("RGBA", (S, S), (255, 255, 255, 255)), img, hl.point(lambda v: v)) if False else img
    white = Image.new("RGBA", (S, S), (255, 255, 255, 0)); white.putalpha(hl)
    img = Image.alpha_composite(img, white)
    # the M
    d = ImageDraw.Draw(img)
    m = [(210, 790), (210, 250), (330, 250), (512, 520), (694, 250), (814, 250), (814, 790), (694, 790), (694, 470), (540, 690), (484, 690), (330, 470), (330, 790)]
    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).polygon([(x + 10, y + 18) for x, y in m], fill=(40, 10, 90, 140))
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    img = Image.alpha_composite(img, shadow)
    ImageDraw.Draw(img).polygon(m, fill=(255, 255, 255, 255))
    return img.resize((size, size), Image.LANCZOS)

if __name__ == "__main__":
    big = logo(512)
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "..")
    big.save(os.path.join(ROOT, "logo_512.png"))
    big.save(os.path.join(out, "manager", "Assets", "mesh.ico"), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    big.resize((256, 256), Image.LANCZOS).save(os.path.join(out, "manager", "web", "logo.png"))
    big.resize((96, 96), Image.LANCZOS).save(os.path.join(out, "extension", "com.mesh.workflow", "assets", "logo.png"))
    big.resize((23, 23), Image.LANCZOS).save(os.path.join(out, "extension", "com.mesh.workflow", "assets", "icon_23.png"))
    big.save(os.path.join(out, "installer", "logo.png"))
    big.resize((55, 55), Image.LANCZOS).convert("RGB").save(os.path.join(out, "installer", "wizard_small.bmp"))
    print("logo ok")
