#!/usr/bin/env python3
"""Materialize the legacy operational tree from the organized BA source tree.
Run from any directory: python tools/materialize-runtime.py /path/to/build
The output must not exist. Existing source and user data are never overwritten.
"""
import argparse, json, pathlib, shutil, hashlib
root=pathlib.Path(__file__).resolve().parents[1]
def safe_relative(value):
    p=pathlib.PurePosixPath(value)
    if p.is_absolute() or '..' in p.parts or not p.parts:
        raise ValueError(f'unsafe relative path: {value}')
    return p
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('destination',type=pathlib.Path)
    ap.add_argument('--verify-baseline',action='store_true',help='Require every original byte to match the baseline digest.')
    args=ap.parse_args()
    dest=args.destination.resolve()
    if dest.exists():raise SystemExit('Destination must not exist')
    mapping=json.loads((root/'source-layout.json').read_text())
    entries=mapping['files']
    validated=[]
    for item in entries:
        source=root/safe_relative(item['source'])
        target=dest/safe_relative(item['runtime'])
        if not source.is_file():raise SystemExit(f'Missing {source}')
        if args.verify_baseline and hashlib.sha256(source.read_bytes()).hexdigest()!=item['sha256']:
            raise SystemExit(f'Baseline differs: {source}')
        validated.append((source,target))
    dest.mkdir(parents=True)
    for source,target in validated:
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(source,target)
    print(f'Materialized {len(validated)} files into {dest}')
if __name__=='__main__':main()
