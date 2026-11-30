"""Active interconnection queue by county, nationwide, from LBNL "Queued Up" (xlsx, stdlib only).

Download the data file from https://emp.lbl.gov/queues in a browser into data/lbnl/.
Reads the "03. Complete Queue Data" sheet: requests with q_status "active", summing
mw_1 + mw_2 + mw_3 (generation plus any paired storage) by county FIPS.
License: CC BY 4.0; attribute LBNL.
"""
from collections import defaultdict

from sources.ercot_queue import _rows

SHEET = "03. Complete Queue Data"


def queued_mw_by_fips(path):
    """{5-digit county FIPS: active queued MW}."""
    header, totals = None, defaultdict(float)
    for row in _rows(path, SHEET):
        if header is None:
            if "q_status" in row and "fips_code" in row:
                header = {name: i for i, name in enumerate(row) if name}
            continue
        get = lambda k: row[header[k]] if header[k] < len(row) else ""
        if get("q_status").strip().lower() != "active":
            continue
        fips = get("fips_code").split(".")[0].strip()
        if not fips.isdigit():
            continue
        mw = 0.0
        for k in ("mw_1", "mw_2", "mw_3"):
            try:
                mw += float(get(k) or 0)
            except ValueError:
                pass
        totals[fips.zfill(5)] += mw
    if header is None:
        raise ValueError("Header row with q_status and fips_code not found")
    return dict(totals)
