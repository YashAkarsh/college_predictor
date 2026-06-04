import sys
import os

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import engine, SessionLocal
from models import Base, UserSearch
import crud

def verify_setup():
    print("Creating tables (if they don't exist)...")
    Base.metadata.create_all(bind=engine)
    print("Connecting to database...")
    db = SessionLocal()
    try:
        # Check if table exists
        print("Checking if user_searches table exists...")
        count = db.query(UserSearch).count()
        print(f"Table user_searches exists and has {count} records.")
        
        # Test stats query manually
        print("\nVerifying manual stats generation...")
        total = db.query(UserSearch).count()
        logged_in = db.query(UserSearch).filter(UserSearch.alpha_id != None).count()
        guest = total - logged_in
        print(f"Stats check: Total: {total}, Logged-in: {logged_in}, Guest: {guest}")
        print("Database verification passed successfully!")
    except Exception as e:
        print(f"Error during database verification: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    verify_setup()
