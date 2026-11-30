"""Queued generation by county from ERCOT's monthly GIS Report (xlsx, stdlib only).

Download the latest "GIS Report" from
https://www.ercot.com/mp/data-products/data-product-details?id=PG7-200-ER
in a browser and save it under data/ercot/. Reads the "Project Details - Large Gen"
sheet: active interconnection requests not yet in commercial operation.
"""
from collections import defaultdict
import re
import xml.etree.ElementTree as ET
import zipfile

NS = {
    "m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}
SHEET = "Project Details - Large Gen"


def _col(ref):
    letters = re.match(r"[A-Z]+", ref).group()
    n = 0
    for ch in letters:
        n = n * 26 + ord(ch) - 64
    return n - 1


def _rows(path, sheet_name):
    z = zipfile.ZipFile(path)
    shared = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")):
            shared.append("".join(t.text or "" for t in si.iter(f"{{{NS['m']}}}t")))
    rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
    target = None
    for s in ET.fromstring(z.read("xl/workbook.xml")).find("m:sheets", NS):
        if s.get("name") == sheet_name:
            target = rels[s.get(f"{{{NS['r']}}}id")].lstrip("/").removeprefix("xl/")
    if target is None:
        raise ValueError(f"Sheet {sheet_name!r} not found in {path}")
    for row in ET.fromstring(z.read("xl/" + target)).iter(f"{{{NS['m']}}}row"):
        values = {}
        for c in row:
            v = c.find("m:v", NS)
            if v is None:
                continue
            values[_col(c.get("r"))] = shared[int(v.text)] if c.get("t") == "s" else v.text
        if values:
            yield [values.get(i, "") for i in range(max(values) + 1)]


def queued_mw_by_county(path):
    """{county name (title case): total queued MW} for active large-generation requests."""
    header = None
    totals = defaultdict(float)
    for row in _rows(path, SHEET):
        if header is None:
            if "INR" in row and "County" in row:
                header = {name: i for i, name in enumerate(row) if name}
            continue
        if len(row) <= header["Capacity (MW)"] or not row[header["INR"]].strip():
            continue
        county = row[header["County"]].strip().title()
        try:
            mw = float(row[header["Capacity (MW)"]])
        except ValueError:
            continue
        if county and mw > 0:
            totals[county] += mw
    if header is None:
        raise ValueError("Header row with INR and County not found")
    return dict(totals)
