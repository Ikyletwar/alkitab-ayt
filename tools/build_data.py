#!/usr/bin/env python3
"""Bangun data reader dari dataset AYT resmi (YLSA) menjadi JSON ringkas.

Pemakaian:
    python3 tools/build_data.py /path/ke/ayt.json

Sumber data: https://github.com/sabdacode/ayt (atau https://ayt.co/datasets)
Lisensi teks: AYT © YLSA — CC BY-NC-SA, penggunaan non-komersial.
Skrip ini hanya dipakai saat build, tidak dikirim ke browser.
"""

from __future__ import annotations

import json
import re
import sys
from collections import OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "v1" / "books"
MANIFEST = ROOT / "data" / "manifest.json"
DATA_VERSION = "ayt-2"

# 66 kitab, urutan kanonik Protestan. Indeks 0-38 = PL, 39-65 = PB.
NAMES = [
    "Kejadian", "Keluaran", "Imamat", "Bilangan", "Ulangan",
    "Yosua", "Hakim-hakim", "Rut", "1 Samuel", "2 Samuel",
    "1 Raja-raja", "2 Raja-raja", "1 Tawarikh", "2 Tawarikh", "Ezra",
    "Nehemia", "Ester", "Ayub", "Mazmur", "Amsal",
    "Pengkhotbah", "Kidung Agung", "Yesaya", "Yeremia", "Ratapan",
    "Yehezkiel", "Daniel", "Hosea", "Yoel", "Amos",
    "Obaja", "Yunus", "Mikha", "Nahum", "Habakuk",
    "Zefanya", "Hagai", "Zakharia", "Maleakhi",
    "Matius", "Markus", "Lukas", "Yohanes", "Kisah Para Rasul",
    "Roma", "1 Korintus", "2 Korintus", "Galatia", "Efesus",
    "Filipi", "Kolose", "1 Tesalonika", "2 Tesalonika",
    "1 Timotius", "2 Timotius", "Titus", "Filemon", "Ibrani",
    "Yakobus", "1 Petrus", "2 Petrus", "1 Yohanes", "2 Yohanes",
    "3 Yohanes", "Yudas", "Wahyu",
]

WS = re.compile(r"\s+")
TAG = re.compile(r"<t\s*/\s*>")


def clean(value: str) -> str:
    return WS.sub(" ", TAG.sub("", value or "")).strip()


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__, file=sys.stderr)
        return 2

    source = Path(sys.argv[1])
    rows = json.loads(source.read_text(encoding="utf-8"))
    if not isinstance(rows, list):
        raise SystemExit("Format sumber tidak dikenali: expected JSON array")

    grouped: dict[int, list[dict]] = OrderedDict()
    abbrs: dict[int, str] = {}
    for row in rows:
        n = int(row["book"])
        if not 1 <= n <= 66:
            raise SystemExit(f"Nomor kitab di luar kanon 66: {n}")
        grouped.setdefault(n, []).append(row)
        abbrs[n] = row["abbr"]

    if sorted(grouped) != list(range(1, 67)):
        raise SystemExit(f"Kanon 66 kitab tidak lengkap: {sorted(grouped)}")

    OUT.mkdir(parents=True, exist_ok=True)
    books = []
    ids_seen = set()
    for n in range(1, 67):
        verses = sorted(grouped[n], key=lambda r: (int(r["chapter"]), int(r["verse"])))
        chapters: list[list] = []
        counts: list[int] = []
        for row in verses:
            c = int(row["chapter"]) - 1
            while len(chapters) <= c:
                chapters.append([])
                counts.append(0)
            text = clean(row.get("text", ""))
            title = clean(row.get("title", ""))
            if not text and not title:
                raise SystemExit(f"Ayat kosong: kitab {n} pasal {c + 1}")
            # Judul perikop disimpan sebagai pasangan [judul, teks] agar tidak
            # ada key berulang di ~23 ribu ayat.
            chapters[c].append([title, text] if title else text)
            counts[c] += 1

        for chapter, count in zip(chapters, counts):
            if len(chapter) != count:
                raise SystemExit("Inkonsistensi jumlah ayat")

        book_id = abbrs[n].lower()
        if not re.fullmatch(r"[a-z0-9]{2,10}", book_id):
            raise SystemExit(f"Id kitab tidak valid: {book_id}")
        if book_id in ids_seen:
            raise SystemExit(f"Id kitab duplikat: {book_id}")
        ids_seen.add(book_id)
        payload = {"c": chapters}
        (OUT / f"{book_id}.json").write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        books.append([book_id, NAMES[n - 1], abbrs[n], counts, 0 if n <= 39 else 1])

    MANIFEST.write_text(
        json.dumps({"v": DATA_VERSION, "b": books}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"OK: {len(books)} kitab, {sum(sum(b[3]) for b in books)} ayat -> {OUT}")


if __name__ == "__main__":
    raise SystemExit(main())
