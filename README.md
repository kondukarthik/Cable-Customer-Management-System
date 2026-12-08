📺 Cable Customer Management System

A lightweight, efficient web application designed to manage local cable TV subscribers, track monthly recharges, monitor pending payment statuses, and visualize business metrics through an interactive analytics dashboard.

✨ Features

👥 Customer Database Management: Easily add, view, update, and remove customer profiles (including Set-Top Box numbers, contact details, addresses, and active subscription plans).

🔄 Recharge Tracking: Log monthly or custom recharge entries for individual customers and maintain a clear history of past transactions.

💰 Pending Payment Status: Automatically flag accounts with overdue balances or pending payments, making follow-ups quick and hassle-free.

📊 Analytics Dashboard: Get a bird's-eye view of your business with real-time statistics:

Total active and inactive customer counts

Monthly recharge counts and revenue summaries

Total pending payment amounts across all subscribers

🛠️ Tech Stack

Frontend: React.js (HTML5, CSS3, JavaScript)

Backend: Python (Flask / FastAPI / Django) with pymongo

Database: MongoDB (MongoDB Atlas Free Tier) — Chosen for its zero-cost hosting, flexible schema, and ideal fit for small-to-medium local subscriber databases.

🚀 Getting Started

Prerequisites

Make sure you have the following installed on your machine:

Node.js (v16 or higher) & npm

Python (v3.8 or higher) & pip

Git

A free MongoDB Atlas account (or a local MongoDB instance)

Installation

Clone the repository:

git clone https://github.com/your-username/cable-customer-management.git
cd cable-customer-management


Backend Setup (Python):
Navigate to the backend folder, create a virtual environment, and install the dependencies:

cd backend
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt


Create a .env file inside the backend/ directory and add your MongoDB connection string:

MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/cable_management?retryWrites=true&w=majority
PORT=5000


Start the Python backend server:

python app.py


(Note: Replace app.py with main.py or manage.py runserver depending on your Python framework).

Frontend Setup (React):
Open a new terminal window, navigate to the frontend folder, and install dependencies:

cd frontend
npm install


Start the React development server:

npm start


Open your browser and navigate to http://localhost:3000 (or http://localhost:5173 if using Vite).