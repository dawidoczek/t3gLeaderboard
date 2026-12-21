import re
import json
import os
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright  # type: ignore
import time
import random

os.environ["NODE_OPTIONS"] = "--no-deprecation"

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATE_PATH = os.path.join(BASE_DIR, "state.json")
UPDATES_DIR = os.path.join(BASE_DIR, "updejty")
AVATARS_DIR = os.path.join(BASE_DIR, "avatars")

# Zliczamy wyłącznie posty opublikowane od 20 listopada 2026 (CET = UTC+1)
POSTS_SINCE = datetime(2026, 11, 20, 0, 0, 0, tzinfo=timezone(timedelta(hours=1)))

instagram_handles = {
    "Platform Ten": "platformten.games",
    "Believe": "we.believestudio",
    "Koło Naukowe NaN++": "nanplusplus",
    "Projekt Agrest": "projektagrest",
    "POLIMED": "polimed_games",
    "Evil Babies": "evil._.babies",
    "Catnip Addict": "studiocatnipaddict",
    "5TRUMYK": "5trumyk",
    "Last Minute": "lastminutegamestudio",
    "Pawns of Destruction": "pawnsofdestruction",
    "BonżUR": "bonzur_cyberiada",
    "Team Roots": "rootsindiedev",
    "Lasagne Bytes": "lasagnebytes",
    "Studio Gier Słów": "studiogierslow",
    "Skład Awaryjny": "sklad.awaryjny",
    "Birds Squared": "birds_squared",
    "IHaNi": "ihani_games",
    "Sweat Cave Studios": "sweatcavestudios",
    "Crab": "crabs_the_studio",
    "HeartBeat": "heartbeat.gameteam",
    "CTRL Games": "ctrl_games",
}

TRACKED_USERNAMES = {handle.lower() for handle in instagram_handles.values() if handle}


def losowy_czas(min_ms: int, max_ms: int) -> int:
    """Zwraca losowy czas w milisekundach do użycia w wait_for_timeout."""
    return random.randint(min_ms, max_ms)


def wyciagnij_liczbe(tekst: str) -> int:
    """Zamienia tekst (np. '1,2 tys.', '1.5M', '1 234') na czystą liczbę (int)."""
    if not tekst:
        return 0
    t = tekst.lower().replace(" ", "").replace("\u00a0", "").replace(",", ".")
    try:
        if "tys" in t or "k" in t:
            t = re.sub(r"[^\d.]", "", t)
            return int(float(t) * 1000)
        elif "m" in t or "mln" in t:
            t = re.sub(r"[^\d.]", "", t)
            return int(float(t) * 1000000)
        else:
            t = re.sub(r"\D", "", t)
            return int(t) if t else 0
    except ValueError:
        return 0


def wyznacz_plik_sesji(folder: str = UPDATES_DIR) -> str:
    """Wyznacza ścieżkę nowego pliku updateX.json dla całej sesji skanowania."""
    os.makedirs(folder, exist_ok=True)
    pliki = [f for f in os.listdir(folder) if re.match(r"update\d+\.json$", f)]
    nastepny_numer = max([int(re.search(r"(\d+)", f).group()) for f in pliki], default=0) + 1
    return os.path.join(folder, f"update{nastepny_numer}.json")


def zapisz_do_json(
    dane: dict,
    nazwa_konta: str,
    folder: str = UPDATES_DIR,
    sciezka_docelowa: str | None = None,
):
    """Zapisuje dane do wskazanego pliku sesji lub najnowszego updateX.json."""
    os.makedirs(folder, exist_ok=True)

    if sciezka_docelowa:
        sciezka_pliku = sciezka_docelowa
        zawartosc = {}
        if os.path.exists(sciezka_pliku):
            try:
                with open(sciezka_pliku, "r", encoding="utf-8") as f:
                    zawartosc = json.load(f)
            except json.JSONDecodeError:
                zawartosc = {}
    else:
        pliki = [f for f in os.listdir(folder) if re.match(r"update\d+\.json$", f)]
        if not pliki:
            nastepny_numer = 1
        else:
            numery = [int(re.search(r"(\d+)", f).group()) for f in pliki]
            nastepny_numer = max(numery)

        sciezka_pliku = os.path.join(folder, f"update{nastepny_numer}.json")

        zawartosc = {}
        if os.path.exists(sciezka_pliku):
            try:
                with open(sciezka_pliku, "r", encoding="utf-8") as f:
                    zawartosc = json.load(f)
            except json.JSONDecodeError:
                zawartosc = {}

        if nazwa_konta in zawartosc:
            nastepny_numer += 1
            sciezka_pliku = os.path.join(folder, f"update{nastepny_numer}.json")
            zawartosc = {}

    zawartosc[nazwa_konta] = dane

    with open(sciezka_pliku, "w", encoding="utf-8") as f:
        json.dump(zawartosc, f, indent=4, ensure_ascii=False)

    print(f"[{time.ctime()}]💾 Dane '{nazwa_konta}' zapisane w: {sciezka_pliku}")


