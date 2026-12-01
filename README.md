# ☁️ CloudMail AI
### Intelligent Message Security Assistant

<p align="center">
  <strong>Machine Learning Powered Spam Detection & Suspicious URL Analysis</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.13-blue?logo=python" />
  <img src="https://img.shields.io/badge/React-Vite-61DAFB?logo=react" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi" />
  <img src="https://img.shields.io/badge/Scikit--Learn-ML-orange?logo=scikitlearn" />
  <img src="https://img.shields.io/badge/Docker-Containerization-2496ED?logo=docker" />
  <img src="https://img.shields.io/badge/GitHub%20Actions-CI-2088FF?logo=githubactions" />
</p>

---

## 📌 About CloudMail AI

CloudMail AI is an intelligent message security assistant developed to detect spam and legitimate (Ham) messages using Machine Learning.

The application also provides a separate URL analysis feature that examines structural indicators of potentially suspicious links. It combines a React frontend, FastAPI backend and a trained Machine Learning model to provide message analysis in a simple and interactive interface.

---

## 🖥️ Application Preview

<p align="center">
  <img src="Screenshot%202026-12-01%20154129.png" alt="CloudMail AI Application Screenshot" width="100%">
</p>

<p align="center">
  <em>CloudMail AI – Intelligent Message Security Assistant</em>
</p>

---

## ✨ Key Features

- 🤖 **Spam & Ham Detection** – Classifies messages as spam or legitimate.
- 🧠 **Machine Learning** – Uses a trained classification model for message analysis.
- 📝 **Text Processing** – Processes text using TF-IDF vectorization.
- 🔗 **URL Analysis** – Examines URL structural characteristics.
- ⚠️ **Risk Assessment** – Displays URL risk levels based on structural indicators.
- 📊 **Prediction Results** – Presents classification results in an interactive interface.
- 🕘 **Analysis History** – Stores previous message analyses in browser LocalStorage.
- 🔍 **History Filters** – Filters records by All, Spam and Ham.
- 🗑️ **History Management** – Delete individual records or clear the complete history.
- 🐳 **Docker Support** – Supports containerized application execution.
- ⚙️ **Automated Docker Build** – GitHub Actions verifies Docker image builds.

---

## 🔄 Application Workflow

```mermaid
flowchart TD
    A[User Input] --> B{Input Type}
    B -->|Message| C[React Frontend]
    C --> D[FastAPI Backend]
    D --> E[Text Preprocessing]
    E --> F[TF-IDF Vectorization]
    F --> G[Trained ML Model]
    G --> H[Spam or Ham Prediction]
    H --> I[Result Display]
    I --> J[LocalStorage History]

    B -->|URL| K[URL Structural Analysis]
    K --> L[Risk Indicator Evaluation]
    L --> M[URL Analysis Result]
```

### Message Analysis Workflow

1. The user enters a message into the application.
2. React sends the message to the FastAPI backend.
3. The backend processes and prepares the text.
4. TF-IDF converts the text into numerical features.
5. The trained Machine Learning model evaluates the message.
6. The model predicts Spam or Ham.
7. The result is returned to the frontend.
8. The result is displayed and saved in the browser history.

### URL Analysis Workflow

1. The user enters a URL separately into the URL checker.
2. The backend examines the URL structure.
3. Structural indicators are evaluated.
4. The application displays the URL analysis result and risk assessment.

---

## 🏗️ System Architecture

| Component | Technology | Purpose |
|---|---|---|
| Frontend | React + Vite | User interface and interaction |
| Backend | FastAPI | API and backend logic |
| Programming Language | Python | Backend and ML implementation |
| Machine Learning | Scikit-learn | Model training and classification |
| Text Processing | TF-IDF | Feature extraction from text |
| Data Processing | Pandas | Dataset processing |
| NLP | NLTK | Text preprocessing |
| Model Storage | Joblib | Saving and loading trained model |
| Browser Storage | LocalStorage | Analysis history |
| Containerization | Docker | Application containers |
| Container Management | Docker Compose | Running frontend and backend |
| CI | GitHub Actions | Automated Docker build verification |

---

## 🧠 Machine Learning

CloudMail AI uses a supervised Machine Learning classification approach for message detection.

### Dataset

- **Dataset:** SMS Spam Collection Dataset
- **Total records after duplicate removal:** 5,169
- **Ham messages:** 4,516
- **Spam messages:** 653

### Model Training Pipeline

