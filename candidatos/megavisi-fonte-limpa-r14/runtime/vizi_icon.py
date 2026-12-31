"""Pin local own candidate icon; no file scanning, no shell, no profile write."""
from pathlib import Path
import hashlib
ICON_SHA256='9e192d6328c12e56bb28cb1900841445d3edd70b55fc2428298d38be8345cd11'
def load_local_icon(window,path):
    file=Path(path)
    if not file.is_file() or file.is_symlink() or file.stat().st_size>500_000 or hashlib.sha256(file.read_bytes()).hexdigest()!=ICON_SHA256:
        raise ValueError('Ícone local ausente ou divergente.')
    window.iconbitmap(default=str(file))
    window.iconbitmap(str(file))
    return True

