import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema(
  {
    officerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    inventoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Inventory',
    },
    // Mandatory fields
    productName:      { type: String, required: true, trim: true },
    originalQuantity: { type: Number, required: true, min: 0 },
    lossQuantity:     { type: Number, required: true, min: 1 },
    reasonForLoss:    { type: String, required: true, trim: true },
    problemStatement: { type: String, required: true, trim: true },

    // Date and time of incident
    incidentDate: { type: Date, required: true },
    incidentTime: { type: String, required: true }, // HH:MM

    // Proof files (base64)
    proofFiles: [{
      filename: { type: String },
      mimetype: { type: String },
      data:     { type: String }, // base64
      size:     { type: Number },
      fileType: { type: String, enum: ['image', 'video'] },
    }],

    // Admin review
    status: {
      type: String,
      enum: ['Pending', 'Under Analysis', 'Approved', 'Rejected'],
      default: 'Pending',
    },
    adminNote:  { type: String, trim: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },

    month: { type: Number },
    year:  { type: Number },
  },
  { timestamps: true }
);

export default mongoose.model('Complaint', complaintSchema);
