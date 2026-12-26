"""Prüft den iOS-Sender gegen das Apple-SDK und simuliert Installationswechsel."""
import os
from pathlib import Path
import subprocess
import tempfile

root=Path(__file__).resolve().parents[2]
source=Path(os.environ.get('QA_WATCH_SOURCE', root/'modules/fam-watch-connectivity/ios/FamWatchConnectivityModule.swift'))
sender='private final class WatchSnapshotTransfer'
implementation=sender+source.read_text().split(sender,1)[1]
runtime=root/'.tmp/household-qa'
if not runtime.resolve().is_relative_to('/Volumes/Programme'):
    raise SystemExit('Ungültiger Arbeitsordner')
runtime.mkdir(exist_ok=True,parents=True)
os.environ.update(TMPDIR=str(runtime),CLANG_MODULE_CACHE_PATH=str(runtime/'clang'),SWIFT_MODULECACHE_PATH=str(runtime/'swift'))
with tempfile.TemporaryDirectory(dir=runtime) as work:
    target=Path(work)/'Sender.swift'
    target.write_text('import Foundation\nimport WatchConnectivity\n'+implementation)
    sdk=subprocess.check_output(['xcrun','--sdk','iphonesimulator','--show-sdk-path'],text=True).strip()
    subprocess.run(['xcrun','swiftc','-typecheck','-sdk',sdk,'-target',os.uname().machine+'-apple-ios16.0-simulator',str(target)],check=True)
    # Nur die Systemgrenze ersetzen. Die echte serielle Warteschlange bleibt erhalten.
    harness=(root/'test/swift/watch-reconnect.swift').read_text()
    target.write_text(harness.replace('// INSERT_SENDER',implementation))
    subprocess.run(['xcrun','swift',str(target)],check=True,timeout=60)
