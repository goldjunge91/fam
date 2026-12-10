#!/usr/bin/env bash
set -euo pipefail

bash scripts/check-clean-db.sh

if [ "$#" -eq 0 ]; then
  set -- supabase/tests/*.test.sql
fi

exec supabase test db "$@"
