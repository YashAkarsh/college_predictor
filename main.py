from fastapi import FastAPI, Depends, Header, HTTPException
from fastapi.responses import StreamingResponse
import csv
import io
import os
import json
import urllib.request
import urllib.parse
import urllib.error
import hmac
import hashlib
import base64
import time
from sqlalchemy.orm import Session
from sqlalchemy import func
import uvicorn
from database import (SessionLocal,engine,Base)
from models import College, Branch, UserSearch
import crud
from schemas import RecommendationRequest,FollowupRequest
from search_vector_db import recommend
from llm_layer import extract_preferences,generate_followup_questions,generate_multiple_explanations
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

SESSION_SECRET = os.getenv("SESSION_SECRET", "alphajee_secure_session_secret_key_change_me_in_prod")


def load_college_json(college_id: int):
    
    if not os.path.exists("Colleges_data"):
        return {}
    for folder in os.listdir("Colleges_data"):
        if folder.startswith(f"{college_id}_"):
            parts = folder.split("_")
            json_name = "_".join(parts[1:]) + ".json"
            
            for root, dirs, files in os.walk("structured_json"):
                if json_name in files:
                    try:
                        with open(os.path.join(root, json_name), "r", encoding="utf-8") as f:
                            return json.load(f)
                    except Exception:
                        return {}
    return {}

def build_categorized_preference_list(db: Session, rank: int, category: str, profile: dict, exam_type: str, homestate: str, original_recommendations: list, adv_rank: int | None = None):
    if adv_rank is not None:
        all_branches_with_cutoffs = crud.get_all_branches_with_cutoffs(db, category, "Advanced", homestate) + \
                                    crud.get_all_branches_with_cutoffs(db, category, "Mains", homestate)
    else:
        all_branches_with_cutoffs = crud.get_all_branches_with_cutoffs(db, category, exam_type, homestate)
    
    ai_recs_set = set()
    for rec in original_recommendations:
        ai_recs_set.add((rec["college_name"], rec["branch_name"]))
        
    final_recommendations = []
    for item in all_branches_with_cutoffs:
        branch = item["branch"]
        cutoff_2024 = item["2024"]
        cutoff_2025 = item["2025"]
        
        closing_rank = cutoff_2025 if cutoff_2025 is not None else cutoff_2024
        if closing_rank is None:
            continue
            
        college_name = branch.college.college_name
        branch_name = branch.branch_name
        is_ai_rec = (college_name, branch_name) in ai_recs_set
        if not is_ai_rec:
            continue
        
        is_iit = ("indian institute of technology" in college_name.lower() or 
                  "iit " in college_name.lower() or 
                  "(iit)" in college_name.lower() or 
                  " iit " in college_name.lower())
        target_rank = (adv_rank if adv_rank is not None else rank) if is_iit else rank
        
        if closing_rank < 0.7 * target_rank:
            cat = "Super Dream"
        elif closing_rank < target_rank:
            cat = "Dream"
        elif closing_rank < 1.3 * target_rank:
            cat = "Best Match"
        elif closing_rank < 1.8 * target_rank:
            cat = "Realistic"
        else:
            cat = "Safe"
            
        similarity_score = 0.0
        if is_ai_rec:
            for r in original_recommendations:
                if r["college_name"] == college_name and r["branch_name"] == branch_name:
                    similarity_score = r.get("similarity_score", 0.0)
                    break
        
        final_recommendations.append({
            "college_name": college_name,
            "branch_name": branch_name,
            "category": cat,
            "is_ai_recommended": is_ai_rec,
            "closing_rank": closing_rank,
            "closing_rank_2024": cutoff_2024,
            "closing_rank_2025": cutoff_2025,
            "placement_percentage": branch.placement_percentage,
            "avg_ctc": branch.average_ctc_lpa,
            "median_ctc": branch.median_ctc_lpa,
            "similarity_score": similarity_score,
            "nirf_rank": branch.college.nirf_rank
        })
        
    category_order = {
        "Super Dream": 0,
        "Dream": 1,
        "Best Match": 2,
        "Realistic": 3,
        "Safe": 4
    }
    
    final_recommendations.sort(key=lambda x: (
        category_order.get(x["category"], 5),
        x["closing_rank"]
    ))
    
    return final_recommendations

Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



token_cache = {}

