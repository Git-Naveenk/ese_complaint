const path = require('node:path');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const { User } = require('./models/User');
const { Complaint } = require('./models/Complaint');
const { connectDatabase } = require('./config/db');
const { analyzeComplaint } = require('./services/aiAnalysis');

const app = express();
app.disable('x-powered-by');

const corsOrigin = process.env.CORS_ORIGIN || '*';
const jwtSecret = process.env.JWT_SECRET;

// Utility Functions

function createToken(user) {
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not set');
  }

  const subject = user._id?.toString?.() || user.id || user.sub;

  return jwt.sign(
    {
      sub: subject,
      email: user.email,
      name: user.name,
      role: user.role || 'user',
    },
    jwtSecret,
    { expiresIn: '7d' }
  );
}

function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: 'Unauthorized - Token required' });
    }

    if (!jwtSecret) {
      return res.status(500).json({ message: 'JWT_SECRET is not set' });
    }

    req.user = jwt.verify(token, jwtSecret);
    return next();
  } catch (error) {
    if (error) {
      return res.status(401).json({ message: 'Unauthorized - Invalid token' });
    }

    return res.status(401).json({ message: 'Unauthorized - Invalid token' });
  }
}

function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
}

function isAdmin(user) {
  return user?.role === 'admin';
}

function isOwnedByUser(complaint, user) {
  if (isAdmin(user)) {
    return true;
  }

  return complaint?.userId?.toString() === user.sub || complaint?.email === user.email;
}

function applyComplaintAccessFilter(filter, user) {
  if (isAdmin(user)) {
    return filter;
  }

  return {
    ...filter,
    $or: [{ userId: user.sub }, { email: user.email }],
  };
}

// Middleware

app.use(cors({ origin: corsOrigin === '*' ? true : corsOrigin }));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Health Check

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', message: 'Server is running' });
});

