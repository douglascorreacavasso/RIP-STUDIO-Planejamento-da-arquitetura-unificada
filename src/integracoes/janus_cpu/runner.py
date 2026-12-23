"""Local JANUS consumer. Only bounded JSON RGB matrices, no file/capture commands."""
import json,os,sys,pathlib
here=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(here))
deps=os.environ.get("RIP_JANUS_NUMPY_DIR")
if deps:
    p=pathlib.Path(deps)
    if not p.is_absolute() or not p.is_dir():
        print('{"estado":"abster_motor","motivo":"dependencia configurada invalida"}');raise SystemExit(0)
    sys.path.insert(0,str(p))
def main():
    try:
        raw=sys.stdin.buffer.read(600001)
        if not 0<len(raw)<=600000:raise ValueError("limite de JSON")
        d=json.loads(raw)
        if not isinstance(d,dict) or set(d)!={"visual_pair"}:raise ValueError("contrato")
        from motor import executar
        r=executar(d)
        # Engine result is bounded and JSON only.
        print(json.dumps(r,allow_nan=False,ensure_ascii=True,separators=(",",":")))
    except (ValueError,ImportError,TypeError,OverflowError) as e:
        print(json.dumps({"estado":"abster_motor","motivo":type(e).__name__},ensure_ascii=True))
if __name__=="__main__":main()

