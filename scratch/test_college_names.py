from database import SessionLocal
from models import College

def test():
    db = SessionLocal()
    try:
        colleges = db.query(College).all()
        print(f"Total colleges in database: {len(colleges)}")
        
        for c in colleges:
            name_lower = c.college_name.lower()
            is_iiit = "iiit" in name_lower or "information technology" in name_lower
            is_iit = ("iit" in name_lower or "indian institute of technology" in name_lower) and not is_iiit
            is_nit = "nit" in name_lower or "national institute of technology" in name_lower
            
            # Print mapping if it matches any
            tags = []
            if is_iit: tags.append("IIT")
            if is_iiit: tags.append("IIIT")
            if is_nit: tags.append("NIT")
            
            if tags:
                # Let's print IITs specifically to verify
                if "IIT" in tags:
                    print(f"Name: {c.college_name} -> {tags}")
    finally:
        db.close()

if __name__ == "__main__":
    test()
