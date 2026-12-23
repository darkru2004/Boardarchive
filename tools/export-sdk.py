#!/usr/bin/env python3
"""Pack the complete shared SDK without any game or platform source."""
import argparse,pathlib,zipfile
root=pathlib.Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser()
p.add_argument('destination',type=pathlib.Path)
a=p.parse_args()
with zipfile.ZipFile(a.destination,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for f in sorted((root/'sdk').rglob('*')):
        if f.is_file():z.write(f,f.relative_to(root).as_posix())
print(a.destination)
