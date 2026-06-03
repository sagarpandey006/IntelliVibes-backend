const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { SECRET } = require("../../../config");
const Joi = require("joi");
const User = require("../../../models/user/index");

// Validation schema
const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});


const loginUser = async (req, res) => {
  try {
    // Validate input
    await loginSchema.validateAsync(req.body);

    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).send({
        status: 404,
        message: "User not found",
      });
    }

    // Check account status
    if (user.status !== "Active") {
      return res.status(403).send({
        status: 403,
        message: "Account is inactive",
      });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).send({
        status: 401,
        message: "Invalid credentials",
      });
    }

    // Generate JWT
    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        type: user.type,
      },
      SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).send({
      status: 200,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
        username: user.username,   
        phone: user.phone,
        email: user.email,
        type: user.type,
      },
    });

  } catch (e) {
    return res.status(400).send({
      status: 400,
      message: e.message,
    });
  }
};


module.exports = loginUser;
