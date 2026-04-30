import mongoose, { Document, Schema } from 'mongoose';

export interface ITeam extends Document {
  name: string;
  logo?: string;
  createdBy: mongoose.Types.ObjectId;
  players: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const TeamSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    logo: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    players: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export default mongoose.model<ITeam>('Team', TeamSchema);
