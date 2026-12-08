# Findet String- und Template-Literale in JS mit sichtbarem deutschem Text
import re,sys,json
def scan(src):
  out=[];i=0;n=len(src);stack=[]
  def skip_comment(i):
    if src.startswith('//',i):
      j=src.find('\n',i);return n if j<0 else j
    if src.startswith('/*',i):
      j=src.find('*/',i+2);return n if j<0 else j+2
    return None
  def read_str(i,q):
    j=i+1
    while j<n:
      c=src[j]
      if c=='\\':j+=2;continue
      if c==q:return j+1
      j+=1
    return n
  def read_tpl(i):
    # liefert Ende und Liste der Teile (statisch) und Ausdrucksbereiche
    j=i+1;parts=[];cur='';exprs=[]
    while j<n:
      c=src[j]
      if c=='\\':cur+=src[j:j+2];j+=2;continue
      if c=='`':parts.append(cur);return j+1,parts,exprs
      if c=='$' and src[j+1:j+2]=='{':
        parts.append(cur);cur='';k=j+2;depth=1;s0=k
        while k<n and depth>0:
          cm=skip_comment(k)
          if cm is not None:k=cm;continue
          ch=src[k]
          if ch in '"\'':k=read_str(k,ch);continue
          if ch=='`':k=read_tpl(k)[0];continue
          if ch=='{':depth+=1
          elif ch=='}':depth-=1
          k+=1
        exprs.append((s0,k-1));j=k;continue
      cur+=c;j+=1
    return n,parts,exprs
  prev=''
  while i<n:
    cm=skip_comment(i)
    if cm is not None:i=cm;continue
    c=src[i]
    if c in '"\'':
      e=read_str(i,c);out.append(('s',i,e,src[i+1:e-1]));i=e;continue
    if c=='`':
      e,parts,exprs=read_tpl(i);out.append(('t',i,e,parts))
      # Ausdrücke rekursiv
      for (a,b) in exprs:
        for x in scan(src[a:b]):out.append((x[0],x[1]+a,x[2]+a,x[3]))
      i=e;continue
    if c=='/' and re.search(r'[=(,:!&|?;{}\[]\s*$',src[max(0,i-30):i]) :
      # Regex-Literal überspringen
      j=i+1;cls=False
      while j<n:
        ch=src[j]
        if ch=='\\':j+=2;continue
        if ch=='[':cls=True
        elif ch==']':cls=False
        elif ch=='/' and not cls:break
        elif ch=='\n':break
        j+=1
      i=j+1;continue
    i+=1
  return out
def visible(txt):
  t=re.sub(r'<[^>]*>',' ',txt);t=re.sub(r'&[a-z]+;',' ',t)
  return re.search(r'[A-Za-zÄÖÜäöüß]{2,}',t) is not None
if __name__=='__main__':
  f=sys.argv[1];src=open(f).read();res=[]
  for k,a,b,v in scan(src):
    text=v if k=='s' else '{}'.join(v)
    if not visible(text):continue
    if k=='s' and re.fullmatch(r'[a-zA-Z0-9_$.#:-]+',text) and not re.search(r'[ÄÖÜäöüß]',text) and not re.match(r'^[A-ZÄÖÜ][a-zäöüß]{2,}$',text):continue
    res.append({'k':k,'a':a,'b':b,'text':text})
  print(len(res));json.dump(res,open(sys.argv[2],'w'),ensure_ascii=False,indent=0)
