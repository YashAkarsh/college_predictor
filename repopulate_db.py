import os
import shutil
import json
from sqlalchemy import text
from database import SessionLocal
import crud
from models import College, Branch, BranchCutoff

def sync_json_files():
    mapping = {
        "data_beta/structured_json_iit": "structured_json/iit",
        "data_beta/structured_json_i3t": "structured_json/i3t",
        "data_beta/structured_json_nit": "structured_json/nit"
    }
    
    print("Syncing JSON files from data_beta/ to structured_json/...")
    for src, dst in mapping.items():
        if os.path.exists(dst):
            print(f"Clearing old directory: {dst}")
            shutil.rmtree(dst)
        os.makedirs(dst, exist_ok=True)
        
        if not os.path.exists(src):
            print(f"Warning: source directory {src} does not exist!")
            continue
            
        files = os.listdir(src)
        for file in files:
            src_file = os.path.join(src, file)
            dst_file = os.path.join(dst, file)
            if os.path.isfile(src_file):
                shutil.copy2(src_file, dst_file)
        print(f"Copied {len(files)} files to {dst}")

def repopulate_postgres():
    print("\nConnecting to PostgreSQL database...")
    db = SessionLocal()
    try:
        print("Clearing tables colleges, branches, and branch_cutoffs...")
        db.execute(text("TRUNCATE TABLE branch_cutoffs, branches, colleges RESTART IDENTITY CASCADE;"))
        db.commit()
        print("Tables cleared successfully.")
        
        folders = [
            "structured_json/iit",
            "structured_json/i3t",
            "structured_json/nit"
        ]
        
        index = 1
        for folder in folders:
            print(f"\nProcessing folder: {folder}")
            if not os.path.exists(folder):
                print(f"Warning: {folder} does not exist!")
                continue
                
            files = sorted([f for f in os.listdir(folder) if f.endswith(".json")])
            for file in files:
                file_path = os.path.join(folder, file)
                with open(file_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                
                college = crud.create_college(db=db, data=data, id=index)
                print(f"[{index}] Inserted college: {college.college_name} (ID: {college.id})")
                index += 1
                
        print("\nDatabase repopulation completed successfully!")
    except Exception as e:
        db.rollback()
        print(f"Error during database repopulation: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    sync_json_files()
    repopulate_postgres()
