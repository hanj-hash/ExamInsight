# Local Development Setup

## Prerequisites
- Python 3.8+
- Node.js 14+
- PostgreSQL 12+
- Git
- Visual Studio Code (optional)

## Backend Setup

### 1. Create Virtual Environment
```bash
cd backend
python -m venv venv
# On Windows:
venv\Scripts\activate
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Create .env File
SECRET_KEY=your-secret-key

DEBUG=True

DATABASE_URL=postgresql://user:password@localhost/examinsight

### 4. Run Migrations
```bash
python manage.py migrate
```

### 5. Start Server
```bash
python manage.py runserver
```

Server runs on `http://localhost:8000`

## Frontend Setup

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Start Dev Server
```bash
npm run dev
```

Server runs on `http://localhost:5173`

## Database Setup
[Will update after PostgreSQL integration]