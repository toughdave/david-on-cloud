import json,hashlib,glob,os,shutil,sys
R=sys.argv[1]; d=R+'/img/projects/motion'; os.makedirs(d,exist_ok=True); m={}
where={}
def walk(o):
    if isinstance(o,dict): [walk(v) for v in o.values()]
    elif isinstance(o,list): [walk(v) for v in o]
    elif isinstance(o,str) and o.endswith('-web.webp'): where[os.path.basename(o)[:-9]]=o.lstrip('/')
walk(json.load(open(R+'/js/projects.json',encoding='utf-8')))
sha=lambda f:hashlib.sha256(open(f,'rb').read()).hexdigest()
for f in sorted(glob.glob('out/*.webp')):
    n=os.path.basename(f)[:-5]; cover=where[n]
    assert os.path.exists(R+'/'+cover),cover
    shutil.copyfile(f,f'{d}/{n}.webp')
    p={}
    for k,v in json.load(open(f'out/{n}.json')).items():
        fix=lambda a:[int(x) if x==int(x) else x for x in a]
        p[k]=[fix(a) for a in v] if v and isinstance(v[0],list) else fix(v)
    m[n]={'src':f'/img/projects/motion/{n}.webp?v={sha(f)[:8]}','cover':cover,'sha256':sha(R+'/'+cover),'parts':p}
o='{\n'+',\n'.join('    '+json.dumps(k)+': '+json.dumps(v,separators=(', ',': ')) for k,v in m.items())+'\n}\n'
open(R+'/js/cover-parts.json','w',newline='\n').write(o); print(len(m),len(o))
