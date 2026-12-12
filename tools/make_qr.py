#!/usr/bin/env python3
"""Generate the booth QR code from config.json (run after the URL is known)."""
import json, os
import qrcode

HERE = os.path.dirname(os.path.abspath(__file__))
cfg = json.load(open(os.path.join(HERE, "..", "config.json")))
url = cfg["url"]
qr = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=10, border=2)
qr.add_data(url)
qr.make(fit=True)
img = qr.make_image(fill_color="#05070b", back_color="white")
out = os.path.join(HERE, "..", "assets", "qr.png")
img.save(out)
print(f"wrote {out} for {url}")
