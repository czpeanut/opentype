#!/bin/bash
set -e
D="$HOME/Library/Containers/com.microsoft.Word/Data/Documents/wef"
mkdir -p "$D"
cp "$(dirname "$0")/manifest.xml" "$D/opentype-manifest.xml"
echo "Installed. Restart Word."
