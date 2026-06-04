from llm_layer import extract_preferences
import json

profile = extract_preferences("interested in ece in good nits", "")
print("EXTRACTED PROFILE:")
print(json.dumps(profile, indent=2))
