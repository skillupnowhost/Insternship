import nodemailer from 'nodemailer';
import twilio from 'twilio';

// Setup basic validation regexes
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[1-9]\d{6,14}$/;

// Load env variables
const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_PHONE_NUMBER
} = process.env;

// Initialize Nodemailer Transporter if credentials exist
let transporter = null;
if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT || '587'),
    secure: SMTP_PORT === '465',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });
  console.log('[NotificationService] Nodemailer SMTP Transporter configured.');
} else {
  console.log('[NotificationService] SMTP variables missing in .env. Email running in simulation mode.');
}

// Initialize Twilio client if credentials exist
let twilioClient = null;
if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_PHONE_NUMBER) {
  try {
    twilioClient = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
    console.log('[NotificationService] Twilio client configured.');
  } catch (err) {
    console.error('[NotificationService] Failed to initialize Twilio client:', err.message);
  }
} else {
  console.log('[NotificationService] Twilio variables missing in .env. SMS running in simulation mode.');
}

/**
 * Send push, email, and SMS notifications and save them to the database.
 * Runs asynchronously and handles error logging.
 */
export async function sendNotification(supabase, userId, { type, title, message, emailRecipient = null, smsRecipient = null }) {
  try {
    console.log(`[NotificationService] Processing notification for user: ${userId}, Type: ${type}`);

    // 1. Fetch user profile for email/phone if not provided
    let email = emailRecipient;
    let phone = smsRecipient;

    if (!email || !phone) {
      const { data: profile, error: profErr } = await supabase
        .from('profiles')
        .select('email, phone_number')
        .eq('id', userId)
        .maybeSingle();

      if (!profErr && profile) {
        if (!email) email = profile.email;
        if (!phone) phone = profile.phone_number;
      }
    }

    // 2. Create Push / In-App Notification in DB
    const { error: pushErr } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        title,
        message,
        type,
        is_read: false
      });

    if (pushErr) {
      console.error('[NotificationService] Push Notification insert error:', pushErr.message);
    } else {
      // Also log push success in audit history
      await logNotificationHistory(supabase, userId, 'push', title, message, 'In-App Client', 'delivered');
    }

    // 3. Email trigger conditions
    const emailTypes = ['deposit', 'withdrawal', 'goal_completion', 'kyc', 'system'];
    if (emailTypes.includes(type) || emailRecipient) {
      if (!email || !EMAIL_REGEX.test(email)) {
        await logNotificationHistory(supabase, userId, 'email', title, message, email || 'Unknown', 'failed', 'Invalid email address format');
      } else {
        if (transporter) {
          try {
            const senderEmail = process.env.SMTP_FROM_EMAIL || SMTP_USER;
            let info = await transporter.sendMail({
              from: `"Au Emerald" <${senderEmail}>`,
              to: email,
              subject: title,
              text: message,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0dec9; border-radius: 12px; background-color: #fdfdfb;">
                  <h2 style="color: #c5a059; border-bottom: 2px solid #e0dec9; padding-bottom: 10px; margin-top: 0;">${title}</h2>
                  <p style="color: #333333; font-size: 16px; line-height: 1.5; margin: 20px 0;">${message}</p>
                  <div style="font-size: 12px; color: #777777; border-top: 1px solid #e0dec9; padding-top: 15px; margin-top: 30px;">
                    This is an automated notification from your Au Emerald account.
                  </div>
                </div>
              `
            });
            console.log(`[Email Service] Live sent to: ${email}`);
            console.log(`[Email Service Preview URL]: ${nodemailer.getTestMessageUrl(info)}`);
            await logNotificationHistory(supabase, userId, 'email', title, message, email, 'delivered');
          } catch (err) {
            console.error(`[Email Service] Live send failed to: ${email}`, err);
            await logNotificationHistory(supabase, userId, 'email', title, message, email, 'failed', `Nodemailer delivery error: ${err.message}`);
          }
        } else {
          // Simulate email sending success
          console.log(`[Email Service Simulation] Send to: ${email} | Title: ${title} | Msg: ${message}`);
          await logNotificationHistory(supabase, userId, 'email', title, message, email, 'delivered');
        }
      }
    }

    // 4. SMS trigger conditions
    const smsTypes = ['deposit', 'withdrawal', 'security', 'system'];
    if (smsTypes.includes(type) || smsRecipient) {
      const cleanPhone = phone ? phone.replace(/\s+/g, '') : '';
      if (!cleanPhone || !PHONE_REGEX.test(cleanPhone)) {
        await logNotificationHistory(supabase, userId, 'sms', title, message, phone || 'Unknown', 'failed', 'Invalid phone number format');
      } else {
        // Handle delivery simulation (ends in 999 triggers mock failure)
        if (cleanPhone.endsWith('999')) {
          console.warn(`[SMS Service Simulation] Mock Gateway Delivery Failure to: ${cleanPhone}`);
          await logNotificationHistory(supabase, userId, 'sms', title, message, cleanPhone, 'failed', 'Carrier delivery timeout (Mock Failure)');
        } else if (twilioClient) {
          try {
            await twilioClient.messages.create({
              body: `${title}: ${message}`,
              from: TWILIO_PHONE_NUMBER,
              to: cleanPhone
            });
            console.log(`[SMS Service] Live sent via Twilio to: ${cleanPhone}`);
            await logNotificationHistory(supabase, userId, 'sms', title, message, cleanPhone, 'delivered');
          } catch (err) {
            console.error(`[SMS Service] Live Twilio send failed to: ${cleanPhone}`, err);
            await logNotificationHistory(supabase, userId, 'sms', title, message, cleanPhone, 'failed', `Twilio gateway error: ${err.message}`);
          }
        } else {
          // Simulate SMS sending success
          console.log(`[SMS Service Simulation] Send to: ${cleanPhone} | Msg: ${message}`);
          await logNotificationHistory(supabase, userId, 'sms', title, message, cleanPhone, 'delivered');
        }
      }
    }

  } catch (err) {
    console.error('[NotificationService] Unexpected error sending notifications:', err);
  }
}

/**
 * Log notification outcome in notification_history audit table
 */
async function logNotificationHistory(supabase, userId, channel, title, message, recipient, status, errorMessage = null) {
  try {
    await supabase
      .from('notification_history')
      .insert({
        user_id: userId,
        channel,
        title,
        message,
        recipient,
        status,
        error_message: errorMessage
      });
  } catch (err) {
    console.error('[NotificationService] History log write failure:', err);
  }
}
