"""Ajoute (ou remplace) un véhicule complet dans index.html.
Usage : python3 tools/add_vehicle.py vehicule.json [index.html]
Char  : {"kind":"tank","tank":{…même structure que TANKS…},"tclue":[[titre,texte]×3],"tdv":"{m:[…],v:[…],p:[…],a:[…],l:[…],c:[…],e:[…]}"}
Avion : {"kind":"air","air":{…même structure que les objets de A…},"m3":{…spec de maquette 3D P3D…}}
Le véhicule se place EN TÊTE de son onglet."""
import json, re, sys, base64
V=json.load(open(sys.argv[1],encoding='utf-8')); P=sys.argv[2] if len(sys.argv)>2 else 'index.html'
s=open(P,encoding='utf-8').read()
def block(name,op='{',cl='}'):
    i=s.find('const '+name+'='); st=s.find(op,i); d=0
    for n in range(st,len(s)):
        if s[n]==op: d+=1
        elif s[n]==cl:
            d-=1
            if d==0: return st,n+1
    raise SystemExit('bloc introuvable '+name)
if V['kind']=='tank':
    t=V['tank']; vid=t['id']; assert re.fullmatch(r'[a-z0-9-]{2,40}',vid)
    m=re.search(r'const TANKS=(\[.*?\]);\n',s,re.S); T=[x for x in json.loads(m.group(1)) if x['id']!=vid]
    ref=json.loads(m.group(1))[0]; miss=set(ref)-set(t)
    if miss: raise SystemExit('champs manquants : '+', '.join(sorted(miss)))
    T.insert(0,t); s=s[:m.start(1)]+json.dumps(T,ensure_ascii=False)+s[m.end(1):]
    for name,val in (('TCLUE',json.dumps(V['tclue'],ensure_ascii=False)),('TDV',V['tdv'])):
        a,b=block(name); blk=s[a:b]
        blk=re.sub(r"\s*'"+re.escape(vid)+r"':\s*(\[.*?\]\]|\{[^{}]*\}),?",'',blk,flags=re.S)
        blk='{\n  '+repr(vid).replace('"',"'")+':'+val+','+blk[1:]
        s=s[:a]+blk+s[b:]
elif V['kind']=='air':
    t=V['air']; vid=t['id']
    k=s.find("atob('")+6; e=s.find("'",k); A=json.loads(base64.b64decode(s[k:e][::-1]).decode())
    miss=set(A[0])-set(t)
    if miss: raise SystemExit('champs manquants : '+', '.join(sorted(miss)))
    A=[x for x in A if x['id']!=vid]; A.insert(0,t)
    s=s[:k]+base64.b64encode(json.dumps(A,ensure_ascii=False,separators=(',',':')).encode()).decode()[::-1]+s[e:]
    if V.get('m3'):
        i=s.find('const M3=')+9; j=s.find(';\n',i); M=json.loads(s[i:j]); M[vid]=V['m3']
        s=s[:i]+json.dumps(M,ensure_ascii=False,separators=(',',':'))+s[j:]
else: raise SystemExit('kind = tank ou air')
assert '</script' not in json.dumps(V)
open(P,'w',encoding='utf-8').write(s); print('ok',vid)
