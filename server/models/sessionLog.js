const mongoose = require('mongoose');

const sessionLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true
    },
    loginTime: {
      type: Date,
      required: [true, 'Login time is required']
    },
    logoutTime: {
      type: Date
    },
    duration: {
      type: Number, // in seconds
      default: 0
    },
    ipAddress: {
      type: String
    },
    userAgent: {
      type: String
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('SessionLog', sessionLogSchema);
