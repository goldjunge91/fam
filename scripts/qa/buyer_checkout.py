"""Prüft die Kaufbereitschaft. --start-sandbox öffnet nur das gewählte Jahresangebot."""
import argparse
import datetime as dt
import json
import subprocess
import sys
import time

from buyer_restore import BuyerScreen, inspect_phone, phone_session
from device_acceptance import source_stamp
from household import ROOT, setup, verify_evidence
from simulator import call, private, record

TIERS = {'plus': ('Plus', 'Mehr für euren Haushalt', '44,99'),
         'ai': ('KI', 'Kochen mit KI', '74,99')}


def live(tier):
    return json.loads(call('node','scripts/qa/household-live.mjs','checkout',tier,limit=180))


def instant(value):
    stamp = dt.datetime.fromisoformat(value.replace('Z','+00:00'))
    if stamp.utcoffset() != dt.timedelta(0):
        raise ValueError('UTC fehlt')
    return stamp


def eligible(state, tier):
    plan = state[tier]
    until = plan['householdUntil']
    return (state['rolesVerified'] is True and plan['annualSandbox'] is True
            and plan['memberOwnPlan'] is False and plan['annualActive'] is False
            and plan['buyerActive'] is False and plan['memberActive'] is False
            and plan['activeUntil'] is None
            and (until is None or instant(until) <= instant(state['utc'])))


def new_purchase(state, tier, started):
    plan = state[tier]
    return (state['rolesVerified'] is True and plan['memberOwnPlan'] is False
            and all(plan[k] is True for k in ('annualSandbox','annualActive','buyerActive','memberActive'))
            and instant(started).replace(microsecond=0) <= instant(plan['latestPurchase']) <= instant(state['utc'])
            and instant(plan['activeUntil']) > instant(state['utc']))


def wait_for_result(screen, tier):
    label = TIERS[tier][0]
    product = 'Plus' if tier == 'plus' else 'AI'
    success = 'Scrappy '+product+' ist jetzt für deinen Haushalt aktiv!'
    deadline = time.monotonic()+180
    while time.monotonic() < deadline:
        tree = screen.phone('snapshot','-i')
        if any(s in tree for s in ('Haushaltsfreigabe noch nicht aktiv','Erneut versuchen','Kauf fehlgeschlagen')):
            raise RuntimeError('Kaufdialog meldet keine Freigabe')
        if success in tree and '✓ '+label+' aktiv' in tree and '[button] "Fertig"' in tree:
            return tree
        if '[button] "Menü öffnen"' in tree or '[button] "Profil öffnen"' in tree and 'Plus & KI' not in tree:
            raise RuntimeError('Kaufansicht verlassen')
        time.sleep(1)
    raise RuntimeError('Kein eindeutiger App-Erfolg. Vor Wiederholung den Kauf prüfen.')


def checkout(screen, tier, proof):
    label, heading, price = TIERS[tier]
    screen.open_tier(tier)
    if not eligible(live(tier),tier):
        raise RuntimeError('Kein eindeutiger inaktiver Ausgangszustand')
    plans = screen.wait(heading,'Jahresabo für ','Käufe wiederherstellen')
    if '✓ '+label+' aktiv' in plans or 'Fertig' in plans:
        raise RuntimeError('Unerwarteter Ausgangszustand im Kaufdialog')
    started = dt.datetime.now(dt.timezone.utc).isoformat()
    proof['started'] = started
    record(label+' · Nur bei „Nur zu Testzwecken“ und '+price+' € jährlich am Gerät bestätigen.')
    screen.press(plans,r'\[button\] "Jahresabo für '+price+r'\s*€ starten"')
    result = wait_for_result(screen,tier)
    proof['cases'][tier+'_active'] = True
    record(label+' · Erfolg und aktive Anzeige gemeinsam gesehen')
    state = live(tier)
    if not new_purchase(state,tier,started):
        raise RuntimeError('Keine passende neue Sandbox-Transaktion für beide Konten')
    proof['purchases'][tier] = state[tier]['latestPurchase']
    proof['cases'][tier+'_checkout'] = True
    proof['cases']['same_session'] = True
    screen.press(result,r'\[button\] "Fertig"')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--tier',choices=TIERS)
    parser.add_argument('--start-sandbox',action='store_true')
    args = parser.parse_args()
    if args.start_sandbox and not args.tier:
        parser.error('Für einen Testkauf --tier plus oder --tier ai angeben.')
    run = setup()
    evidence = {}
    verify_evidence(evidence)
    tiers = [args.tier] if args.tier else list(TIERS)
    state = live(args.tier) if args.tier else json.loads(
        call('node','scripts/qa/household-live.mjs','live',limit=180))
    (run/'checkout-status.json').write_text(json.dumps(state,indent=2)+'\n')
    record(str(run.relative_to(ROOT)))
    for tier in tiers:
        label = TIERS[tier][0]
        plan = state[tier]
        record(f"{label} · Kauf möglich {eligible(state,tier)} · RevenueCat {plan['activeUntil']} · Haushalt {plan['householdUntil']}")
    if not any(eligible(state,tier) for tier in tiers):
        record('Kein gewählter Tarif kaufbereit. Kein Dialog gestartet.')
        return 2
    if not args.start_sandbox:
        return 0
    config = private('phone')
    commit = call('git','rev-parse','HEAD')
    device = inspect_phone(config,run,commit)
    screen = BuyerScreen(phone_session(config,run),private('accounts')['buyer']['email'])
    proof = dict(issue='fam-x6w7o',platform='iphone',model=device['model'],os='iOS '+device['ios'],
                 build=device['build'],version=device['version'],commit=commit,source=source_stamp('fam-x6w7o'),
                 utc=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),cases={},purchases={})
    proof['tier'] = args.tier
    path = run/f'fam-x6w7o.{args.tier}.device.json'
    try:
        checkout(screen,args.tier,proof)
        record(TIERS[args.tier][0]+' · Sandbox-Kauf und Freigabe beider Konten bestätigt')
    finally:
        proof['utc'] = dt.datetime.now(dt.timezone.utc).isoformat()
        path.write_text(json.dumps(proof,indent=2)+'\n')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except RuntimeError as error:
        sys.exit(str(error))
    except (OSError,ValueError,TypeError,KeyError,subprocess.SubprocessError) as error:
        sys.exit('Prüfung abgebrochen · '+type(error).__name__)
