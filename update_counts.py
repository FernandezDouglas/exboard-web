#!/usr/bin/env python3
"""Actualiza counts.json con seguidores públicos de ExBoarD.

Fuentes públicas, sin claves ni dependencias externas (solo urllib):
- Kick:      API pública del canal (followers_count)
- YouTube:   página pública del canal (subscriberCount en ytInitialData)
- TikTok:    página pública del perfil (followerCount en JSON embebido)
- Instagram: página pública del perfil (edge_followed_by si aparece)

Si una fuente falla o no trae el dato, se conserva el último valor bueno
de counts.json. El archivo solo se reescribe si algo cambió.
"""
import json
import re
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COUNTS_FILE = ROOT / "counts.json"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
TIMEOUT = 20


def fetch(url):
    req = urllib.request.Request(url, headers={
        "User-Agent": UA,
        "Accept-Language": "es-MX,es;q=0.9,en;q=0.8",
    })
    with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
        return resp.read().decode("utf-8", "replace")


def kick():
    data = json.loads(fetch("https://kick.com/api/v2/channels/exboard"))
    return int(data["followers_count"])


def youtube():
    html = fetch("https://www.youtube.com/@ExBoarD")
    m = re.search(r'"subscriberCountText":\{"simpleText":"([^"]+)"\}', html)
    if not m:
        m = re.search(r'"subscriberCount":"?([\d.,]+[KMB]?)', html)
    if not m:
        raise ValueError("subscriberCount no encontrado")
    return parse_human(m.group(1))


def tiktok():
    html = fetch("https://www.tiktok.com/@exboard_")
    m = re.search(r'"followerCount":(\d+)', html)
    if not m:
        raise ValueError("followerCount no encontrado")
    return int(m.group(1))


def instagram():
    html = fetch("https://www.instagram.com/exboard_/")
    m = re.search(r'"edge_followed_by":\{"count":(\d+)\}', html)
    if not m:
        raise ValueError("edge_followed_by no encontrado")
    return int(m.group(1))


def parse_human(text):
    """Convierte '2.19K', '1,2 mil', '2191' etc. a entero aproximado."""
    t = text.strip().lower().replace("suscriptores", "").strip()
    mult = 1
    for suffix, factor in (("k", 1_000), ("mil", 1_000),
                           ("m", 1_000_000), ("millones", 1_000_000)):
        if t.endswith(suffix):
            mult = factor
            t = t[: -len(suffix)].strip()
            break
    t = t.replace(".", "").replace(",", ".") if mult == 1 else t.replace(",", ".")
    return int(round(float(t) * mult))


SOURCES = {"kick": kick, "youtube": youtube, "tiktok": tiktok,
           "instagram": instagram}


def main():
    current = {}
    if COUNTS_FILE.exists():
        current = json.loads(COUNTS_FILE.read_text())
    updated = dict(current)
    for net, fn in SOURCES.items():
        try:
            value = fn()
            if value <= 0:
                raise ValueError(f"valor no válido: {value}")
            print(f"{net}: {value} (antes {current.get(net)})")
            updated[net] = value
        except Exception as exc:  # conserva el último valor bueno
            print(f"{net}: sin dato ({exc}); se conserva {current.get(net)}",
                  file=sys.stderr)
    nets = ["tiktok", "youtube", "instagram", "kick"]
    if not all(isinstance(updated.get(n), int) for n in nets):
        print("Faltan cifras base; no se escribe counts.json", file=sys.stderr)
        return 1
    updated["total"] = sum(updated[n] for n in nets)
    if all(updated.get(k) == current.get(k) for k in nets + ["total"]):
        print("Sin cambios; counts.json no se toca.")
        return 0
    updated["updated"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    ordered = {k: updated[k] for k in nets + ["total", "updated"]}
    COUNTS_FILE.write_text(json.dumps(ordered, indent=2) + "\n")
    print(f"counts.json actualizado: total {ordered['total']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
