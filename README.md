# CSP Scanner

Clean starter for a CSP scanner that runs Python logic and renders results in a polished UI.

## Quick start

```bash
cd csp-scanner
python3 -m venv venv
source venv/bin/activate
pip install -r backend/requirements.txt
python run.py
```

Open `http://localhost:5001`.

## API

- `GET /api/health`
- `POST /api/csp/scan`

Example:

```bash
curl -X POST http://localhost:5001/api/csp/scan \
  -H "Content-Type: application/json" \
  -d '{"tickers": ["AAPL", "NVDA", "MSFT"]}'
```

## Notes

- The scanner currently uses mock data for a predictable UI.
- Swap in your live options data source inside `backend/csp_scanner.py`.
