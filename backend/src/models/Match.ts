import mongoose, { Document, Schema } from 'mongoose';

export interface IMatch extends Document {
  teamA: mongoose.Types.ObjectId;
  teamB: mongoose.Types.ObjectId;
  playingXIA: mongoose.Types.ObjectId[];
  playingXIB: mongoose.Types.ObjectId[];
  format: string; // T10, T20, etc.
  overs: number;
  tossWinner?: mongoose.Types.ObjectId;
  tossDecision?: 'bat' | 'bowl';
  status: 'scheduled' | 'live' | 'completed';
  scorer: mongoose.Types.ObjectId;
  scorecard: any; 
  scheduledDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MatchSchema: Schema = new Schema(
  {
    teamA: { type: Schema.Types.ObjectId, ref: 'Team', required: true },
    teamB: { type: Schema.Types.ObjectId, ref: 'Team', required: true },
    playingXIA: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    playingXIB: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    format: { type: String, default: 'Custom' },
    overs: { type: Number, required: true },
    tossWinner: { type: Schema.Types.ObjectId, ref: 'Team' },
    tossDecision: { type: String, enum: ['bat', 'bowl'] },
    status: { type: String, enum: ['scheduled', 'live', 'completed'], default: 'scheduled' },
    scorer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    scorecard: { type: Schema.Types.Mixed, default: {} },
    scheduledDate: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model<IMatch>('Match', MatchSchema);
