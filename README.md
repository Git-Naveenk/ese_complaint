# AI-Based Smart Complaint Management System

A MERN Stack application that allows users to register and track complaints online. The system uses Gemini AI APIs to classify complaint priority, recommend departments, and generate automated responses.

## Features

- **User Authentication**: Secure signup and login with JWT tokens
- **Complaint Registration**: Submit complaints with details like name, email, title, description, category, and location
- **Complaint Tracking**: View all complaints with real-time status updates
- **AI-Powered Analysis**: 
  - Automatic priority detection (Low, Medium, High, Critical)
  - Department recommendation based on complaint category
  - Complaint summary generation
  - Automated response messages
- **Filtering & Search**: Filter complaints by category, status, or search by location
- **Status Management**: Update complaint status through the system
- **MongoDB Storage**: Persistent storage of all complaints and user data

## Tech Stack

- **Frontend**: Vanilla JavaScript with responsive HTML/CSS
- **Backend**: Node.js + Express.js
- **Database**: MongoDB (Atlas or Local)
- **AI**: Google Gemini API
- **Authentication**: JWT + bcryptjs
- **Deployment**: Render

## Installation & Setup

### Prerequisites

- Node.js >= 18
- MongoDB Atlas account or local MongoDB
- Google Gemini API key
- A JWT secret string

### Local Development

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file in the root directory:
   ```env
   PORT=10000
   MONGODB_URI=your_mongodb_connection_string
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-1.5-flash
   CORS_ORIGIN=*
   JWT_SECRET=your_secret_key
   ```

3. Start the server:
   ```bash
   npm start
   ```

4. Access the application at `http://localhost:10000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create a new user account
- `POST /api/auth/login` - Sign in to an existing account
- `GET /api/auth/me` - Get current authenticated user
- `POST /api/auth/logout` - Logout user

### Complaints
- `POST /api/complaints` - Add a new complaint
- `GET /api/complaints` - Get all complaints (with optional filters)
- `GET /api/complaints/:id` - Get a specific complaint
- `PUT /api/complaints/:id` - Update complaint status
- `GET /api/complaints/search?location=<location>` - Search by location
- `DELETE /api/complaints/:id` - Delete complaint (admin only)

### AI Analysis
- `POST /api/ai/analyze` - Analyze a complaint for priority, department, and response

## Deployment on Render

1. Push your code to GitHub
2. Create a new Web Service on Render
3. Connect your GitHub repository
4. Set environment variables on Render:
   - `MONGODB_URI` - Your MongoDB Atlas connection string
   - `GEMINI_API_KEY` - Your Gemini API key
   - `JWT_SECRET` - A secure random string
   - `GEMINI_MODEL` - `gemini-1.5-flash`
   - `CORS_ORIGIN` - Your frontend URL or `*`

5. Set build command: `npm install`
6. Set start command: `npm start`
7. Deploy and access via the provided Render URL

## Folder Structure

```
/src
  /config
    - db.js (MongoDB connection)
  /models
    - User.js (User schema)
    - Complaint.js (Complaint schema)
  /services
    - aiAnalysis.js (Gemini AI integration)
  - app.js (Express app with all routes)
  - server.js (Entry point)
/public
  - index.html (Frontend UI)
  - styles.css (Styling)
  - app.js (Frontend logic)
.env (Environment variables)
package.json (Dependencies)
render.yaml (Render deployment config)
```

## Test Cases

### Complaint Registration
- **Valid complaint**: Should be stored successfully in MongoDB
- **Missing fields**: Should return validation error
- **Invalid email**: Should return error message

### Complaint Tracking
- **Filter by category**: Should display matching complaints
- **Search by location**: Should return location-based results
- **Update status**: Should reflect updated status immediately

### AI Analysis
- Water Supply complaints → Suggests Water Department with High priority
- Electricity issues → Suggests Electricity Board with High priority
- Garbage complaints → Suggests Sanitation Department
- Long descriptions → AI generates concise summary

## Security

- Passwords are hashed using bcryptjs (12 rounds)
- JWT tokens expire after 7 days
- Protected routes require valid authentication
- Input validation on all endpoints
- CORS configured for security
- Admin-only routes for sensitive operations

## Notes

- AI analysis runs asynchronously and may take a few seconds
- Complaints are indexed by location, category, and status for faster queries
- All timestamps are stored in UTC
- Frontend is served as static files from the Express backend

## Support

For issues or questions, please refer to the project documentation or contact the development team.

