from google import genai
from google.genai import types as t

import os
c = genai.Client(api_key=os.getenv("GOOGLE_API_KEY"))

for model in ['models/gemini-2.5-flash', 'models/gemini-2.0-flash', 'models/gemini-flash-latest']:
    try:
        resp = c.models.generate_content(
            model=model,
            contents='Return {"ok": true}',
            config=t.GenerateContentConfig(response_mime_type='application/json', max_output_tokens=20)
        )
        print(f'OK: {model} -> {resp.text.strip()[:50]}')
    except Exception as e:
        print(f'FAIL: {model} -> {str(e)[:80]}')
