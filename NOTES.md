# Notes

What broke:
- Capitalized cities like "Bangalore" missed the lowercase alias map, dedupe was case-sensitive, and min_years took the last number instead of the smallest so "0-2 yrs" freshers got skipped.
What I changed:
- Fixed those bugs in jobfeed/feed.py, added search(), and exposed GET /jobs with FastAPI in app.py (went with Python instead of Express so it reuses feed.py directly).
- Built a mobile-first React + Tailwind page in frontend/ with search, location, experience, posted-on filters, and pagination.
What I threw away:
- Removed Vite's default App.css and starter index.css rules after switching to Tailwind.
