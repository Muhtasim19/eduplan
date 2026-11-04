const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Allows front end to talk to back end
app.use(express.json()); // Allows server to read JSON data sent by front end

// Test Route
app.get('/api/test', (req, res) => {
    res.json({ message: "Hello! Back-end server is running successfully!" });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// (Future MongoDB Connection Setup)
// const mongoose = require('mongoose');
// mongoose.connect(process.env.MONGO_URI).then(() => console.log("MongoDB Connected"));
