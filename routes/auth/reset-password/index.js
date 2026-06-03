const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../../../models/user");
const { SECRET } = require("../../../config");

const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    const decoded = jwt.verify(token, SECRET);
    const user = await User.findById(decoded.id);

    if (!user) return res.status(404).send({ message: "User not found" });

    const hashedPassword = bcrypt.hashSync(newPassword, bcrypt.genSaltSync(10));
    user.password = hashedPassword;
    await user.save();

    res.status(200).send({ message: "Password reset successful" });
  } catch (e) {
    res.status(400).send({ message: "Invalid or expired token" });
  }
};

module.exports = resetPassword;
