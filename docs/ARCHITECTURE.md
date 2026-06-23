# System Architecture

## High-Level Flow

User Interface (React)
↓
REST API (Django DRF)
↓
Business Logic & ML
↓
PostgreSQL Database

## Components

### Frontend (React.js)
- Upload Interface
- Dashboard
- Study Planner
- Progress Tracker
- Visualizations

### Backend (Django REST Framework)
- Paper Management
- Question Extraction
- ML Models (Clustering, Classification, Prediction)
- Study Plan Generation
- Progress Tracking

### Database (PostgreSQL)
- Users
- Papers
- Questions
- Topics
- Topics
- Analysis Results
- Study Plans
- Progress Records

## ML Pipeline
1. Extract questions from PDF
2. Vectorize text (TF-IDF)
3. Cluster topics (KMeans)
4. Classify difficulty (RandomForest)
5. Predict trends (LinearRegression)
6. Generate recommendations