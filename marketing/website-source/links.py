# Makes website/links/index.html, the page with every Showme link. Run: python3 marketing/website-source/links.py
import pathlib, random, re
HERE = pathlib.Path(__file__).resolve().parent
SITE = HERE.parent.parent / 'website'
css = (SITE / 'style.css').read_text()
logo = (SITE / 'img/logo-white.svg').read_text()
words = re.search(r'(<path d="M317[^>]*>)', logo).group(1)

def outline(name):
    return re.search(r'^\.' + name + r'\{-webkit-mask:url\("[^"]*? d=%22([^%]*)%22', css, re.M).group(1)

shapes = {n: f'<path d="{outline(n)}"/>' for n in ('flower', 'sunburst', 'clover', 'sparkle', 'hourglass', 'pinwheel')}
shapes['leaf'] = '<path d="M0 0H100A100 100 0 0 1 200 100V200H100A100 100 0 0 1 0 100Z"/>'
shapes['quarter'] = '<path d="M0 0A200 200 0 0 1 200 200H0Z"/>'
shapes['dots'] = ''.join(f'<circle cx="{x}" cy="{y}" r="25"/>' for y in (28, 100, 172) for x in (28, 100, 172))
EYE = '<path fill-rule="evenodd" d="M0 100a100 100 0 1 1 200 0a100 100 0 1 1 -200 0ZM41 100a59 59 0 1 1 118 0a59 59 0 1 1 -118 0Z"/><circle class="pupil" cx="100" cy="100" r="23"/>'

# back of the square -> colors its shape may have
PAIRS = {'w': ('o', 'o', 'y'), 'o': ('w', 'p'), 'p': ('o', 'o', 'w')}

def pattern(rows, cols, right=False, seed=1):
    """rows = how many squares in each line. Touching squares never share a color or a shape."""
    r = random.Random(seed); put = {}
    for y, n in enumerate(rows):
        for x in (range(cols - n, cols) if right else range(n)):
            near = [put[p] for p in ((x - 1, y), (x, y - 1), (x - 1, y - 1), (x + 1, y - 1)) if p in put]
            touch = [put[p][0] for p in ((x - 1, y), (x, y - 1)) if p in put]
            back = r.choice([b for b in PAIRS if b not in touch])
            shape = r.choice([s for s in [*shapes, 'eye'] if s not in [n[1] for n in near]])
            put[x, y] = (back, shape, r.choice(PAIRS[back]))
    for (x, y), t in put.items():
        assert all(put.get(p, ' ')[0] != t[0] for p in ((x + 1, y), (x, y + 1))), 'two squares of one color touch'
    return ''.join(
        f'<i class="t {b}" style="grid-area:{y+1}/{x+1}"><svg viewBox="0 0 200 200" class="{c}">' + (EYE if s == 'eye' else f'<use href="#{s}"/>') + '</svg></i>'
        for (x, y), (b, s, c) in put.items())

icon = {
 'down': '<path d="M12 3.5v10.500M7 10l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>',
 'facebook': '<path fill="currentColor" d="M13.7 22V13.2H16.7L17.2 9.7H13.7V7.5C13.7 6.5 14.2 5.5 15.7 5.5H17.3V2.5C17.3 2.5 15.9 2.2 14.5 2.2C11.6 2.2 9.8 3.9 9.8 7.1V9.7H6.7V13.2H9.8V22Z"/>',
 'instagram': '<rect x="3.600" y="3.600" width="16.800" height="16.800" rx="4.900" fill="none" stroke="currentColor" stroke-width="2.200"/><circle cx="12" cy="12" r="3.700" fill="none" stroke="currentColor" stroke-width="2.200"/><circle cx="16.600" cy="7.400" r="1.300" fill="currentColor"/>',
 'youtube': '<path fill="currentColor" fill-rule="evenodd" d="M5.900 4.800H18.100A4.400 4.400 0 0 1 22.500 9.200V14.800A4.400 4.400 0 0 1 18.100 19.200H5.900A4.400 4.400 0 0 1 1.500 14.800V9.200A4.400 4.400 0 0 1 5.900 4.800ZM10 8.600V15.400L15.800 12Z"/>',
 'x': '<path fill="currentColor" fill-rule="evenodd" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>',
 'linkedin': '<circle cx="5.400" cy="5.400" r="2.300" fill="currentColor"/><rect x="3.400" y="9.200" width="4" height="12" rx=".6" fill="currentColor"/><path fill="currentColor" d="M10 9.2H13.8V10.8C14.4 9.7 15.7 8.9 17.3 8.9C20.3 8.9 21.5 10.8 21.5 13.9V21.2H17.5V14.7C17.5 13.2 17 12.3 15.8 12.3C14.5 12.3 14 13.3 14 14.7V21.2H10Z"/>',
 'mail': '<path fill="currentColor" fill-rule="evenodd" d="M6.100 5H17.900A3.600 3.600 0 0 1 21.500 8.600V15.400A3.600 3.600 0 0 1 17.900 19H6.100A3.600 3.600 0 0 1 2.500 15.400V8.600A3.600 3.600 0 0 1 6.100 5ZM7.200 8.500A1 1 0 0 0 6 10.100L11.400 14A1 1 0 0 0 12.600 14L18 10.100A1 1 0 0 0 16.800 8.500L12 12Z"/>',
 'web': '<g fill="none" stroke="currentColor" stroke-width="2.100"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18"/></g>',
}
LINKS = [
 ('down', 'Download Showme', 'Free for Android and Mac', '../#download'),
 ('facebook', 'Facebook', 'Showme', 'https://www.facebook.com/1504574872742176'),
 ('instagram', 'Instagram', '@showme.tech12', 'https://www.instagram.com/showme.tech12/'),
 ('youtube', 'YouTube', '@showmetechnology', 'https://www.youtube.com/@showmetechnology'),
 ('x', 'X', '@Showmefortech', 'https://x.com/Showmefortech'),
 ('linkedin', 'LinkedIn', 'showme-tech', 'https://www.linkedin.com/company/showme-tech/'),
 ('mail', 'Email', 'showme.tech12@gmail.com', 'https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=showme.tech12@gmail.com'),
 ('web', 'Website', 'getshowme.vercel.app', '../'),
]
rows = '\n'.join(
 f'  <li><a class="row{" first" if not i else ""}" href="{url}"><span class="tile {"po"[i % 2 == 0]}"><svg viewBox="0 0 24 24" aria-hidden="true">{icon[k]}</svg></span>'
 f'<span class="words"><b>{name}</b> <span>{sub}</span></span><span class="spot"></span></a></li>' for i, (k, name, sub, url) in enumerate(LINKS))

html = (HERE / 'links.page.html').read_text()
for k, v in {
 'WORDS': words, 'ROWS': rows,
 'SYMBOLS': ''.join(f'<symbol id="{n}" viewBox="0 0 200 200">{p}</symbol>' for n, p in shapes.items()),
 'TOP': pattern([4], 4, seed=5), 'BOTTOM': pattern([2, 4], 4, seed=8),
 'LEFT': pattern([3, 3, 2, 2, 1, 1, 2, 1, 2, 3, 3, 2, 1, 2], 3, seed=11),
 'RIGHT': pattern([1, 2, 2, 3, 2, 1, 1, 2, 3, 3, 2, 1, 2, 3], 3, right=True, seed=23),
}.items(): html = html.replace('{{' + k + '}}', v)
assert '{{' not in html
out = SITE / 'links/index.html'; out.parent.mkdir(exist_ok=True); out.write_text(html); print(out, len(html), 'letters')
