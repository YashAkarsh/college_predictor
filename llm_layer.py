import json
from google import genai
import os
from dotenv import load_dotenv
import re

load_dotenv() 

USE_VERTEX = os.getenv("USE_VERTEX", "false").lower() == "true"
GCP_PROJECT = os.getenv("GCP_PROJECT")
GCP_LOCATION = os.getenv("GCP_LOCATION", "us-central1")
MODEL_NAME = os.getenv("LLM_MODEL", "gemini-2.5-flash")

if USE_VERTEX:
    client = genai.Client(
        vertexai=True,
        project=GCP_PROJECT,
        location=GCP_LOCATION
    )
else:
    API_KEY = os.getenv("GEMINI_API_KEY")
    client = genai.Client(api_key=API_KEY)




def generate_followup_questions(
    preferences: dict
):
    prompt = f"""
You are a college counselor.

Current extracted profile:

{json.dumps(preferences, indent=2)}

Generate between 5 and 10 follow-up questions.
ONLY ask about fields that are still unclear or set to false/empty in the profile.
Ensure that the final output has AT LEAST 5 questions and AT MOST 10 questions.
Be a bit love flirtatious with emojis use keywords like (darling, baby) etc etc but don't overuse these words.

Available fields to ask about:
- coding_culture
- startup_culture
- research
- placements
- campus_life
- hostel_quality
- sports
- extra_curriculars
- infrastructure
- diversity
- location_proximity

Return JSON only as a list of objects.

Example:
[
  {{
    "field": "research",
    "question": "How important are research opportunities and projects to you?"
  }},
  {{
    "field": "extra_curriculars",
    "question": "Are you interested in participating in student clubs and cultural festivals?"
  }}
]
"""

    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=prompt
    )

    text = response.text.strip()
    text = re.sub(r"^```json\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"^```\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    text = text.strip()
    return json.loads(text)

def extract_preferences(user_text: str,home_state: str):
    prompt = f"""
    You are a college recommendation assistant.

    Student home state:
    {home_state}

    Student preferences:
    {user_text}

    Return ONLY valid JSON.

    Schema:

    {{
    "preferred_states": [],
    "startup_culture": false,
    "coding_culture": false,
    "research": false,
    "placements": false,
    "campus_life": false,
    "hostel_quality": false,
    "sports": false,
    "extra_curriculars": false,
    "infrastructure": false,
    "diversity": false,
    "location_proximity": false,
    "vector_query": ""
    }}

    Rules:

    1. Infer nearby states if student prefers a college near home.

    2. vector_query must contain ONLY keywords and concepts.

    3. Do NOT generate sentences.

    4. Good example:

    startup ecosystem entrepreneurship incubation center
    coding culture hackathons competitive programming

    5. Bad example:

    I want a college with startup culture near Maharashtra.

    6. CRITICAL RULE: Set a boolean field (such as startup_culture, coding_culture, research, placements, campus_life, hostel_quality, sports, extra_curriculars, infrastructure, diversity, location_proximity) to true ONLY if it is explicitly mentioned or directly requested in the student's preferences query. If a field is not explicitly mentioned, it MUST be set to false. Do not infer, assume, or extrapolate any preferences.

    7. CRITICAL RULE FOR BRANCH CATEGORIES: If the student specifies a specific branch group (e.g., "circuital branches", "circuital only", "cs only", etc.), do NOT expand it to include unrelated branch groups in vector_query. For example, if the student asks for "circuital branches", do NOT include "computer", "software", "IT", "cse", "cs" in the vector_query. Similarly, if they ask for "computer science" or "software", do NOT include circuital/electrical/electronics/mechanical keywords.
        """

    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=prompt
    )

    text = response.text.strip()

    text = re.sub(
        r"^```json\s*",
        "",
        text
    )

    text = re.sub(
        r"\s*```$",
        "",
        text
    )

    # print("RAW RESPONSE:")
    # print(text)

    return json.loads(text)

def generate_recommendation_explanation(profile: dict, top_choice: dict) -> str:
    prompt = f"""
You are a friendly, college counselor who explains in a warm way.

Student preferences:
{json.dumps(profile, indent=2)}

Top Recommended option details:
{json.dumps(top_choice, indent=2)}

Write a very short explanation (exactly 1 or 2 short sentences, max 30-40 words) explaining why this top choice matches the student's preferences.
CRITICAL: You MUST be extremely specific. If the student has preferences for things like fests, clubs, sports, or startups, look at the top choice's metadata (student_clubs, sports_infrastructure, startups, incubation_center) and mention specific ones by name (e.g. a specific club name, sports facility, or startup/incubator name) to prove why this college fits!
Keep the message crisp, short, and highly particular. Use 1 or 2 emojis.
"""
    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=prompt
    )
    return response.text.strip()