"""Liest die installierte Version über USB. Keine App-Installation und keine Kaufaktion."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

BUNDLE = 'com.goldjunge91.fam1'
MODEL = 'iPhone 11 Pro Max'

def inspect(out, expected_udid=None):
    def info(name,*args):
        path=out/(name+'.json')
        subprocess.run(['xcrun','devicectl',*args,'--timeout','15','--json-output',str(path)],
                       check=True,capture_output=True,timeout=25)
        return json.loads(path.read_text())['result']
    devices=info('devices','list','devices')['devices']
    matches=[d for d in devices if d['hardwareProperties'].get('marketingName')==MODEL
             and d['connectionProperties'].get('transportType')=='wired']
    if len(matches)!=1:
        return {'model':MODEL,'status':'USB nicht eindeutig erreichbar'}
    device=matches[0]
    if expected_udid and device['hardwareProperties']['udid'] != expected_udid:
        raise ValueError('Anderes USB-Gerät')
    apps=info('apps','device','info','apps','--device',device['hardwareProperties']['udid'],
              '--bundle-id',BUNDLE)['apps']
    app,=[a for a in apps if a['bundleIdentifier']==BUNDLE]
    version=app['version']
    build=app['bundleVersion']
    if not build.isdigit() or not all(i.isdigit() for i in version.split('.')):
        raise ValueError('version')
    return {'model':MODEL,'ios':device['deviceProperties']['osVersionNumber'],'version':version,'build':build,
            'status':'Korrektur fehlt im ursprünglichen Paket' if build in ('155','160')
                     else 'Build und geladenes Update gegen Freigabe prüfen'}

if __name__=='__main__':
    base=Path('.tmp/household-qa').resolve()
    if not base.is_relative_to('/Volumes/Programme'):
        sys.exit(1)
    try:
        with tempfile.TemporaryDirectory(dir=base) as tmp:
            result=inspect(Path(tmp))
    except (OSError,ValueError,KeyError,TypeError,subprocess.SubprocessError):
        result={'model':MODEL,'status':'Geräteauskunft nicht verfügbar'}
    print(json.dumps(result,ensure_ascii=False))
    sys.exit(0 if 'build' in result else 1)
