from database import SessionLocal
from models import College, Branch, BranchCutoff

def main():
    db = SessionLocal()
    try:
        nits_count = db.query(College).filter(
            ~((College.college_name.ilike("%indian institute of technology%")) | 
              (College.college_name.ilike("iit %")) | 
              (College.college_name.ilike("%(iit)%")) | 
              (College.college_name.ilike("% iit %")))
        ).count()
        print("Total NIT/IIIT colleges in DB:", nits_count)
        
        # Query any cutoffs in NITs
        any_cutoffs = (
            db.query(BranchCutoff)
            .join(Branch, BranchCutoff.branch_id == Branch.id)
            .join(College, Branch.college_id == College.id)
            .filter((College.college_name.ilike("%national institute of technology%")) | (College.college_name.ilike("%nit%")))
            .limit(15)
            .all()
        )
        print(f"Found {len(any_cutoffs)} cutoffs in NITs:")
        for c in any_cutoffs:
            print(f"College: {c.branch.college.college_name} | Category: {c.category} | Rank: {c.closing_rank} | Year: {c.year}")
            
    finally:
        db.close()

if __name__ == "__main__":
    main()
