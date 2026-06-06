import os

from sentence_transformers import SentenceTransformer

from qdrant_client import QdrantClient
from qdrant_client.models import VectorParams,Distance,PointStruct
from database import SessionLocal
from models import Branch, College

COLLECTION_NAME = "branches"
ROOT_DATA_FOLDER = "Colleges_data"


print("Loading embedding model...")
model = SentenceTransformer(
    "BAAI/bge-small-en-v1.5"
)

print("Connecting to Qdrant...")

QDRANT_URL = os.getenv("QDRANT_URL")
if QDRANT_URL:
    client = QdrantClient(url=QDRANT_URL)
else:
    client = QdrantClient(path="./qdrant_data")


db = SessionLocal()

collections = client.get_collections()

existing = [
    collection.name
    for collection in collections.collections
]

if COLLECTION_NAME in existing:
    print("Deleting old collection...")
    client.delete_collection(
        collection_name=COLLECTION_NAME
    )

client.create_collection(
    collection_name=COLLECTION_NAME,
    vectors_config=VectorParams(
        size=384,
        distance=Distance.COSINE
    )
)


points = []

for college_folder in os.listdir(ROOT_DATA_FOLDER):

    college_path = os.path.join(
        ROOT_DATA_FOLDER,
        college_folder
    )

    if not os.path.isdir(college_path):
        continue

    print(
        f"\nProcessing college: {college_folder}"
    )
    import json
    parts = college_folder.split("_")
    college_id = int(parts[0])
    json_name = "_".join(parts[1:]) + ".json"
    
    # Recursively find the JSON file inside structured_json/
    json_path = None
    for root, dirs, files in os.walk("structured_json"):
        if json_name in files:
            json_path = os.path.join(root, json_name)
            break
            
    college_data = {}
    if json_path and os.path.exists(json_path):
        with open(json_path, "r", encoding="utf-8") as jf:
            try:
                college_data = json.load(jf)
            except Exception as e:
                print(f"Error parsing JSON {json_path}: {e}")
    else:
        print(f"JSON file not found for: {json_name}")

    college = (
        db.query(College)
        .filter(College.id == college_id)
        .first()
    )

    if college is None:

        print(f"College not found in DB: {college_folder}")
        continue

    for file in os.listdir(college_path):

        if not file.endswith(".txt"):
            continue

        branch_name = file.replace(
            ".txt",
            ""
        )
        branch_name=branch_name.replace('_',' ')
        branch_name=branch_name.replace('__','/')

        branch = (
            db.query(Branch)
            .filter(
                Branch.branch_name
                == branch_name
            )
            .filter(
                Branch.college_id
                == college.id
            )
            .first()
        )

        if branch is None:
            print(f"Branch not found: {branch_name}")
            continue

        file_path = os.path.join(college_path,file)
        with open(file_path,"r",encoding="utf-8") as f:
            text = f.read()
        embedding = model.encode(text)
        points.append(
            PointStruct(
                id=branch.id,
                vector=embedding.tolist(),
                payload={
                    "branch_id": branch.id,
                    "college_id": college.id,
                    "college_name": college.college_name,
                    "branch_name": branch.branch_name,
                    "document": text,
                    "nirf_rank": college.nirf_rank,
                    "state": college_data.get("state"),
                    "sports_infrastructure": college_data.get("sports_infrastructure", []),
                    "student_clubs": college_data.get("student_clubs", []),
                    "incubation_center_name": college_data.get("incubation_center_name"),
                    "notable_startups": college_data.get("notable_startups", []),
                    "average_ctc": branch.average_ctc_lpa,
                    "median_ctc": branch.median_ctc_lpa,
                    "placement_percentage": branch.placement_percentage,
                }
            )
        )

        print(f"Added: {college.college_name} -> {branch.branch_name}")


print(
    f"\nUploading {len(points)} vectors..."
)

client.upsert(
    collection_name=COLLECTION_NAME,
    points=points
)

print(
    f"Uploaded {len(points)} vectors."
)



count = client.count(
    collection_name=COLLECTION_NAME
)

print(
    f"\nCollection contains {count.count} vectors."
)

# ==================================
# CLEANUP
# ==================================

db.close()

print("\nDone.")