# API Documentation

## Base URL
`http://localhost:8000/api`

## Authentication
JWT Token-based authentication

### Login
- **Endpoint:** `POST /auth/login/`
- **Body:** `{"username": "...", "password": "..."}`
- **Response:** `{"access": "...", "refresh": "..."}`

## Endpoints (To be implemented)

### Papers
- `POST /papers/upload/` - Upload question paper
- `GET /papers/` - List all papers
- `GET /papers/{id}/` - Get paper details

### Questions
- `GET /questions/` - List all questions
- `GET /questions/by-topic/` - Questions grouped by topic

### Analysis
- `POST /analysis/cluster/` - Run topic clustering
- `POST /analysis/classify-difficulty/` - Classify difficulty
- `POST /analysis/predict-trends/` - Predict topic trends
- `GET /analysis/predicted-paper/` - Get predicted question paper

### Study Plan
- `GET /study-plan/` - Get personalized study plan
- `POST /study-plan/progress/` - Update study progress
- `GET /recommendations/` - Get smart recommendations

[More details will be added]