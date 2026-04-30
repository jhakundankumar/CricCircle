import mongoose, { Document, Schema } from 'mongoose';

export interface IPlayer extends Document {
  user: mongoose.Types.ObjectId;
  battingStyle?: string;
  bowlingStyle?: string;
  stats: {
    matches: number;
    runs: number;
    wickets: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const PlayerSchema: Schema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    battingStyle: { type: String },
    bowlingStyle: { type: String },
    stats: {
      matches: { type: Number, default: 0 },
      runs: { type: Number, default: 0 },
      wickets: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export default mongoose.model<IPlayer>('Player', PlayerSchema);