// ===== AUTHENTICATION ROUTES =====

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'name, email, and password are required' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    await connectDatabase();

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(String(password), 12);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'user',
    });

    const token = createToken(user);

    return res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      message: 'Registration successful',
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { email, password, username } = req.body || {};
    const identifier = String(username || email || '').trim().toLowerCase();

    if (!identifier || !password) {
      return res.status(400).json({ message: 'email/username and password are required' });
    }

    let user = null;

    if (identifier === 'admin') {
      if (password !== 'admin123') {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      user = {
        id: 'local-admin',
        name: 'admin',
        email: 'admin@local.app',
        role: 'admin',
      };
    } else {
      await connectDatabase();
      user = await User.findOne({ email: identifier });
    }

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const passwordMatches = identifier === 'admin' || (await bcrypt.compare(String(password), user.passwordHash));

    if (!passwordMatches) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = createToken(user);
    const userId = user._id?.toString?.() || user.id || user.sub;

    return res.status(200).json({
      token,
      user: {
        id: userId,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      message: 'Login successful',
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/auth/me', requireAuth, async (req, res, next) => {
  try {
    if (isAdmin(req.user) && req.user.sub === 'local-admin') {
      return res.status(200).json({
        user: {
          id: 'local-admin',
          name: 'admin',
          email: 'admin@local.app',
          role: 'admin',
        },
      });
    }

    await connectDatabase();

    const user = await User.findById(req.user.sub).lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/logout', (_req, res) => {
  return res.status(200).json({ message: 'Logged out successfully' });
});

// ===== COMPLAINT ROUTES =====

// Add Complaint
app.post('/api/complaints', requireAuth, async (req, res, next) => {
  try {
    const { name, email, title, description, category, location } = req.body || {};

    // Validation
    if (!name || !email || !title || !description || !category || !location) {
      return res.status(400).json({
        message: 'All fields are required: name, email, title, description, category, location',
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    await connectDatabase();

    // Create complaint
    const complaint = await Complaint.create({
      name: req.user.name || String(name).trim(),
      email: req.user.email || String(email).trim().toLowerCase(),
      userId: req.user.sub,
      title: String(title).trim(),
      description: String(description).trim(),
      category: String(category).trim(),
      location: String(location).trim(),
      status: 'Pending',
    });

    // Perform AI analysis asynchronously (don't wait)
    analyzeComplaint(complaint)
      .then(async (analysis) => {
        complaint.aiAnalysis = analysis;
        await complaint.save();
      })
      .catch((err) => console.error('AI analysis failed:', err));

    return res.status(201).json({
      id: complaint._id,
      message: 'Complaint registered successfully',
      complaint,
    });
  } catch (error) {
    next(error);
  }
});

// Get All Complaints
app.get('/api/complaints', requireAuth, async (req, res, next) => {
  try {
    const { category, location, status } = req.query;

    await connectDatabase();

    let filter = {};
    if (category) filter.category = category;
    if (location) filter.location = new RegExp(location, 'i');
    if (status) filter.status = status;
    filter = applyComplaintAccessFilter(filter, req.user);

    const complaints = await Complaint.find(filter).sort({ createdAt: -1 }).lean();

    return res.status(200).json({
      total: complaints.length,
      complaints,
    });
  } catch (error) {
    next(error);
  }
});

// Search Complaint by Location (must come BEFORE /:id route)
app.get('/api/complaints/search', requireAuth, async (req, res, next) => {
  try {
    const { location } = req.query;

    if (!location) {
      return res.status(400).json({ message: 'Location parameter is required' });
    }

    await connectDatabase();

    const filter = applyComplaintAccessFilter({ location: new RegExp(location, 'i') }, req.user);

    const complaints = await Complaint.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      location,
      total: complaints.length,
      complaints,
    });
  } catch (error) {
    next(error);
  }
});

// Get Single Complaint
app.get('/api/complaints/:id', requireAuth, async (req, res, next) => {
  try {
    await connectDatabase();

    const complaint = await Complaint.findById(req.params.id).lean();

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    if (!isOwnedByUser(complaint, req.user)) {
      return res.status(403).json({ message: 'You can only view your own complaints' });
    }

    return res.status(200).json(complaint);
  } catch (error) {
    next(error);
  }
});

// Update Complaint Status
app.put('/api/complaints/:id', requireAuth, async (req, res, next) => {
  try {
    const { status } = req.body || {};

    if (!status) {
      return res.status(400).json({ message: 'Status is required' });
    }

    const validStatuses = ['Pending', 'Under Review', 'In Progress', 'Resolved', 'Closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    await connectDatabase();

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    if (!isAdmin(req.user)) {
      return res.status(403).json({ message: 'Only admin can update complaint status' });
    }

    complaint.status = status;
    complaint.updatedAt = new Date();
    await complaint.save();

    return res.status(200).json({
      message: 'Complaint status updated successfully',
      status: complaint.status,
      complaint,
    });
  } catch (error) {
    next(error);
  }
});

// Delete Complaint (Admin only)
app.delete('/api/complaints/:id', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admin can delete complaints' });
    }

    await connectDatabase();

    const complaint = await Complaint.findByIdAndDelete(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    return res.status(200).json({
      message: 'Complaint deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

// ===== AI ANALYSIS ROUTE =====

app.post('/api/ai/analyze', async (req, res, next) => {
  try {
    const { title, description, category, location } = req.body || {};

    if (!title || !description || !category) {
      return res.status(400).json({ message: 'title, description, and category are required' });
    }

    const complaint = {
      title,
      description,
      category,
      location: location || 'Unknown',
    };

    const analysis = await analyzeComplaint(complaint);

    return res.status(200).json({
      message: 'AI analysis completed',
      analysis,
    });
  } catch (error) {
    next(error);
  }
});

// Error Handling Middleware

app.use((error, _req, res, _next) => {
  console.error('Error:', error);

  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({ message: 'Validation error', details: messages });
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern)[0];
    return res.status(409).json({ message: `${field} already exists` });
  }

  return res.status(500).json({
    message: error.message || 'Internal server error',
  });
});

// 404 Handler
app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

module.exports = app;
