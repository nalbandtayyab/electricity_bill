const mongoose = require('mongoose');

const readingSchema = new mongoose.Schema(
  {
    periodId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Period',
      required: [true, 'Period ID is required'],
      index: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true
    },
    date: {
      type: Date,
      required: [true, 'Date is required']
    },
    dayNumber: {
      type: Number,
      required: [true, 'Day number is required']
    },
    meterReading: {
      type: Number,
      required: [true, 'Meter reading is required'],
      min: [0, 'Meter reading cannot be negative']
    },
    totalUsed: {
      type: Number,
      required: [true, 'Total used is required']
    },
    expectedByDay: {
      type: Number,
      required: [true, 'Expected by day is required']
    },
    difference: {
      type: Number,
      required: [true, 'Difference is required']
    },
    isEstimated: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Compound unique index on periodId and date (stored as midnight UTC)
readingSchema.index({ periodId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Reading', readingSchema);
