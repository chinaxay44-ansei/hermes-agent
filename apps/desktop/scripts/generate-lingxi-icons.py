from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
LABEL = "灵犀"

CANVAS = 1024
SCALE = 3
SIZE = CANVAS * SCALE


def font_candidates() -> list[Path]:
    return [
        Path(r"C:\Windows\Fonts\msyh.ttc"),
        Path(r"C:\Windows\Fonts\simhei.ttf"),
        Path(r"C:\Windows\Fonts\simsun.ttc"),
        Path("/System/Library/Fonts/PingFang.ttc"),
        Path("/System/Library/Fonts/STHeiti Medium.ttc"),
        Path("/System/Library/Fonts/STHeiti Light.ttc"),
        Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"),
        Path("/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc"),
        Path("/usr/share/fonts/truetype/wqy/wqy-microhei.ttc"),
    ]


def load_font(size: int) -> ImageFont.FreeTypeFont:
    for path in font_candidates():
        if not path.exists():
            continue
        try:
            return ImageFont.truetype(str(path), size=size)
        except OSError:
            continue
    raise RuntimeError("No CJK-capable font found for Lingxi icon generation.")


def text_size(draw: ImageDraw.ImageDraw, font: ImageFont.FreeTypeFont) -> tuple[int, int]:
    left, top, right, bottom = draw.textbbox((0, 0), LABEL, font=font)
    return right - left, bottom - top


def fit_font(draw: ImageDraw.ImageDraw) -> ImageFont.FreeTypeFont:
    max_width = int(SIZE * 0.68)
    max_height = int(SIZE * 0.38)
    for size in range(int(SIZE * 0.34), int(SIZE * 0.17), -12):
        font = load_font(size)
        width, height = text_size(draw, font)
        if width <= max_width and height <= max_height:
            return font
    return load_font(int(SIZE * 0.18))


def build_icon() -> Image.Image:
    image = Image.new("RGBA", (SIZE, SIZE), "#0F3D3E")
    draw = ImageDraw.Draw(image)

    margin = int(SIZE * 0.075)
    radius = int(SIZE * 0.19)
    draw.rounded_rectangle(
        (margin, margin, SIZE - margin, SIZE - margin),
        radius=radius,
        fill="#154E4A",
        outline="#F0D08A",
        width=max(8, int(SIZE * 0.012)),
    )
    draw.rounded_rectangle(
        (margin * 2, margin * 2, SIZE - margin * 2, SIZE - margin * 2),
        radius=int(radius * 0.62),
        outline="#2C7A70",
        width=max(4, int(SIZE * 0.006)),
    )

    font = fit_font(draw)
    left, top, right, bottom = draw.textbbox((0, 0), LABEL, font=font)
    width = right - left
    height = bottom - top
    x = (SIZE - width) / 2 - left
    y = (SIZE - height) / 2 - top - int(SIZE * 0.018)

    shadow_offset = int(SIZE * 0.012)
    draw.text((x + shadow_offset, y + shadow_offset), LABEL, font=font, fill="#092725")
    draw.text((x, y), LABEL, font=font, fill="#FFF7DF")

    accent_y = int(SIZE * 0.72)
    accent_w = int(SIZE * 0.28)
    accent_h = max(10, int(SIZE * 0.015))
    draw.rounded_rectangle(
        (
            (SIZE - accent_w) / 2,
            accent_y,
            (SIZE + accent_w) / 2,
            accent_y + accent_h,
        ),
        radius=accent_h // 2,
        fill="#F0D08A",
    )

    return image.resize((CANVAS, CANVAS), Image.Resampling.LANCZOS)


def write_icons(icon: Image.Image) -> None:
    outputs = [
        ROOT / "assets" / "icon.png",
        ROOT / "public" / "apple-touch-icon.png",
    ]
    for output in outputs:
        output.parent.mkdir(parents=True, exist_ok=True)
        icon.save(output)
        print(f"wrote {output}")

    ico_sizes = [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
    icon.save(ROOT / "assets" / "icon.ico", sizes=ico_sizes)
    print(f"wrote {ROOT / 'assets' / 'icon.ico'}")

    icns_sizes = [(16, 16), (32, 32), (64, 64), (128, 128), (256, 256), (512, 512), (1024, 1024)]
    icon.save(ROOT / "assets" / "icon.icns", sizes=icns_sizes)
    print(f"wrote {ROOT / 'assets' / 'icon.icns'}")


if __name__ == "__main__":
    write_icons(build_icon())
