"""Self-test the actual common host/transport harness in an ephemeral copy, never publish probe."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json,shutil,subprocess,sys
root=Path(__file__).resolve().parent.parent
with TemporaryDirectory(prefix='ba-gate-probe-') as tmp:
    dst=Path(tmp)/'repo'
    shutil.copytree(root,dst,ignore=shutil.ignore_patterns('.git','node_modules','__pycache__'))
    game='ba-gate-probe'
    entry={'id':game,'name':'CI transport probe','version':'1.0.0','compatVersion':1,'category':'card','desc':'CI-only fixture','minutes':1,'tags':[],
        'players':{'min':2,'max':3},'standaloneHtml':f'standalone/{game}/index.html','standaloneNetwork':1,'net':{'guests':1,'multiGuests':2},'acceptanceVersion':1}
    path=dst/'games/index.json'; registry=json.loads(path.read_text());registry['games'].append(entry);path.write_text(json.dumps(registry))
    html=dst/entry['standaloneHtml'];html.parent.mkdir(parents=True);shutil.copyfile(dst/'tests/fixtures/standalone-gate-probe.html',html)
    for suffix in ('.browser.py','.net.browser.py'):
        shutil.copyfile(dst/'tests/fixtures/standalone-gate-probe-driver.py',dst/'tests'/f'{game}{suffix}')
    for mode in sys.argv[1:] or ('single','local','online'):
        subprocess.run([sys.executable,str(dst/'tools/standalone-acceptance.py'),game,mode],cwd=dst,check=True,timeout=600)
