const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { SECRET } = require("../../../config");
const User = require("../../../models/user/index");
const {otpStore} = require("../signup")

const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const record = otpStore[email];

    if (!record) return res.status(400).send({ message: "OTP not found or expired" });
    if (record.expires < Date.now()) return res.status(400).send({ message: "OTP expired" });
    if (record.otp == otp) {
        const { first_name, last_name, image, username, phone, password, type } = record.data;
        const hashedPassword = bcrypt.hashSync(password, bcrypt.genSaltSync(10));
    
        const user = new User({
          first_name,
          last_name,
          image,
          username,
          phone,
          email,
          password: hashedPassword,
          type,
          status: "Active",
        });
    
        await user.save();
    
        const token = jwt.sign({ id: user._id }, SECRET, { expiresIn: "7d" });
        user.password = undefined;
        return res.status(200).send({ status: 200, user, token });
    } else {
        return res.status(400).send({ message: "Invalid OTP" });
    }
  } catch (e) {
    return res.status(400).send({ message: e.message });
  }
};

module.exports = verifyOtp;
