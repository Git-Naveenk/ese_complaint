# Quick Start Guide - Complaint Management System

## 🚀 Getting Started

### Prerequisites
- Node.js >= 18
- MongoDB Atlas account
- Google Gemini API key
- npm (comes with Node.js)

### Environment Setup

1. Open `.env` file and verify these are set:
```env
PORT=10000
MONGODB_URI=mongodb+srv://sk:YHTU3aSHK0XBKU4e@backend.vjgyz21.mongodb.net/complaint_management
GEMINI_API_KEY=AIzaSyCfEqphrHdsP4ywEe_nCMWQCjTKGqZhZs0
GEMINI_MODEL=gemini-1.5-flash
CORS_ORIGIN=*
JWT_SECRET=d688a5cc0b53846b7b73fab61ed8358e177ecbf54d92f4defc60754d50651ad6
```

### Starting the Server

```bash
# Navigate to project directory
cd d:\ese

# Install dependencies (if not already done)
npm install

# Start the server
npm start

# Server will run on http://localhost:10000
```

### Development Mode (with auto-reload)
```bash
npm run dev
```

---

## 🧪 Testing the System

### Run All Tests
```bash
powershell -ExecutionPolicy Bypass -File test-frontend.ps1
```

### Manual API Testing (PowerShell)

1. **Register User**
```powershell
$body = @{
    name = "Test User"
    email = "test@example.com"
    password = "password123"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:10000/api/auth/register" `
    -Method Post -Body $body -ContentType "application/json"

$token = $response.token
```

2. **Login**
```powershell
$body = @{
    email = "test@example.com"
    password = "password123"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:10000/api/auth/login" `
    -Method Post -Body $body -ContentType "application/json"
```

3. **File Complaint**
```powershell
$headers = @{ Authorization = "Bearer $token" }

$body = @{
    name = "John Doe"
    email = "john@example.com"
    title = "Water Supply Issue"
    description = "No water for 3 days"
    category = "Water Supply"
    location = "Downtown"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:10000/api/complaints" `
    -Method Post -Headers $headers -Body $body -ContentType "application/json"
```

4. **Get All Complaints**
```powershell
$response = Invoke-RestMethod -Uri "http://localhost:10000/api/complaints" `
    -Method Get -Headers $headers
```

---

## 🌐 Using the Web Interface

1. Open browser and go to: **http://localhost:10000**

2. **Register/Login**
   - Click "Register" tab to create new account
   - Or click "Login" tab to sign in

3. **File Complaint**
   - Click "File Complaint" button
   - Fill in all required fields
   - Select category from dropdown
   - Click "Submit Complaint"
   - AI analysis results will display below

4. **View Complaints**
   - Click "View Complaints" button
   - Use filters to find complaints
   - Click "View" button to see details
   - Update status using the modal form

---

## 📊 API Endpoints Reference

### Authentication
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Sign in
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Sign out

### Complaints
- `POST /api/complaints` - File new complaint
- `GET /api/complaints` - List complaints (with optional filters)
  - Query params: `?category=X&status=Y&location=Z`
- `GET /api/complaints/search?location=X` - Search by location
- `GET /api/complaints/:id` - Get specific complaint
- `PUT /api/complaints/:id` - Update complaint status

### AI
- `POST /api/ai/analyze` - Analyze complaint text

---

## 🎯 Test Account

Ready to use:
- **Email**: completeflow@test.com
- **Password**: testpass123

Or create your own account by registering.

---

## 🔍 Troubleshooting

### Backend won't start
- Check if port 10000 is already in use
- Verify `.env` file has all required variables
- Check MongoDB connection string
- Run `npm install` to ensure dependencies are installed

### MongoDB connection fails
- Verify MONGODB_URI in .env
- Check if MongoDB Atlas account is active
- Verify IP whitelist in MongoDB Atlas

### Gemini API not working
- Verify GEMINI_API_KEY in .env
- Check if API key is valid
- Ensure API is enabled in Google Cloud

### Frontend not loading
- Clear browser cache (Ctrl+Shift+Delete)
- Check if server is running on port 10000
- Verify no firewall is blocking port 10000

### Complaints not showing
- Ensure you're logged in
- Check Network tab in browser DevTools for API errors
- Verify backend is running and connected to MongoDB

---

## 📁 Important Files

- `src/app.js` - Express server with all routes
- `public/index.html` - Frontend interface
- `public/app.js` - Frontend logic
- `public/styles.css` - Frontend styling
- `.env` - Configuration file (do not commit)
- `package.json` - Dependencies
- `render.yaml` - Deployment configuration

---

## 🚀 Deployment to Render

1. Push code to GitHub repository
2. Log in to Render.com
3. Create new Web Service
4. Connect your GitHub repository
5. Set environment variables:
   - MONGODB_URI
   - GEMINI_API_KEY
   - JWT_SECRET
   - GEMINI_MODEL
   - CORS_ORIGIN
6. Deploy
7. Access at your Render URL

---

## 📞 Support

For issues or questions:
1. Check PROJECT_STATUS.md for detailed information
2. Review API documentation in README.md
3. Check browser console for error messages (F12)
4. Check terminal for backend error logs

---

**Status**: ✅ Production Ready
**Last Updated**: 2026-05-19
