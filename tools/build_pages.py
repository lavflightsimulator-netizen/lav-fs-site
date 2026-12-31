"""Generate aircraft.html and credits.html for the LFS site.

    python site/tools/build_pages.py [path/to/CREDITS.md]

credits.html is rebuilt from the game's CREDITS.md (default: the repo's,
two folders up from this script). Run it again whenever CREDITS.md changes:
every CC BY model must keep its author, source link and licence link.
"""
import html, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
CREDITS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(SITE, '..', 'CREDITS.md')

CC_BY = 'https://creativecommons.org/licenses/by/4.0/'
CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/'
OFL = 'https://openfontlicense.org/'

# The live site's address, ending in /. Used for the share (og:/twitter:) tags.
SITE_URL = 'https://lavflightsimulator-netizen.github.io/lav-fs-site/'


def head(title, desc, path):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#14141b">
<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" href="favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="LAV Flight Simulator">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{SITE_URL}{path}">
<meta property="og:image" content="{SITE_URL}og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="An F-22 Raptor flying low over hills at dusk in LAV Flight Simulator">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{SITE_URL}og-image.jpg">
<link rel="preload" href="fonts/barlow-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/site.css">
<script>document.documentElement.classList.add("js")</script>
<script src="js/site.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
'''


def topbar(current):
    links = [('index.html', 'Home'), ('aircraft.html', 'Aircraft'), ('news.html', "What's new"),
             ('bugs.html', 'Report a bug')]
    items = ''.join(
        f'<li><a href="{h}"{" aria-current=\"page\"" if h == current else ""}>{t}</a></li>' for h, t in links)
    return f'''<header class="topbar">
  <nav class="nav" aria-label="Main">
    <a class="brand" href="index.html"><img src="img/wordmark-128.webp" srcset="img/wordmark-128.webp 1x, img/wordmark-256.webp 2x" width="257" height="128" alt="LAV Flight Simulator home"></a>
    <ul class="nav-links" role="list">{items}<li><a class="btn" href="index.html#download">Download</a></li></ul>
  </nav>
</header>
'''


FOOT = '''<footer class="foot">
  <div class="wrap">
    <p>LAV Flight Simulator · LAV Studio<br>Aircraft models by their authors under CC BY 4.0, listed in the <a href="credits.html">credits</a>.</p>
    <nav aria-label="Footer"><ul>
      <li><a href="https://www.youtube.com/@LAVFlightSimulator" rel="noopener">YouTube</a></li>
      <li><a href="index.html">Home</a></li>
      <li><a href="aircraft.html">Aircraft</a></li>
      <li><a href="news.html">What's new</a></li>
      <li><a href="credits.html">Credits</a></li>
      <li><a href="bugs.html">Report a bug</a></li>
    </ul></nav>
  </div>
