import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

async function testMailjet() {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  try {
    const senderEmail = process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER;
    console.log(`Sending from: ${senderEmail}`);
    let info = await transporter.sendMail({
      from: `"Au Emerald Test" <${senderEmail}>`,
      to: senderEmail,
      subject: 'Mailjet Configuration Test',
      text: 'This is a test to verify Mailjet SMTP authentication.'
    });
    console.log('Test email sent successfully!', info.messageId);
  } catch (error) {
    console.error('Mailjet test failed:', error.message);
  }
}

testMailjet();
