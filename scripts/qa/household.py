"""Wiederholbarer lokaler QA-Lauf. Kein Build, kein Kauf und kein Deploy."""
import argparse
import datetime as dt
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
from device_acceptance import BUYER_RELEASE, acceptance

ROOT = Path(__file__).resolve().parents[2]
DOC = ROOT / 'docs/testing/geraetepruefungen/2026-12/fam-rvzb.2.md'
SYNC = 'src/features/premium/household-entitlement-sync'
IMAGES = 'src/features/recipes/data/household-recipe-images'
REPLAY = 'src/features/premium/household-purchase-replay.test.tsx'
WATCH = 'modules/fam-watch-connectivity/ios/FamWatchConnectivityModule.swift'
SUITES = [
    REPLAY, SYNC + '.test.ts', IMAGES + '.test.tsx',
    'src/features/premium/use-paywall.test.ts',
    'src/features/premium/plus-and-ai-screen.test.tsx',
    'src/features/premium/premium-provider.test.tsx',
    'src/features/premium/revenuecat-entitlement-sync.test.ts',
    'src/lib/sync/household-access-cleanup.test.ts',
    'src/features/recipes/screens/recipe-detail-screen.test.tsx',
    'src/features/shopping-list/watch/watch-snapshot-publisher.ios.test.ts',
    'src/features/shopping-list/watch/watch-snapshot-publisher-no-connectivity.ios.test.ts',
    'src/features/shopping-list/watch/watch-snapshot.test.ts',
]
def purchase_evidence(doc=DOC):
    """Erhalte die historischen Käufe unabhängig von Verlängerungen und Dialogfehlern."""
    purchases, dialogs = {}, {}
    for section in re.split(r'(?m)^## ', doc.read_text()):
        title, _, body = section.partition('\n')
        if not title.startswith('2026-12-26 ') or 'beim zweiten Mitglied' not in title:
            continue
        if not re.search(r'(?m)^- Käufer auf .*Scrappy 1\.0 \(155\), production, `4eec5144`', body):
            continue
        product = 'fam_ai_yearly' if 'Plus und KI' in title else 'fam_plus_yearly'
        for line in body.splitlines():
            fields = [cell.strip() for cell in line.strip('|').split('|')]
            if not line.startswith('|') or len(fields) != 5:
                continue
            action, _, observed, result, proof = fields
            if result == 'BESTANDEN':
                match = re.search(
                    rf'RevenueCat bestätigte `{product}`, App Store, Sandbox\. Kauf (\d\d:\d\d:\d\d) UTC',
                    proof,
                )
                if match:
                    timestamp = match[1]
                    dt.time.fromisoformat(timestamp)
                    if purchases.setdefault(product, timestamp) != timestamp:
                        raise ValueError('Widersprüchliche Kaufzeiten. Keine automatische Wiederholung.')
            if 'Erneut versuchen' in action and 'Haushaltsfreigabe noch nicht aktiv' in observed:
                if result == 'FEHLGESCHLAGEN':
                    dialogs[product] = result
    return purchases, dialogs


def verify_evidence(report, doc=DOC):
    purchases, dialogs = purchase_evidence(doc)
    report['purchases_155'] = purchases
    report['buyer_display_155'] = dialogs
    expected = {'fam_plus_yearly', 'fam_ai_yearly'}
    if set(purchases) != expected or set(dialogs) != expected:
        raise ValueError('Belege unvollständig. Kauf und Anzeige getrennt prüfen. Kein neuer Kauf.')