</footer>
</body>
</html>
'''

# ---------------------------------------------------------------- aircraft
# id, name (aircraft.json displayName), what it is, cockpit, stand-in airframe
# cockpit: 'click' = clickable cockpit, 'view' = cockpit view and HUD only, False = none
GROUPS = [
    ('Fighters', [
        ('f16', 'F-16C Fighting Falcon', 'Multirole fighter', False, False),
        ('f18', 'F/A-18E Super Hornet', 'Carrier-based multirole fighter', False, False),
        ('f22', 'F-22A Raptor', 'Stealth air-superiority fighter', 'click', False),
        ('f35', 'F-35A Lightning II', 'Stealth multirole fighter', 'click', False),
        ('f35b', 'F-35B Lightning II', 'Hovers and lands vertically', 'click', False),
        ('j10', 'J-10C Vigorous Dragon', 'Delta-canard multirole fighter', 'view', False),
        ('j20', 'J-20A Mighty Dragon', 'Stealth heavy fighter', False, False),
        ('j35', 'J-35A', 'Stealth fighter', False, False),
        ('su35', 'Su-35S Flanker-E', 'Thrust-vectoring air-superiority fighter', False, False),
        ('su57', 'Su-57 Felon', 'Stealth fighter', False, False),
    ]),
    ('Attack', [
        ('a10', 'A-10C Thunderbolt II', 'Ground attack, built around a 30 mm cannon', False, False),
        ('su25', 'Su-25SM Frogfoot', 'Armoured ground attack', 'view', False),
    ]),
    ('Bombers', [
        ('b1', 'B-1B Lancer', 'Swing-wing bomber', False, False),
        ('b52', 'B-52H Stratofortress', 'Eight-engine long-range bomber', False, True),
        ('tu160', 'Tu-160M Blackjack', 'Swing-wing bomber', False, False),
        ('tu22', 'Tu-22M3 Backfire', 'Swing-wing bomber', False, False),
    ]),
    ('Airliners', [
        ('a320', 'Airbus A320-200', 'Narrow-body airliner', False, False),
        ('a350', 'Airbus A350-900', 'Wide-body airliner', False, False),
        ('concorde', 'Concorde', 'Supersonic airliner', False, False),
    ]),
    ('Trainer', [
        ('pa28', 'Piper PA-28-181 Archer II', 'Four-seat trainer, the flight school aeroplane', 'click', False),
    ]),
    ('Special', [
        ('sr71', 'SR-71A Blackbird', 'Mach 3 reconnaissance', False, False),
    ]),
]

# The paints each aircraft can wear: (picture id, name, one plain line). 'stock'
# comes first and is what the aircraft wears out of the box. The pictures are
# img/liveries/<aircraft>-<id>.webp; tools/livery_pictures.py makes them.
# Left out on purpose: the J-35's, whose canopy is being fixed.
LIVERIES = {
    'f16': [('stock', 'USAF grey', 'Two-tone air superiority grey.'),
            ('thunderbirds', 'Thunderbirds', 'The U.S. Air Force display team.'),
            ('solo-turk', 'Solo Türk', "The Turkish Air Force display team's black and gold falcon."),
            ('tiger-meet', 'Belgian Tiger', '65 years of 31 Tiger Squadron, Belgian Air Component.'),
            ('aggressor', 'Aggressor', "The 64th Aggressor Squadron's Arctic scheme."),
            ('iaf', 'Israeli Air Force', "The F-16I Sufa's desert colours."),
            ('desert', 'Desert', 'Three-tone adversary camouflage.')],
    'f18': [('stock', 'U.S. Navy', 'Tactical grey.'),
            ('blue-angels', 'Blue Angels', 'The U.S. Navy display team.'),
            ('jolly-rogers', 'Jolly Rogers', "VFA-103, the air wing commander's jet."),
            ('black-aces', 'Black Aces', "VFA-41, the air wing commander's jet.")],
    'f22': [('stock', 'U.S. Air Force', 'Raptor grey, as delivered.'),
            ('hawaii', 'Hawaii', 'The HH tail of Joint Base Pearl Harbor-Hickam.'),
            ('thunderbirds', 'Thunderbirds', "The display team's colours on a Raptor: a what-if, not a real jet.")],
    'f35': [('stock', 'U.S. Air Force', 'Low-visibility grey.'),
            ('aggressor', '65th Aggressors', '65th Aggressor Squadron, Nellis.'),
            ('raaf', 'Royal Australian Air Force', 'Grey kangaroo roundels.'),
            ('iaf', 'Israeli Air Force', 'The F-35I Adir, with low-visibility roundels.')],
    'f35b': [('stock', 'U.S. Marine Corps', 'Low-visibility grey.'),
             ('hawks', 'VMFA-533 Hawks', "U.S. Marine Corps, the air group commander's jet."),
             ('raf', 'Royal Air Force', 'Low-visibility roundels.'),
             ('italian-navy', 'Italian Navy', "Marina Militare, with the navy's anchor on the nose.")],
    'j10': [('stock', 'Standard paint', 'Air force grey.'),
            ('august-1st', 'August 1st', "The Chinese air force display team's blue, red and white.")],
    'j20': [('stock', 'Standard paint', 'Air force grey.'),
            ('prototype-2001', 'Prototype 2001', 'The first J-20 as it flew in January 2011.')],
    'su35': [('stock', 'Standard paint', 'Air force colours.'),
             ('russian-knights', 'Russian Knights', 'The Russian Knights display team.'),
             ('prototype-901', 'Prototype 901', 'The first Su-35, in sand, brown and green.')],
    'su57': [('stock', 'Grey splinter', "The prototypes' angular greys."),
             ('digital', 'Digital', 'Pixel camouflage, as worn by prototype 054.')],
    'a10': [('stock', 'USAF grey', 'Two-tone low-visibility grey.'),
            ('blacksnake', 'Blacksnake', '122nd Fighter Wing, Indiana Air National Guard.'),
            ('desert', 'Desert', "Tan, cream and brown, with a shark's mouth."),
            ('euro1', 'European One', 'The dark green Cold War camouflage of the 1980s.')],
    'su25': [('stock', 'Standard paint', 'Air force colours.'),
             ('czech-1002', 'Czech Air Force', "Su-25K 1002, with a tricolour fin and a shark's mouth."),
             ('soviet-1989', 'Soviet Air Force', 'Brown and green, as shown in Paris in 1989.'),
             ('ukraine-digital', 'Ukrainian Air Force', 'Grey digital camouflage.')],
    'b1': [('stock', 'Standard paint', 'Air force grey.'),
           ('strategic-1985', 'Strategic camouflage', 'Green and greys, as delivered in 1985.'),
           ('prototype-1974', 'B-1A prototype', 'The first B-1A, in white, 1974.')],
    'tu160': [('stock', 'Standard paint', 'Bomber white.'),
              ('ukraine-26', 'Ukrainian Air Force', 'Number 26, as kept at the Poltava museum.')],
    'tu22': [('stock', 'Standard paint', 'Air force grey.'),
             ('ukraine-80', 'Ukrainian Air Force', 'Number 80, as kept at the Poltava museum.')],
    'a320': [('stock', 'LAV Air', "The game's own airline."),
             ('clementine', 'Clementine', 'A cheerful budget airline. Invented for the game.'),
             ('zingo', 'Zingo', 'A loud low-cost airline. Invented for the game.'),
             ('kinneret', 'Kinneret', 'A holiday airline named for the lake. Invented for the game.'),
             ('bussard-retro', 'Bussard retro', "An invented airline's 1960s colours.")],
    'a350': [('stock', 'LAV Air', "The game's own airline."),
             ('carbon', 'Carbon test aircraft', 'White ahead, woven carbon behind.'),
             ('dhow', 'Dhow Airways', 'A long-haul airline. Invented for the game.'),
             ('vanda', 'Vanda Airlines', 'Named for its orchid. Invented for the game.')],
    'concorde': [('stock', 'Air Lutèce', 'Named for Roman Paris. Invented for the game.'),
                 ('albion', 'Albion Airways', 'A rose on navy. Invented for the game.'),
                 ('mach-cola', 'Mach Cola', 'A drink with its own Concorde. Invented for the game.')],
    'pa28': [('stock', 'Cadet maroon', 'Maroon with gold pinstripes.'),
             ('school', 'Flight school', "Blue and yellow, the school's trainers."),
             ('factory', 'Factory stripes', '1970s Piper navy and maroon.'),
             ('red-warrior', 'Red Warrior', '1980s Piper red over white.')],
    'sr71': [('stock', 'Standard paint', 'Blackbird black.'),
             ('nasa-844', 'NASA 844', 'Flown by NASA from 1991 to 1999.')],
}
# Photograph credits that belong to a paint left out above.
NOT_ON_SITE = ('J-35 ',)


def paints(aid, name):
    """The card's list of paints. It opens in place; site.js turns it into a viewer."""
    rows = LIVERIES.get(aid)
    if not rows:
        return ''
    out = [f'<details class="paints"><summary>{len(rows)} liveries<span class="sr-only"> for the {html.escape(name)}</span></summary><ul role="list">']
    for lid, lname, line in rows:
        src = f'img/liveries/{aid}-{lid}.webp'
        from PIL import Image
        w, h = Image.open(os.path.join(SITE, src)).size
        out.append(f'<li><img src="{src}" width="{w}" height="{h}" loading="lazy" alt="{html.escape(name)} in {html.escape(lname)}">'
                   f'<b>{html.escape(lname)}</b><span>{html.escape(line)}</span></li>')
    out.append('</ul></details>')
    return ''.join(out)


LOGO_H = {}


def logo_size(aid):
    try:
        from PIL import Image
        return Image.open(os.path.join(SITE, 'img', 'aircraft', aid + '.webp')).size
    except Exception:
        return (480, 180)


def aircraft_page():
    total = sum(len(g[1]) for g in GROUPS)
    assert total == 21, total
    words = {2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six'}
    clickable = [a for g in GROUPS for a in g[1] if a[3] == 'click']
    views = [a for g in GROUPS for a in g[1] if a[3] == 'view']
    view_names = ' and the '.join(a[1].split()[0] for a in views)
    out = [head('All 21 aircraft · LAV Flight Simulator',
                'Every aircraft in LAV Flight Simulator: fighters, attack jets, bombers, airliners, a trainer and the SR-71, each with its own flight model.',
                'aircraft.html'), topbar('aircraft.html')]
    out.append(f'''<main id="main">
