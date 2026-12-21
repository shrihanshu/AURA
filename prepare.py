"""Stage the pinned local model assets. Never include the user's whole model store."""
from pathlib import Path
from shutil import copy2, copytree


import importlib.metadata as metadata

import os

dest=Path('.bundle')
dest.mkdir(exist_ok=True)
llama=Path(os.getenv('LLAMA_BIN_DIR','.runtime/ollama/0.40.25/libexec/lib/ollama'))
for name in ['llama-server','CPP_HTTPLIB_LICENSE','LLAMA_CPP_LICENSE','LLAMA_CPP_VENDORS_LICENSE']:
    copy2(llama/name,dest/name)
for f in Path('notices').iterdir():
    if f.is_file(): copy2(f,dest/f.name)
with (dest/'Third-Party.txt').open('w') as out:
    for d in metadata.distributions():
        print(d.name,d.version,file=out)
        for f in d.files or []:
            if 'LICENSE' in f.name.upper() or 'COPYING' in f.name.upper():
                if f.locate().is_file():print(f.locate().read_text(errors='replace'),file=out)
    for dep in ['@fontsource/anton','@fontsource-variable/dm-sans','lucide-react','three','react','react-dom','scheduler','motion','framer-motion','motion-dom','motion-utils','tslib','electron']:
        print(dep,file=out)
        for f in (Path('node_modules')/dep).glob('LICENSE*'):
            if 'chromium' not in f.name:print(f.read_text(),file=out)
