import mongoose from 'mongoose';

const stepSchema = new mongoose.Schema({
  step: { type: String, required: true },
  status: { type: String, required: true },
  message: { type: String, required: true },
  at: { type: Date, default: Date.now }
}, { _id: false });

const schema = new mongoose.Schema({
  poNumber: { type: String, required: true },
  steps: { type: [stepSchema], default: [] }
}, { timestamps: true });

export const MatchAudit = mongoose.model('MatchAudit', schema);
