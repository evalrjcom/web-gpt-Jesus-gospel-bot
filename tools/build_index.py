"""Generate a sorted inverted index of canonical zero-based verse numbers."""
import base64
import json
import re
from collections import defaultdict
from pathlib import Path

root = Path(__file__).resolve().parents[1]
postings = defaultdict(bytearray)
previous = {}
verse_id = 0
for book in json.loads((root / "bible.json").read_text()):
    for chapter in book["chapters"]:
        for verse in chapter:
            text = verse.replace("[JESUS]", "").lower().replace("æ", "ae")
            for word in set(re.findall("[a-z0-9]+", text)):
                delta = verse_id - previous.get(word, 0)
                previous[word] = verse_id
                while delta >= 128:
                    postings[word].append((delta & 127) | 128)
                    delta >>= 7
                postings[word].append(delta)
            verse_id += 1
with (root / "search-index.json").open("w") as output:
    json.dump({w: base64.b64encode(postings[w]).decode() for w in sorted(postings)},
              output, separators=(",", ":"))
