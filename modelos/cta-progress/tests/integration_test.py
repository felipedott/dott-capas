from pathlib import Path
import tempfile,json,subprocess,hashlib,re
A=Path(__file__).resolve().parents[1];D=Path(tempfile.mkdtemp(prefix='dott-cta-integration-'))
before='''<!doctype html><html><body><div id="root" data-composition-id="main" data-duration="180" data-width="1920" data-height="1080"><video id="fonte" class="clip" src="assets/original.mp4" data-start="0" data-duration="180" data-media-start="4" data-has-audio="true"></video><audio id="voz" src="assets/voz.wav" data-start="0" data-duration="180" data-volume="0.8"></audio></div><script>window.__timelines={main:gsap.timeline({paused:true})};</script></body></html>'''
(D/'index.html').write_text(before);(D/'config.json').write_text((A/'config-exemplo.json').read_text())
r=subprocess.run(['python3',str(A/'scripts/build.py'),'--project',str(D),'--config',str(D/'config.json'),'--id','cta-teste','--mount'],capture_output=True,text=True,check=True);manifest=json.loads(r.stdout)
after=(D/'index.html').read_text();assert after.replace(manifest['host'],'')==before
assert manifest['normalized']['duration']==15;assert float(re.search(r'data-start="([^"]+)"',manifest['host'])[1])==120;assert float(re.search(r'data-duration="([^"]+)"',manifest['host'])[1])==15
scene=(D/'compositions/cta-teste.html').read_text();assert '<audio' not in scene and '<video' not in scene and '<img' not in scene;assert 'background:transparent' in scene
# Rejected integration cannot extend the video or partially change index.html.
c=json.loads((D/'config.json').read_text());c['end']=200;(D/'bad.json').write_text(json.dumps(c));r=subprocess.run(['python3',str(A/'scripts/build.py'),'--project',str(D),'--config',str(D/'bad.json'),'--id','cta-invalid','--mount'],capture_output=True,text=True)
assert r.returncode!=0;assert (D/'index.html').read_text()==after;assert not (D/'compositions/cta-invalid.html').exists()
print('OK: inserção preserva index original, mídia, voz, trims, ganho e duração; CTA fora do vídeo é rejeitado sem mutação.')
