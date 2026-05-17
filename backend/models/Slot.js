import mongoose from 'mongoose';

const slotSchema = new mongoose.Schema(
  {
    userId:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    inventoryItems: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Inventory' }],
    inventoryId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Inventory' },
    slotNumber:     { type: Number, enum: [1, 2, 3], required: true },
    pickupStart:    { type: Date, required: true },
    pickupDeadline: { type: Date, required: true },
    totalAmount:    { type: Number, default: 0 }, // total price of order
    status: {
      type: String,
      enum: ['Pending', 'Ready', 'Picked Up', 'Cancelled'],
      default: 'Pending',
    },
    month:      { type: Number, required: true, min: 1, max: 12 },
    year:       { type: Number, required: true },
    bookedAt:   { type: Date, default: Date.now },
    pickedUpAt: { type: Date, default: null },
    notes:      { type: String, trim: true },
  },
  { timestamps: true }
);

slotSchema.index({ userId: 1, month: 1, year: 1 }, { unique: true });
slotSchema.index({ status: 1, pickupDeadline: 1 });

export default mongoose.model('Slot', slotSchema);
