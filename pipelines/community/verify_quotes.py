"""Check that every quoted passage is verbatim from its source comment.

Quotes may skip text with an ellipsis ("…" or "..."); each part must appear in the
original, in order, with exact wording, case and punctuation (whitespace is normalized).

    python verify_quotes.py inputs/taylor-reviewed.json ../../data/reddit/abilene-1pf0ac8.json
    python verify_quotes.py inputs/shelby-reviewed.json ../../data/reddit/memphis-*.json

Thread files are Reddit threads saved as .json from a browser (kept in data/, not committed).
"""
import json
import re
import sys

ELLIPSIS = "…"


def comment_bodies(thread):
    bodies = {}

    def walk(node):
        if isinstance(node, dict):
            if node.get("kind") == "t1":
                bodies[node["data"]["id"]] = node["data"]["body"]
                walk(node["data"].get("replies"))
            else:
                for v in node.values():
                    walk(v)
        elif isinstance(node, list):
            for v in node:
                walk(v)

    walk(thread)
    return bodies


def _ws(text):
    return re.sub(r"\s+", " ", text).strip()


def is_verbatim(quote, body):
    body, pos = _ws(body), 0
    for part in quote.replace("...", ELLIPSIS).split(ELLIPSIS):
        part = _ws(part)
        if not part:
            continue
        i = body.find(part, pos)
        if i < 0:
            return False, part
        pos = i + len(part)
    return True, None


def main(case_path, *thread_paths):
    case = json.load(open(case_path))
    bodies = {}
    for path in thread_paths:
        bodies.update(comment_bodies(json.load(open(path))))
    failures = checked = 0
    for row in case["records"]:
        cid = re.search(r"/comment/([a-z0-9]+)/", row["source_url"]).group(1)
        if cid not in bodies:
            print(f"MISSING  {row['id']}: comment not in thread file")
            failures += 1
            continue
        passages = [("excerpt", row["excerpt"])]
        if row.get("quote"):
            passages.append(("quote", row["quote"]))
        passages += [(f"topic:{k}", v) for k, v in (row.get("quotes_by_topic") or {}).items()]
        for label, text in passages:
            checked += 1
            ok, part = is_verbatim(text, bodies[cid])
            if not ok:
                failures += 1
                print(f"NOT VERBATIM  {row['id']} {label}: {part!r}")
    print(f"{'OK' if not failures else 'FAILED'}: {checked} passages checked, {failures} problems")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], *sys.argv[2:]))
