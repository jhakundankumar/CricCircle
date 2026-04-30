import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  name: string;
  mobile: string;
  otp?: string;
  avatar?: string;
  isTemp: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    mobile: { type: String, required: false, unique: true, sparse: true },
    otp: { type: String },
    avatar: { type: String },
    isTemp: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model<IUser>('User', UserSchema);
