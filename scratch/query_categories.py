from database import SessionLocal
from models import College, Branch, BranchCutoff

def main():
    db = SessionLocal()
    try:
        # Check NIT categories
        nit_categories = (
            db.query(BranchCutoff.category)
            .distinct()
            .join(Branch, BranchCutoff.branch_id == Branch.id)
            .join(College, Branch.college_id == College.id)
            .filter((College.college_name.ilike("%national institute of technology%")) | (College.college_name.ilike("%nit%")))
            .all()
        )
        print("NIT Categories:")
        print([c[0] for c in nit_categories])
        
        # Check IIIT categories
        iiit_categories = (
            db.query(BranchCutoff.category)
            .distinct()
            .join(Branch, BranchCutoff.branch_id == Branch.id)
            .join(College, Branch.college_id == College.id)
            .filter(College.college_name.ilike("%information technology%"))
            .all()
        )
        print("\nIIIT Categories:")
        print([c[0] for c in iiit_categories])
        
    finally:
        db.close()

if __name__ == "__main__":
    main()
