const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'Water Supply',
        'Electricity',
        'Road',
        'Sanitation',
        'Traffic',
        'Safety',
        'Healthcare',
        'Other',
      ],
      required: [true, 'Category is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Under Review', 'In Progress', 'Resolved', 'Closed'],
      default: 'Pending',
    },
    aiAnalysis: {
      priority: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Critical'],
        default: null,
      },
      department: {
        type: String,
        default: null,
      },
      summary: {
        type: String,
        default: null,
      },
      autoResponse: {
        type: String,
        default: null,
      },
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster searches
complaintSchema.index({ location: 1 });
complaintSchema.index({ category: 1 });
complaintSchema.index({ status: 1 });
complaintSchema.index({ email: 1 });
complaintSchema.index({ userId: 1 });

const Complaint = mongoose.model('Complaint', complaintSchema);

module.exports = { Complaint };
