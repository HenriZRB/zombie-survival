#!/bin/bash
# lance un script de test et retire le bruit du proxy
"$@" 2>&1 | grep -v "agent-proxy\|accounts.google.com\|If a host that\|Allowed domains\|Use the Read tool on\|GPU stall\|GL Driver Message" | cut -c1-${W:-1500}
