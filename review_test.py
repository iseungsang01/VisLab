import tempfile
from review_loop import review, sync_playwright, Path, json, os
with sync_playwright() as p,tempfile.TemporaryDirectory() as d:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader'])
 t=b.new_page(viewport={'width':1600,'height':960})
 t.on('pageerror',lambda e:print(e))
 def propose(folder):
  scene=json.loads((folder/'scene.json').read_text('utf8'))
  changes=[('형태',0,'scale',[.95,1,.95]),('조명',-1,'exp',.83),('재질',0,'finish','oak_veneer_01')]
  n=int(folder.name[-2:])
  if n:
   assert (folder/'previous.jpg').read_bytes()!=(folder/'3-material.jpg').read_bytes()
   assert scene['changes'][0]['field']==changes[n-1][2]
  data={'id':scene['id'],'summary':'fixture','done':n==3,'changes':[]}
  if n<3:
   st,i,k,v=changes[n]
   data['changes']=[dict(stage=st,index=i,field=k,value=v,why='fixture')]
  return data
 assert review(t,Path('studio.jpg'),None,Path(d),4,propose)=='Reviewer accepted'
 b.close()