def pobierz_avatar(context, username: str, pic_url: str | None) -> str | None:
    """Pobiera zdjęcie profilowe do scraper/avatars/ i zwraca ścieżkę publiczną dla frontendu."""
    if not pic_url:
        return None
    os.makedirs(AVATARS_DIR, exist_ok=True)
    avatar_filename = f"{username}.jpg"
    avatar_path = os.path.join(AVATARS_DIR, avatar_filename)
    try:
        resp = context.request.get(pic_url, timeout=15000)
        if resp.ok:
            with open(avatar_path, "wb") as f:
                f.write(resp.body())
            return f"/avatars/{avatar_filename}"
    except Exception as e:
        print(f"[{time.ctime()}]⚠️ Nie udało się pobrać avatara dla @{username}: {e}")
    return f"/avatars/{avatar_filename}" if os.path.exists(avatar_path) else None


def _czy_dozwolony_post(
    owner_username: str,
    has_coauthors: bool,
    profile_username: str,
) -> tuple[bool, bool]:
    """Zwraca (czy_zaliczac, czy_collab): zalicza własne posty i collaby, których ownerem jest zespół z listy."""
    owner_norm = (owner_username or "").lower()
    profile_norm = profile_username.lower()
    is_collab = has_coauthors or (bool(owner_norm) and owner_norm != profile_norm)
    if not is_collab:
        return True, False
    # Collab zliczamy tylko wtedy, gdy głównym autorem (owner) jest jeden ze śledzonych zespołów
    effective_owner = owner_norm or (profile_norm if not has_coauthors else "")
    return effective_owner in TRACKED_USERNAMES, True


def _czy_scrollowac_dalej(batch_history: list[dict], cutoff_ts: int) -> bool:
    """Scrolluje dalej tylko wtedy, gdy ostatnia paczka zawiera posty >= cutoff_ts i nie doszła jeszcze do starszych nieprzypiętych postów."""
    if not batch_history:
        return False
    latest = batch_history[-1]
    if not latest["has_next_page"]:
        return False
    ma_nowy_post = any(
        p["taken_at"] is not None and p["taken_at"] >= cutoff_ts
        for p in latest["posts"]
    )
    if not ma_nowy_post:
        return False
    doszedl_do_starszego = any(
        not p["pinned"] and p["taken_at"] is not None and p["taken_at"] < cutoff_ts
        for p in latest["posts"]
    )
    return not doszedl_do_starszego


def _wyciagnij_statystyki_z_naglowka(page, username: str) -> tuple[int, int, int]:
    """Awaryjnie wyciąga liczbę postów, obserwujących i obserwowanych z nagłówka HTML."""
    posty, followersi, following = 0, 0, 0
    try:
        sekcja_danych = page.locator("header section").nth(1)
        pelny_tekst = sekcja_danych.inner_text()
        followers_match = re.search(
            r"([\d\s.,\xa0]+)\s*(?:follower|obserwujący|obserwujących)",
            pelny_tekst,
            re.IGNORECASE,
        )
        if followers_match:
            followersi = wyciagnij_liczbe(followers_match.group(1))

        following_match = re.search(
            r"([\d\s.,\xa0]+)\s*(?:following|obserwowani|obserwuje)",
            pelny_tekst,
            re.IGNORECASE,
        )
        if following_match:
            following = wyciagnij_liczbe(following_match.group(1))

        posty_match = re.search(r"([\d\s,\.]+)\s*post", pelny_tekst.lower())
        if posty_match:
            posty = wyciagnij_liczbe(posty_match.group(1))
    except Exception as e:
        print(f"[{time.ctime()}]❌ Błąd awaryjnego odczytu statystyk dla @{username}: {e}")
    return posty, followersi, following


