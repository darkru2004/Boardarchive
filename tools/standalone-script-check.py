"""Syntax-check the exact inline script bytes, not a substitute JS engine."""
import sys
from html.parser import HTMLParser
from pathlib import Path
import subprocess

class Scripts(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.active = None
        self.scripts = []
    def handle_starttag(self, tag, attrs):
        if tag != 'script':
            return
        a = dict(attrs)
        kind = a.get('type', '').lower().strip()
        if kind not in ('', 'module', 'text/javascript', 'application/javascript'):
            return
        if a.get('src'):
            raise ValueError('External script dependency: standalone scripts must be embedded')
        self.active = []
        self.scripts.append((kind, self.active))
    def handle_data(self, data):
        if self.active is not None:
            self.active.append(data)
    def handle_endtag(self, tag):
        if tag == 'script':
            self.active = None

parser = Scripts()
parser.feed(Path(sys.argv[1]).read_text(encoding='utf-8'))
if not parser.scripts:
    raise ValueError('No executable script found')
for i, (kind, content) in enumerate(parser.scripts):
    p = Path(sys.argv[2]) / (str(i) + ('.mjs' if kind == 'module' else '.cjs'))
    p.write_text(''.join(content), encoding='utf-8')
    subprocess.run(['node', '--check', str(p)], check=True)
print('Exact inline JavaScript syntax PASS')
