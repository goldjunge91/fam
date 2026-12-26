"""Führt die aktuellen Prüffälle mit den drei alten Modulen aus. Der Arbeitsbaum bleibt unverändert."""
import json
import os
from pathlib import Path
import subprocess
from household import setup, tests, IMAGES, SYNC, WATCH, REPLAY

out = setup()
base = '8f348e26'
def original(source):
    target = out / Path(source).name
    target.write_bytes(subprocess.check_output(['git', 'show', base + ':' + source]))
    return str(target)

watch = subprocess.run(['python3', 'scripts/qa/watch-reconnect.py'], text=True, capture_output=True,
    env={**os.environ, 'QA_WATCH_SOURCE':original(WATCH)})
if watch.returncode == 0 or 'Watch FEHLGESCHLAGEN erneuter Versand' not in watch.stdout:
    raise SystemExit('Watch-Gegenprobe nicht eindeutig. ' + watch.stderr[-450:])
print('Watch · fehlender erneuter Versand erkannt',flush=True)
mapper = {'^\\./household-recipe-images$':original(IMAGES+'.ts'),
          '^\\./household-entitlement-sync$':original(SYNC+'.ts'),
          '^\\./recipe-image-picker$':str(Path(IMAGES).resolve().parent/'recipe-image-picker.ts')}
config = out/'baseline.cjs'
config.write_text("const config=require(process.cwd()+'/jest.config.js');module.exports={...config,rootDir:process.cwd(),moduleNameMapper:{..."+
                  json.dumps(mapper)+",...config.moduleNameMapper}}")
results = out/'failures.json'
r = subprocess.run(tests([REPLAY, IMAGES+'.test.tsx'])+['--config',str(config),'--json','--outputFile',str(results)],capture_output=True,text=True,timeout=240)
if r.returncode==0 or not results.exists():
    raise SystemExit('Gegenprobe ohne erwartete Fehler. ' + r.stderr[-900:])
failed=[test['fullName'] for suite in json.loads(results.read_text())['testResults']
        for test in suite['assertionResults'] if test['status']=='failed']
print(*failed,sep='\n')
if sum('fam-x6w7o' in test for test in failed)!=4 or sum('blocks cached' in test for test in failed)!=2:
    raise SystemExit('Die Gegenprobe hat den früheren Fehler nicht für alle Varianten bestätigt.')
print('Gegenprobe · vier Kaufdialoge und beide privaten Bildarten erkannt')