def _awaryjny_odczyt_postow(page, username: str, cutoff_ts: int, max_posts: int = 30) -> list[dict]:
    """Awaryjnie skanuje posty przez kliknięcie miniatury i odczyt <time datetime> z modala."""
    selektor_postow = 'a[href*="/p/"], a[href*="/reel/"]'
    if page.locator(selektor_postow).count() == 0:
        return []

    zebrane = []
    seen_hrefs = set()
    posty_w_siatce = page.locator(selektor_postow).all()[:max_posts]

    for post in posty_w_siatce:
        href = post.get_attribute("href")
        if not href or href in seen_hrefs:
            continue
        seen_hrefs.add(href)

        href_parts = [part for part in href.strip("/").split("/") if part]
        href_owner = href_parts[0].lower() if href_parts and href_parts[0] not in {"p", "reel"} else username.lower()
        if href_owner not in TRACKED_USERNAMES:
            continue
        is_collab_href = href_owner != username.lower()

        post.scroll_into_view_if_needed()
        post.hover()
        page.wait_for_timeout(losowy_czas(350, 700))
        dane_hover = post.locator("ul li").all_inner_texts()
        likes = wyciagnij_liczbe(dane_hover[0]) if len(dane_hover) >= 1 else 0
        comments = wyciagnij_liczbe(dane_hover[1]) if len(dane_hover) >= 2 else 0

        is_pinned = post.locator('svg[aria-label*="Pinned"], svg[aria-label*="Przypięt"]').count() > 0

        taken_at = None
        try:
            post.click()
            time_el = page.locator('div[role="dialog"] time[datetime], article time[datetime]').first
            time_el.wait_for(state="visible", timeout=5000)
            dt_str = time_el.get_attribute("datetime")
            if dt_str:
                taken_at = int(datetime.fromisoformat(dt_str.replace("Z", "+00:00")).timestamp())
        except Exception:
            pass
        finally:
            try:
                page.keyboard.press("Escape")
                page.wait_for_timeout(300)
            except Exception:
                pass

        if taken_at is not None:
            if taken_at >= cutoff_ts:
                match_code = re.search(r"/(?:p|reel)/([^/]+)", href)
                code_val = match_code.group(1) if match_code else href
                zebrane.append({
                    "code": code_val,
                    "url": f"https://www.instagram.com{href}",
                    "taken_at": taken_at,
                    "likes": likes,
                    "comments": comments,
                    "pinned": is_pinned,
                    "is_collab": is_collab_href,
                    "collab_allowed": True,
                })
            elif not is_pinned:
                break

    return zebrane


def _uruchom_przegladarke(p, proby: int = 3):
    """Uruchamia Chromium z ponowieniem próby na wypadek przejściowego błędu startu."""
    ostatni_blad = None
    for proba in range(1, proby + 1):
        try:
            return p.chromium.launch(
                headless=True,
                args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
            )
        except Exception as e:
            ostatni_blad = e
            print(f"[{time.ctime()}]⚠️ Nieudany start przeglądarki (próba {proba}/{proby}): {e}")
            time.sleep(2)
    raise ostatni_blad


