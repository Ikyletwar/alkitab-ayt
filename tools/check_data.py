#!/usr/bin/env python3
"""Validasi struktur dan anggaran ukuran data reader. Python stdlib saja."""

from __future__ import annotations

import gzip
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "data" / "manifest.json"
BOOKS = ROOT / "data" / "v1" / "books"


def fail(msg: str) -> None:
    raise SystemExit(f"GAGAL: {msg}")


def main() -> int:
    raw_manifest = MANIFEST.read_bytes()
    if raw_manifest.startswith(b"\xef\xbb\xbf"):
        fail("manifest mengandung BOM")
    manifest = json.loads(raw_manifest.decode("utf-8"))
    rows = manifest.get("b")
    if not isinstance(rows, list) or len(rows) != 66:
        fail(f"jumlah kitab {len(rows) if rows else 0}, harus 66")

    ids = [b[0] for b in rows]
    if len(set(ids)) != 66:
        fail("id kitab tidak unik")

    total_verses = 0
    total_gzip = 0
    sizes = []
    for row in rows:
        if len(row) != 5 or row[4] not in (0, 1):
            fail(f"baris manifest tidak valid: {row!r}")
        book_id, name, abbr, counts, testament = row
        if (testament == 0 and ids.index(book_id) > 38) or (testament == 1 and ids.index(book_id) < 39):
            fail(f"{book_id}: penanda perjanjian tidak sesuai urutan kanon")
        path = BOOKS / f"{book_id}.json"
        if not path.exists():
            fail(f"file kitab tidak ada: {path}")
        blob = path.read_bytes()
        if blob.startswith(b"\xef\xbb\xbf"):
            fail(f"BOM pada {path.name}")
        data = json.loads(blob.decode("utf-8"))
        chapters = data.get("c")
        if not isinstance(chapters, list) or len(chapters) != len(counts):
            fail(f"{book_id}: jumlah pasal {len(chapters or [])} != manifest {len(counts)}")
        for i, (chapter, expected) in enumerate(zip(chapters, counts), 1):
            if not isinstance(chapter, list) or len(chapter) != expected:
                fail(f"{book_id}:{i}: {len(chapter) if isinstance(chapter, list) else '?'} ayat != {expected}")
            for verse in chapter:
                text = verse[1] if isinstance(verse, list) else verse
                if not isinstance(text, str) or not text.strip():
                    fail(f"{book_id}:{i}: ayat kosong atau bukan teks")
                if "<t />" in text:
                    fail(f"{book_id}:{i}: markup AYT tidak dibersihkan")
        total_verses += sum(counts)
        z = len(gzip.compress(blob, mtime=0))
        total_gzip += z
        sizes.append((z, book_id))

    total_raw = sum(p.stat().st_size for p in BOOKS.glob("*.json"))
    if len(list(BOOKS.glob("*.json"))) != 66:
        fail("ada file kitab tambahan di folder data")
    if total_gzip > 1_900_000:
        fail(f"total gzip {total_gzip} melebihi anggaran 1,9 MB")

    avg = total_gzip / 66
    if avg > 45_000:
        fail(f"rata-rata gzip {avg:.0f} B melebihi 45 KB")

    print(f"OK: 66 kitab ({sum(1 for b in rows if b[4] == 0)} PL + {sum(1 for b in rows if b[4] == 1)} PB), {total_verses} ayat")
    print(f"Ukuran: {total_raw:,} B raw / {total_gzip:,} B gzip (rata-rata {avg:.0f} B)")
    print("Tiga kitab terbesar:", ", ".join(f"{n} {z:,} B" for z, n in sorted(sizes, reverse=True)[:3]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