<div class="wrap page-head">
  <p class="eyebrow amber" style="margin:0">The hangar</p>
  <h1>All 21 aircraft</h1>
  <p>Each one has its own flight model. {words.get(len(clickable), len(clickable))} have a cockpit you can click, switch by switch, and the {view_names} have a cockpit view with a head-up display.</p>
  <p class="paints-note">Pick a plane's liveries to see its other paints. They come with the full game: the test build flies every aircraft in its standard paint.</p>
</div>
<div class="wrap" style="padding-bottom:96px">
<div class="filters" role="group" aria-label="Show aircraft" hidden>
  <button type="button" class="chip" data-filter="all" aria-pressed="true">All</button>
''' + ''.join(f'  <button type="button" class="chip" data-filter="{g[0].lower()}" aria-pressed="false">{g[0]}</button>\n' for g in GROUPS) + '''  <button type="button" class="chip" data-filter="cockpit" aria-pressed="false">With a cockpit</button>
</div>
<p class="sr-only" id="filter-status" role="status"></p>
''')
    for gname, planes in GROUPS:
        gid = gname.lower()
        out.append(f'<section class="group" data-group="{gid}" aria-labelledby="g-{gid}">\n'
                   f'  <h2 id="g-{gid}">{gname} <span class="count">{len(planes)}</span></h2>\n'
                   f'  <ul class="hangar" role="list">\n')
        for aid, name, what, cockpit, standin in planes:
            w, h = logo_size(aid)
            alt = name + (' (stand-in airframe: a placeholder shape)' if standin else '')
            badges = ''
            if cockpit == 'click':
                badges += '<span class="badge cockpit">Clickable cockpit</span>'
            elif cockpit == 'view':
                badges += '<span class="badge view">Cockpit view</span>'
            if standin:
                badges += '<span class="badge standin">Stand-in airframe for now</span>'
            if badges:
                badges = f'<div class="badges">{badges}</div>'
            ck = f' data-cockpit="{cockpit}"' if cockpit else ''
            out.append(f'    <li class="plane"{ck}><img src="img/aircraft/{aid}.webp" width="{w}" height="{h}" loading="lazy" alt="{html.escape(alt)}">'
                       f'<div class="name">{html.escape(name)}</div><div class="role">{html.escape(what)}</div>{badges}{paints(aid, name)}</li>\n')
        out.append('  </ul>\n</section>\n')
    out.append('</div>\n</main>\n')
    out.append(FOOT)
    return ''.join(out)


# ---------------------------------------------------------------- credits
def inline(md):
    """Markdown inline -> HTML: links, bold, code."""
    s = html.escape(md, quote=False)
    s = re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
    s = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'\[([^\]]+)\]\(([^)]+)\)',
               lambda m: f'<a href="{m.group(2)}" rel="noopener">{m.group(1)}</a>', s)
    return s


def parse(md):
    """Split CREDITS.md into blocks: ('h2'|'h3'|'p'|'table', payload)."""
    blocks, para, rows = [], [], []

    def flush():
        nonlocal para, rows
        if para:
            blocks.append(('p', ' '.join(para))); para = []
        if rows:
            blocks.append(('table', rows)); rows = []

    for line in md.splitlines():
        t = line.strip()
        if t.startswith('|'):
            if para:
                blocks.append(('p', ' '.join(para))); para = []
            cells = [c.strip() for c in t.strip('|').split('|')]
            if all(re.fullmatch(r':?-{3,}:?', c) for c in cells):
                continue
            rows.append(cells)
            continue
        if rows:
            blocks.append(('table', rows)); rows = []
        if not t:
            flush(); continue
        if t.startswith('### '):
            flush(); blocks.append(('h3', t[4:]))
        elif t.startswith('## '):
            flush(); blocks.append(('h2', t[3:]))
        elif t.startswith('# '):
            flush(); blocks.append(('h1', t[2:]))
        else:
            para.append(t)
    flush()
    return blocks


def licence_cell(lic):
    if lic.strip().upper().startswith('CC BY 4.0'):
        return f'<a href="{CC_BY}" rel="noopener license">CC BY 4.0</a>'
    if lic.strip().upper().startswith('CC0'):
        return f'<a href="{CC0}" rel="noopener license">CC0 1.0</a>'
    return inline(lic)


def model_table(rows, caption):
    hdr = rows[0]
    idx = {h.lower(): i for i, h in enumerate(hdr)}
    out = [f'<div class="table-wrap" tabindex="0" role="region" aria-label="{caption}, scrolls sideways on small screens"><table class="t">'
           f'<caption class="sr-only">{caption}</caption>'
           '<thead><tr><th scope="col">Model</th><th scope="col">Author</th><th scope="col">Source</th>'
           '<th scope="col">Licence</th><th scope="col">Changes</th></tr></thead><tbody>']
    for r in rows[1:]:
        asset = r[idx['asset']]; author = r[idx['author']]
        link = re.search(r'\(([^)]+)\)', r[idx['source link']])
        src = (f'<a href="{link.group(1)}" rel="noopener">{html.escape(asset)} on Sketchfab</a>'
               if link else inline(r[idx['source link']]))
        orig = r[idx['original title']]
        rid = 'm-' + re.sub(r'[^a-z0-9]+', '-', asset.lower()).strip('-')
        out.append(f'<tr id="{rid}"><th scope="row">{inline(asset)}<span class="mono file">{html.escape(orig)}</span></th>'
                   f'<td data-label="Author">{inline(author)}</td><td class="src" data-label="Source">{src}</td><td class="nw" data-label="Licence">{licence_cell(r[idx["license"]])}</td>'
                   f'<td class="note" data-label="Changes">{inline(r[idx["modification note"]])}</td></tr>')
    out.append('</tbody></table></div>')
    return ''.join(out)


def plain_table(rows, caption, prefix_paths=False):
    out = [f'<div class="table-wrap" tabindex="0" role="region" aria-label="{caption}, scrolls sideways on small screens"><table class="t">'
           f'<caption class="sr-only">{caption}</caption><thead><tr>']
    out += [f'<th scope="col">{inline(h)}</th>' for h in rows[0]]
    out.append('</tr></thead><tbody>')
    for r in rows[1:]:
        cells = []
        for i, c in enumerate(r):
            v = inline(c)
            if i == len(r) - 1 and prefix_paths:
                v = f'<span class="mono" style="font-size:13px">{v}</span>'
            label = html.escape(re.sub(r'<[^>]+>', '', inline(rows[0][i])))
            cells.append(f'<th scope="row">{v}</th>' if i == 0 else f'<td data-label="{label}">{v}</td>')
        out.append('<tr>' + ''.join(cells) + '</tr>')
    out.append('</tbody></table></div>')
    return ''.join(out)


def credits_page():
    md = open(CREDITS, encoding='utf-8').read()
    blocks = parse(md)
    out = [head('Credits · LAV Flight Simulator',
                'Credits for LAV Flight Simulator: the aircraft and weapon models used under CC BY 4.0, with their authors and sources, and the software and fonts.',
                'credits.html'), topbar('credits.html')]
    out.append('<main id="main">\n<div class="wrap page-head">\n  <p class="eyebrow amber" style="margin:0">Version 1.0.0</p>\n  <h1>Credits</h1>\n')
    section = None
    body = []
    intro_done = False
    for kind, val in blocks:
        if kind == 'h1':
            continue
        if kind == 'p' and not intro_done:
            out.append(f'  <p>{inline(val)}</p>\n'); intro_done = True; continue
        if kind == 'h2':
            continue  # "Assets": the h3s below carry the structure
        if kind == 'h3':
            section = val
            body.append(f'<h2 id="{re.sub(r"[^a-z]+", "-", val.lower()).strip("-")}">{inline(val)}</h2>')
        elif kind == 'p':
            body.append(f'<p>{inline(val)}</p>')
        elif kind == 'table':
            if section == 'Livery photographs':
                val = [r for r in val if not r[0].startswith(NOT_ON_SITE)]
            hdr = [h.lower() for h in val[0]]
            if 'author' in hdr and 'source link' in hdr:
                body.append(model_table(val, f'{section} models, their authors, sources and licences'))
            else:
                body.append(plain_table(val, f'{section} and their licences', prefix_paths=True))
            if section == 'Software':
                body.append('<p>The full licence texts are in the game folder, at the paths given.</p>')
            if section == 'Fonts':
                body.append('<p>This website uses Barlow and IBM Plex Mono too, served from this site under the SIL Open Font License 1.1: '
                            '<a href="fonts/Barlow-OFL.txt">Barlow licence</a>, <a href="fonts/IBMPlexMono-OFL.txt">IBM Plex Mono licence</a>.</p>')
    out.append('</div>\n<div class="wrap credits" style="padding-bottom:96px">\n')
    out.append('\n'.join(body))
    out.append('\n</div>\n</main>\n')
    out.append(FOOT)
    return ''.join(out)


def write(name, text):
    with open(os.path.join(SITE, name), 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    print('wrote', name)


if __name__ == '__main__':
    write('aircraft.html', aircraft_page())
    write('credits.html', credits_page())
