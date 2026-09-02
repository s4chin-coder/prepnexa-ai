# Prepnexa AI

> AI-powered interview preparation platform for practicing technical and HR interviews with personalized questions, real-time feedback, performance analysis, and interview reports.

## 🚀 Overview

**Prepnexa AI** is a full-stack AI-powered interview preparation platform built to help students and job seekers practice realistic technical and HR interviews.

Users can configure an interview based on their target role and experience, upload their resume for personalized questions, answer interview questions using text or voice, receive AI-powered feedback, and review their performance through detailed interview reports.

The platform also includes authentication, interview history, credit-based usage, and Razorpay payment integration.

---

## ✨ Features

* 🤖 AI-powered interview question generation
* 📄 Resume-based personalized interview questions
* 💻 Technical interview mode
* 👔 HR interview mode
* 🎯 Experience-level based questions
* 🎤 Voice-enabled interview interaction
* ⏱️ Timed interview questions
* 🧠 AI-powered answer evaluation
* 📊 Interview scoring and performance analysis
* 📋 Detailed interview reports
* 📚 Interview history
* 💳 Credit-based interview system
* 💰 Razorpay payment integration
* 🔐 Authentication with Firebase
* 🔑 JWT-based backend authentication
* 📁 Resume file upload and processing
* 📱 Responsive user interface
* ✨ Smooth UI animations

---

## 🛠️ Tech Stack

### Frontend

* React
* Vite
* Redux Toolkit
* React Router
* Tailwind CSS
* Axios
* Firebase
* Motion
* Recharts
* jsPDF
* React Icons

### Backend

* Node.js
* Express.js
* MongoDB
* Mongoose
* JWT
* Multer
* Axios
* Razorpay

### AI

* OpenRouter API
* OpenAI GPT-4o-mini

### Deployment

* Render

---

## 🏗️ Architecture

```text
                    ┌─────────────────────┐
                    │      React UI       │
                    │     Vite + Redux    │
                    └──────────┬──────────┘
                               │
                               │ REST API
                               ▼
                    ┌─────────────────────┐
                    │   Express Backend   │
                    │   Node.js + JWT     │
                    └──────┬──────┬───────┘
                           │      │
              ┌────────────┘      └──────────────┐
              ▼                                  ▼
     ┌─────────────────┐                ┌─────────────────┐
     │    MongoDB      │                │   OpenRouter    │
     │    Database     │                │      AI API     │
     └─────────────────┘                └─────────────────┘
              │
              │
              ▼
     ┌─────────────────┐
     │    Razorpay     │
     │    Payments     │
     └─────────────────┘
```

---

## 🔄 Application Workflow

### 1. Authentication

Users sign in through Firebase authentication and access their personalized account.

### 2. Interview Setup

Users select:

* Target role
* Experience level
* Interview mode
* Skills
* Projects
* Resume

### 3. Resume Analysis

The uploaded resume is processed and relevant candidate information is used to personalize the interview.

### 4. AI Question Generation

The backend sends candidate information to the AI service.

The AI generates interview questions based on:

* Role
* Experience
* Skills
* Projects
* Resume
* Interview type

Questions are progressively divided into easy, medium, and hard levels.

### 5. Interview

Users answer generated questions within the assigned time limit.

The platform supports voice-based interaction as well as text responses.

### 6. AI Evaluation

Answers are evaluated and the platform generates feedback and performance metrics such as:

* Score
* Confidence
* Communication
* Correctness

### 7. Interview Report

After completing the interview, users can view their overall performance and detailed feedback.

### 8. Credits & Payments

Users can purchase interview credits through Razorpay and use those credits for interview sessions.

---

## 📂 Project Structure

```text
prepnexa-ai/
│
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── pages/
│       ├── redux/
│       ├── utils/
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── services/
│   └── index.js
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation

### Prerequisites

Make sure you have installed:

* Node.js
* npm
* MongoDB
* Firebase project
* Razorpay account
* OpenRouter API key

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/prepnexa-ai.git

cd prepnexa-ai
```

### 2. Install frontend dependencies

```bash
cd client
npm install
```

### 3. Install backend dependencies

```bash
cd ../server
npm install
```

---

## 🔐 Environment Variables

Create a `.env` file inside both `client` and `server`.

### Client `.env`

```env
VITE_SERVER_URL=your_backend_url

VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id

VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```

### Server `.env`

```env
PORT=5000

MONGODB_URL=your_mongodb_connection_string

FIREBASE_PROJECT_ID=your_firebase_project_id

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_secret

OPENROUTER_API_KEY=your_openrouter_api_key

CLIENT_URL=http://localhost:5173

JWT_SECRET=your_jwt_secret
```

> ⚠️ Never commit `.env` files or API keys to GitHub.

---

## ▶️ Running the Project

### Start Backend

```bash
cd server
npm run dev
```

### Start Frontend

Open another terminal:

```bash
cd client
npm run dev
```

The frontend will normally run on:

```text
http://localhost:5173
```

The backend will normally run on:

```text
http://localhost:5000
```

---

## 💳 Payment System

Prepnexa AI uses Razorpay for credit purchases.

The application currently supports credit-based plans that allow users to purchase credits and use them for interview sessions.

Payment verification is performed on the backend using Razorpay's payment signature verification mechanism.

---

## 🤖 AI Integration

The backend communicates with OpenRouter to generate interview questions and evaluate candidate responses.

The AI prompt considers candidate-specific information such as:

* Target role
* Experience level
* Skills
* Projects
* Resume
* Interview mode

This allows the interview to be more personalized than a static question bank.

---

## 📊 Interview Evaluation

Each interview question can contain evaluation metrics including:

```text
Score
Confidence
Communication
Correctness
Feedback
```

These metrics are stored with the interview data and used to generate the final interview report.

---

## 🔮 Future Improvements

* Admin dashboard
* Company-specific interview preparation
* Multi-language interview support
* Advanced performance analytics
* Subscription plans
* Webcam-based interview simulation
* More AI models
* Improved speech analysis
* Interview difficulty customization
* Leaderboards and benchmarking

---

## 🎯 Use Cases

Prepnexa AI can be used for:

* Placement preparation
* Technical interview practice
* HR interview preparation
* Resume-based interview practice
* Mock interviews
* Communication improvement
* Full-stack portfolio demonstration

---

## 📌 Project Highlights

This project demonstrates practical experience with:

* Full-stack MERN development
* REST API design
* Authentication
* Database modeling
* AI API integration
* Resume/file processing
* Payment gateway integration
* State management
* Protected routes
* Credit-based SaaS architecture
* Interview analytics
* Production-oriented application structure

---

## 👨‍💻 Author

**Sachin Tomar**

B.Tech — Mathematics and Computing

---

## 📄 License

This project is intended primarily for educational and portfolio purposes.
