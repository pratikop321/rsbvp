# AgnyRon (RSBVP project 2026-27)

Detect, Verify, Stay Safe. Checks images, videos, audio and links for fakes and scams.

- `space/` - backend (Python, FastAPI, Docker) for the Hugging Face Space `che-nai27op/rsbvp`
- `web/` - website (Python server + HTML/CSS/JS) for Vercel, Root Directory = `web`
- `colab/train_fusion.py` - trains the fusion models in Google Colab

Secrets (never commit them): Space secrets `GROQ_API_KEY`, `HF_TOKEN`; GitHub secret `HF_TOKEN` (only if the sync workflow is used).

Results are probabilities, not proof. Cyber fraud: National Cyber Crime Helpline 1930.

## Credits and licences of third-party parts
SigLIP2 (google/siglip2-base-patch16-224, Apache-2.0), Wav2Vec2 (facebook/wav2vec2-base, Apache-2.0), Whisper (openai/whisper-small, Apache-2.0),
urlbert (CrabInHoney/urlbert-tiny-v4-malicious-url-classifier, Apache-2.0), MediaPipe (Apache-2.0), FastAPI, XGBoost, librosa, WeasyPrint and other open-source libraries.

(c) 2026 AgnyRon. All Rights Reserved. See LICENSE.
