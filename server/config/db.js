const mongoose = require('mongoose');
// this code is for database connection
const connectDB = async () => {
  try {
    const connUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/poly1305_secure_share';
    console.log(`Connecting to MongoDB at: ${connUri}...`);
    
    const conn = await mongoose.connect(connUri, {
      serverSelectionTimeoutMS: 5000 // Timeout after 5s
    });
    
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    console.warn('⚠️ WARNING: MongoDB is not running. Please start MongoDB to ensure the application works correctly.');
    // Do not crash the server immediately, but exit if required or log warning.
  }
};

module.exports = connectDB;
