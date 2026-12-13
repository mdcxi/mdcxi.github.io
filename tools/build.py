#!/usr/bin/env python3
import re
"""Build the static site from content/site.json.

Usage:  python3 tools/build.py

Writes index.html and work/<slug>.html. Edit content/site.json, then re-run.
"""
import json
import os
from html import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
site = json.load(open(os.path.join(ROOT, "content", "site.json"), encoding="utf-8"))
GAMES = site["games"]
GAME_LAYER = False  # False = tắt Press Start, XP, âm thanh, con trỏ game
INTRO = True        # True = màn "Girl Makes Games" + Press Start ở trang chủ (kể cả khi GAME_LAYER tắt)

STORE = {
    "android": ("Google Play", "assets/ui/logo-google-play.png"),
    "ios": ("App Store", "assets/ui/logo-apple.svg"),
    "itch": ("itch.io", "assets/ui/logo-itchio.svg"),
}
BADGE = {
    "android": ("Android", "assets/ui/badge-android.png"),
    "ios": ("iOS", "assets/ui/badge-ios.png"),
    "windows": ("Windows", "assets/ui/badge-windows.png"),
}


def e(s):
    return escape(str(s), quote=True)


PS_BOOT = """  <script>try{var n=performance.getEntriesByType("navigation")[0];if((sessionStorage.getItem("hc_intro")!=="1"||(n&&n.type==="reload"))&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("ps-on")}catch(e){}</script>
"""


import hashlib as _hl
def _v(rel):
    try: return _hl.md5(open(os.path.join(ROOT, rel), "rb").read()).hexdigest()[:8]
    except OSError: return "0"

INTRO_CSS = '  <link rel="stylesheet" href="assets/css/intro.css?v=' + _v("assets/css/intro.css") + '">\n'
INTRO_CSS += '  <link rel="preload" as="image" href="assets/ui/loading-room.jpg" fetchpriority="high">\n'
GAME_CSS = '  <link rel="stylesheet" href="{}assets/css/game.css?v=' + _v("assets/css/game.css") + '">\n'


def game_js(prefix):
    if GAME_LAYER:
        return f'\n  <script src="{prefix}assets/js/game.js?v={_v("assets/js/game.js")}"></script>'
    if INTRO and prefix == "":   # home page only
        return f'\n  <script src="assets/js/intro.js?v={_v("assets/js/intro.js")}"></script>'
    return ""


def finish(html):
    """Remove game-layer markup when GAME_LAYER is off -> original layout."""
    if GAME_LAYER:
        return html.replace("<!--G-->", "").replace("<!--/G-->", "")
    html = re.sub(r"[ \t]*<!--G-->.*?<!--/G-->\n?", "", html, flags=re.S)
    html = re.sub(r' data-(?:level|level-name|slug|game|total-games)="[^"]*"', "", html)
    return html if INTRO else html.replace("&family=Press+Start+2P", "")


