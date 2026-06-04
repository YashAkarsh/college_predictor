from llm_layer import (
    extract_preferences
)

result = extract_preferences(
    user_text="""
    I want strong startup culture,
    coding culture and a college
    near Maharashtra.
    """,
    home_state="Maharashtra"
)

print(result)