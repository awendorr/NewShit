import httpx, re
from bs4 import BeautifulSoup
chs = """bpthaber haberler ajanshaber sondakikahaberleri trthaber aa_turkce anadoluajansi ntv cnnturk sozcugazetesi halktv
haberturk ensonhaber yenisafak dailysabah trtworld_official disisleri msbtr bloomberght ekonomim
conflict_news warmonitors intelslava kyivindependent_official ukrainenowenglish insiderpaper bbcbreaking aljazeeraenglish
middle_east_spectator clashreport iranintl_en idfofficial QudsNen cryptoleaks fotomac fanatik ajansspor transfermarkt_tr""".split()
H={"User-Agent":"Mozilla/5.0"}
with httpx.Client(headers=H,timeout=20,follow_redirects=True) as c:
  for ch in chs:
    try:
      r=c.get(f"https://t.me/s/{ch}")
      s=BeautifulSoup(r.text,"html.parser")
      msgs=s.select("div.tgme_widget_message")
      t=s.select("a.tgme_widget_message_date time")
      last=t[-1]["datetime"] if t else ""
      title=(s.select_one(".tgme_channel_info_header_title") or s.select_one("title")).get_text(" ",strip=True)[:40]
      txt=(msgs[-1].select_one(".tgme_widget_message_text").get_text(" ",strip=True)[:70] if msgs and msgs[-1].select_one(".tgme_widget_message_text") else "")
      print(f"{ch:28} {r.status_code} n={len(msgs):2} last={last} [{title}] {txt!r}")
    except Exception as e: print(ch,"ERR",e)
for u in ["https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=tr&dt=t&q=Hello%20world",
          "https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=tr&q=Hello%20world",
          "https://api.mymemory.translated.net/get?q=Hello%20world&langpair=en|tr",
          "https://lingva.ml/api/v1/en/tr/Hello%20world"]:
  try:
    r=httpx.get(u,timeout=15,headers=H); print(r.status_code, r.text[:120].replace("\n"," "), u[:50])
  except Exception as e: print("ERR",e,u[:50])