def head(title, desc, prefix, image=None, body_class="", body_attrs=""):
    og_img = f'\n  <meta property="og:image" content="{e(prefix + image)}">' if image else ""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(title)}</title>
  <meta name="description" content="{e(desc)}">
  <meta property="og:title" content="{e(title)}">
  <meta property="og:description" content="{e(desc)}">
  <meta property="og:type" content="website">{og_img}
  <link rel="icon" href="{prefix}assets/ui/logo.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;700&family=Press+Start+2P&display=swap" rel="stylesheet">
  <meta name="color-scheme" content="dark">
  <style>html{{background:#000}}</style>
  <link rel="stylesheet" href="{prefix}assets/css/style.css?v={_v("assets/css/style.css")}">
{GAME_CSS.format(prefix) if GAME_LAYER else ""}{INTRO_CSS if (INTRO and not GAME_LAYER and body_class == "page-home") else ""}{PS_BOOT if ((GAME_LAYER or INTRO) and body_class == "page-home") else ""}</head>
<body id="top" class="{body_class}" data-total-games="{len(GAMES)}"{body_attrs}>
  <div class="sparkles" aria-hidden="true"></div>
"""


def brand(prefix, href):
    return f"""  <a class="brand" href="{href}" aria-label="{e(site['name'])} — home">
    <img class="brand-main" src="{prefix}{site['logo']}" alt="">
    <img class="brand-alt" src="{prefix}{site['logo_alt']}" alt="">
  </a>
"""


def nav(base=""):
    items = [("About", "#about"), ("Games", "#games"), ("Personal Projects", "#personal-projects"), ("Contact", "#contact")]
    links = "\n".join(f'      <li><a href="{base}{h}">{t.upper()}</a></li>' for t, h in items)
    return f"""  <button class="nav-toggle" aria-label="Menu" aria-expanded="false" aria-controls="main-nav"><span></span></button>
  <nav class="main-nav" id="main-nav" aria-label="Main">
    <ul>
{links}
    </ul>
  </nav>
"""


def card(g):
    badges = "".join(
        f'<img src="{BADGE[b][1]}" alt="{BADGE[b][0]}" title="{BADGE[b][0]}" loading="lazy">' for b in g["badges"]
    )
    return f"""        <a class="card reveal" href="work/{g['slug']}.html" data-slug="{g['slug']}">
          <div class="card-media{' is-pixel' if g.get('pixel_art') else ''}">
            <img src="{g['card_image']}" alt="{e(g['title'])}" loading="lazy">
            <div class="card-overlay"><span class="tape-btn">Explore</span></div>
          </div>
          <p class="card-role">{e(g['role'])}</p>
          <h3 class="card-name">{e(g['card_name'])}</h3>
          <div class="card-meta"><span class="card-genre">{e(g['genre'])}</span><span class="badges">{badges}</span></div>
        </a>"""


def build_home():
    a = site["about"]
    c = site["contact"]
    stats = "\n".join(
        f'          <div class="stat"><dt>{e(k)}</dt><dd>{e(v)}</dd></div>' for k, v in a["stats"]
    )
    games = "\n".join(card(g) for g in GAMES if g["section"] == "games")
    personal = "\n".join(card(g) for g in GAMES if g["section"] == "personal")
    endpoint = f' data-endpoint="{e(site["form_endpoint"])}"' if site.get("form_endpoint") else ""
    phone_href = "tel:" + c["phone"].replace(" ", "")

    html = head(
        f"{site['name']} — Game Designer & Product Owner",
        f"{site['name']} is a Game Product Owner specialized in Game Design. 3 years of experience, 10+ games designed, 5M+ downloads.",
        "",
        site["hero_image"],
        "page-home",
    )
    if GAME_LAYER or INTRO:
      html += f"""  <div class="press-start" role="dialog" aria-label="Loading">
    <div class="ps-spinner" aria-hidden="true">{"<i></i>" * 8}</div>
    <div class="ps-stage">
      <figure class="ps-art"><img src="assets/ui/loading-room.jpg" alt=""><i class="ps-tape a"></i><i class="ps-tape b"></i></figure>
      <p class="ps-title">Girl Makes <span class="ps-hl">Games</span></p>
      <div class="ps-loading"><span class="ps-bar"><span class="ps-fill"></span><img class="ps-runner" src="assets/ui/games-1.gif" alt=""></span><span class="ps-label">LOADING <span class="ps-pct">0%</span></span></div>
    </div>
  </div>
"""
    html += brand("", "#top") + nav()
    html += f"""
  <main>
    <section class="hero" aria-label="Intro">
      <div class="hero-mobile">
        <img src="{site['hero_image']}" alt="">
        <h1>Girl Makes <span>Games</span></h1>
      </div>
      <video autoplay muted loop playsinline preload="metadata" poster="{site['hero_poster']}">
        <source src="{site['hero_video']}" type="video/mp4">
      </video>
      <!--G--><div class="hero-hud" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="hero-copy">
        <!--G--><p class="stage-label">Stage 00 · Player 1</p><!--/G-->
        <div class="hero-actions">
          <a class="play-btn" href="#games"><span class="tri">▶</span> Play</a>
          <a class="play-btn alt" href="#contact">Contact</a>
        </div>
      </div>
      <p class="hero-scroll" aria-hidden="true">▼ SCROLL TO CONTINUE</p><!--/G-->
    </section>

    <section class="about" id="about" data-level="2" data-level-name="About unlocked">
      <img class="about-photo" src="{a['photo']}" alt="Portrait of {e(site['name'])}">
      <div class="about-text">
        <!--G--><p class="stage-label">Stage 01 · Player profile</p><!--/G-->
        <p class="visually-hidden">{e(a['eyebrow'])}</p>
        <h2 class="about-title"><span class="ln"><span>I am a <em>Product Owner</em></span></span><br><span class="ln"><span>with a focus on <em>Game Design</em></span></span></h2>
        <p class="about-body">{a['body_html']}</p>
        <dl class="stats">
{stats}
        </dl>
      </div>
    </section>

    <div class="projects">
      <section class="project-group" id="games" data-level="3" data-level-name="Games unlocked">
        <!--G--><p class="stage-label">Stage 02 · Select a game <span class="counter">explored <span data-seen-counter>0/{len(GAMES)}</span></span></p><!--/G-->
        <h2 class="section-title reveal">Games</h2>
        <img class="divider" src="assets/ui/divider.png" alt="">
        <div class="card-grid">
{games}
        </div>
      </section>

      <section class="project-group" id="personal-projects" data-level="4" data-level-name="Side quests unlocked">
        <!--G--><p class="stage-label">Stage 03 · Side quests</p><!--/G-->
        <h2 class="section-title reveal">Personal Projects</h2>
        <img class="divider" src="assets/ui/divider.png" alt="">
        <div class="card-row">
{personal}
        </div>
      </section>
    </div>

    <section class="contact" id="contact" data-level="5" data-level-name="Final stage — let's team up">
      <div class="contact-left">
        <!--G--><p class="stage-label">Stage 04 · Final boss</p><!--/G-->
        <h2 class="find-title">Where to find me</h2>
        <div class="map">
          <iframe src="{e(c['map_embed'])}" title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
        </div>
        <h2 class="contact-title">Contact</h2>
        <ul class="contact-list">
          <li><img src="assets/ui/icon-email.png" alt="Email"><a href="mailto:{e(c['email'])}">{e(c['email'])}</a></li>
          <li><img src="assets/ui/icon-phone.png" alt="Phone"><a href="{e(phone_href)}">{e(c['phone'])}</a></li>
          <li><a class="linkedin" href="{e(c['linkedin'])}" target="_blank" rel="noopener" aria-label="LinkedIn"><img src="assets/ui/icon-linkedin-black.png" alt=""><img class="hover" src="assets/ui/icon-linkedin.png" alt=""></a></li>
        </ul>
      </div>

      <div class="form-card">
        <p class="form-kicker">Let's talk!</p>
        <h2 class="form-title">Better Together</h2>
        <p class="form-sub">We can do so much together</p>
        <form id="contact-form" data-email="{e(c['email'])}"{endpoint} novalidate>
          <div class="form-grid">
            <div class="field"><label for="f-name">Name*</label><input id="f-name" name="name" placeholder="Enter your name" required autocomplete="name"></div>
            <div class="field"><label for="f-email">Email Address*</label><input id="f-email" name="email" type="email" placeholder="Enter your email" required autocomplete="email"></div>
          </div>
          <div class="field"><label for="f-subject">Subject</label><textarea id="f-subject" name="subject" placeholder="Type anything..."></textarea></div>
          <div class="field"><label for="f-message">Message*</label><textarea id="f-message" name="message" placeholder="Type anything..." required></textarea></div>
          <div class="form-actions"><button class="send-btn" type="submit">Send</button></div>
          <p class="form-status" role="status" aria-live="polite"></p>
        </form>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <img class="footer-gif left" src="assets/ui/games-3.gif" alt="" loading="lazy">
    <div class="footer-line">
      <img src="assets/ui/deco-left.png" alt="">
      <span>2026 by <strong>{e(site['name'])}.</strong></span>
      <img src="assets/ui/deco-right.png" alt="">
    </div>
    <img class="footer-gif right" src="assets/ui/games-1.gif" alt="" loading="lazy">
  </footer>
  <script src="assets/js/main.js?v={_v("assets/js/main.js")}"></script>{game_js("")}
</body>
</html>
"""
    open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(finish(html))


def about_html(g):
    text = e(g["about"])
    # Italic-bold game name at the start, as on the original
    for cand in (g["title"], g["title"].split(":")[0]):
        if text.startswith(e(cand)):
            return f"<strong>{e(cand)}</strong>{text[len(e(cand)):]}"
    return text


DL_LABEL = {"android": "Get it on Google Play", "ios": "Get it on App Store", "itch": "Play on itch.io"}


def download_buttons(g, prefix):
    out = []
    # App Store button sits above the Google Play one
    for d in sorted(g["downloads"], key=lambda d: d["store"] != "ios"):
        _, logo = STORE[d["store"]]
        icon = f'<img src="{prefix}{logo}" alt="">'
        if d.get("url"):
            out.append(
                f'<a class="dl-btn" href="{e(d["url"])}" target="_blank" rel="noopener">{icon}<span>{DL_LABEL[d["store"]]}</span></a>'
            )
        else:
            out.append(f'<span class="dl-btn is-disabled">{icon}<span>{e(d["status"])}</span></span>')
    return "\n          ".join(out)


def title_logo(g):
    """Text 'logo' for games without one: main name big, the part after ':' as a gold subtitle."""
    main, _, sub = g["title"].partition(":")
    sub_html = f'<span class="gl-sub">{e(sub.strip())}</span>' if sub.strip() else ""
    return f'<h1 class="game-logo"><span class="gl-main">{e(main.strip())}</span>{sub_html}</h1>'


def pager(g):
    """Prev/next arrows in the hero — siblings within the same section; hidden at the ends."""
    sib = [x for x in GAMES if x["section"] == g["section"]]
    i = sib.index(g)
    chev = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg>'
    out = []
    for cls, j, word in (("prev", i - 1, "Previous"), ("next", i + 1, "Next")):
        if 0 <= j < len(sib):
            o = sib[j]
            out.append(
                f'      <a class="game-pager {cls}" href="{o["slug"]}.html" rel="{cls}" aria-label="{word}: {e(o["title"])}">'
                f'<span class="gp-arrow">{chev}</span><span class="gp-name"><small>{word}</small>{e(o["card_name"])}</span></a>'
            )
    return "\n".join(out)


def build_detail(g):
    p = "../"
    media = "\n".join(
        f'        <button class="media-item reveal" data-lightbox="{p}{m}" aria-label="{e(g["title"])} screenshot {n + 1}">'
        f'<img src="{p}{m}" alt="" loading="lazy"></button>'
        for n, m in enumerate(g["media"])
    )
    poster = f' poster="{p}{g["poster"]}"' if g.get("poster") else ""

    if g.get("video"):
        hero_media = f"""      <video autoplay muted loop playsinline preload="metadata"{poster}>
        <source src="{p}{g['video']}" type="video/mp4">
      </video>"""
    elif g.get("hero_image"):  # wide still image in place of a video
        hero_media = f"""      <img class="hero-still" src="{p}{g['hero_image']}" alt="">"""
    else:  # no gameplay video yet: show key art over a blurred copy of itself
        hero_media = f"""      <img class="hero-art-bg" src="{p}{g['feature']}" alt="">
      <img class="hero-art" src="{p}{g['feature']}" alt="{e(g['title'])}">"""
    media_block = "" if not g["media"] else f"""      <div class="media-wrap">
      <h2 class="media-title reveal">Media</h2>
      <img class="media-divider" src="{p}assets/ui/divider.png" alt="">
      <div class="media-grid {g['media_layout']}">
{media}
      </div>
      </div>
"""
    pix = " is-pixel" if g.get("pixel_art") else ""
    cut = " is-cutout" if g.get("feature_cutout") else ""
    back = "#personal-projects" if g["section"] == "personal" else "#games"
    html = head(f"{g['title']} — {site['name']}", g["about"][:155], p, g["feature"], "page-detail", f' data-game="{g["slug"]}"')
    html += brand(p, "../index.html") + nav("../index.html")
    html += f'  <!--G--><a class="back-btn" href="../index.html{back}">◀ Back</a><!--/G-->\n'
    html += f"""
  <main>
    <section class="game-hero{pix}" aria-label="{e(g['title'])}">
{hero_media}
      <div class="hero-shade" aria-hidden="true"></div>
      <div class="hero-center">
        {title_logo(g)}
        <div class="downloads">
          {download_buttons(g, p)}
        </div>
      </div>
    </section>

    <section class="game-about">
      <div class="game-about-grid">
        <div class="game-about-text reveal">
          <!--G--><p class="stage-label">{e(g['genre'])} · {e(g['role'])}</p><!--/G-->
          <h2 class="big-label">ABOUT<span>THE GAME</span></h2>
          <hr class="about-line">
          <p class="game-desc">{about_html(g)}</p>
        </div>
        <button class="feature-img reveal{pix}{cut}" data-lightbox="{p}{g['feature']}" aria-label="{e(g['title'])} key art">
          <img src="{p}{g['feature']}" alt="{e(g['title'])} key art">
        </button>
      </div>
    </section>

    <section class="game-media{(' is-' + g['media_layout']) if g['media'] else ' no-media'}">
{media_block}      <footer class="detail-footer">
        <nav class="game-pager-bar" aria-label="More games">
{pager(g)}
        </nav>
        <img class="footer-gif left" src="{p}assets/ui/games-3.gif" alt="" loading="lazy">
        <p>{e(site['name'])} | 2026</p>
        <img class="footer-gif right" src="{p}assets/ui/games-1.gif" alt="" loading="lazy">
      </footer>
    </section>
  </main>
  <script src="{p}assets/js/main.js?v={_v("assets/js/main.js")}"></script>{game_js(p)}
</body>
</html>
"""
    os.makedirs(os.path.join(ROOT, "work"), exist_ok=True)
    open(os.path.join(ROOT, "work", g["slug"] + ".html"), "w", encoding="utf-8").write(finish(html))


if __name__ == "__main__":
    build_home()
    for g in GAMES:
        build_detail(g)
    print(f"Built index.html + {len(GAMES)} pages in work/")
