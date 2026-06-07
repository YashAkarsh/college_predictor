




















































from database import SessionLocal
import crud
import json
import os

files=os.listdir('structured_json\\IITs')

for file in files:
    with open(f"structured_json\\IITs\\{file}","r",encoding="utf-8") as f:
        data = json.load(f)
    db = SessionLocal()
    try:
        college = crud.create_college(db=db,data=data)
        print(f"Inserted: {college.college_name}")
    finally:
        db.close()