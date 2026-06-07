import requests
import json

def test():
    url = "http://localhost/recommend"
    payload = {
        "rank": 10000,
        "adv_rank": 1000,
        "query": "i want circuital only",
        "category": "OPEN_Gender_Neutral",
        "homestate": "Maharashtra",
        "exam_type": "Mains",
        "profile": None
    }
    
    headers = {
        "Content-Type": "application/json"
    }
    
    try:
        response = requests.post(url, json=payload, headers=headers)
        print("Status code:", response.status_code)
        if response.status_code == 200:
            data = response.json()
            recs = data.get("recommendations", [])
            print("Total recommendations:", len(recs))
            iit_recs = [r for r in recs if "iit" in r["college_name"].lower() or "indian institute of technology" in r["college_name"].lower()]
            print("IIT recommendations:", len(iit_recs))
            for r in iit_recs[:5]:
                print(f"- {r['college_name']} | {r['branch_name']} | Closing rank: {r['closing_rank']}")
        else:
            print("Response:", response.text)
    except Exception as e:
        print("Error:", e)

if __name__ == "__main__":
    test()
