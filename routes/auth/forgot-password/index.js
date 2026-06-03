const jwt = require("jsonwebtoken");
const User = require("../../../models/user");
const sendEmail = require("../../../utils/sendEmail");
const { SECRET } = require("../../../config");

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).send({ message: "User not found" });

    const token = jwt.sign({ id: user._id }, SECRET, { expiresIn: "15m" });
    const resetLink = `http://mordenbazaar.com/reset-password/${token}`;

    await sendEmail(
      email,
      "Reset Your Password - MordenBazaar Store",
      `Click the link to reset your password: ${resetLink}`
    );

    res.status(200).send({ message: "Password reset link sent to email" });
  } catch (e) {
    res.status(500).send({ message: e.message });
  }
};

module.exports = forgotPassword;
