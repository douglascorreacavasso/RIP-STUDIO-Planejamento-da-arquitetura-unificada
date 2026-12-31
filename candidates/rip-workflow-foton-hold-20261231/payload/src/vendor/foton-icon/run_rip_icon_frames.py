import runpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
runpy.run_module("app.rip_icon_frames",run_name="__main__")
