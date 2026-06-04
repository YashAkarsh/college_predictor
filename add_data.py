# from database import SessionLocal
# import crud,json
# import json
# from models import College,Branch


# with open('dummy.json','r') as f:
#     data=json.load(f)

# db = SessionLocal()

# crud.create_college(
#     db=db,
#     college_name="IIT Bombay",
#     branch_name="Computer Science",
#     closing_rank=68,
#     avg_ctc=23.5,
#     placement_percentage=90.55
# )

# for branch in data["branches"]:

#     branch_obj = Branch(
#         college_id=college.id,

#         branch_name=branch["branch_name"],

#         closing_rank=branch.get(
#             "closing_rank"
#         ),

#         average_ctc_lpa=branch.get(
#             "average_ctc_lpa"
#         ),

#         median_ctc_lpa=branch.get(
#             "median_ctc_lpa"
#         ),

#         placement_percentage=branch.get(
#             "placement_percentage"
#         )
#     )

#     db.add(branch_obj)

# db.commit()

# db.close()

# print("Data inserted!")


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