def zbadaj_profil(
    username: str,
    nazwa_konta: str,
    sciezka_docelowa: str | None = None,
):
    """Pobiera statystyki profilu oraz analizuje posty od daty POSTS_SINCE."""
    print(f"[{time.ctime()}]⚡️ Badam profil: @{username} ({nazwa_konta})...")
    cutoff_ts = int(POSTS_SINCE.timestamp())

    with sync_playwright() as p:
        browser = None
        context = None
        page = None
        try:
            browser = _uruchom_przegladarke(p)
            context = browser.new_context(
                storage_state=STATE_PATH,
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/122.0.0.0 Safari/537.36"
                ),
            )
            page = context.pages[0] if context.pages else context.new_page()

            user_data: dict = {}
            posts_by_code: dict[str, dict] = {}
            batch_history: list[dict] = []

            def on_response(resp):
                if "graphql" not in resp.url or resp.status != 200:
                    return
                try:
                    payload = json.loads(resp.text())
                except Exception:
                    return
                data = payload.get("data")
                if not isinstance(data, dict):
                    return

                u = data.get("user")
                if isinstance(u, dict) and "follower_count" in u:
                    resp_user = (u.get("username") or "").lower()
                    if not resp_user or resp_user == username.lower():
                        user_data.update(u)

                conn = data.get("xdt_api__v1__feed__user_timeline_graphql_connection")
                if isinstance(conn, dict) and isinstance(conn.get("edges"), list):
                    page_info = conn.get("page_info") or {}
                    batch_posts = []
                    for edge in conn["edges"]:
                        node = edge.get("node") if isinstance(edge, dict) else None
                        if not isinstance(node, dict):
                            continue
                        code = node.get("code") or str(node.get("pk") or node.get("id") or "")
                        if not code:
                            continue
                        taken_at = node.get("taken_at")
                        likes = node.get("like_count")
                        comments = node.get("comment_count")
                        owner_obj = node.get("user") or node.get("owner") or {}
                        owner_username = (owner_obj.get("username") or "").lower()
                        coauthors = node.get("coauthor_producers") or []
                        collab_allowed, is_collab = _czy_dozwolony_post(
                            owner_username=owner_username,
                            has_coauthors=bool(coauthors),
                            profile_username=username,
                        )
                        is_reel = node.get("product_type") == "clips" or node.get("media_type") == 2
                        post_url = f"https://www.instagram.com/{'reel' if is_reel else 'p'}/{code}/"
                        post_obj = {
                            "code": code,
                            "url": post_url,
                            "taken_at": int(taken_at) if taken_at is not None else None,
                            "likes": max(0, int(likes)) if likes is not None else 0,
                            "comments": max(0, int(comments)) if comments is not None else 0,
                            "pinned": bool(node.get("timeline_pinned_user_ids")),
                            "is_collab": is_collab,
                            "collab_allowed": collab_allowed,
                        }
                        posts_by_code[code] = post_obj
                        batch_posts.append(post_obj)

                    batch_history.append({
                        "posts": batch_posts,
                        "has_next_page": bool(page_info.get("has_next_page")),
                    })

            page.on("response", on_response)

            while True:
                user_data.clear()
                posts_by_code.clear()
                batch_history.clear()

                page.goto(f"https://www.instagram.com/{username}/", wait_until="domcontentloaded")
                try:
                    btn_dismiss = page.locator(
                        'button:has-text("Dismiss"), button:has-text("Odrzuć"), div[role="button"]:has-text("Dismiss")'
                    ).first
                    btn_dismiss.wait_for(state="visible", timeout=4000)
                    print(
                        f"[{time.ctime()}] 🚨 Instagram wyświetlił komunikat o automatyzacji! "
                        "Klikam i chłodzę skrypt na 1-2 minuty..."
                    )
                    btn_dismiss.click()
                    page.wait_for_timeout(losowy_czas(60000, 120000))
                    continue
                except Exception:
                    break

            if page.locator('input[name="username"]').count() > 0:
                raise RuntimeError("Sesja Instagram wygasła — uruchom ponownie get_state.py.")

            page.wait_for_selector("header", timeout=15000)

            # Czekamy krótko na dociągnięcie początkowego GraphQL (profil + pierwsza paczka postów)
            for _ in range(24):
                got_user = "follower_count" in user_data
                got_timeline = bool(batch_history) or user_data.get("is_private") or user_data.get("media_count") == 0
                if got_user and got_timeline:
                    break
                page.wait_for_timeout(250)

            if "follower_count" in user_data:
                followersi = int(user_data.get("follower_count") or 0)
                following = int(user_data.get("following_count") or 0)
                posty = int(user_data.get("media_count") or 0)
            else:
                posty, followersi, following = _wyciagnij_statystyki_z_naglowka(page, username)

            print(
                f"[{time.ctime()}]📊 Statystyki dla @{username}: "
                f"Followers={followersi}, Following={following}, Posts={posty}"
            )

            # Dalsze scrollowanie tylko wtedy, gdy istnieją kolejne strony i nie przekroczyliśmy jeszcze daty granicznej
            is_private = bool(user_data.get("is_private"))
            if posty > 0 and not is_private:
                if batch_history:
                    scroll_count = 0
                    while scroll_count < 30 and _czy_scrollowac_dalej(batch_history, cutoff_ts):
                        prev_batches = len(batch_history)
                        page.keyboard.press("End")
                        for _ in range(25):
                            if len(batch_history) > prev_batches:
                                break
                            page.wait_for_timeout(300)
                        if len(batch_history) == prev_batches:
                            break
                        scroll_count += 1
                        page.wait_for_timeout(losowy_czas(1500, 3000))

                    recent_posts = [
                        post for post in posts_by_code.values()
                        if post["taken_at"] is not None
                        and post["taken_at"] >= cutoff_ts
                        and post.get("collab_allowed", True)
                    ]
                else:
                    print(
                        f"[{time.ctime()}]⚠️ Brak odpowiedzi GraphQL dla postów @{username}, "
                        "używam awaryjnego odczytu DOM..."
                    )
                    recent_posts = _awaryjny_odczyt_postow(page, username, cutoff_ts)
            else:
                recent_posts = []

            zbadane_posty = len(recent_posts)
            laczne_lajki = sum(p["likes"] for p in recent_posts)
            laczne_komentarze = sum(p["comments"] for p in recent_posts)

            print(
                f"[{time.ctime()}]🗓️ Posty (własne + collaby zespołów) od {POSTS_SINCE.strftime('%Y-%m-%d')} dla @{username}: "
                f"{zbadane_posty} (lajki={laczne_lajki}, komentarze={laczne_komentarze})"
            )

            pic_url = (
                (user_data.get("hd_profile_pic_url_info") or {}).get("url")
                or user_data.get("profile_pic_url")
            )
            local_pic = pobierz_avatar(context, username, pic_url)

            avg_likes = (laczne_lajki / zbadane_posty) if zbadane_posty > 0 else 0.0
            avg_comments = (laczne_komentarze / zbadane_posty) if zbadane_posty > 0 else 0.0
            # Łączne zaangażowanie w okresie od 20.11.2026 z wyższą wagą komentarzy (3x)
            weighted_interactions = laczne_lajki + (3 * laczne_komentarze)
            engagement_rate = (
                (weighted_interactions / followersi) * 100
                if followersi > 0 and zbadane_posty > 0
                else 0.0
            )
            avg_post_engagement_rate = (
                ((avg_likes + avg_comments) / followersi) * 100
                if followersi > 0 and zbadane_posty > 0
                else 0.0
            )
            comments_to_likes = (laczne_komentarze / laczne_lajki * 100) if laczne_lajki > 0 else 0.0
            foll_to_foll_ratio = (followersi / following) if following > 0 else 0.0

            now_utc = datetime.now(timezone.utc)
            days_since_cutoff = max(
                (now_utc - POSTS_SINCE.astimezone(timezone.utc)).total_seconds() / 86400.0,
                1.0,
            )
            weekly_posts = zbadane_posty / (days_since_cutoff / 7.0)
            aktualny_czas = now_utc.strftime("%Y-%m-%dT%H:%M:%S.000000Z")

            posts_list = [
                {
                    "code": post["code"],
                    "url": post.get("url") or f"https://www.instagram.com/p/{post['code']}/",
                    "posted_at": datetime.fromtimestamp(post["taken_at"], timezone.utc).strftime(
                        "%Y-%m-%dT%H:%M:%SZ"
                    ),
                    "likes": post["likes"],
                    "comments": post["comments"],
                    "is_collab": bool(post.get("is_collab")),
                }
                for post in sorted(recent_posts, key=lambda x: x["taken_at"] or 0, reverse=True)
            ]

            gotowy_json = {
                "id": str(user_data.get("pk") or user_data.get("id") or "") or None,
                "username": user_data.get("username") or username,
                "name": user_data.get("full_name") or nazwa_konta,
                "biography": user_data.get("biography") or "",
                "website": user_data.get("external_url") or "",
                "local_profile_picture": local_pic,
                "profile_media_count": posty,
                "posts": posts_list,
                "followers_count": followersi,
                "follows_count": following,
                "total_media_count": zbadane_posty,
                "analyzed_posts": zbadane_posty,
                "total_likes_analyzed": laczne_lajki,
                "total_comments_analyzed": laczne_komentarze,
                "average_likes": f"{avg_likes:.1f}",
                "average_comments": f"{avg_comments:.1f}",
                "engagement_rate": f"{engagement_rate:.3f}",
                "avg_post_engagement_rate": f"{avg_post_engagement_rate:.3f}",
                "weekly_posts": f"{weekly_posts:.2f}",
                "comments_to_likes_ratio": f"{comments_to_likes:.3f}",
                "followers_to_follows_ratio": f"{foll_to_foll_ratio:.2f}",
                "updated_at": aktualny_czas,
            }

            zapisz_do_json(
                gotowy_json,
                nazwa_konta=nazwa_konta,
                sciezka_docelowa=sciezka_docelowa,
            )
            context.storage_state(path=STATE_PATH)
        except Exception as e:
            os.makedirs(UPDATES_DIR, exist_ok=True)
            if page is not None and not page.is_closed():
                try:
                    page.screenshot(path=os.path.join(UPDATES_DIR, f"error_{username}.png"))
                except Exception:
                    pass
            print(f"\n❌ Błąd dla @{username}: {e}")
        finally:
            if context is not None:
                try:
                    context.close()
                except Exception:
                    pass
            if browser is not None:
                try:
                    browser.close()
                except Exception:
                    pass


if __name__ == "__main__":
    plik_sesji = wyznacz_plik_sesji()
    konta = list(instagram_handles.items())
    random.shuffle(konta)
    for nazwa, handle in konta:
        if handle:
            zbadaj_profil(handle, nazwa, sciezka_docelowa=plik_sesji)
            time.sleep(random.randint(10, 20))
        else:
            print(f"[{time.ctime()}]⚠️ Brak handle'a Instagram dla drużyny '{nazwa}' - pomijam.")
    print(f"[{time.ctime()}]✅ Analiza zakończona dla wszystkich profili.")
