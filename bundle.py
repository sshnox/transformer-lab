"""Create a single offline copy of Transformer Lab."""
from pathlib import Path

root = Path(__file__).resolve().parent
html = (root / 'index.html').read_text(encoding='utf-8')
for name in ['lab.css', 'model.js', 'scene.js', 'app.js']:
    css = name.endswith('.css')
    tag = 'style' if css else 'script'
    ref = f'<link rel="stylesheet" href="{name}">' if css else f'<script src="{name}"></script>'
    if html.count(ref) != 1:
        raise ValueError(f'Expected exactly one reference to {name}')
    source = (root / name).read_text(encoding='utf-8')
    html = html.replace(ref, f'<{tag}>{source}</{tag}>')
Path('Transformer-Lab-v2.html').write_text(html, encoding='utf-8')
