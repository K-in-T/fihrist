import asyncio
import os
import re
import edge_tts

VOICE = "tr-TR-AhmetNeural"
OUT_DIR = "audio"
DATA_FILE = os.path.join("js", "data.js")


def parse_items_from_data_js(path: str):
    with open(path, "r", encoding="utf-8") as f:
        content = f.read()

    # RAW_FIHRIST_DATA içindeki her { ... } nesnesini yakala
    obj_matches = re.findall(r"\{[^{}]*\}", content, flags=re.DOTALL)
    items = []

    for block in obj_matches:
        id_m = re.search(r"\bid\s*:\s*['\"]([^'\"]+)['\"]", block)
        if not id_m:
            continue

        def get_field(field_name):
            # Tek tırnak veya çift tırnak içindeki değeri al (kaçış karakterlerine dikkat)
            m = re.search(
                rf"\b{field_name}\s*:\s*'(.*?)'|\b{field_name}\s*:\s*\"(.*?)\"",
                block,
                flags=re.DOTALL,
            )
            if not m:
                return ""
            val = m.group(1) if m.group(1) is not None else m.group(2)
            return val.replace("\\'", "'").replace('\\"', '"').strip()

        item_id = id_m.group(1).strip()
        spoken_num = get_field("spokenNum")
        number = get_field("number")
        name = get_field("name")
        topic = get_field("topic")

        if not topic:
            continue

        title = spoken_num or number or item_id
        extra = f", {name}" if name else ""
        text = f"{title}{extra}. {topic}"
        items.append((item_id, text))

    return items


async def main():
    print("Çalışma dizini:", os.getcwd())
    if not os.path.exists(DATA_FILE):
        print(f"HATA: '{DATA_FILE}' bulunamadı! Scripti proje ana klasöründe çalıştırdığınızdan emin olun.")
        return

    items = parse_items_from_data_js(DATA_FILE)
    print(f"Bulunan kayıt sayısı: {len(items)}")

    if len(items) == 0:
        print("UYARI: Kayıt bulunamadı. js/data.js içeriğini kontrol edin.")
        return

    os.makedirs(OUT_DIR, exist_ok=True)
    ok_count = 0
    fail_count = 0

    for idx, (item_id, text) in enumerate(items, start=1):
        out_path = os.path.join(OUT_DIR, f"{item_id}.mp3")
        try:
            communicate = edge_tts.Communicate(text, VOICE)
            await communicate.save(out_path)
            size = os.path.getsize(out_path) if os.path.exists(out_path) else 0
            if size > 0:
                ok_count += 1
                print(f"[{idx}/{len(items)}] Tamam: {out_path} ({size} bayt)")
            else:
                fail_count += 1
                print(f"[{idx}/{len(items)}] Boş dosya oluştu: {out_path}")
        except Exception as e:
            fail_count += 1
            print(f"[{idx}/{len(items)}] HATA ({item_id}): {e}")

    print(f"Bitti. Başarılı: {ok_count}, Hatalı: {fail_count}")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nİşlem kullanıcı tarafından durduruldu.")