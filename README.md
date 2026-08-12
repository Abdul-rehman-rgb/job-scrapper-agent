# Job Search AI Agent

Natural language se recent developer jobs search karne wala agent — Karachi, Lahore ya kisi bhi city ke liye.

## ⚠️ LinkedIn ke baare me important note
LinkedIn ka koi free public job-search API nahi hai, aur direct scraping unke ToS violate karti hai (ban/legal risk). Isliye ye agent **JSearch API (RapidAPI)** use karta hai — ye LinkedIn, Indeed, Glassdoor, ZipRecruiter jaisi sites se jobs legally/licensed tareeke se aggregate karta hai. Result me `source` field batayega ke job kaha se aayi (aksar LinkedIn hi hoti hai).

## Setup

```bash
npm install
cp .env.example .env
```

`.env` me apni keys daalo:
1. **GEMINI_API_KEY** — https://aistudio.google.com/apikey (free) — query samajhne ke liye
2. **RAPIDAPI_KEY** — https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch — free tier: 200 requests/month

Agar Gemini key na do, agent regex-based fallback parser use kar lega (basic queries ke liye kaam karega).

## Run karo

```bash
npm start
```

Server chalega: `http://localhost:3000`

## Test karo

```bash
curl "http://localhost:3000/api/search?q=full%20stack%20jobs%20in%20karachi"
```

ya POST se:

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{"query": "UI/UX jobs in lahore"}'
```

### Example response
```json
{
  "understood": {
    "role": "Full Stack Developer",
    "location": "Karachi",
    "datePosted": "week"
  },
  "totalResults": 12,
  "jobs": [
    {
      "title": "Full Stack Developer (MERN)",
      "company": "XYZ Tech",
      "location": "Karachi, Pakistan",
      "postedAt": "2026-08-10T09:00:00.000Z",
      "source": "LinkedIn",
      "employmentType": "FULLTIME",
      "applyLink": "https://...",
      "isRemote": false
    }
  ]
}
```

## Kaise kaam karta hai
1. `nlpParser.js` — query se role + city + recency nikalta hai (Gemini se, ya regex fallback)
2. `jobService.js` — JSearch API ko call karta hai `date_posted` filter (today/3days/week/month) ke saath, results ko newest-first sort karta hai
3. `server.js` — Express endpoint jo dono ko jodta hai

## Extend karna ho to
- Frontend (React/Next.js) bana ke ye API consume karo
- Cron job laga ke daily naye jobs DB me save karo aur notify karo (email/WhatsApp)
- Multiple cities/roles ek saath search karne ke liye batch endpoint bana sakte ho
"# job-scrapper-agent" 