def setup():
    os.chdir(ROOT)
    os.umask(0o077)
    base = (ROOT/'.tmp/household-qa').resolve()
    if not base.is_relative_to(Path('/Volumes/Programme')) or not base.is_relative_to(ROOT):
        raise SystemExit('Arbeitsverzeichnis außerhalb des Projekts.')
    base.mkdir(exist_ok=True,parents=True)
    run = Path(tempfile.mkdtemp(prefix=dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%SZ-'),dir=base))
    for k in ['TMPDIR','TMP','TEMP','FAM_TEST_LOG_DIR']:
        os.environ[k]=str(run)
    for k in ['XDG_CACHE_HOME','NODE_COMPILE_CACHE','BUN_INSTALL_CACHE_DIR','CLANG_MODULE_CACHE_PATH','SWIFT_MODULECACHE_PATH']:
        os.environ[k]=str(base/k)
    os.environ['PYTHONDONTWRITEBYTECODE']='1'
    return run

def tests(files):
    return ['bun','run','test','--runInBand','--watchman=false','--runTestsByPath',*files]

def live_check(mode, report, save, pause=time.sleep, execute=subprocess.run):
    # Nur eine kurzzeitige Abweichung der Rechte darf eine neue Leseprobe auslösen.
    # Sperre und Wiederaufnahme dürfen niemals automatisch nochmals laufen.
    history = report['live_attempts'] = []
    for delay in (0, 5, 15, 30):
        if delay:
            pause(delay)
        p = execute(['node','scripts/qa/household-live.mjs',mode], capture_output=True,
                    text=True, timeout=180)
        attempt = {'utc':dt.datetime.now(dt.timezone.utc).isoformat(),'ok':p.returncode==0}
        history.append(attempt)
        if p.returncode==0:
            report['live']=json.loads(p.stdout)
            print(report['live'],flush=True)
            return True
        reason = p.stdout.strip()
        retry = reason.startswith('Prüfschritt fehlgeschlagen · Rechte ')
        attempt['reason'] = reason[:280] if retry else 'Live-Prüfung unvollständig'
        print(attempt['reason'],flush=True)
        save()
        if not retry or mode not in ('live','all','buyer','verify'):
            break
    return False

def buyer_check(report):
    """Keine neue Kaufaufforderung aus fehlenden oder widersprüchlichen Daten ableiten."""
    device = report.get('device', {})
    if not report['checks'].get('evidence') or not report['checks'].get('live'):
        return 'BELEGE_PRÜFEN'
    if not device.get('build'):
        return 'GERÄT_NICHT_ERREICHBAR'
    if device['build'] in ('155','160'):
        return 'LOKALE_KORREKTUR_FEHLT_IM_PAKET'
    if (device.get('version'), device['build']) == BUYER_RELEASE[:2] and 'device_acceptance' in report:
        return report['device_acceptance']['fam-x6w7o']['reason']
    return 'KORREKTUR_UND_UPDATE_NACHWEISEN'


def finish_report(run, report):
    """Ein lesbares Protokoll und eine atomare Datei für spätere Sitzungen."""
    report.setdefault('finished_utc', dt.datetime.now(dt.timezone.utc).isoformat())
    report['checks_passed'] = all(report['checks'].values())
    report['passed'] = report['checks_passed']
    if report['mode'] == 'verify':
        report['device_acceptance'] = acceptance(run.parent)
        report['corrected_device'] = report['device_acceptance']['fam-x6w7o']['reason']
        report['passed'] = report['checks_passed'] and all(
            result['passed'] for result in report['device_acceptance'].values()
        )
    if report['mode'] in ('buyer','verify'):
        report['buyer_check'] = buyer_check(report)
    lines = [
        '# Scrappy · Haushaltsprüfung',
        '',
        f"Stand {report['finished_utc']} · {report['commit']} · {report['mode']}",
        '',
        '## Apple-Sandbox am 26.12.2026 · Build 155',
        '',
        '| Tarif | Kauf bestätigt um UTC | Käuferanzeige | Aktuell beim Käufer | Aktuell beim Mitglied |',
        '|---|---|---|---|---|',
    ]
    for tier, label in [('plus', 'Plus'), ('ai', 'KI')]:
        product = f'fam_{tier}_yearly'
        purchase = report['purchases_155'].get(product, 'Kein Nachweis')
        dialog = report['buyer_display_155'].get(product, 'Kein Nachweis')
        live = report.get('live', {}).get(tier, {})
        states = {True: 'Aktiv', False: 'Inaktiv', None: 'Ungeprüft'}
        buyer = states[live.get('buyerActive')]
        member = states[live.get('memberActive')]
        lines.append(f'| {label} | {purchase} | {dialog} | {buyer} | {member} |')
    lines.extend(['', '## Ausgeführte Prüfungen', ''])
    for check, ok in report['checks'].items():
        detail = ' · '.join(line for line in report.get('results', {}).get(check, [])
                            if not line.startswith('Ran all test suites'))
        lines.append(f"- {check} · {'BESTANDEN' if ok else 'FEHLGESCHLAGEN'}" + (f' · {detail}' if detail else ''))
    if 'device' in report:
        device = report['device']
        lines.extend(['', f"USB · {device['model']} · Version {device.get('version', 'unbekannt')} · Build {device.get('build', 'unbekannt')} · {device['status']}"])
    if 'device_acceptance' in report:
        lines.extend(['','## Geräteabnahme',''])
        for issue,value in report['device_acceptance'].items():
            lines.append(f"- {issue} · {value['case']} · {value['reason']}")
        receipts = report['device_acceptance']['fam-x6w7o']['checkouts']
        version, build = BUYER_RELEASE[:2]
        lines.extend(['',f'## Automatischer Mitschnitt des Kaufdialogs · Version {version} · Build {build}',''])
        for tier,label in [('plus','Plus'),('ai','KI')]:
            result = 'BESTANDEN' if tier in receipts else 'Kein vollständiger automatischer Nachweis'
            lines.append(f'- {label} · {result}')
        lines.extend(['', 'Manuelle Gerätebeobachtungen stehen in der Prüfakte zu fam-x6w7o.',
                      'Ein fehlender Mitschnitt ist kein Grund für einen weiteren Kauf.'])
    lines.extend(['', 'Dieser Lauf startet keinen neuen Kauf.', ''])
    (run/'report.md').write_text('\n'.join(lines))
    if report['mode'] == 'verify':
        temp = run/'latest.tmp'
        temp.write_text(run.name+'\n')
        temp.replace(run.parent/'latest-verify.txt')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', nargs='?', default='local', choices=['local','evidence','replay','watch','live','all','access','recover','regression','device','buyer','verify','simulator','sim-access'])
    mode=parser.parse_args().mode
    run=setup()
    report={'utc':dt.datetime.now(dt.timezone.utc).isoformat(),'source':str(DOC.relative_to(ROOT)),
            'commit':subprocess.check_output(['git','rev-parse','--short','HEAD'],text=True).strip(),
            'worktree_changed':bool(subprocess.check_output(['git','status','--porcelain'])),
            'mode':mode,'purchases_155':{},'buyer_display_155':{},
            'corrected_device':'NICHT GEPRÜFT','checks':{}}
    def save():
        temp = run/'report.tmp'
        temp.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        temp.replace(run/'report.json')
    print('QA-Protokoll',run.relative_to(ROOT)/'report.json',flush=True)
    try:
        verify_evidence(report)
        report['checks']['evidence']=True
        print('Apple-Sandbox 26.12.2026 UTC · Build 155',report['purchases_155'],flush=True)
    except (OSError,ValueError) as e:
        print(e)
        report['checks']['evidence']=False
    print('Käuferanzeige auf 155',report['buyer_display_155'],flush=True)
    save()
    def check(label,cmd):
        print('Prüfe',label,flush=True)
        try:
            p=subprocess.run(cmd,capture_output=True,text=True,timeout=420)
            log=p.stdout+p.stderr
            if label=='device':
                report['device']=json.loads(p.stdout)
                print(report['device'])
            else:
                lines=[l for l in log.splitlines() if l.startswith(('Tests:', 'Test Suites:', 'Checked ', 'Watch ', 'Ran ', 'Gegenprobe ·'))]
                report.setdefault('results',{})[label]=lines
                print(log[-3200:] if p.returncode else '\n'.join(lines),flush=True)
            report['checks'][label]=p.returncode==0
        except (OSError,ValueError,subprocess.TimeoutExpired) as exc:
            print(label,type(exc).__name__)
            report['checks'][label]=False
        save()
    if mode in ('device','buyer','verify'):
        check('device',['python3','scripts/qa/household-device.py'])
    if mode in ('simulator','sim-access'):
        # Keine äußere Zeitbegrenzung während der Wiederaufnahme. Der Simulator
        # begrenzt die Geräteaktionen einzeln und beendet nur seinen eigenen Metro.
        task = 'access' if mode=='sim-access' else 'plans'
        result = subprocess.run(['python3','scripts/qa/simulator.py',task])
        report['checks']['simulator']=result.returncode==0
        save()
    if mode=='replay':
        check('replay',tests([REPLAY,SYNC+'.test.ts',IMAGES+'.test.tsx']))
    if mode in ('regression','verify'):
        check('regression',['python3','scripts/qa/household-regression.py'])
    if mode in ('local','all','watch','verify'):
        check('watch',['python3','scripts/qa/watch-reconnect.py'])
    if mode in ('local','all','verify'):
        check('workflow',['python3','scripts/qa/test_household.py'])
        check('tests',tests(SUITES))
        check('typecheck',['bun','run','typecheck'])
        check('biome',['bun','run','check'])
        check('diff',['git','diff','--check','--',WATCH,IMAGES+'.ts',IMAGES+'.test.tsx',SYNC+'.ts',SYNC+'.test.ts','package.json','scripts/qa'])
    if mode in ('live','all','buyer','access','recover','verify'):
        report['checks']['live']=False
        save()
        try:
            report['checks']['live']=live_check(mode,report,save)
        except (OSError,ValueError,subprocess.TimeoutExpired):
            print('Live-Abgleich abgebrochen. Bei unterbrochener Sperrprobe Wiederaufnahme prüfen.')
        save()
    finish_report(run, report)
    if 'buyer_check' in report:
        print('Käufergerät',report['buyer_check'])
    save()
    print(report['checks'])
    if not report['checks_passed']:
        return 1
    if not report['passed']:
        print('Geräteabnahme offen. Die technischen Prüfungen sind erfolgreich.')
        return 2
    return 0

if __name__=='__main__':
    sys.exit(main())
