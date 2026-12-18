#!/bin/sh
# Vor jedem Commit ausführen: setzt eine neue Version, damit iPhones das Update sofort laden.
cd "$(dirname "$0")"
V=$(date +%Y%m%d-%H%M)
sed -i '' -E "s/const APP_VERSION = '[^']*'/const APP_VERSION = '$V'/; s/\.js\?v=[0-9-]+/.js?v=$V/g" index.html dashboard.html
printf '{"v":"%s"}\n' "$V" > version.json
echo "Version $V"
