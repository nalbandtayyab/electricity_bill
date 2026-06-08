const nodemailer = require('nodemailer');

exports.sendContactEmail = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email address' });
    }

    const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
    const port = parseInt(process.env.EMAIL_PORT || '587', 10);
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    const receiver = process.env.EMAIL_RECEIVER || 'electrackccontact@gmail.com';

    // If credentials are not configured in .env, simulate email by logging it in console
    if (!user || !pass) {
      console.log('=============== CONTACT INQUIRY RECEIVED (DEV LOG) =============');
      console.log(`Date: ${new Date().toLocaleString()}`);
      console.log(`From: ${name} <${email}>`);
      console.log(`Subject: ${subject}`);
      console.log(`Message:\n${message}`);
      console.log('================================================================');
      return res.status(200).json({
        success: true,
        message: 'Inquiry received and logged to console (Email credentials not configured in server .env)'
      });
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // true for 465, false for other ports
      auth: {
        user,
        pass
      }
    });

    // Setup email data
    const mailOptions = {
      from: `"${name}" <${user}>`, // Nodemailer requires sending from the authenticated user
      to: receiver,
      replyTo: email, // Set replyTo so replying goes directly to the sender's email
      subject: `ElecTrack Inquiry: ${subject}`,
      text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\nMessage:\n${message}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #00ff88; border-bottom: 2px solid #00ff88; padding-bottom: 10px; font-family: 'Orbitron', sans-serif;">New ElecTrack Inquiry</h2>
          <p><strong>From:</strong> ${name} (&lt;${email}&gt;)</p>
          <p><strong>Subject:</strong> ${subject}</p>
          <div style="background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin-top: 15px; border-left: 4px solid #00ff88;">
            <p style="white-space: pre-wrap; margin: 0; line-height: 1.6;">${message}</p>
          </div>
          <p style="font-size: 11px; color: #888; margin-top: 25px; border-top: 1px solid #eee; padding-top: 10px;">
            Submitted via the ElecTrack Contact Us form. Click "Reply" to write directly to ${name}.
          </p>
        </div>
      `
    };

    // Send mail
    await transporter.sendMail(mailOptions);

    res.status(200).json({
      success: true,
      message: 'Inquiry email sent successfully'
    });
  } catch (err) {
    console.error('Error sending contact email:', err);
    res.status(500).json({ error: 'Failed to send inquiry. Please try again later.' });
  }
};