- Dataset loading
- Duplicate removal and data cleaning
- Text preprocessing
- Train-test split
- TF-IDF feature extraction
- Model training
- Model evaluation
- Saving model and vectorizer using Joblib

### Model Performance

| Metric | Value |
|---|---|
| Test Accuracy | Approximately 97% |
| Feature Extraction | TF-IDF |
| Classification Type | Supervised Learning |
| Prediction Classes | Spam / Ham |

---

## 📊 Application Modules

### 1. Message Detection
Analyzes the entered message and predicts whether it is spam or legitimate.

### 2. URL Checker
Examines URL structural characteristics and displays a risk assessment.

### 3. Analysis History
Displays previously analyzed messages and their prediction results.

### 4. History Filters
Allows filtering of analysis records by Spam, Ham or All.

### 5. History Management
Provides the ability to delete individual history records or clear the entire history.

---

## 🛠️ Technologies Used

### Frontend
- React.js
- Vite
- CSS

### Backend
- Python
- FastAPI
- Pandas
- NLTK

### Machine Learning
- Scikit-learn
- TF-IDF
- Joblib

### DevOps
- Docker
- Docker Compose
- Git
- GitHub
- GitHub Actions

---

## 🚀 Getting Started

### Prerequisites

- Python
- Node.js and npm
- Git
- Docker Desktop (optional)

### Clone the Repository

```bash
git clone https://github.com/priyankapramanikd/CloudMail-AI.git
```

### Navigate to the Project

```bash
cd CloudMail-AI
```

---

## 💻 Run Without Docker

Docker is optional. CloudMail AI can also be run manually by starting the backend and frontend separately on your local machine.

### Step 1: Start the Backend

Open a terminal and navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
venv\Scripts\activate
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

The backend will run at:

- Backend: http://localhost:8000
- API Documentation: http://localhost:8000/docs

### Step 2: Start the Frontend

Open a separate terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install the frontend dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

The frontend will run at:

- Frontend: http://localhost:5173

Open the frontend URL in your browser to use CloudMail AI.

> Keep both the backend and frontend terminals running while using the application.

---

## 🐳 Run with Docker

CloudMail AI supports containerization using Docker and Docker Compose.

Docker helps package application components into containers, while Docker Compose simplifies running multiple application services together.

### Prerequisites

- Install Docker Desktop.
- Start Docker Desktop and wait until the Docker Engine is running.

### Build and Start

From the project root directory, run:

```bash
docker compose up --build
```

This command builds the Docker images and starts the frontend and backend containers.

### Access the Application

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs

### Stop the Application

```bash
docker compose down
```

---

## ⚙️ Continuous Integration (GitHub Actions)

CloudMail AI uses GitHub Actions for Continuous Integration (CI).

The CI workflow automatically runs when code is pushed to the `main` branch or when a pull request is created targeting the `main` branch.

### CI Workflow

- Checks out the repository code.
- Runs on a GitHub-hosted Ubuntu environment.
- Builds the Docker images using Docker Compose.
- Verifies whether the Docker build process completes successfully.

### Workflow File

The CI configuration is located at:

`.github/workflows/docker-build.yml`

### CI Build Command

```bash
docker compose build
```

GitHub Actions automates the Docker build verification process and helps identify build-related issues.

> This project implements Continuous Integration (CI) for Docker build verification. Automated cloud deployment is not currently implemented.

---

## ⚠️ Limitations

- The model may incorrectly classify certain messages.
- The dataset may not cover all types of spam messages.
- URL analysis is based on structural indicators only.
- URLs are not checked against live threat intelligence databases.
- Predictions should not be considered a complete security guarantee.

---

## 🔮 Future Scope

- Use larger and more diverse datasets.
- Improve model performance.
- Add advanced URL detection techniques.
- Integrate real-time threat intelligence sources.
- Expand automated CI testing.
- Deploy the application on cloud platforms.
- Improve analysis reports and visualization.

---

## 🎯 Project Objectives

- Apply Machine Learning to message classification.
- Understand text preprocessing and TF-IDF.
- Develop a frontend-backend application.
- Integrate APIs using FastAPI.
- Explore URL security analysis.
- Implement Docker-based deployment.
- Implement automated Docker build verification using GitHub Actions.

---

## 👩‍💻 Author

**Priyanka Pramanik**

MCA | Python | Machine Learning | React | FastAPI | Docker | DevOps

---

<p align="center">
  <strong>CloudMail AI – Smarter Message Analysis for a Safer Digital Experience.</strong>
</p>
