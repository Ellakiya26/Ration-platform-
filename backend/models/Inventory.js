import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema(
  {
    itemName:          { type: String, required: true, trim: true },
    totalQuantity:     { type: Number, required: true, min: 0 },
    allocatedQuantity: { type: Number, default: 0, min: 0 },
    month:             { type: Number, required: true, min: 1, max: 12 },
    year:              { type: Number, required: true },
    unit:              { type: String, default: 'kg', trim: true },
    description:       { type: String, trim: true },
    pricePerUnit:      { type: Number, default: 0, min: 0 }, // price in rupees
  },
  { timestamps: true }
);

inventorySchema.virtual('availableQuantity').get(function () {
  return this.totalQuantity - this.allocatedQuantity;
});

inventorySchema.set('toJSON',   { virtuals: true });
inventorySchema.set('toObject', { virtuals: true });

inventorySchema.index({ itemName: 1, month: 1, year: 1 }, { unique: true });

export default mongoose.model('Inventory', inventorySchema);
