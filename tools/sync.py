#!/usr/bin/env python3
"""Rebuild data/items.json (and any missing icons) from the public Google Sheet.

Run by .github/workflows/sync.yml on a schedule. Safe to run locally:
    pip install pillow
    python tools/sync.py            # only downloads icons for new/changed items
    python tools/sync.py --refresh-icons   # re-download every icon

Exits without writing anything if the sheet can't be read or looks wrong.
"""
import hashlib, html, io, json, os, re, sys, collections, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser

SHEET_ID = os.environ.get('SHEET_ID', '1ETIx6osL5t39B1BHX3f8512t8r9bWvzL_XV_hY37zEQ')
GID = os.environ.get('SHEET_GID', '0')  # "All Items" tab
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data', 'items.json')
CACHE = os.path.join(ROOT, 'data', 'icon-cache.json')
ICONS = os.path.join(ROOT, 'icons')
MIN_ITEMS = 1000  # sanity floor: never publish a half-empty catalog
UA = {'User-Agent': 'Mozilla/5.0 (worldzero-wiki sync)'}


def get(url, timeout=60):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


# ---------- parse the sheet's HTML view ----------
class SheetParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows, self.row, self.cell, self.in_td = [], None, None, False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'tr':
            self.row = []
        elif tag == 'td' and self.row is not None:
            self.cell = {'text': '', 'link': '', 'img': ''}
            self.in_td = True
        elif self.in_td and tag == 'br':
            self.cell['text'] += '\n'
        elif self.in_td and tag == 'a' and not self.cell['link']:
            self.cell['link'] = unwrap(a.get('href', ''))
        elif self.in_td and tag == 'img' and not self.cell['img']:
            self.cell['img'] = a.get('src', '')

    def handle_endtag(self, tag):
        if tag == 'td' and self.in_td:
            self.row.append(self.cell); self.in_td = False
        elif tag == 'tr' and self.row is not None:
            if self.row: self.rows.append(self.row)
            self.row = None

    def handle_data(self, d):
        if self.in_td: self.cell['text'] += d


def unwrap(href):
    """Google wraps links as https://www.google.com/url?q=REAL&sa=..."""
    if href.startswith('https://www.google.com/url'):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(href).query).get('q')
        if q: return q[0]
    return href


def read_sheet():
    url = f'https://docs.google.com/spreadsheets/d/{SHEET_ID}/htmlview/sheet?headers=false&gid={GID}'
    p = SheetParser(); p.feed(get(url, 120).decode('utf-8'))
    rows = p.rows
    hi = next(i for i, r in enumerate(rows) if len(r) > 1 and r[0]['text'].strip() == 'Icon' and r[1]['text'].strip() == 'Name')
    out = []
    for r in rows[hi + 1:]:
        r = (r + [{'text': '', 'link': '', 'img': ''}] * 9)[:9]
        if not r[1]['text'].strip(): continue
        out.append(r)
    return out


# ---------- normalise into the site's item format ----------
WEAPONS = ['Greatsword', 'Longsword', 'Dual Daggers', 'Daggers', 'Dagger', 'Scythe', 'Spear', 'Staff', 'Bow', 'Axe', 'Sword', 'Gun', 'Guitar',
           'Hammer', 'Shield', 'Katana', 'Wand', 'Mace', 'Halberd', 'Gauntlets', 'Fists', 'Claws', 'Rapier', 'Lance', 'Crossbow', 'Pistol', 'Rifle',
           'Cannon', 'Book', 'Tome', 'Orb']
ACC = [('Wings', ['wing']), ('Tail', ['tail']), ('Halo', ['halo']), ('Horns', ['horn']), ('Ears', ['ears']), ('Mask', ['mask', 'veil']),
       ('Hat', ['hat', 'cap', 'beanie', 'crown', 'helm', 'hood', 'headband', 'tiara', 'beret', 'bandana']),
       ('Glasses', ['glasses', 'goggles', 'sunglasses', 'visor', 'eye patch', 'blindfold']), ('Hair', ['hair', 'bow #', 'hairbow', 'ponytail']),
       ('Back', ['cape', 'backpack', 'scarf', 'cloak', 'sword', 'quiver']), ('Head', ['head'])]
MOUNT_RE = re.compile(r'(Dragon|Wolf|Horse|Cat|Ferret|Raptor|Cerberus|Bird|Phoenix|Griffin|Bear|Fox|Bunny|Rabbit|Car|Bike|Board|Broom|Deer|Reindeer|'
                      r'Unicorn|Pegasus|Lion|Tiger|Shark|Whale|Turtle|Spider|Dog|Bee|Owl|Slime|Golem)', re.I)


