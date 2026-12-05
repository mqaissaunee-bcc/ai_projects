"""Rebuild ../index.html from template.html and the data-*.js files (joined in file-name order)."""
import glob, os
here = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(here, 'template.html'), encoding='utf8').read()
d = '\n'.join(open(f, encoding='utf8').read() for f in sorted(glob.glob(os.path.join(here, 'data-*.js'))))
assert t.count('//@@DATA@@') == 1
open(os.path.join(here, '..', 'index.html'), 'w', encoding='utf8').write(t.replace('//@@DATA@@', d))
