# AI-Based Smart Complaint Management System

A Node.js, Express, MongoDB, and vanilla JavaScript complaint management app. Users can register, file complaints, track their own complaint statuses, and receive AI-assisted complaint analysis. Admins can view all complaints and update statuses from the dashboard.

## Features

- **User Authentication**: Register and login with JWT-based sessions.
- **Admin Login**: Dedicated admin form using username/password credentials.
- **Complaint Registration**: Users can submit complaint title, description, category, location, name, and email.
- **Role-Based Complaint Access**:
  - Users see only their own complaints.
  - Admins see all complaints.
- **Admin Status Management**: Admins can update complaint status from the table action column or detail modal.
- **Dashboard Summary Strip**: At-a-glance counts for total, pending, in-progress, and resolved complaints.
- **AI-Powered Analysis**:
  - Priority detection: Low, Medium, High, Critical
  - Department recommendation
  - Complaint summary
  - Automated response text
- **Filtering & Search**: Filter by category/status and search by location.
- **Glassmorphism UI**: Beige glass design with animated background and responsive layout.
- **MongoDB Storage**: Persistent users, complaints, statuses, and AI analysis.

## Tech Stack

- **Frontend**: HTML, CSS, vanilla JavaScript
- **Backend**: Node.js + Express.js
- **Database**: MongoDB Atlas or local MongoDB
- **AI**: Google Gemini API
- **Authentication**: JWT + bcryptjs
- **Deployment**: Render-compatible Node service

## Local Setup

### Prerequisites

- Node.js >= 18
- MongoDB connection string
- Google Gemini API key
- JWT secret

### Install

```bash
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```env
PORT=10000
MONGODB_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-1.5-flash-latest
CORS_ORIGIN=*
JWT_SECRET=your_secure_jwt_secret
```

Do not commit real secrets. If any keys are shared publicly, rotate them before deploying.

### Run

```bash
npm start
```

Open:

```text
http://localhost:10000
```

For development with watch mode:

```bash
npm run dev
```

## Login Flows

### User

Use the **Register** tab to create a user, then login with email and password.

Users can:

- File new complaints
- View their own complaints
- See updated statuses after an admin changes them

### Admin

Use the **Administrator access** form on the login page.

Default local credentials:

```text
username: admin
password: admin123
```

Admins can:

- View all complaints
- Update complaint status from the Action column
- Update complaint status from the complaint detail modal

For production, replace the hardcoded local admin behavior with environment-backed credentials or a real seeded admin user in MongoDB.

## API Endpoints

### Authentication

- `POST /api/auth/register` - Create a user account
- `POST /api/auth/login` - Login user or admin
- `GET /api/auth/me` - Get the authenticated user
- `POST /api/auth/logout` - Logout

### Complaints

- `POST /api/complaints` - Create a complaint
- `GET /api/complaints` - List complaints
  - Admin: all complaints
  - User: own complaints only
  - Optional filters: `category`, `status`, `location`
- `GET /api/complaints/:id` - Get one complaint if authorized
- `PUT /api/complaints/:id` - Update complaint status, admin only
- `GET /api/complaints/search?location=<location>` - Search complaints by location, scoped by role
- `DELETE /api/complaints/:id` - Delete complaint, admin only

### AI Analysis

- `POST /api/ai/analyze` - Analyze complaint text for priority, department, summary, and response

## Deployment Notes

### Render

1. Push the project to GitHub.
2. Create a Render Web Service.
3. Set build command:

```bash
npm install
```

4. Set start command:

```bash
npm start
```

5. Add environment variables in Render:

- `MONGODB_URI`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `JWT_SECRET`
- `CORS_ORIGIN`

If the frontend and backend are served from the same Express app, `public/config.js` can keep same-origin API calls. If the frontend is deployed separately, configure the frontend API base URL to point to the deployed backend.

### Vercel

Vercel runs Node apps as serverless functions, so this project includes:

- `api/index.js` - exports the Express app for Vercel
- `vercel.json` - routes all requests through the Express app

Set the same environment variables in the Vercel project dashboard:

- `MONGODB_URI`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `JWT_SECRET`
- `CORS_ORIGIN`

Use the default Vercel install/build settings. The frontend is served from `public/` by the Express app, and API calls use same-origin URLs through `public/config.js`.

If MongoDB works on Render but fails on Vercel, check MongoDB Atlas Network Access. Vercel uses dynamic outbound IPs, so Atlas must allow the Vercel connection source, often by allowing `0.0.0.0/0` for testing or using a production-safe networking approach.

## Security Notes

- Passwords are hashed with bcryptjs.
- JWT tokens expire after 7 days.
- Protected routes require bearer tokens.
- Users are scoped to their own complaints.
- Admin-only routes protect status updates and deletion.
- Rotate exposed database/API/JWT secrets immediately.
- Do not use `admin/admin123` as-is for a public production deployment.

## Folder Structure

```text
src/
  config/
    db.js
  models/
    User.js
    Complaint.js
  services/
    aiAnalysis.js
  app.js
  server.js
public/
  index.html
  styles.css
  app.js
  config.js
api/
  index.js
package.json
render.yaml
vercel.json
```

## Verification

Useful local checks:

```bash
node --check src/app.js
node --check public/app.js
npm run build
```

The build script currently skips frontend bundling because the frontend is served as static files by Express.
