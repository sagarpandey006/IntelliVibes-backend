const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    // host: "smtp.mordenbazaar.com",
    host: "mail.fehrt.com",
    port: 465,
    secure: true, 
    auth: {
      user: "support@mordenbazaar.com",
      // pass: "PHtE6r0EFOnpgjZ79xRW5fHqEMWhYY1/r+tmKAdE4d1CW6VVTU1Wot8smmO0oh0oV6URHPSbwYI9sb6Ut7qCIWfkNjxMX2qyqK3sx/VYSPOZsbq6x00asFQYd0zYU4TndtVt1SHXuNyX",
      pass: "t9R]0?2)YilS"
  },
});

const sendEmail = async (to, subject, text) => {
  await transporter.sendMail({
    from: `"MordenBazaar Store" <support@mordenbazaar.com>`,
    to,
    subject,
    text,
  });
};

module.exports = sendEmail;
