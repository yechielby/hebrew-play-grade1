# בונה את ../index.html מקבצי המקור:  python build.py
import base64,json,sys
from pathlib import Path
D=Path(__file__).resolve().parent
F=str(D/'fonts'/'fredoka-%s-wght-normal.woff2')
b=lambda n:base64.b64encode(open(F%n,'rb').read()).decode()
r=lambda n:(D/n).read_text(encoding='utf8')
ff=''.join("@font-face{font-family:F;src:url(data:font/woff2;base64,%s) format('woff2');font-weight:300 700;unicode-range:%s}\n"%(b(n),u) for n,u in(('hebrew','U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F'),('latin','U+0000-00FF,U+2013-201D')))
# ההקלטות: audio/index.json נוצר על ידי src/voice.py
A=D.parent/'audio'
V=json.loads((A/'index.json').read_text(encoding='utf8'))
h=f'''<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><title>מסע הטבעת</title>
<meta name="claude:search" content="משחק לימוד קריאה בעברית לכיתה א, מותאם לטלפון. עוברים בין תחנות על מפה של איים וחוף: מיון צלילים, זיכרון, תפזורת, הרכבת שמות, השלמת צירופים, סיפורים עם שאלות, ניסוי ומבחן עם תעודה. צוברים יהלומים וכוכבים וקונים פריטים לחדר. לכל תחנה הסבר ודוגמאות, לכל שאלה רמז והסבר אחרי התשובה. Hebrew first grade reading game.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>
{r('style.css')}{ff}</style></head><body><div id="app"></div>
<script>
{{
const VOICE = {json.dumps(V['groups'])}, VOICE_V = '{V['v']}';
{r('pics.js')}
{r('data.js')}
{r('learn.js')}
{r('app.js')}
}}
</script></body></html>'''
(D.parent/'index.html').write_text(h,encoding='utf8',newline='\n')
print('index.html',len(h))
# python build.py --one קובץ.html : הכול בקובץ אחד, למשחק בלי אינטרנט
if '--one' in sys.argv:
    o=Path(sys.argv[sys.argv.index('--one')+1]); s=''.join('<script>'+(A/(g+'.js')).read_text()+'</script>\n' for g in V['groups'])
    o.write_text(h.replace('<div id="app"></div>\n','<div id="app"></div>\n'+s),encoding='utf8',newline='\n'); print(o,o.stat().st_size)
