import json
import os
import re
import shutil

# Ścieżki
PATH_BASE_DANE = "dane.json"
PATH_UPDATE_FRONT = "updejty/update1.json"
PATH_SCRAPER_UPDATES = "scraper/updejty"
PATH_SCRAPER_AVATARS = "scraper/avatars"
PATH_PUBLIC_AVATARS = "public/avatars"

METADATA_KEYS = {
    "id",
    "username",
    "name",
    "biography",
    "website",
    "local_profile_picture",
    "profile_media_count",
    "posts",
}


def sync_avatars():
    """Kopiuje pobrane zdjęcia profilowe z scraper/avatars do public/avatars."""
    if not os.path.exists(PATH_SCRAPER_AVATARS):
        return
    os.makedirs(PATH_PUBLIC_AVATARS, exist_ok=True)
    copied = 0
    for file_name in os.listdir(PATH_SCRAPER_AVATARS):
        src = os.path.join(PATH_SCRAPER_AVATARS, file_name)
        if os.path.isfile(src):
            shutil.copy2(src, os.path.join(PATH_PUBLIC_AVATARS, file_name))
            copied += 1
    if copied:
        print(f"🖼️ Zsynchronizowano {copied} avatarów do {PATH_PUBLIC_AVATARS}.")


def merge_all_scraper_updates():
    print(f"🔄 Przeszukuję {PATH_SCRAPER_UPDATES} w poszukiwaniu wszystkich danych...")

    # 1. Wczytaj bazę (dane.json)
    if os.path.exists(PATH_BASE_DANE):
        with open(PATH_BASE_DANE, "r", encoding="utf-8") as f:
            base_data = json.load(f)
    else:
        base_data = {}

    # 2. Znajdź wszystkie pliki updateX.json i posortuj je numerami (1, 2, 3...)
    if not os.path.exists(PATH_SCRAPER_UPDATES):
        print("❌ Folder scrapera nie istnieje!")
        return {}

    files = [f for f in os.listdir(PATH_SCRAPER_UPDATES) if re.match(r"update\d+\.json$", f)]
    # Sortujemy, żeby starsze dane wchodziły do listy 'updates' przed nowszymi
    files.sort(key=lambda x: int(re.search(r"(\d+)", x).group()))

    newest_update_data = {}

    for file_name in files:
        file_path = os.path.join(PATH_SCRAPER_UPDATES, file_name)
        with open(file_path, "r", encoding="utf-8") as f:
            current_file_data = json.load(f)

        for team, stats in current_file_data.items():
            metrics = {k: v for k, v in stats.items() if k not in METADATA_KEYS}

            if team not in base_data:
                base_data[team] = stats.copy()
                base_data[team]["updates"] = []
            elif "followers_count" not in base_data[team]:
                existing_updates = base_data[team].get("updates", [])
                base_data[team] = stats.copy()
                base_data[team]["updates"] = existing_updates

            if "updates" not in base_data[team]:
                base_data[team]["updates"] = []

            # Odświeżamy metadane profilu (avatar, nazwa, bio, username) na poziomie bazowym
            for key in METADATA_KEYS:
                if key in stats and stats[key] is not None:
                    base_data[team][key] = stats[key]

            # Sprawdź czy ten konkretny update (po dacie) już jest w historii, żeby nie dublować
            already_exists = any(
                u.get("updated_at") == metrics.get("updated_at")
                for u in base_data[team]["updates"]
            )
            if not already_exists:
                base_data[team]["updates"].append(metrics.copy())

            newest_update_data[team] = metrics.copy()

    # 3. Zapisz zaktualizowane dane.json
    with open(PATH_BASE_DANE, "w", encoding="utf-8") as f:
        json.dump(base_data, f, indent=4, ensure_ascii=False)

    print(f"✅ Baza historyczna {PATH_BASE_DANE} zaktualizowana o wszystkie dostępne pliki.")
    return newest_update_data


def update_frontend_file(last_stats):
    """Kopiuje najnowsze dane do updejty/update1.json."""
    os.makedirs(os.path.dirname(PATH_UPDATE_FRONT), exist_ok=True)
    with open(PATH_UPDATE_FRONT, "w", encoding="utf-8") as f:
        json.dump(last_stats or {}, f, indent=4, ensure_ascii=False)
    print(f"🚀 Plik {PATH_UPDATE_FRONT} odświeżony najnowszymi danymi.")


if __name__ == "__main__":
    sync_avatars()
    latest_stats = merge_all_scraper_updates()
    update_frontend_file(latest_stats)