def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def item_type(c, n, gid):
    lo = n.lower()
    if c == 'Weapon Skins':
        for w in WEAPONS:
            if re.search(w.replace(' ', r'\s?'), f'{n} {gid}', re.I): return 'Dagger' if w == 'Daggers' else w
        return 'Other'
    if c == 'Accessories':
        for name, keys in ACC:
            if any(k in lo for k in keys): return name
        return 'Other'
    if c == 'Mounts':
        m = MOUNT_RE.search(f'{n} {gid}')
        return m.group(1).title() if m else 'Other'
    return ''


def preview_img(link):
    m = re.match(r'https?://(?:i\.)?imgur\.com/([A-Za-z0-9]{5,8})(?:\.\w+)?$', link)
    if m: return 'https://i.imgur.com/' + m.group(1)
    if re.search(r'\.(png|jpe?g|gif|webp)$', link, re.I): return link
    return ''


def build(rows):
    seen, items = collections.Counter(), []
    for r in rows:
        t = [c['text'].strip() for c in r]
        name, _, gid = t[1].partition('\n')
        name, gid = name.strip(), gid.strip()
        c, e, s, y, h, p, no = t[2], t[3], t[4], t[5], t[6], t[7], t[8]
        if not y and re.fullmatch(r'(19|20)\d\d', s): y, s = s, ''
        k = slug(name) or 'item'; seen[k] += 1
        if seen[k] > 1: k = f'{k}-{seen[k]}'
        link = r[1]['link'] or next((x['link'] for x in r if x['link']), '')
        o = dict(k=k, n=name, id=gid, c=c, t=item_type(c, name, gid), e=e, s=s, y=y, h=h, p=p, no=no, l=link, i=preview_img(link))
        if re.search(r'\bNEW\b \(added', f'{no} {s}'): o['new'] = 1
        o = {a: b for a, b in o.items() if b not in ('', None)}
        o['_img'] = r[0]['img']
        items.append(o)
    return items


def icon_key(x):
    return '\x1f'.join([x['n'], x.get('id', ''), x['c'], x.get('s', ''), x.get('e', '')])


# ---------- icons ----------
def fetch_icon(url):
    from PIL import Image
    raw = get(url, 60)
    im = Image.open(io.BytesIO(raw))
    im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
    h = hashlib.sha1(im.tobytes()).hexdigest()[:12]  # hash pixels, not file bytes
    path = os.path.join(ICONS, f'{h}.webp')
    if not os.path.exists(path):
        im.save(path, 'WEBP', quality=90, method=6)
    return h


def main():
    refresh = '--refresh-icons' in sys.argv
    try:
        rows = read_sheet()
    except Exception as ex:
        print(f'::error::Could not read the sheet: {ex}'); return 1
    items = build(rows)
    if len(items) < MIN_ITEMS:
        print(f'::error::Only {len(items)} items parsed (< {MIN_ITEMS}); not publishing.'); return 1

    cache = {} if refresh else (json.load(open(CACHE)) if os.path.exists(CACHE) else {})
    if not cache and not refresh and os.path.exists(DATA):  # first run: seed from the published data
        for x in json.load(open(DATA)):
            if x.get('ic'): cache[icon_key(x)] = x['ic']

    os.makedirs(ICONS, exist_ok=True)
    todo = [x for x in items if x['_img'] and not (cache.get(icon_key(x)) and os.path.exists(os.path.join(ICONS, cache[icon_key(x)] + '.webp')))]
    print(f'{len(items)} items, {len(todo)} icons to download')

    def work(x):
        try: return x, fetch_icon(x['_img'])
        except Exception as ex: print(f'::warning::icon failed for {x["n"]}: {ex}'); return x, None
    with ThreadPoolExecutor(8) as pool:
        for x, h in pool.map(work, todo):
            if h: cache[icon_key(x)] = h

    live = {}
    for x in items:
        h = cache.get(icon_key(x)) if x.pop('_img') else None
        if h: x['ic'] = h; live[icon_key(x)] = h

    if refresh:  # drop icon files nothing points at any more
        used = set(live.values())
        for f in os.listdir(ICONS):
            if f.endswith('.webp') and f[:-5] not in used: os.remove(os.path.join(ICONS, f))

    new_json = json.dumps(items, ensure_ascii=False, separators=(',', ':'))
    old_json = open(DATA, encoding='utf-8').read() if os.path.exists(DATA) else ''
    json.dump(live, open(CACHE, 'w'), ensure_ascii=False, separators=(',', ':'))
    if new_json != old_json:
        open(DATA, 'w', encoding='utf-8').write(new_json)
        print(f'Updated data/items.json ({len(items)} items, {sum(1 for x in items if "ic" in x)} with icons)')
    else:
        print('No changes in the sheet.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
