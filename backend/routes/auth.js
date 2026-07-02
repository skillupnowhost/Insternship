import express from 'express';
import { supabase, getSupabaseClient } from '../utils/supabase.js';

import { sendNotification } from '../services/notificationService.js';

const router = express.Router();

// Register User
router.post('/register', async (req, res) => {
  const { email, password } = req.body;
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });
    if (error) throw error;

    if (data?.user) {
      // Trigger registration success notification (system type, which sends email)
      await sendNotification(supabase, data.user.id, {
        type: 'system',
        title: 'Welcome to Emerald Wealth',
        message: 'Your registration was successful. Welcome aboard your elite savings journey!',
        emailRecipient: email
      });
    }

    res.status(200).json({ message: 'Registration successful! Please check your email for verification.', data });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Login User
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    
    // Set cookie with access token for session management
    res.cookie('access_token', data.session.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 3600000 * 24 // 24 hours
    });



    res.status(200).json({ message: 'Login successful!', data });
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
});

// Logout
router.post('/logout', async (req, res) => {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    res.clearCookie('access_token');
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Forgot Password
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'http://localhost:5173/reset-password',
    });
    if (error) throw error;
    res.status(200).json({ message: 'Password reset email sent!' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// OTP Verification (Email OTP)
router.post('/verify-otp', async (req, res) => {
  const { email, token, type = 'email' } = req.body;
  try {
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type });
    if (error) throw error;
    res.status(200).json({ message: 'OTP verified successfully!', data });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// 2FA Setup - Enroll factor
router.post('/setup-2fa', async (req, res) => {
  const token = req.cookies.access_token || req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
    });
    if (error) throw error;
    res.status(200).json({ data });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// 2FA Verify Challenge
router.post('/verify-2fa', async (req, res) => {
  const { factorId, challengeId, code } = req.body;
  try {
    const { data, error } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code,
    });
    if (error) throw error;
    res.status(200).json({ message: '2FA verification successful!', data });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
