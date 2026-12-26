"""Abnahme am freigegebenen Simulatorpaar. Nur bei leeren Listen neu installieren."""
import datetime as dt
import json
from pathlib import Path
import plistlib
import time

from device_acceptance import source_stamp, CASES


def verify_install(device, info, work, apps, commit, call, record):
    phone_id = 'com.goldjunge91.fam1'
    watch_id = phone_id + '.watch'
    group = 'group.' + phone_id
    issue = 'fam-btp6r'
    apps = Path(apps).resolve()
    if not apps.is_relative_to('/Volumes/Programme') or not (apps/'watch.app').is_dir():
        raise ValueError('Simulatorpaket fehlt')
    if commit != call('git', 'rev-parse', 'HEAD') or call('git','diff','HEAD','--',*CASES[issue][1]):
        raise ValueError('Abweichender Quellstand')
    pairs = json.loads(call('xcrun','simctl','list','pairs','-j'))['pairs']
    pair, = [p for p in pairs.values() if p['phone']['udid']==device.udid
             and p['watch']['name']=='Apple Watch Series 11 (46mm)'
             and p['watch']['state']=='Booted']
    watch = pair['watch']['udid']
    runtimes = json.loads(call('xcrun','simctl','list','devices','available','-j'))['devices']
    runtime, = [key.split('.')[-1] for key, devices in runtimes.items()
                if any(d['udid']==watch for d in devices)]

    def ctl(operation,*args):
        return call('xcrun','simctl',operation,watch,*args)

    def verify_app(uid, bundle, name):
        installed = Path(call('xcrun','simctl','get_app_container',uid,bundle,'app'))
        binary = name+'.debug.dylib'
        if (installed/binary).read_bytes() != (apps/(name+'.app')/binary).read_bytes():
            raise ValueError('Installiertes Paket weicht vom Artefakt ab')

    def snapshot():
        root = Path(ctl('get_app_container',watch_id,group))
        path = root/'Library/Preferences'/(group+'.plist')
        if not path.exists():
            return None
        value = plistlib.loads(path.read_bytes()).get('fam.shopping.snapshot')
        return json.loads(value) if value else None

    def wait_for(check):
        for _ in range(60):
            data = snapshot()
            if data and check(data):
                return
            time.sleep(1)
        raise RuntimeError('Erwarteter Watch-Inhalt fehlt')

    def message(action,*args):
        return json.loads(call('node','scripts/qa/watch-messages.mjs',action,*args))

    def require_absent():
        raw = ctl('listapps')
        if not raw.startswith('{') or 'com.apple.' not in raw:
            raise RuntimeError('Keine verlässliche App-Liste')
        if watch_id in raw:
            raise RuntimeError('Watch-App weiterhin installiert')

    verify_app(device.udid,phone_id,'fam')
    verify_app(watch,watch_id,'watch')
    initial = snapshot()
    if not initial or initial.get('items')!=[] or not message('probe')['ready']:
        raise RuntimeError('Beide Testlisten müssen leer sein')
    stamp=str(int(time.time()*1000))
    cases={'paired':True}
    receipt={**info,'issue':issue,'platform':'paired-watch','model':info['model']+' + '+pair['watch']['name'],
             'os':info['os']+' + '+runtime,'commit':commit,'source':source_stamp(issue),
             'utc':dt.datetime.now(dt.timezone.utc).isoformat(),'cases':cases}
    evidence=work/(issue+'.device.json')
    evidence.write_text(json.dumps(receipt,indent=2))
    ctl('uninstall',watch_id)
    try:
        try:
            time.sleep(6)
            require_absent()
            ids = message('publish',stamp)['messages']
            if ids!=['qa-'+stamp+'-A','qa-'+stamp+'-B']:
                raise RuntimeError('Beide Teststände erforderlich')
            record('A und B ohne installierte Watch-App gesendet')
            time.sleep(5)
            require_absent()
        finally:
            ctl('install',str(apps/'watch.app'))
            verify_app(watch,watch_id,'watch')
            ctl('launch',watch_id)
        wait_for(lambda data:[item['id'] for item in data['items']]==[ids[1]])
        record('Nur Liste B im Watch-Speicher bestätigt')
        ctl('io','screenshot',str(work/'watch.png'))
    finally:
        if not message('restore')['restored']:
            raise RuntimeError('Ausgangsliste fehlt')
        wait_for(lambda data:data['items']==[] and data.get('householdId')==initial.get('householdId'))
        record('Leere Ausgangsliste bestätigt')
    cases.update(installation_recognized=True,latest_received=True,without_republish=True,restored=True)
    evidence.write_text(json.dumps(receipt,indent=2)+'\n')
