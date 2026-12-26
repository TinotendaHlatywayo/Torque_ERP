#!/usr/bin/env python3
"""Make image backgrounds transparent. Originals are never changed.

Install:  pip install "rembg[cpu]" pillow
Run:      python remove_backgrounds.py /path/to/ai_images
Test few: python remove_backgrounds.py /path/to/ai_images --limit 5
"""
import argparse
from pathlib import Path

from PIL import Image, ImageOps
from rembg import new_session, remove


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path, help="folder with the images")
    parser.add_argument("--out", type=Path, help="default: <source>_transparent")
    parser.add_argument("--format", choices=["png", "webp"], default="webp")
    parser.add_argument("--model", default="isnet-general-use")
    parser.add_argument("--limit", type=int, help="only process the first N images")
    parser.add_argument("--force", action="store_true", help="redo finished images")
    args = parser.parse_args()

    source = args.source.resolve()
    if not source.is_dir():
        parser.error(f"not a folder: {source}")
    out = args.out or source.with_name(source.name + "_transparent")
    out.mkdir(parents=True, exist_ok=True)

    files = sorted(p for p in source.iterdir()
                   if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"})[:args.limit]
    session = new_session(args.model)  # downloads the model on first run
    failed = []

    for number, path in enumerate(files, 1):
        target = out / f"{path.stem}.{args.format}"
        if target.exists() and not args.force:
            continue
        print(f"[{number}/{len(files)}] {path.name}", flush=True)
        try:
            with Image.open(path) as image:
                image = ImageOps.exif_transpose(image).convert("RGB")
                remove(image, session=session, post_process_mask=True).save(target)
        except Exception as error:
            failed.append(path.name)
            print(f"   failed: {error}")

    print(f"\nDone. Output: {out}")
    if failed:
        print(f"{len(failed)} failed: {', '.join(failed)}")


if __name__ == "__main__":
    main()
