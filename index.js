// index.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(cors());

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});
mongoose.connection.on('connected', () => {
  console.log('MongoDB connected');
});
mongoose.connection.on('error', (err) => {
  console.log('MongoDB connection error:', err);
});

// User Model (simple version)
const userSchema = new mongoose.Schema({
  firstname: { type: String, required: true },
  lastname:  { type: String, required: true },
  mailid:    { type: String, required: true, unique: true },
  password:  { type: String, required: true },
});

const User = mongoose.model('User', userSchema);

app.get('/api', (req, res) => {
  res.status(200).json({ message: 'API is reachable' });
});

// Register Endpoint
app.post('/api/register', async (req, res) => {
  const { firstname, lastname, mailid, password } = req.body;

  console.log("Reached Register");
  
  if (!firstname || !lastname || !mailid || !password)
    return res.status(400).json({ error: 'All fields are required.' });

  const existing = await User.findOne({ mailid });
  if (existing) return res.status(400).json({ error: 'Email already registered.' });

  const hashed = await bcrypt.hash(password, 10);
  const user = new User({ firstname, lastname, mailid, password: hashed });
  await user.save();

  res.status(201).json({ message: 'User registered successfully.' });
});

// Login Endpoint
app.post('/api/login', async (req, res) => {
  const { mailid, password } = req.body;
  if (!mailid || !password)
    return res.status(400).json({ error: 'Email and password required.' });

  const user = await User.findOne({ mailid });
  if (!user) return res.status(400).json({ error: 'Invalid credentials.' });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(400).json({ error: 'Invalid credentials.' });

  // Issue JWT
  const token = jwt.sign(
    { id: user._id, mailid: user.mailid },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );

  res.json({
    message: 'Login successful',
    token,
    userData: {
      firstname: user.firstname,
      lastname: user.lastname,
      mailid: user.mailid,
    }
  });
});

// // Server Start
// app.listen(PORT, () => {
//   console.log(`Server running on port ${PORT}`);
// });

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});