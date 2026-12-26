import base64, io, os, sys, time
import openpyxl
import requests
from PIL import Image

ACCOUNT = os.environ["CF_ACCOUNT_ID"]
TOKEN = os.environ["CF_API_TOKEN"]
URL = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}/ai/run/@cf/black-forest-labs/flux-1-schnell"
OUT = "ai_images"
os.makedirs(OUT, exist_ok=True)

ws = openpyxl.load_workbook("Taziva_Motor_Spares_Final_Catalogue.xlsx")["Product Families"]
failed = []

for row in range(2, ws.max_row + 1):
    category, family = ws.cell(row, 1).value, ws.cell(row, 2).value
    path = os.path.join(OUT, os.path.basename(ws.cell(row, 7).value))
    if os.path.exists(path):
        continue

    prompt = (f"Studio product photo of a single automotive spare part: {family} "
              f"(category: {category}). Centred, plain white background, "
              "soft lighting, no text, no logos, no people.")
    try:
        r = requests.post(URL, headers={"Authorization": f"Bearer {TOKEN}"},
                          json={"prompt": prompt, "steps": 4}, timeout=90)
        if r.status_code == 429:
            print(r.text)
            sys.exit("Limit reached. Run again later (the daily allowance resets at 00:00 UTC).")
        if r.status_code in (401, 403):
            sys.exit(f"Check your account ID and token: {r.text}")
        r.raise_for_status()
        data = base64.b64decode(r.json()["result"]["image"])
        Image.open(io.BytesIO(data)).convert("RGB").save(path)
        print(f"[{row-1}/{ws.max_row-1}] {family}")
    except (requests.RequestException, KeyError, OSError) as e:
        failed.append(family)
        print(f"FAILED {family}: {e}")
    time.sleep(1)

print(f"Finished. {len(failed)} failed; run again to retry them.")
