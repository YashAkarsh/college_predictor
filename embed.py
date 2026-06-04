
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
import os

model = SentenceTransformer("BAAI/bge-small-en-v1.5")
documents = []
for file in os.listdir("Colleges_data\\IIT Bombay"):

    with open(
        os.path.join(
            "Colleges_data\\IIT Bombay",
            file
        ),
        "r",
        encoding="utf-8"
    ) as f:
        text = f.read()
    vector = model.encode(text)
    documents.append(
        {
            "filename": file,
            "text": text,
            "vector": vector
        }
    )

query = ("I like computers")

query_vector = model.encode(query)
scores=[]
for doc in documents:

    score = cosine_similarity(
        [query_vector],
        [doc["vector"]]
    )[0][0]
 
    scores.append((doc["filename"], score))

    scores.sort(
        key=lambda x: x[1],
        reverse=True
    )

print(scores[:3])