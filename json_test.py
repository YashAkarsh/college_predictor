import json

from database import SessionLocal

import crud

with open("dummy.json","r",encoding="utf-8") as f:
    data = json.load(f)
    
db = SessionLocal()
crud.create_college(db,data)
db.close()
print("College Imported Successfully")