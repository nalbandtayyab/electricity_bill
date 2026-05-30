const mongoose = require('mongoose');

const periodSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true
    },
    label: {
      type: String,
      trim: true
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required']
    },
    totalDays: {
      type: Number,
      required: [true, 'Total days is required'],
      min: [28, 'Total days cannot be less than 28'],
      max: [31, 'Total days cannot be more than 31']
    },
    subsidyKwh: {
      type: Number,
      required: [true, 'Subsidy kWh is required'],
      min: [0.01, 'Subsidy kWh must be greater than 0']
    },
    dailyAvg: {
      type: Number,
      default: 0
    },
    startReading: {
      type: Number,
      required: [true, 'Start reading is required'],
      min: [0, 'Start reading cannot be negative']
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'exceeded', 'at-risk', 'running-high', 'on-track'],
      default: 'active'
    },
    isDeleted: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Pre-save hook to calculate dailyAvg and set default label if not present
periodSchema.pre('save', function (next) {
  if (this.subsidyKwh && this.totalDays) {
    this.dailyAvg = Number((this.subsidyKwh / this.totalDays).toFixed(4));
  }
  
  if (!this.label) {
    const date = new Date(this.startDate);
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    this.label = `${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
  }
  
  next();
});

module.exports = mongoose.model('Period', periodSchema);
