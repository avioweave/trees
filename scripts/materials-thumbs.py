#!/usr/bin/env python3
"""Generate ~200px review thumbnails for the materials catalog page.

Reads materials/<key>/{habitat.jpg,tree.png,leaf.png,reproductive.png,nut.png}
(512x512 originals, left untouched) and writes
docs/materials-catalog/thumbs/<key>-<kind>.jpg (or .png for RGBA sources to
keep transparency) at THUMB px on the long edge, for fast catalog loading.
The full 512x512 material maps (leaf/, bark/ seasonal PBR textures) are never
touched -- only these four/five catalog images get a small preview copy.
"""
import json
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MATERIALS = os.path.join(ROOT, "materials")
OUT = os.path.join(ROOT, "docs", "materials-catalog", "thumbs")
THUMB = 200

KINDS_JPG = [("habitat", "jpg")]
KINDS_PNG = [("tree", "png"), ("leaf", "png"), ("reproductive", "png"), ("nut", "png")]

def make_thumb(src_path, dst_path, is_jpg):
    with Image.open(src_path) as im:
        im = im.convert("RGB" if is_jpg else "RGBA")
        im.thumbnail((THUMB, THUMB), Image.LANCZOS)
        if is_jpg:
            im.save(dst_path, "JPEG", quality=82)
        else:
            im.save(dst_path, "PNG", optimize=True)

def main():
    manifest = json.load(open(os.path.join(MATERIALS, "manifest.json")))
    os.makedirs(OUT, exist_ok=True)
    count = 0
    for sp in manifest["species"]:
        key = sp["key"]
        sdir = os.path.join(MATERIALS, key)
        for kind, ext in KINDS_JPG + KINDS_PNG:
            src = os.path.join(sdir, f"{kind}.png" if kind != "habitat" else "habitat.jpg")
            if not os.path.exists(src):
                continue
            is_jpg = kind == "habitat"
            dst = os.path.join(OUT, f"{key}-{kind}.{'jpg' if is_jpg else 'png'}")
            make_thumb(src, dst, is_jpg)
            count += 1
    print(f"wrote {count} thumbnails to {OUT}")

if __name__ == "__main__":
    main()
