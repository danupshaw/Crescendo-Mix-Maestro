"""Bounded local thumbnails. No arbitrary network fetch or persisted URL tokens."""
import base64,hashlib,io
MAX_BYTES=64*1024*1024

def thumbnail(data):
    if not isinstance(data,bytes) or len(data)>12*1024*1024:return None
    from PIL import Image
    try:
        with Image.open(io.BytesIO(data)) as img:
            if img.width*img.height>20_000_000:return None
            img.thumbnail((256,256));out=io.BytesIO();img.convert("RGB").save(out,"JPEG",quality=78)
            return out.getvalue()
    except Exception:return None

def install(db):
    db.executescript("""CREATE TABLE IF NOT EXISTS artwork_cache(hash TEXT PRIMARY KEY,data BLOB NOT NULL,created REAL NOT NULL);
    CREATE TABLE IF NOT EXISTS session_artwork(session_id INTEGER PRIMARY KEY REFERENCES sessions(id) ON DELETE CASCADE,hash TEXT NOT NULL REFERENCES artwork_cache(hash) ON DELETE CASCADE);""")

def put(engine,sid,identity,data):
    import time
    image=thumbnail(data)
    if not image:return
    digest=hashlib.sha256(image).hexdigest()
    with engine.lock,engine.db:
        row=engine.db.execute("SELECT media_id,title,artist FROM sessions WHERE id=?",(sid,)).fetchone()
        if not row or tuple(row)!=identity:return
        engine.db.execute("INSERT OR IGNORE INTO artwork_cache VALUES(?,?,?)",(digest,image,time.time()))
        engine.db.execute("INSERT OR IGNORE INTO session_artwork VALUES(?,?)",(sid,digest))
        trim(engine.db)

def trim(db):
    db.execute("DELETE FROM artwork_cache WHERE hash NOT IN (SELECT hash FROM session_artwork)")
    size=db.execute("SELECT COALESCE(SUM(length(data)),0) FROM artwork_cache").fetchone()[0]
    if size>MAX_BYTES:
        for digest,length in db.execute("SELECT hash,length(data) FROM artwork_cache ORDER BY created").fetchall():
            db.execute("DELETE FROM artwork_cache WHERE hash=?",(digest,));size-=length
            if size<=MAX_BYTES:break

def get(engine,sid):
    with engine.lock:
        row=engine.db.execute("SELECT data FROM artwork_cache JOIN session_artwork USING(hash) WHERE session_id=?",(sid,)).fetchone()
        return "data:image/jpeg;base64,"+base64.b64encode(row[0]).decode() if row else None
