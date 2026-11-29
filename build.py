# Builds Grailyard-Standalone.html: one self-contained file.
# Each street cut-out is embedded ONCE (window.SB_IMG), not once per grid cell.
import base64, os, sys
out = sys.argv[1] if len(sys.argv) > 1 else 'Grailyard-Standalone.html'
css = "\n".join(open(f).read() for f in ['css/theme.css', 'css/app.css', 'css/street-pop.css', 'css/v5.css', 'css/street-bg.css'])
js = "\n".join(open(f'js/{n}.js').read() for n in ['core', 'api', 'customer', 'seller', 'main', 'motion', 'streetbg', 'livepop'])
b64 = lambda p, mime: f'data:{mime};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
sb = ''
css = css.replace('url(../assets/bg/noise.jpg)', 'url(' + b64('assets/bg/noise.jpg', 'image/jpeg') + ')').replace('url(../assets/bg/design.jpg)', 'url(' + b64('assets/bg/design.jpg', 'image/jpeg') + ')').replace('url(../assets/bg/sakura.png)', 'url(' + b64('assets/bg/sakura.png', 'image/png') + ')').replace('url(../assets/bg/sakura-header.png)', 'url(' + b64('assets/bg/sakura-header.png', 'image/png') + ')')
html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Grailyard Thrift Marketplace</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@400..800&family=Plus+Jakarta+Sans:wght@400..800&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
<style>{css}</style></head><body><div id="app"></div>
<script>{sb}</script>
<script>{js}</script></body></html>'''
open(out, 'w').write(html); print(out, round(os.path.getsize(out) / 1e6, 2), 'MB')
