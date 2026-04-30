import { Request, Response } from 'express';
import User from '../models/User';
import { generateToken } from '../utils/jwt';

// @desc    Send OTP (Mock)
// @route   POST /api/auth/send-otp
// @access  Public
export const sendOtp = async (req: Request, res: Response): Promise<void> => {
  const { mobile, name } = req.body;

  if (!mobile) {
    res.status(400).json({ message: 'Mobile number is required' });
    return;
  }

  try {
    let user = await User.findOne({ mobile });

    // If user doesn't exist, create a new one (or mark as temp if needed, but here we assume registration)
    if (!user) {
      if (!name) {
         res.status(400).json({ message: 'Name is required for new users' });
         return;
      }
      user = await User.create({
        name,
        mobile,
        isTemp: false,
      });
    }

    // Generate mock OTP
    const otp = '1234';
    user.otp = otp;
    await user.save();

    // In a real app, send OTP via SMS here
    console.log(`[Mock SMS] Sent OTP ${otp} to ${mobile}`);

    res.status(200).json({ message: 'OTP sent successfully' });
  } catch (error: any) {
    console.error('Error sending OTP:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
export const verifyOtp = async (req: Request, res: Response): Promise<void> => {
  const { mobile, otp } = req.body;

  if (!mobile || !otp) {
    res.status(400).json({ message: 'Mobile and OTP are required' });
    return;
  }

  try {
    const user = await User.findOne({ mobile });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    if (user.otp !== otp) {
      res.status(400).json({ message: 'Invalid OTP' });
      return;
    }

    // Clear OTP after successful verification
    user.otp = undefined;
    await user.save();

    const token = generateToken(user._id.toString());

    res.status(200).json({
      _id: user._id,
      name: user.name,
      mobile: user.mobile,
      avatar: user.avatar,
      token,
    });
  } catch (error: any) {
    console.error('Error verifying OTP:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req: any, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user._id).select('-otp');
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    res.status(200).json(user);
  } catch (error: any) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
