from database import SessionLocal
from models import College

def main():
    db = SessionLocal()
    try:
        colleges = db.query(College.college_name).all()
        for c in colleges:
            print(c[0])
    finally:
        db.close()

if __name__ == "__main__":
    main()
