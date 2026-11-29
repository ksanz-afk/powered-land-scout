"""Minimal shapefile reader (stdlib only): polygon bounding boxes and attributes.

Enough for parcel screening: we use each record's bounding-box center as its
location and read only the attribute columns asked for. Not a general GIS
library; switch to pyshp/geopandas if we need exact geometry.
"""
import struct
from pathlib import Path


def read_dbf(path, fields=None):
    """Yield dicts of the requested fields (all if None) from a .dbf file."""
    with open(path, "rb") as f:
        header = f.read(32)
        n_records, header_len, record_len = struct.unpack("<IHH", header[4:12])
        columns = []
        while True:
            desc = f.read(32)
            if desc[0] == 0x0D:
                break
            name = desc[:11].split(b"\x00")[0].decode("ascii", "replace").lower()
            columns.append((name, chr(desc[11]), desc[16]))
        f.seek(header_len)
        wanted = None if fields is None else {x.lower() for x in fields}
        for _ in range(n_records):
            raw = f.read(record_len)
            if not raw or raw[0:1] == b"*":  # deleted record
                yield None
                continue
            row, pos = {}, 1
            for name, kind, length in columns:
                chunk = raw[pos:pos + length]
                pos += length
                if wanted is not None and name not in wanted:
                    continue
                text = chunk.decode("latin-1").strip()
                if kind in "NF":
                    try:
                        row[name] = float(text) if text else None
                    except ValueError:
                        row[name] = None
                else:
                    row[name] = text or None
            yield row


def read_shp_bboxes(path):
    """Yield (xmin, ymin, xmax, ymax) per record, or None for null shapes."""
    with open(path, "rb") as f:
        f.seek(100)  # file header
        while True:
            head = f.read(8)
            if len(head) < 8:
                return
            _, content_len_words = struct.unpack(">ii", head)
            content = f.read(content_len_words * 2)
            shape_type = struct.unpack("<i", content[:4])[0]
            if shape_type == 0:
                yield None
            else:
                yield struct.unpack("<4d", content[4:36])


def read_records(shp_path, fields):
    """Yield (attributes, (lng, lat) bbox center) pairs. Assumes geographic coordinates."""
    shp_path = Path(shp_path)
    dbf_path = shp_path.with_suffix(".dbf")
    for attrs, bbox in zip(read_dbf(dbf_path, fields), read_shp_bboxes(shp_path)):
        if attrs is None or bbox is None:
            continue
        xmin, ymin, xmax, ymax = bbox
        yield attrs, ((xmin + xmax) / 2, (ymin + ymax) / 2)


def is_geographic(prj_path):
    """True if the .prj describes lat/lng (GEOGCS without PROJCS)."""
    text = Path(prj_path).read_text(errors="ignore") if Path(prj_path).exists() else ""
    return text.startswith("GEOGCS") or ("GEOGCS" in text and "PROJCS" not in text)


def read_shp_polygons(path):
    """Yield polygons per record as lists of rings [(x, y), ...], or None for null shapes."""
    with open(path, "rb") as f:
        f.seek(100)
        while True:
            head = f.read(8)
            if len(head) < 8:
                return
            _, content_len_words = struct.unpack(">ii", head)
            content = f.read(content_len_words * 2)
            shape_type = struct.unpack("<i", content[:4])[0]
            if shape_type not in (5, 15, 25):  # Polygon, PolygonZ, PolygonM
                yield None
                continue
            n_parts, n_points = struct.unpack("<2i", content[36:44])
            parts = list(struct.unpack(f"<{n_parts}i", content[44:44 + 4 * n_parts]))
            start = 44 + 4 * n_parts
            pts = [struct.unpack("<2d", content[start + 16 * i:start + 16 * i + 16]) for i in range(n_points)]
            parts.append(n_points)
            yield [pts[parts[i]:parts[i + 1]] for i in range(n_parts)]


def point_in_rings(x, y, rings):
    """Even-odd rule across all rings (handles holes and multipart polygons)."""
    inside = False
    for ring in rings:
        n = len(ring)
        for i in range(n):
            x1, y1 = ring[i]
            x2, y2 = ring[(i + 1) % n]
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                inside = not inside
    return inside
