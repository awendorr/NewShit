import sys, feedparser, httpx, concurrent.futures as cf
urls = [l.strip() for l in open(sys.argv[1]) if l.strip()]
H={"User-Agent":"Mozilla/5.0 (NewShit news reader)"}
def p(u):
    try:
        r=httpx.get(u,headers=H,timeout=20,follow_redirects=True)
        f=feedparser.parse(r.content)
        e=f.entries
        return f"{r.status_code} n={len(e)} {(e[0].get('title','')[:60] if e else '')!r} {(e[0].get('published','') if e else '')} | {u}"
    except Exception as ex: return f"ERR {type(ex).__name__} | {u}"
with cf.ThreadPoolExecutor(16) as ex:
    for x in ex.map(p,urls): print(x)
