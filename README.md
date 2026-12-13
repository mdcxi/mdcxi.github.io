# Huong Chu — Portfolio

A static website (HTML/CSS/JS), rebuilt from the Webflow site huongchu.webflow.io.
It runs without Webflow: every image, video, font and the CV are stored in `assets/`.

## Folder layout

```
index.html              Home page (About, Games, Personal Projects, Contact)
work/<game>.html        18 project detail pages
content/site.json       ALL text and data (edit here)
tools/build.py          Generates index.html + work/*.html from site.json
assets/css/style.css    Styles
assets/js/main.js       Menu, effects, screenshot lightbox, contact form
assets/ui/              Logo, buttons, backgrounds, icons
assets/img/             Game images and screenshots
assets/video/           Gameplay videos
assets/font/            The "Ice Cream Man" font
assets/doc/             CV (PDF)
```

## Preview on your computer

Open `index.html` directly in a browser, or (recommended, so video and maps behave like on the web):

```bash
cd huongchu-portfolio
python3 -m http.server 8000
# then open http://localhost:8000
```

## Editing content

1. Open `content/site.json` and edit text, stats, contact details or games.
2. Run `python3 tools/build.py`.
3. Reload the browser.

Each game in `games` has: `slug` (page name), `section` (`games` or `personal`), `card_name`,
`role`, `genre`, `badges`, `card_image`, `about`, `video`, `poster`, `downloads`, `feature`,
`media` and `media_layout` (`portrait` for phone screenshots, `landscape` for wide ones).

To add a game: copy an existing entry, change the values, put its images in `assets/img/`
and its video in `assets/video/`, then run the build.

## Contact form

By default, "Send" opens the visitor's email app with the message pre-filled
(sent to the address in `contact.email`).

To receive messages directly instead (no email app needed), create a free form at
https://formspree.io, then put its URL into `form_endpoint` in `site.json`, e.g.
`"form_endpoint": "https://formspree.io/f/abcdwxyz"`, and run the build.

## Publishing

Upload the whole folder to any static host: Netlify (drag & drop the folder at
app.netlify.com/drop), Vercel, GitHub Pages or Cloudflare Pages. No server or database is needed.

## Note on the font

"Ice Cream Man Demo" is a demo font. Demo fonts are usually licensed for personal use only;
check its license (or buy the full version) before using the site commercially.

## Lớp "game hoá" (đang TẮT)

Mặc định web giữ layout giống bản Webflow. Muốn bật: đặt `GAME_LAYER = True` ở đầu `tools/build.py` rồi chạy `python3 tools/build.py` (code nằm trong `assets/js/game.js` và `assets/css/game.css`). Khi bật sẽ có:


- **Press Start**: màn hình mở đầu ở trang chủ, chỉ hiện 1 lần mỗi phiên trình duyệt (xoá `sessionStorage.hc_intro` để xem lại).
- **XP / Level**: thanh ở góc dưới trái chạy theo % cuộn trang; lên level khi tới các section có `data-level` (đặt trong `tools/build.py`).
- **Achievements**: xem 1 / 5 / tất cả game, gửi form thành công. Lưu trong `localStorage` (`hc_achievements`, `hc_seen`); thẻ game đã xem có nhãn ✓ SEEN.
- **Âm thanh 8-bit**: tắt mặc định, bật bằng nút `SFX` cạnh thanh XP.
- **Con trỏ game** + tia sáng khi click: chỉ trên máy có chuột, tự tắt nếu người dùng bật "giảm chuyển động".