def sign_payload(payload: dict, secret: str) -> str:
    payload_str = json.dumps(payload, separators=(',', ':'))
    payload_b64 = base64.urlsafe_b64encode(payload_str.encode('utf-8')).decode('utf-8')
    signature = hmac.new(secret.encode('utf-8'), payload_b64.encode('utf-8'), hashlib.sha256).digest()
    signature_b64 = base64.urlsafe_b64encode(signature).decode('utf-8')
    return f"{payload_b64}.{signature_b64}"

def verify_token(token: str, secret: str) -> dict | None:
    try:
        parts = token.split('.')
        if len(parts) != 2:
            return None
        payload_b64, signature_b64 = parts
        
        expected_sig = hmac.new(secret.encode('utf-8'), payload_b64.encode('utf-8'), hashlib.sha256).digest()
        expected_sig_b64 = base64.urlsafe_b64encode(expected_sig).decode('utf-8')
        
        if not hmac.compare_digest(signature_b64, expected_sig_b64):
            return None
            
        payload_str = base64.urlsafe_b64decode(payload_b64.encode('utf-8')).decode('utf-8')
        payload = json.loads(payload_str)
        
        if "exp" in payload and time.time() > payload["exp"]:
            return None
            
        return payload
    except Exception:
        return None

def get_user_from_token(token: str) -> dict | None:
    if not token:
        return None
        
    local_user = verify_token(token, SESSION_SECRET)
    if local_user:
        return local_user
        
    if token in token_cache:
        return token_cache[token]
    try:
        req = urllib.request.Request(
            "https://auth.alphajee.com/api/v1/userinfo",
            headers={
                "Authorization": f"Bearer {token}",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            }
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            profile = json.loads(resp.read().decode('utf-8'))
            token_cache[token] = profile
            return profile
    except Exception as e:
        print(f"Error validating token: {e}")
        return None

def enforce_authentication(authorization: str = None):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required. Please log in.")
        
    token = authorization.split(" ")[1]
    user = get_user_from_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid session token. Please log in again.")

def log_user_search(db: Session, rank: int, category: str, exam_type: str | None, homestate: str | None, query_text: str | None, authorization: str = None):
    alpha_id = None
    email = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        user = get_user_from_token(token)
        if user:
            alpha_id = user.get("alpha_id")
            email = user.get("email")
            
    try:
        search_log = UserSearch(
            alpha_id=alpha_id,
            email=email,
            rank=rank,
            category=category,
            exam_type=exam_type,
            homestate=homestate,
            query_text=query_text
        )
        db.add(search_log)
        db.commit()
    except Exception as e:
        print(f"Error logging user search: {e}")
        db.rollback()

class CallbackRequest(BaseModel):
    code: str
    redirect_uri: str

@app.get("/auth/login-url")
def get_login_url(redirect_uri: str):
    client_id = os.getenv("ALPHA_AUTH_CLIENT_ID", "client_placeholder")
    state = "secure_random_state"
    auth_url = f"https://auth.alphajee.com/api/v1/authorize?client_id={urllib.parse.quote(client_id)}&redirect_uri={urllib.parse.quote(redirect_uri)}&response_type=code&state={state}"
    return {"url": auth_url}

@app.post("/auth/callback")
def auth_callback(request: CallbackRequest):
    client_id = os.getenv("ALPHA_AUTH_CLIENT_ID", "client_placeholder")
    client_secret = os.getenv("ALPHA_AUTH_CLIENT_SECRET", "secret_placeholder")
    
    token_url = "https://auth.alphajee.com/api/v1/token"
    print(f"[AUTH DEBUG] token_url: {token_url}")
    print(f"[AUTH DEBUG] client_id: {client_id}")
    print(f"[AUTH DEBUG] code: {request.code}")
    print(f"[AUTH DEBUG] redirect_uri: {request.redirect_uri}")
    print(f"[AUTH DEBUG] client_secret starts with: {client_secret[:5]}... length: {len(client_secret)}")
    data = urllib.parse.urlencode({
        "grant_type": "authorization_code",
        "code": request.code,
        "client_id": client_id,
        "client_secret": client_secret,
        "redirect_uri": request.redirect_uri
    }).encode("utf-8")
    
    try:
        req = urllib.request.Request(
            token_url,
            data=data,
            headers={
                "Content-Type": "application/x-www-form-urlencoded",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            },
            method="POST"
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            token_res = json.loads(resp.read().decode("utf-8"))
            access_token = token_res.get("access_token")
            
            if not access_token:
                raise HTTPException(status_code=400, detail="Failed to retrieve access token")
            
            user_info = get_user_from_token(access_token)
            if not user_info:
                raise HTTPException(status_code=400, detail="Failed to retrieve user profile")
            
            user_info_copy = dict(user_info)
            user_info_copy["exp"] = time.time() + 30 * 24 * 3600
            local_session_token = sign_payload(user_info_copy, SESSION_SECRET)
            
            return {
                "access_token": local_session_token,
                "user": user_info
            }
    except urllib.error.HTTPError as e:
        error_body = e.read().decode("utf-8")
        print(f"Auth callback HTTP error {e.code}: {error_body}")
        raise HTTPException(status_code=500, detail=f"Authentication failed: {error_body}")
    except Exception as e:
        print(f"Auth callback error: {e}")
        raise HTTPException(status_code=500, detail=f"Authentication failed: {str(e)}")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/")
def root():
    return {
        "message": "Daddy's home ;)"
    }

@app.get("/colleges")
def get_colleges(db: Session = Depends(get_db)):
    return crud.get_all_colleges(db)

@app.get('/branches')
def get_branches(db:Session=Depends(get_db)):
    return crud.get_all_branches(db)

@app.get("/predict")
def predict(rank: int,category:str,homestate:str = "",db: Session = Depends(get_db)):
    colleges = crud.get_eligible_results(db,rank,category,homestate)
    return {
        "rank": rank,
        "eligible_colleges": colleges,
    }

@app.post("/recommend")
def recommend_colleges(request: RecommendationRequest,db: Session = Depends(get_db), authorization: str = Header(None)):
    enforce_authentication(authorization)
    log_user_search(
        db=db,
        rank=request.rank,
        category=request.category,
        exam_type=request.exam_type,
        homestate=request.homestate,
        query_text=request.query,
        authorization=authorization
    )
    if request.profile:
        profile = request.profile
        
        keywords_to_add = []
        if profile.get("extra_curriculars"):
            keywords_to_add.append("cultural fests student clubs societies extra-curricular activities events fests")
        if profile.get("infrastructure"):
            keywords_to_add.append("modern labs advanced library campus wifi classrooms facilities infrastructure")
        if profile.get("diversity"):
            keywords_to_add.append("peer diversity student demographics national integration diverse culture")
        if profile.get("location_proximity"):
            keywords_to_add.append("proximity home state accessibility connectivity location city convenience")
        if profile.get("sports"):
            keywords_to_add.append("sports infrastructure playground gym sports facilities athletics fitness")
        if profile.get("hostel_quality"):
            keywords_to_add.append("hostel rooms mess food residential accommodation campus stay")
            
        if keywords_to_add:
            existing_query = profile.get("vector_query", "")
            profile["vector_query"] = existing_query + " " + " ".join(keywords_to_add)
    elif not request.query.strip():
        profile = {
            "preferred_states": [],
            "startup_culture": False,
            "coding_culture": False,
            "research": False,
            "placements": False,
            "campus_life": False,
            "hostel_quality": False,
            "sports": False,
            "extra_curriculars": False,
            "infrastructure": False,
            "diversity": False,
            "location_proximity": False,
            "branch_over_college": False,
            "vector_query": ""
        }
    else:
        profile = extract_preferences(
            user_text=request.query,
            home_state=request.homestate
        )
    
    res = recommend(
        db=db,
        rank=request.rank,
        category=request.category,  
        profile=profile,
        exam_type=request.exam_type,
        homestate=request.homestate,
        user_query=request.query,
        adv_rank=request.adv_rank
    )
    
    recommendations_list = res.get("recommendations", [])
    college_cache = {}
    for rec in recommendations_list:
        col_name = rec["college_name"]
        if col_name not in college_cache:
            db_college = db.query(College).filter(College.college_name == col_name).first()
            college_metadata = load_college_json(db_college.id) if db_college else {}
            college_cache[col_name] = college_metadata
        else:
            college_metadata = college_cache[col_name]
            
        rec["student_clubs"] = college_metadata.get("student_clubs", [])
        rec["sports_infrastructure"] = college_metadata.get("sports_infrastructure", [])
        rec["incubation_center_name"] = college_metadata.get("incubation_center_name")
        rec["notable_startups"] = college_metadata.get("notable_startups", [])

    recommendations = recommendations_list[:3]
    explanations = {}
    if recommendations and (profile.get("vector_query", "").strip() or any(profile.get(k) for k in profile if isinstance(profile[k], bool) and profile[k])):
        choices_metadata = []
        for idx, rec in enumerate(recommendations):
            choices_metadata.append({
                "id": idx,
                "college_name": rec["college_name"],
                "branch_name": rec["branch_name"],
                "avg_ctc": rec["avg_ctc"],
                "closing_rank": rec["closing_rank"],
                "student_clubs": rec["student_clubs"],
                "sports_infrastructure": rec["sports_infrastructure"],
                "incubation_center": rec["incubation_center_name"],
                "startups": rec["notable_startups"]
            })
            
        raw_explanations = generate_multiple_explanations(profile, choices_metadata)
        
        # Map back to exact keys
        for idx, rec in enumerate(recommendations):
            key_str = f"{rec['college_name']} | {rec['branch_name']}"
            explanation = raw_explanations.get(str(idx)) or raw_explanations.get(idx)
            if explanation:
                explanations[key_str] = explanation
        
    res["ai_explanations"] = explanations
    res["ai_explanation"] = list(explanations.values())[0] if explanations else ""
    return res


@app.post("/generate-questions")
def generate_questions(request: FollowupRequest, authorization: str = Header(None)):
    enforce_authentication(authorization)

    if not request.query.strip():
        blank_profile = {
            "preferred_states": [],
            "startup_culture": False,
            "coding_culture": False,
            "research": False,
            "placements": False,
            "campus_life": False,
            "hostel_quality": False,
            "sports": False,
            "extra_curriculars": False,
            "infrastructure": False,
            "diversity": False,
            "location_proximity": False,
            "branch_over_college": False,
            "vector_query": ""
        }
        questions = generate_followup_questions(blank_profile)
        return {
            "profile": blank_profile,
            "questions": questions
        }
    profile = extract_preferences(request.query, request.homestate)
    questions = generate_followup_questions(profile)
    return {
        "profile": profile,
        "questions": questions
    }
@app.post("/export-choices")
def export_choices(request: RecommendationRequest, db: Session = Depends(get_db), authorization: str = Header(None)):
    enforce_authentication(authorization)
    log_user_search(
        db=db,
        rank=request.rank,
        category=request.category,
        exam_type=request.exam_type,
        homestate=request.homestate,
        query_text=request.query,
        authorization=authorization
    )
    if request.profile:
        profile = request.profile
        keywords_to_add = []
        if profile.get("extra_curriculars"):
            keywords_to_add.append("cultural fests student clubs societies extra-curricular activities events fests")
        if profile.get("infrastructure"):
            keywords_to_add.append("modern labs advanced library campus wifi classrooms facilities infrastructure")
        if profile.get("diversity"):
            keywords_to_add.append("peer diversity student demographics national integration diverse culture")
        if profile.get("location_proximity"):
            keywords_to_add.append("proximity home state accessibility connectivity location city convenience")
        if profile.get("sports"):
            keywords_to_add.append("sports infrastructure playground gym sports facilities athletics fitness")
        if profile.get("hostel_quality"):
            keywords_to_add.append("hostel rooms mess food residential accommodation campus stay")
            
        if keywords_to_add:
            existing_query = profile.get("vector_query", "")
            profile["vector_query"] = existing_query + " " + " ".join(keywords_to_add)
    elif not request.query.strip():
        profile = {
            "preferred_states": [],
            "startup_culture": False,
            "coding_culture": False,
            "research": False,
            "placements": False,
            "campus_life": False,
            "hostel_quality": False,
            "sports": False,
            "extra_curriculars": False,
            "infrastructure": False,
            "diversity": False,
            "location_proximity": False,
            "branch_over_college": False,
            "vector_query": ""
        }
    else:
        profile = extract_preferences(
            user_text=request.query,
            home_state=request.homestate
        )

    res = recommend(
        db=db,
        rank=request.rank,
        category=request.category,
        profile=profile,
        exam_type=request.exam_type,
        homestate=request.homestate,
        user_query=request.query,
        ignore_rank=True,
        adv_rank=request.adv_rank
    )
    recommended_list = res.get("recommendations", [])

    choices_to_export = build_categorized_preference_list(
        db=db,
        rank=request.rank,
        category=request.category,
        profile=profile,
        exam_type=request.exam_type or "Advanced",
        homestate=request.homestate,
        original_recommendations=recommended_list,
        adv_rank=request.adv_rank
    )

    output = io.StringIO()

    output.write('\ufeff')
    writer = csv.writer(output)
    
    writer.writerow([
        "Choice Number", 
        "College Name", 
        "Branch Name", 
        "Closing Rank 2025", 
        "Closing Rank 2024",
        "Category",
        "AI Recommended",
        "Average Package (LPA)", 
        "Placement %"
    ])
    
    
    for idx, choice in enumerate(choices_to_export):
        writer.writerow([
            idx + 1,
            choice["college_name"],
            choice["branch_name"],
            choice["closing_rank_2025"] if choice["closing_rank_2025"] is not None else "N/A",
            choice["closing_rank_2024"] if choice["closing_rank_2024"] is not None else "N/A",
            choice["category"],
            "Yes" if choice["is_ai_recommended"] else "No",
            choice["avg_ctc"] if choice["avg_ctc"] else "N/A",
            choice["placement_percentage"] if choice["placement_percentage"] else "N/A"
        ])

    csv_data = output.getvalue()
    output.close()

    return StreamingResponse(
        io.BytesIO(csv_data.encode("utf-8")),
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=alphajee_josaa_choice_list.csv"
        }
    )

@app.get("/statistics")
def get_global_statistics(db: Session = Depends(get_db), authorization: str = Header(None)):
    is_authorized = False
    client_id = os.getenv("ALPHA_AUTH_CLIENT_ID", "client_placeholder")
    if client_id == "client_placeholder":
        is_authorized = True
        
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        user = get_user_from_token(token)
        if user:
            email = user.get("email") or ""
            username = user.get("username") or ""
            if (email.endswith("@alphajee.com") or 
                email.endswith("@alphajee.online") or 
                "admin" in username.lower() or 
                "dev" in username.lower()):
                is_authorized = True
                
    if not is_authorized:
        raise HTTPException(status_code=403, detail="Access denied. Only developers can view statistics.")

    try:

        total_searches = db.query(UserSearch).count()
        logged_in_searches = db.query(UserSearch).filter(UserSearch.alpha_id != None).count()
        guest_searches = total_searches - logged_in_searches
        unique_users = db.query(UserSearch.alpha_id).filter(UserSearch.alpha_id != None).distinct().count()
    
        exam_types_query = db.query(UserSearch.exam_type, func.count(UserSearch.id)).group_by(UserSearch.exam_type).all()
        exam_distribution = {et or "Unknown": count for et, count in exam_types_query}
        
        categories_query = db.query(UserSearch.category, func.count(UserSearch.id)).group_by(UserSearch.category).all()
        category_distribution = {cat or "Unknown": count for cat, count in categories_query}
        
        states_query = db.query(UserSearch.homestate, func.count(UserSearch.id)).group_by(UserSearch.homestate).order_by(func.count(UserSearch.id).desc()).limit(5).all()
        state_distribution = {state or "Unknown": count for state, count in states_query}
   
        top_colleges = db.query(College).filter(College.overall_average_ctc != None).order_by(College.overall_average_ctc.desc()).limit(5).all()
        college_placement_stats = [
            {
                "college_name": col.college_name,
                "nirf_rank": col.nirf_rank,
                "avg_ctc": col.overall_average_ctc,
                "placement_pct": col.overall_placement_percentage
            } for col in top_colleges
        ]
        
        
        top_branches = db.query(Branch).filter(Branch.average_ctc_lpa != None).order_by(Branch.average_ctc_lpa.desc()).limit(5).all()
        branch_placement_stats = [
            {
                "college_name": br.college.college_name,
                "branch_name": br.branch_name,
                "avg_ctc": br.average_ctc_lpa,
                "placement_pct": br.placement_percentage
            } for br in top_branches
        ]
        
        return {
            "total_searches": total_searches,
            "logged_in_searches": logged_in_searches,
            "guest_searches": guest_searches,
            "unique_users": unique_users,
            "exam_distribution": exam_distribution,
            "category_distribution": category_distribution,
            "state_distribution": state_distribution,
            "college_placement_stats": college_placement_stats,
            "branch_placement_stats": branch_placement_stats
        }
    except Exception as e:
        print(f"Error computing statistics: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch statistics")

if __name__=="__main__":
    uvicorn.run("main:app",host='0.0.0.0',port=8000)