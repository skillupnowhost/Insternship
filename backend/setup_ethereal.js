import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function createAccount() {
  try {
    let testAccount = await nodemailer.createTestAccount();
    console.log('Ethereal Account Created:', testAccount);
    
    const envPath = path.join(__dirname, '.env');
    let envContent = '';
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }
    
    // Remove old SMTP config if exists
    envContent = envContent.replace(/^SMTP_.*[\r\n]+/gm, '');
    
    envContent += `\nSMTP_HOST=${testAccount.smtp.host}`;
    envContent += `\nSMTP_PORT=${testAccount.smtp.port}`;
    envContent += `\nSMTP_USER=${testAccount.user}`;
    envContent += `\nSMTP_PASS=${testAccount.pass}\n`;
    
    fs.writeFileSync(envPath, envContent.trim() + '\n');
    console.log('Added SMTP credentials to backend/.env');
  } catch (e) {
    console.error('Error creating Ethereal account:', e);
  }
}

createAccount();
