import os
import time
import requests
import openpyxl

PIXABAY_KEY = "59356752-7510a930bf673068696037d4a"
EXCEL_IN = "Taziva_Motor_Spares_Final_Catalogue.xlsx"
EXCEL_OUT = "Taziva_Motor_Spares_With_Direct_Images.xlsx"

wb = openpyxl.load_workbook(EXCEL_IN)
ws_pf = wb["Product Families"]
ws_var = wb["Variants"]

ws_pf.cell(row=1, column=8, value="Direct Image URL")
ws_pf.cell(row=1, column=9, value="Image Source")
ws_var.cell(row=1, column=11, value="Direct Image URL")

direct_urls = {}
HEADERS = {"User-Agent": "TazivaMotorSparesCatalogue/1.0"}

def search_pixabay(query):
    try:
        r = requests.get(
            "https://pixabay.com/api/",
            params={
                "key": PIXABAY_KEY,
                "q": query,
                "image_type": "photo",
                "safesearch": "true",
                "per_page": 3,
            },
            timeout=10,
        )
        if r.status_code == 200:
            hits = r.json().get("hits", [])
            if hits:
                return hits[0]["webformatURL"], "Pixabay"
        elif r.status_code == 429:
            print("  [!] Pixabay rate limit hit, pausing 15s...")
            time.sleep(15)
    except Exception:
        pass
    return None, None

def search_wikimedia(query):
    try:
        r = requests.get(
            "https://commons.wikimedia.org/w/api.php",
            params={
                "action": "query",
                "generator": "search",
                "gsrsearch": f"filetype:bitmap {query}",
                "gsrnamespace": 6,
                "gsrlimit": 3,
                "prop": "imageinfo",
                "iiprop": "url",
                "format": "json",
            },
            headers=HEADERS,
            timeout=10,
        )
        if r.status_code == 200:
            pages = r.json().get("query", {}).get("pages", {})
            for page in pages.values():
                info = page.get("imageinfo", [])
                if info:
                    url = info[0].get("url", "")
                    if url.lower().endswith((".jpg", ".jpeg", ".png")):
                        return url, "Wikimedia"
    except Exception:
        pass
    return None, None

total = ws_pf.max_row - 1
saved_count = 0

for row_idx in range(2, ws_pf.max_row + 1):
    category = ws_pf.cell(row=row_idx, column=1).value
    family = ws_pf.cell(row=row_idx, column=2).value
    rel_path = ws_pf.cell(row=row_idx, column=7).value
    filename = os.path.basename(rel_path)

    if os.path.exists(filename) and os.path.getsize(filename) > 3000:
        existing_url = ws_pf.cell(row=row_idx, column=8).value or f"local:{filename}"
        direct_urls[family] = existing_url
        saved_count += 1
        print(f"[{row_idx-1}/{total}] {family} -> already exists ({filename})")
        continue

    url, source = search_pixabay(f"{family} car part")
    if not url:
        url, source = search_pixabay(family)
    if not url:
        url, source = search_wikimedia(f"{family} automotive")

    if url:
        try:
            img = requests.get(url, headers=HEADERS, timeout=12)
            if img.status_code == 200 and len(img.content) > 3000:
                with open(filename, "wb") as f:
                    f.write(img.content)
                direct_urls[family] = url
                ws_pf.cell(row=row_idx, column=8, value=url)
                ws_pf.cell(row=row_idx, column=9, value=source)
                saved_count += 1
                print(f"[{row_idx-1}/{total}] {family} -> SAVED [{source}] ({filename})")
            else:
                print(f"[{row_idx-1}/{total}] {family} -> download failed")
        except Exception:
            print(f"[{row_idx-1}/{total}] {family} -> download error")
    else:
        print(f"[{row_idx-1}/{total}] {family} -> NOT FOUND")

    if (row_idx - 1) % 20 == 0:
        wb.save(EXCEL_OUT)

    time.sleep(0.65)

for row_idx in range(2, ws_var.max_row + 1):
    family = ws_var.cell(row=row_idx, column=3).value
    ws_var.cell(row=row_idx, column=11, value=direct_urls.get(family, ""))

wb.save(EXCEL_OUT)
print(f"\nDone! Downloaded {saved_count}/{total} images into {os.getcwd()} and saved {EXCEL_OUT}")
