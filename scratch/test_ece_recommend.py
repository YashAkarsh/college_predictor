import urllib.request
import json

payload = {
    "rank": 31469,
    "query": "interested in ece in good nits",
    "category": "OPEN_Gender_Neutral",
    "homestate": "Delhi",
    "exam_type": "Mains",
    "profile": None
}

req = urllib.request.Request(
    "http://127.0.0.1:8000/recommend",
    data=json.dumps(payload).encode("utf-8"),
    headers={"Content-Type": "application/json"}
)

try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        res = json.loads(resp.read().decode("utf-8"))
        print("RECOMMENDATIONS:")
        for idx, rec in enumerate(res.get("recommendations", [])[:10]):
            print(f"{idx+1}. {rec['college_name']} - {rec['branch_name']} (Closing Rank: {rec['closing_rank']})")
except Exception as e:
    print(f"Error: {e}")
