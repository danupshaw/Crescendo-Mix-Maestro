from pathlib import Path
import hashlib,json,os,re,sys,zipfile
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/"custom_components/crescendo/manifest.json").read_text())
version=manifest["version"]
assert re.fullmatch(r"\d+\.\d+\.\d+",version),version
assert json.loads((root/"hacs.json").read_text())["name"]=="Crescendo"
assert ("Target version: "+version) in (root/"README.md").read_text()
assert ("## "+version) in (root/"CHANGELOG.md").read_text()
for name in ("crescendo-icon-light.png","crescendo-icon-dark.png"):
 assert hashlib.sha256((root/"artwork"/name).read_bytes()).hexdigest()==json.loads((root/"artwork/checksums.json").read_text())[name]
if os.getenv("GITHUB_REF_TYPE")=="tag":assert os.getenv("GITHUB_REF_NAME")=="v"+version
assert "manifest.json" in (root/"custom_components/crescendo/__init__.py").read_text()
if "--package" in sys.argv:
 package=root/"dist"/("crescendo-"+version+".zip");package.parent.mkdir(exist_ok=True)
 with zipfile.ZipFile(package,"w",zipfile.ZIP_DEFLATED) as z:
  for f in sorted((root/"custom_components/crescendo").rglob("*")):
   if f.is_file() and "__pycache__" not in f.parts:z.write(f,f.relative_to(root))
 with zipfile.ZipFile(package) as z:assert z.testzip() is None;assert json.loads(z.read("custom_components/crescendo/manifest.json"))["version"]==version
 print("Package validated:",package.name)
print("Version and artwork hashes validated:",version)
